// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Motor de Sincronización Masiva v3 (Paralelo)       ║
// ║  Procesa página por página con lotes de 3 en paralelo           ║
// ║  GHL contactId + cédula → Cooperativa → actualizar GHL          ║
// ║  Rate limit safe: 85 req/10s con semáforo compartido            ║
// ║  Versión: 4.2.0 · 17 de Marzo 2026                             ║
// ╚══════════════════════════════════════════════════════════════════╝

const fs = require('fs');
const path = require('path');
const { CONFIG } = require('../config');
const { log, getTimestamp } = require('./utilidades');
const { consultarInfoSocio, consultarEstadoPrestamo } = require('./info-socio');
const { peticionArizarConReintentos } = require('./http');

// ============================================
// ESTADO DE SINCRONIZACIÓN
// ============================================

const syncState = {
    status: 'idle',   // idle | running | paused | completed | error | aborted
    startedAt: null,
    finishedAt: null,
    progress: { totalContactos: 0, totalConCedula: 0, procesados: 0, porcentaje: 0, paginaActual: 0 },
    stats: {
        corregidos: 0, yaCorrectos: 0, noEncontrados: 0, errores: 0,
        sociosActivos: 0, emailsEnriquecidos: 0, saltados: 0,
    },
    rateLimit: { requestsEnVentana: 0, ventanaMaxima: 100, esperando: false },
    performance: { tiempoTranscurrido: 0, tiempoEstimado: 0, velocidad: 0 },
    actual: null,
    ultimoError: null,
    registros: [],  // últimos 100 registros procesados
};

// Control
let syncRunning = false;
let syncPaused = false;
let syncAbort = false;

// SSE clients
const sseClients = new Set();

// Rate limit GHL (parallel-safe)
let ghlReqCount = 0;
let ghlWindowStart = Date.now();
let rateLimitWaitPromise = null;  // semáforo compartido para esperas paralelas

// Lotes paralelos
const PARALLEL_BATCH = 3;

// ⛔ Tags que disparan workflows de mensajería en ARIZAR IA.
// NUNCA deben re-enviarse en un upsert: re-aplicarlos a miles de
// contactos re-dispara los workflows → envío masivo de mensajes.
const TAGS_DISPARADORES = ['enviar_confirmacion_whatsapp', 'workflow_nueva_solicitud'];

function limpiarTagsDisparadores(tags) {
    return (tags || []).filter(t => !TAGS_DISPARADORES.includes(String(t).toLowerCase().trim()));
}

// ============================================
// SSE — BROADCAST
// ============================================

function broadcast(event, data) {
    const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of sseClients) {
        try { client.write(msg); } catch (e) { sseClients.delete(client); }
    }
}

// ============================================
// RATE LIMITER GHL — 100 req / 10 seg (parallel-safe)
// Usa semáforo compartido para que múltiples requests
// paralelos no reseteen el contador múltiples veces
// ============================================

async function esperarRateLimit() {
    const ahora = Date.now();
    // Resetear ventana si pasaron 10 segundos
    if (ahora - ghlWindowStart >= 10000) {
        ghlReqCount = 0;
        ghlWindowStart = ahora;
    }
    // Si llegamos al límite seguro, esperar
    if (ghlReqCount >= 85) {
        // Si no hay una espera activa, crear una nueva
        if (!rateLimitWaitPromise) {
            const espera = 10000 - (ahora - ghlWindowStart) + 500;
            syncState.rateLimit.esperando = true;
            broadcast('rateLimit', { esperando: true, espera });
            log('INFO', `🛡️ Rate limit: esperando ${espera}ms (${ghlReqCount} reqs en ventana)`);
            rateLimitWaitPromise = new Promise(r => setTimeout(r, espera)).then(() => {
                ghlReqCount = 0;
                ghlWindowStart = Date.now();
                syncState.rateLimit.esperando = false;
                rateLimitWaitPromise = null;
            });
        }
        // Todas las requests paralelas esperan la misma promesa
        await rateLimitWaitPromise;
    }
    ghlReqCount++;
    syncState.rateLimit.requestsEnVentana = ghlReqCount;
}

// ============================================
// EXTRAER CÉDULA DE CUSTOM FIELDS
// ============================================

