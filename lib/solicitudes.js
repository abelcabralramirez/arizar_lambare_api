// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Gestión de Solicitudes, SLA y Polling              ║
// ╚══════════════════════════════════════════════════════════════════╝

const { CONFIG, SLA_CONFIG, estado } = require('../config');
const { log, getTimestamp, formatPhone, getParaguayDate, saveProcessedCodes, saveSolicitudes } = require('./utilidades');
const { httpRequest, peticionArizarConReintentos } = require('./http');
const {
    obtenerSiguienteEjecutivo,
    buscarContactoArizar,
    crearContactoArizar,
    actualizarContactoArizar,
    crearOportunidadArizar,
    enviarWhatsAppTemplate,
    asignarTagsSolicitud,
    agregarNotaContacto,
    crearTareaSolicitud,
    enviarNotificacionInterna,
    enviarEmailConfirmacion,
    clasificarSolicitud,
    marcarConversacionNoLeida,
    dispararWorkflow,
    moverOportunidadEtapa,
} = require('./arizar-api');

// ============================================
// SLA — TRAZABILIDAD
// ============================================

/**
 * Registra el timestamp de ingreso y estado SLA en la solicitud local
 */
function registrarSLAIngreso(sol) {
    sol._sla = {
        ingreso: Date.now(),
        estado: 'nuevo',
        ejecutivo: null,
        contactId: null,
        alertaAmarilla: false,
        alertaRoja: false,
    };
}

/**
 * Monitoreo periódico de SLA — se ejecuta en cada ciclo de polling
 */
async function verificarSLA() {
    if (!CONFIG.ARIZAR_API_KEY) return;

    const ahora = Date.now();
    const limiteAmarillo = SLA_CONFIG.ALERTA_AMARILLA_HORAS * 60 * 60 * 1000;
    const limiteRojo = SLA_CONFIG.ALERTA_ROJA_HORAS * 60 * 60 * 1000;

    let alertas = 0;

    for (const sol of estado.solicitudesDB) {
        if (!sol._sla || sol._sla.estado === 'resuelto') continue;
        if (!sol._sla.contactId) continue;

        const tiempoTranscurrido = ahora - sol._sla.ingreso;

        // ALERTA ROJA: más de 24h sin resolver
        if (tiempoTranscurrido > limiteRojo && !sol._sla.alertaRoja) {
            sol._sla.alertaRoja = true;
            sol._sla.estado = 'vencido_24h';
            alertas++;

            try {
                await peticionArizarConReintentos('POST', `/contacts/${sol._sla.contactId}/tags`, {
                    tags: ['sla_vencido_24h'],
                });

                await peticionArizarConReintentos('POST', `/contacts/${sol._sla.contactId}/tasks`, {
                    title: `🔴 URGENTE: SLA Vencido — Solicitud #${sol.Codigo}`,
                    body: `⚠️ Han pasado más de ${SLA_CONFIG.ALERTA_ROJA_HORAS}h sin que se contacte al solicitante.\n\n` +
                        `Solicitud: #${sol.Codigo} — ${sol.TipoServicio || 'N/A'}\n` +
                        `Solicitante: ${sol.Nombre} ${sol.Apellido}\n` +
                        `Tel: ${formatPhone(sol.Telefono)}\n` +
                        `Lo que pidió: ${sol.Comentarios || 'Sin detalle'}\n\n` +
                        `ACCIÓN INMEDIATA: Contactar al solicitante YA.`,
                    dueDate: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
                    completed: false,
                    assignedTo: sol._sla.ejecutivo?.id || undefined,
                });

                await peticionArizarConReintentos('POST', `/contacts/${sol._sla.contactId}/notes`, {
                    body: `[${getTimestamp()}] [SLA] ⚠️ ALERTA ROJA: ${SLA_CONFIG.ALERTA_ROJA_HORAS}h sin contactar al solicitante. Solicitud #${sol.Codigo}. Ejecutivo asignado: ${sol._sla.ejecutivo?.nombre || 'N/A'}.`,
                });

                await moverOportunidadEtapa(sol._sla.contactId, 'rechazado');

                log('WARN', `🔴 SLA VENCIDO: #${sol.Codigo} — ${sol.Nombre} — ${SLA_CONFIG.ALERTA_ROJA_HORAS}h sin atender`);
            } catch (e) {
                log('WARN', `🔴 Error procesando SLA rojo #${sol.Codigo}: ${e.message}`);
            }
        }
        // ALERTA AMARILLA: más de 12h sin resolver
        else if (tiempoTranscurrido > limiteAmarillo && !sol._sla.alertaAmarilla) {
            sol._sla.alertaAmarilla = true;
            sol._sla.estado = 'alerta_12h';
            alertas++;

            try {
                await peticionArizarConReintentos('POST', `/contacts/${sol._sla.contactId}/tags`, {
                    tags: ['sla_alerta_12h'],
                });

                await peticionArizarConReintentos('POST', `/contacts/${sol._sla.contactId}/tasks`, {
                    title: `🟡 Seguimiento: Solicitud #${sol.Codigo} sin atender (12h)`,
                    body: `Han pasado ${SLA_CONFIG.ALERTA_AMARILLA_HORAS}h desde que se recibió la solicitud.\n\n` +
                        `Solicitud: #${sol.Codigo} — ${sol.TipoServicio || 'N/A'}\n` +
                        `Solicitante: ${sol.Nombre} ${sol.Apellido}\n` +
                        `Lo que pidió: ${sol.Comentarios || 'Sin detalle'}\n\n` +
                        `Por favor contactar al solicitante lo antes posible.`,
                    dueDate: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
                    completed: false,
                    assignedTo: sol._sla.ejecutivo?.id || undefined,
                });

                await moverOportunidadEtapa(sol._sla.contactId, 'en_analisis');

                log('WARN', `🟡 SLA ALERTA: #${sol.Codigo} — ${sol.Nombre} — ${SLA_CONFIG.ALERTA_AMARILLA_HORAS}h sin atender`);
            } catch (e) {
                log('WARN', `🟡 Error procesando SLA amarillo #${sol.Codigo}: ${e.message}`);
            }
        }
    }

    if (alertas > 0) {
        log('INFO', `📊 SLA Check: ${alertas} alerta(s) procesada(s)`);
        saveSolicitudes();
    }
}