function extraerCedula(contact) {
    const cf = contact.customFields || [];
    // Buscar el campo "N° de Cedula" (fieldKey: contact.n_de_cedula)
    for (const field of cf) {
        const key = (field.key || field.fieldKey || '').toLowerCase();
        if (key.includes('n_de_cedula') || key.includes('cedula')) {
            const val = String(field.value || '').replace(/\./g, '').trim();
            if (/^\d{4,10}$/.test(val)) return val;
        }
    }
    // Fallback: buscar cualquier valor numérico que parezca cédula
    for (const field of cf) {
        if (field.value) {
            const val = String(field.value).replace(/\./g, '').trim();
            if (/^\d{5,10}$/.test(val)) return val;
        }
    }
    return null;
}

// ============================================
// PROCESAR UN CONTACTO (UPSERT — 1 sola call a GHL)
// ============================================

async function procesarContacto(contact, cedula, indice) {
    const registro = {
        timestamp: getTimestamp(),
        cedula,
        contactId: contact.id,
        nombreAntes: { firstName: contact.firstName || '', lastName: contact.lastName || '' },
        nombreDespues: null,
        esSocio: false,
        emailEnriquecido: null,
        telefonoEnriquecido: null,
        estadoPrestamo: null,
        accion: 'procesando',
        error: null,
        msAPI: 0,
    };

    syncState.actual = {
        cedula,
        nombre: `${contact.firstName || ''} ${contact.lastName || ''}`,
        estado: 'consultando',
        indice,
    };

    broadcast('processing', syncState.actual);

    try {
        // 1. Consultar Cooperativa con la cédula → obtener TODOS los datos
        const t1 = Date.now();
        const [info, estadoPrestamo] = await Promise.all([
            consultarInfoSocio(cedula),
            consultarEstadoPrestamo(cedula).catch(() => null),
        ]);
        registro.msAPI = Date.now() - t1;

        if (!info) {
            registro.accion = 'no_encontrado';
            syncState.stats.noEncontrados++;
        } else {
            const nuevoFN = info.firstName;
            const nuevoLN = info.lastName;
            registro.nombreDespues = { firstName: nuevoFN, lastName: nuevoLN };
            registro.esSocio = info.esSocio;

            // Detectar qué datos cambiaron
            const nombreCambia = (contact.firstName || '').toLowerCase() !== nuevoFN.toLowerCase() ||
                                 (contact.lastName || '').toLowerCase() !== nuevoLN.toLowerCase();
            const emailCambia = info.email && (!contact.email || contact.email.trim() === '');
            const telefonoCambia = info.telefono && (!contact.phone || contact.phone.trim() === '');
            const tagFalta = info.esSocio && !(contact.tags || []).some(t => t.toLowerCase() === 'socio activo');

            const hayCambios = nombreCambia || emailCambia || telefonoCambia || tagFalta || (estadoPrestamo && estadoPrestamo.estado);

            if (hayCambios) {
                syncState.actual.estado = 'actualizando';

                // 2. Construir payload UPSERT con TODO en una sola llamada
                const upsertData = {
                    locationId: CONFIG.ARIZAR_LOCATION_ID,
                    firstName: nuevoFN,
                    lastName: nuevoLN,
                };

                // Email: usar existente o enriquecer
                if (emailCambia) {
                    upsertData.email = info.email;
                    registro.emailEnriquecido = info.email;
                    syncState.stats.emailsEnriquecidos++;
                } else if (contact.email) {
                    upsertData.email = contact.email;
                }

                // Teléfono: usar existente o enriquecer
                if (telefonoCambia) {
                    let tel = info.telefono;
                    if (tel && !tel.startsWith('+')) {
                        tel = tel.startsWith('0') ? '+595' + tel.substring(1) : '+595' + tel;
                    }
                    upsertData.phone = tel;
                    registro.telefonoEnriquecido = tel;
                } else if (contact.phone) {
                    upsertData.phone = contact.phone;
                }

                // Tags: MERGE existentes + nuevos (no sobreescribir),
                // EXCLUYENDO tags disparadores de workflows de mensajería
                const tagsExistentes = (contact.tags || []).map(t => t.toLowerCase());
                const tagsFinales = limpiarTagsDisparadores(contact.tags);
                if (info.esSocio && !tagsExistentes.includes('socio activo')) {
                    tagsFinales.push('Socio Activo');
                    syncState.stats.sociosActivos++;
                }
                // Marcar como sincronizado para no reprocesar en futuras corridas
                if (!tagsExistentes.includes('sincronizado')) {
                    tagsFinales.push('Sincronizado');
                }
                upsertData.tags = tagsFinales;

                // Custom fields: estado de crédito
                if (estadoPrestamo && estadoPrestamo.estado) {
                    registro.estadoPrestamo = estadoPrestamo.estado;
                    upsertData.customFields = [
                        { key: 'contact.estado_credito', field_value: `${estadoPrestamo.estado} - ${estadoPrestamo.tipoPrestamo || 'N/A'}` }
                    ];
                }

                // 3. UNA SOLA llamada a GHL → upsert
                await esperarRateLimit();
                await peticionArizarConReintentos('POST', '/contacts/upsert', upsertData);

                registro.accion = nombreCambia || emailCambia || telefonoCambia ? 'corregido' : 'tag_agregado';
                if (nombreCambia || emailCambia || telefonoCambia) {
                    syncState.stats.corregidos++;
                }
            } else {
                // Ya correcto pero sin tag Sincronizado → marcar
                if (!(contact.tags || []).some(t => t.toLowerCase() === 'sincronizado')) {
                    const tagsFinales = [...limpiarTagsDisparadores(contact.tags), 'Sincronizado'];
                    await esperarRateLimit();
                    await peticionArizarConReintentos('POST', '/contacts/upsert', {
                        locationId: CONFIG.ARIZAR_LOCATION_ID,
                        firstName: contact.firstName || nuevoFN,
                        lastName: contact.lastName || nuevoLN,
                        email: contact.email || undefined,
                        phone: contact.phone || undefined,
                        tags: tagsFinales,
                    });
                }
                registro.accion = 'ya_correcto';
                syncState.stats.yaCorrectos++;
            }
        }
    } catch (e) {
        registro.accion = 'error';
        registro.error = e.message;
        syncState.stats.errores++;
        syncState.ultimoError = { cedula, error: e.message, time: getTimestamp() };
    }

    // Guardar registro (últimos 100)
    syncState.registros.unshift(registro);
    if (syncState.registros.length > 100) syncState.registros.pop();

    return registro;
}

// ============================================
// MOTOR PRINCIPAL — PÁGINA POR PÁGINA
// ============================================

async function ejecutarSincronizacion() {
    if (syncRunning) return { error: 'Ya hay una sincronización en curso' };

    // Reset
    syncRunning = true;
    syncPaused = false;
    syncAbort = false;
    ghlReqCount = 0;
    ghlWindowStart = Date.now();

    Object.assign(syncState, {
        status: 'running',
        startedAt: new Date().toISOString(),
        finishedAt: null,
        progress: { totalContactos: 0, totalConCedula: 0, procesados: 0, porcentaje: 0, paginaActual: 0 },
        stats: { corregidos: 0, yaCorrectos: 0, noEncontrados: 0, errores: 0, sociosActivos: 0, emailsEnriquecidos: 0, saltados: 0 },
        rateLimit: { requestsEnVentana: 0, ventanaMaxima: 100, esperando: false },
        performance: { tiempoTranscurrido: 0, tiempoEstimado: 0, velocidad: 0 },
        actual: null, ultimoError: null, registros: [],
    });

    broadcast('started', { time: syncState.startedAt });
    log('INFO', `🔄 Sincronización masiva iniciada — ${PARALLEL_BATCH} contactos en paralelo`);

    const t0 = Date.now();
    let startAfter = null;
    let startAfterId = null;
    let totalProcesados = 0;
    let totalConCedula = 0;

    try {
        // Iterar página por página
        while (!syncAbort) {
            // Pausa
            while (syncPaused && !syncAbort) {
                await new Promise(r => setTimeout(r, 500));
            }
            if (syncAbort) break;

            // 1. Traer página de 100 contactos de GHL
            syncState.progress.paginaActual++;
            await esperarRateLimit();

            const params = { locationId: CONFIG.ARIZAR_LOCATION_ID, limit: 100 };
            if (startAfter && startAfterId) {
                params.startAfter = startAfter;
                params.startAfterId = startAfterId;
            }

            let contacts, meta;
            try {
                const r = await peticionArizarConReintentos('GET', '/contacts/', null, params);
                contacts = r.datos?.contacts || [];
                meta = r.datos?.meta || {};
            } catch (e) {
                log('WARN', `📋 Sync: Error página ${syncState.progress.paginaActual}: ${e.message}`);
                break;
            }

            if (contacts.length === 0) break;

            syncState.progress.totalContactos = meta.total || syncState.progress.totalContactos;
            broadcast('loading', {
                pagina: syncState.progress.paginaActual,
                contactosEnPagina: contacts.length,
                totalEstimado: meta.total || '?',
            });

            // 2. Filtrar contactos con cédula — SALTAR los ya sincronizados
            const contactosConCedula = [];
            for (const contact of contacts) {
                const cedula = extraerCedula(contact);
                if (!cedula) continue;
                // Si ya tiene tag "Sincronizado" → saltar (ya fue procesado antes)
                if ((contact.tags || []).some(t => t.toLowerCase() === 'sincronizado')) {
                    syncState.stats.saltados++;
                    continue;
                }
                contactosConCedula.push({ contact, cedula });
            }

            // 3. Procesar en LOTES PARALELOS de PARALLEL_BATCH
            for (let i = 0; i < contactosConCedula.length; i += PARALLEL_BATCH) {
                if (syncAbort) break;
                while (syncPaused && !syncAbort) {
                    await new Promise(r => setTimeout(r, 500));
                }
                if (syncAbort) break;

                const lote = contactosConCedula.slice(i, i + PARALLEL_BATCH);
                totalConCedula += lote.length;
                totalProcesados += lote.length;
                syncState.progress.totalConCedula = totalConCedula;
                syncState.progress.procesados = totalProcesados;

                // 🚀 Procesar lote en PARALELO (3 contactos a la vez)
                const resultados = await Promise.all(
                    lote.map(({ contact, cedula }, idx) =>
                        procesarContacto(contact, cedula, totalProcesados - lote.length + idx + 1)
                    )
                );

                // Actualizar performance
                const elapsed = (Date.now() - t0) / 1000;
                const speed = totalProcesados / elapsed;
                const totalEstimado = meta.total || syncState.progress.totalContactos;
                const remaining = totalEstimado > 0 ? ((totalEstimado - totalProcesados) / speed) : 0;
                syncState.progress.porcentaje = totalEstimado > 0 ? Math.round((totalProcesados / totalEstimado) * 100) : 0;

                syncState.performance = {
                    tiempoTranscurrido: Math.round(elapsed),
                    tiempoEstimado: Math.round(remaining),
                    velocidad: Math.round(speed * 100) / 100,
                };

                // Broadcast resultado de cada contacto del lote
                for (const registro of resultados) {
                    broadcast('processed', {
                        indice: totalProcesados,
                        total: totalEstimado,
                        porcentaje: syncState.progress.porcentaje,
                        registro,
                        stats: { ...syncState.stats },
                        performance: { ...syncState.performance },
                        rateLimit: { ...syncState.rateLimit },
                    });
                }

                // Pausa mínima entre lotes (no entre contactos individuales)
                await new Promise(r => setTimeout(r, 50));
            }

            // 3. Siguiente página
            if (meta.startAfter && meta.startAfterId) {
                startAfter = meta.startAfter;
                startAfterId = meta.startAfterId;
            } else {
                break; // No hay más páginas
            }

            if (contacts.length < 100) break;
        }

        finalizarSync(syncAbort ? 'aborted' : 'completed');

    } catch (error) {
        syncState.ultimoError = { error: error.message, time: getTimestamp() };
        finalizarSync('error');
        log('ERROR', `🔄 Sync error: ${error.message}`);
    }
}