// ============================================
// FUNCIÓN PRINCIPAL: ENVIAR A ARIZAR IA
// ============================================

async function sendToArizarIA(sol) {
    if (!CONFIG.ARIZAR_API_KEY) {
        log('WARN', 'ARIZAR IA API no configurada (falta GHL_API_KEY)');
        return { status: 0, skipped: true };
    }

    const telefono = formatPhone(sol.Telefono);
    const t0 = Date.now();

    try {
        // 1. Asignar ejecutivo de cuentas (round-robin)
        const ejecutivo = obtenerSiguienteEjecutivo();

        // 2. Preparar datos del contacto
        const emailValido = sol.Email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sol.Email) ? sol.Email : null;
        const datosContacto = {
            firstName: sol.Nombre || '',
            lastName: sol.Apellido || '',
            phone: telefono,
            source: 'API Cooperativa Lambaré',
            tags: [sol.TipoServicio || 'Otros'],
            customFields: [],
        };
        if (emailValido) datosContacto.email = emailValido;

        if (ejecutivo) {
            datosContacto.assignedTo = ejecutivo.id;
        }

        // Campos personalizados
        if (sol.NroDoc) datosContacto.customFields.push({ key: 'cedula', value: sol.NroDoc });
        if (sol.Codigo) datosContacto.customFields.push({ key: 'codigo_solicitud', value: String(sol.Codigo) });
        if (sol.TipoServicio) datosContacto.customFields.push({ key: 'tipo_servicio', value: sol.TipoServicio });
        if (sol.Comentarios) datosContacto.customFields.push({ key: 'detalle_solicitud', value: sol.Comentarios });
        if (sol.FechaSolicitud) datosContacto.customFields.push({ key: 'fecha_solicitud', value: sol.FechaSolicitud });

        // 3. Buscar contacto existente
        let contactoExistente = null;
        let contactId = null;
        let accion = 'creado';

        if (telefono) {
            contactoExistente = await buscarContactoArizar(telefono);
        }
        if (!contactoExistente && sol.Email) {
            contactoExistente = await buscarContactoArizar(sol.Email);
        }

        // 4. Crear o actualizar contacto
        if (contactoExistente) {
            contactId = contactoExistente.id;
            await actualizarContactoArizar(contactId, datosContacto);
            accion = 'actualizado';
            log('INFO', `🔄 Contacto actualizado: ${sol.Nombre} ${sol.Apellido} (${contactId})${ejecutivo ? ' → ' + ejecutivo.nombre : ''}`);
        } else {
            const nuevo = await crearContactoArizar(datosContacto);
            contactId = nuevo?.id;
            log('INFO', `🆕 Contacto creado: ${sol.Nombre} ${sol.Apellido} (${contactId})${ejecutivo ? ' → Asignado a: ' + ejecutivo.nombre : ''}`);
        }

        // 5. Crear oportunidad en pipeline
        if ((CONFIG.ARIZAR_PIPELINE_ID || estado.pipelineDetectado) && contactId) {
            try {
                const pipeId = CONFIG.ARIZAR_PIPELINE_ID || estado.pipelineDetectado?.id;
                const stageId = estado.etapasPipeline.nueva_solicitud || CONFIG.ARIZAR_STAGE_ID || undefined;
                const monto = sol.Monto || sol.MontoSolicitado || 0;

                await crearOportunidadArizar({
                    pipelineId: pipeId,
                    pipelineStageId: stageId,
                    name: `#${sol.Codigo} — ${sol.TipoServicio || 'Servicio'} — ${sol.Nombre} ${sol.Apellido}`,
                    contactId: contactId,
                    status: 'open',
                    monetaryValue: typeof monto === 'number' ? monto : 0,
                });
                log('INFO', `💰 Oportunidad creada: #${sol.Codigo} en pipeline "${estado.pipelineDetectado?.name || 'manual'}"`);
            } catch (e) {
                log('WARN', `💰 No se pudo crear oportunidad: ${e.message}`);
            }
        }

        // 6. Enviar WhatsApp template automáticamente
        let msgResult = { enviado: false };
        if (contactId && CONFIG.WHATSAPP_ENABLED) {
            await new Promise(r => setTimeout(r, 2000));
            msgResult = await enviarWhatsAppTemplate(contactId, sol);

            if (msgResult.enviado) {
                await moverOportunidadEtapa(contactId, 'contacto_inicial');
                log('INFO', `📊 Pipeline: #${sol.Codigo} → Contacto Inicial (WhatsApp enviado)`);
            }
        } else if (contactId && !CONFIG.WHATSAPP_ENABLED) {
            log('INFO', `📱 WhatsApp desactivado — no se envió mensaje a ${sol.Nombre} (#${sol.Codigo})`);
        }

        // 7. Asignar tags
        if (contactId) await asignarTagsSolicitud(contactId, sol);

        // 8. Agregar nota de auditoría
        if (contactId) await agregarNotaContacto(contactId, sol, accion);

        // 9. Crear tarea para el ejecutivo
        if (contactId) await crearTareaSolicitud(contactId, sol, ejecutivo);

        // 10. Enviar notificación interna
        if (contactId) await enviarNotificacionInterna(contactId, sol, ejecutivo);

        // 11. Enviar email de confirmación
        if (contactId && sol.Email) await enviarEmailConfirmacion(contactId, sol);

        // 12. Clasificar solicitud
        if (contactId) await clasificarSolicitud(contactId, sol);

        // 13. Marcar conversación como no leída
        if (contactId) await marcarConversacionNoLeida(contactId);

        // 14. Disparar workflow
        if (contactId) await dispararWorkflow(contactId, sol);

        // 15. Registrar datos SLA
        registrarSLAIngreso(sol);
        sol._sla.contactId = contactId;
        sol._sla.ejecutivo = ejecutivo;
        sol._sla.estado = 'contacto_inicial';

        const ms = Date.now() - t0;
        log('INFO', `✅ ARIZAR IA: ${sol.Nombre} ${sol.Apellido} — ${accion} — ${ejecutivo ? ejecutivo.nombre + ' (' + ejecutivo.sucursal + ')' : 'N/A'} — 📱${msgResult.enviado ? '✅' : '❌'} 📧${sol.Email ? '✅' : '—'} — ${ms}ms`);
        return { status: 200, skipped: false, contactId, accion, ejecutivo: ejecutivo?.nombre, whatsapp: msgResult, ms };

    } catch (error) {
        const ms = Date.now() - t0;
        log('ERROR', `❌ ARIZAR IA Error: ${sol.Nombre} ${sol.Apellido} — ${error.message}`);
        return { status: 0, skipped: false, error: error.message, ms };
    }
}