function finalizarSync(status) {
    syncState.status = status;
    syncState.finishedAt = new Date().toISOString();
    syncState.actual = null;
    syncRunning = false;
    syncPaused = false;

    broadcast('finished', {
        status,
        stats: { ...syncState.stats },
        performance: { ...syncState.performance },
        startedAt: syncState.startedAt,
        finishedAt: syncState.finishedAt,
    });

    // Guardar log
    try {
        const logPath = path.join('/data', 'sync-log.json');
        fs.writeFileSync(logPath, JSON.stringify({
            fecha: new Date().toISOString(),
            status,
            stats: syncState.stats,
            performance: syncState.performance,
            registros: syncState.registros,
        }, null, 2));
    } catch (e) { /* no critical */ }

    log('INFO', `🔄 Sync ${status}: ${syncState.stats.corregidos} corregidos, ${syncState.stats.yaCorrectos} OK, ${syncState.stats.noEncontrados} no encontrados, ${syncState.stats.errores} errores`);
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
    syncState,
    sseClients,
    ejecutarSincronizacion,
    get syncRunning() { return syncRunning; },
    get syncPaused() { return syncPaused; },
    pausarSync() { syncPaused = !syncPaused; syncState.status = syncPaused ? 'paused' : 'running'; broadcast('status', { status: syncState.status }); },
    detenerSync() { syncAbort = true; },
};