// ============================================
// CONSULTA A LA API DE LA COOPERATIVA
// ============================================

async function fetchSolicitudes() {
    const fecha = getParaguayDate();
    log('INFO', `Consultando API Cooperativa — ${fecha}`);
    const r = await httpRequest(CONFIG.API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        timeout: 30000,
    }, {
        DataRequest: { FechaString: fecha, NumVal1: CONFIG.API_MAX_RECORDS, StringVal1: CONFIG.API_ENVIRONMENT },
    });
    if (r.status !== 200) throw new Error(`API error ${r.status}`);
    const sol = JSON.parse(r.body);
    if (!Array.isArray(sol)) throw new Error('Respuesta no es array');
    log('INFO', `API OK — ${sol.length} resultado(s) — ${r.ms}ms`);
    return sol;
}

// ============================================
// CICLO DE POLLING
// ============================================

async function pollCycle() {
    estado.stats.totalPolls++;
    estado.stats.lastPollTime = getTimestamp();
    log('INFO', `═══ POLL #${estado.stats.totalPolls} ═══`);
    try {
        const solicitudes = await fetchSolicitudes();
        estado.stats.totalSolicitudes += solicitudes.length;
        let nc = 0, dc = 0;
        for (const sol of solicitudes) {
            if (!sol.Codigo) continue;
            if (estado.processedCodes.has(sol.Codigo)) { dc++; continue; }
            log('INFO', `🆕 #${sol.Codigo}: ${sol.Nombre} ${sol.Apellido} — ${sol.TipoServicio}`);
            let st = 'pendiente';
            try {
                const r = await sendToArizarIA(sol);
                if (r.skipped) {
                    st = 'sin_api';
                } else if (r.status >= 200 && r.status < 300) {
                    st = 'enviado';
                    estado.stats.totalArizarSuccess++;
                } else {
                    st = 'error';
                    estado.stats.totalArizarFailed++;
                }
            } catch (e) { st = 'error'; estado.stats.totalArizarFailed++; estado.stats.totalErrors++; }
            estado.solicitudesDB.unshift({ ...sol, _processedAt: getTimestamp(), _status: st, _phone: formatPhone(sol.Telefono) });
            estado.stats.byTipo[sol.TipoServicio || 'Otros'] = (estado.stats.byTipo[sol.TipoServicio || 'Otros'] || 0) + 1;
            estado.processedCodes.add(sol.Codigo); nc++; estado.stats.totalNewSent++;
        }
        estado.stats.totalDuplicatesSkipped += dc;
        saveProcessedCodes(); saveSolicitudes();
        const result = { total: solicitudes.length, new: nc, duplicates: dc, timestamp: getTimestamp() };
        estado.stats.lastPollResult = result;
        estado.stats.pollHistory.push({ time: getTimestamp(), total: solicitudes.length, new: nc, dup: dc });
        if (estado.stats.pollHistory.length > 50) estado.stats.pollHistory.shift();
        log('INFO', `═══ ${solicitudes.length} total, ${nc} nuevas, ${dc} dup ═══`);

        // Verificar SLA en cada ciclo
        await verificarSLA();

        return result;
    } catch (e) {
        estado.stats.totalErrors++;
        estado.stats.lastError = { message: e.message, time: getTimestamp() };
        estado.stats.lastPollResult = { error: e.message, timestamp: getTimestamp() };
        log('ERROR', `Poll error: ${e.message}`);
        return null;
    }
}

// ============================================
// CAMBIO DE ESTADO (WEBHOOK)
// ============================================

async function procesarCambioEstado(data) {
    const { Codigo, Estado, FechaEstado, MontoAprobado, MotivoRechazo, Observaciones } = data;
    const { ESTADO_PIPELINE_MAP } = require('../config');

    const sol = estado.solicitudesDB.find(s => s.Codigo == Codigo);
    if (!sol) {
        log('WARN', `⚡ Webhook: Solicitud #${Codigo} no encontrada en base local`);
        return { procesado: false, motivo: 'Solicitud no encontrada' };
    }

    const contactId = sol._sla?.contactId;
    if (!contactId) {
        log('WARN', `⚡ Webhook: Solicitud #${Codigo} sin contactId`);
        return { procesado: false, motivo: 'Sin contacto vinculado' };
    }

    const estadoAnterior = sol._sla?.estado || 'desconocido';
    log('INFO', `⚡ Webhook: #${Codigo} — ${estadoAnterior} → ${Estado}`);

    // 1. Mover pipeline
    const mapeo = ESTADO_PIPELINE_MAP[Estado];
    if (mapeo) {
        await moverOportunidadEtapa(contactId, mapeo.etapa);

        if (mapeo.status === 'won' || mapeo.status === 'lost') {
            try {
                const { peticionArizarConReintentos: peticion } = require('./http');
                const r = await peticion('GET', '/opportunities/search', null, {
                    location_id: CONFIG.ARIZAR_LOCATION_ID,
                    contact_id: contactId,
                    pipeline_id: CONFIG.ARIZAR_PIPELINE_ID,
                });
                const opps = r.datos?.opportunities || [];
                if (opps.length > 0) {
                    const updateData = { status: mapeo.status };
                    if (MontoAprobado) updateData.monetaryValue = MontoAprobado;
                    await peticion('PUT', `/opportunities/${opps[0].id}`, updateData);
                }
            } catch (e) { log('WARN', `⚡ Error actualizando oportunidad: ${e.message}`); }
        }
    }

    // 2. Tag del nuevo estado
    try {
        await peticionArizarConReintentos('POST', `/contacts/${contactId}/tags`, {
            tags: [`estado_${Estado.toLowerCase()}`],
        });
    } catch (e) { /* silenciar */ }

    // 3. Nota de auditoría
    try {
        await peticionArizarConReintentos('POST', `/contacts/${contactId}/notes`, {
            body: `[${getTimestamp()}] [ESTADO] Solicitud #${Codigo} cambió de ${estadoAnterior} → ${Estado}${Observaciones ? '. Obs: ' + Observaciones : ''}`,
        });
    } catch (e) { /* silenciar */ }

    // 4. Tareas según estado
    if (Estado === 'APROBADO') {
        try {
            await peticionArizarConReintentos('POST', `/contacts/${contactId}/tasks`, {
                title: `✅ Coordinar desembolso — Solicitud #${Codigo}`,
                body: `El crédito fue aprobado${MontoAprobado ? ' por Gs. ' + MontoAprobado.toLocaleString('es-PY') : ''}.\nCoordenar firma de contrato y desembolso con el socio.`,
                dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                completed: false,
                assignedTo: sol._sla?.ejecutivo?.id || undefined,
            });
        } catch (e) { /* silenciar */ }
    }

    if (Estado === 'DOCUMENTACION_PENDIENTE' && data.DocumentosFaltantes) {
        try {
            const docs = data.DocumentosFaltantes.join(', ');
            await peticionArizarConReintentos('POST', `/contacts/${contactId}/tasks`, {
                title: `📄 Docs faltantes — Solicitud #${Codigo}`,
                body: `Documentos pendientes: ${docs}`,
                dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
                completed: false,
                assignedTo: sol._sla?.ejecutivo?.id || undefined,
            });
        } catch (e) { /* silenciar */ }
    }

    // 5. Actualizar SLA local
    if (sol._sla) {
        sol._sla.estado = Estado.toLowerCase();
        if (Estado === 'DESEMBOLSADO' || Estado === 'RECHAZADO' || Estado === 'CANCELADO') {
            sol._sla.estado = 'resuelto';
        }
    }

    // 6. Actualizar estado en DB local
    sol._estadoGDO = Estado;
    sol._fechaEstado = FechaEstado || new Date().toISOString();
    saveSolicitudes();

    log('INFO', `⚡ Webhook procesado: #${Codigo} → ${Estado}`);
    return { procesado: true, codigo: Codigo, estado: Estado, contactId };
}

module.exports = {
    registrarSLAIngreso,
    verificarSLA,
    sendToArizarIA,
    fetchSolicitudes,
    pollCycle,
    procesarCambioEstado,
};
