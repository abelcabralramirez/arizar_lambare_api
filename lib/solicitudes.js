// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Gestión de Solicitudes, SLA y Polling              ║
// ║  v4.1 — Integración con nuevos endpoints Cooperativa Lambaré    ║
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
const {
    consultarInfoSocio,
    parsearCamposOriginales,
    consultarEstadoPrestamo,
    ESTADO_PRESTAMO_MAP,
} = require('./info-socio');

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
 * Verifica si el ejecutivo ya interactuó con el contacto
 * consultando los mensajes de la conversación en ARIZAR IA
 */
async function verificarInteraccion(contactId, ejecutivoId) {
    try {
        const r = await peticionArizarConReintentos('GET', '/conversations/search', null, {
            contactId: contactId,
            locationId: CONFIG.ARIZAR_LOCATION_ID,
        });
        const conversaciones = r.datos?.conversations || [];
        if (conversaciones.length === 0) return false;

        const convId = conversaciones[0].id;

        // Buscar mensajes en la conversación
        const msgs = await peticionArizarConReintentos('GET', `/conversations/${convId}/messages`, null, {
            limit: 20,
        });
        const mensajes = Array.isArray(msgs.datos?.messages)
            ? msgs.datos.messages
            : (msgs.datos?.messages?.messages || []);

        // Verificar si hay mensajes SALIENTES (del ejecutivo o del sistema después del WhatsApp inicial)
        // Los InternalComments no cuentan — buscamos mensajes reales enviados al contacto
        const mensajesSalientes = mensajes.filter(m =>
            m.direction === 'outbound' &&
            m.type !== 'InternalComment' &&
            m.userId // tiene un userId = fue enviado por un usuario, no automático
        );

        return mensajesSalientes.length > 0;
    } catch (e) {
        log('WARN', `🔍 Error verificando interacción: ${e.message}`);
        return false; // En caso de error, asumir que no hubo interacción
    }
}

/**
 * Envía email recordatorio al ejecutivo (12h sin contacto)
 */
async function enviarRecordatorioEjecutivo(sol) {
    if (!CONFIG.MENSAJES_ENABLED) {
        log('WARN', `⛔ MENSAJES_ENABLED=false — Recordatorio SLA NO enviado (#${sol.Codigo})`);
        return;
    }
    const ejecutivo = sol._sla?.ejecutivo;
    if (!ejecutivo?.email) return;

    try {
        // Buscar contacto del ejecutivo en ARIZAR IA
        const ejSearch = await peticionArizarConReintentos('GET', '/contacts/', null, {
            locationId: CONFIG.ARIZAR_LOCATION_ID,
            query: ejecutivo.email,
            limit: 1,
        });
        const ejContacts = ejSearch.datos?.contacts || [];
        if (ejContacts.length === 0) return;

        const ejContactId = ejContacts[0].id;
        const telefono = formatPhone(sol.Telefono);
        const horas = Math.round((Date.now() - sol._sla.ingreso) / 3600000);

        const asunto = `⏱️ Recordatorio: Solicitud #${sol.Codigo} — ${horas}h sin atender — ${sol.Nombre} ${sol.Apellido}`;
        const cuerpoEmail = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:'Segoe UI',Roboto,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0f172a;padding:32px 16px">
<tr><td align="center">
<table width="620" cellpadding="0" cellspacing="0" style="background:#1e293b;border-radius:16px;overflow:hidden;box-shadow:0 25px 50px rgba(0,0,0,.5)">

<tr><td style="background:linear-gradient(135deg,#78350f,#d97706);padding:28px 36px">
  <table width="100%" cellpadding="0" cellspacing="0">
  <tr>
    <td><span style="color:rgba(255,255,255,.7);font-size:14px;font-weight:800;letter-spacing:1px">✦ ARIZAR IA</span></td>
    <td align="right"><span style="background:rgba(0,0,0,.3);color:#fbbf24;padding:5px 14px;border-radius:20px;font-size:11px;font-weight:700">⏱️ ${horas}H SIN ATENDER</span></td>
  </tr>
  </table>
  <h1 style="margin:16px 0 0;color:#fff;font-size:22px;font-weight:800">${ejecutivo.nombre.split(' ')[0]}, la solicitud #${sol.Codigo} sigue pendiente.</h1>
  <p style="margin:8px 0 0;color:rgba(255,255,255,.6);font-size:13px">Cooperativa Multiactiva Lambaré Ltda.</p>
</td></tr>

<tr><td style="padding:28px 36px">
  <p style="margin:0 0 18px;color:#e2e8f0;font-size:15px;line-height:1.7">
    Han pasado <strong style="color:#fbbf24">${horas} horas</strong> desde que se recibió la solicitud de <strong>${sol.Nombre} ${sol.Apellido}</strong> y no se registra contacto con el solicitante.
  </p>
  <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6">
    El sistema envió la confirmación automática por WhatsApp al momento del ingreso. El solicitante está esperando respuesta.
  </p>

  <table width="100%" cellpadding="0" cellspacing="0" style="background:rgba(15,23,42,.5);border:1px solid rgba(148,163,184,.06);border-radius:10px;margin-bottom:24px">
    <tr><td style="padding:14px 20px;color:#64748b;font-size:13px;width:120px">Solicitud</td><td style="padding:14px 20px;color:#a78bfa;font-size:15px;font-weight:800">#${sol.Codigo} — ${sol.TipoServicio || 'N/A'}</td></tr>
    <tr><td style="padding:14px 20px;color:#64748b;font-size:13px">Solicitante</td><td style="padding:14px 20px;color:#f1f5f9;font-weight:600">${sol.Nombre} ${sol.Apellido}</td></tr>
    <tr><td style="padding:14px 20px;color:#64748b;font-size:13px">WhatsApp</td><td style="padding:14px 20px"><a href="https://wa.me/${(telefono || '').replace(/[^0-9]/g, '')}" style="color:#22c55e;text-decoration:none;font-weight:700">📱 ${telefono}</a></td></tr>
  </table>

  <table cellpadding="0" cellspacing="0" style="margin:0 auto"><tr>
    <td style="padding-right:12px"><a href="https://wa.me/${(telefono || '').replace(/[^0-9]/g, '')}" style="display:inline-block;background:linear-gradient(135deg,#22c55e,#16a34a);color:#fff;text-decoration:none;padding:14px 28px;border-radius:10px;font-size:14px;font-weight:700">📱 Escribir ahora</a></td>
    <td><a href="tel:${(telefono || '').replace(/[^0-9+]/g, '')}" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#4f46e5);color:#fff;text-decoration:none;padding:14px 28px;border-radius:10px;font-size:14px;font-weight:700">📞 Llamar</a></td>
  </tr></table>

  <p style="margin:24px 0 0;color:#fca5a5;font-size:12px;text-align:center;line-height:1.6">
    Si no se atiende en las próximas <strong>${SLA_CONFIG.ALERTA_ROJA_HORAS - SLA_CONFIG.ALERTA_AMARILLA_HORAS} horas</strong>, el caso será escalado automáticamente a supervisión.
  </p>
</td></tr>

<tr><td style="padding:20px 36px;text-align:center;border-top:1px solid rgba(148,163,184,.06)">
  <p style="margin:0;color:rgba(255,255,255,.2);font-size:10px">Seguimiento automático · ARIZAR IA · Cooperativa Lambaré</p>
</td></tr>

</table></td></tr></table>
</body></html>`;

        await peticionArizarConReintentos('POST', '/conversations/messages', {
            type: 'Email',
            contactId: ejContactId,
            subject: asunto,
            message: cuerpoEmail,
            html: cuerpoEmail,
            emailTo: ejecutivo.email,
        });

        log('INFO', `⏱️ Email recordatorio enviado a ${ejecutivo.nombre} — Solicitud #${sol.Codigo} (${horas}h)`);
    } catch (e) {
        log('WARN', `⏱️ Error enviando recordatorio: ${e.message}`);
    }
}

/**
 * Monitoreo periódico de SLA — se ejecuta en cada ciclo de polling.
 *
 * INTELIGENTE: antes de alertar, verifica si el ejecutivo ya contactó
 * al solicitante consultando las conversaciones en ARIZAR IA.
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

        // No procesar si aún no llegó al límite amarillo
        if (tiempoTranscurrido <= limiteAmarillo) continue;

        // ─── LIMITADOR ANTI-SPAM DE API ───
        // GoHighLevel tiene un límite diario estricto de 200.000 peticiones.
        // Si no limitamos esto, el polling cada 15 seg lo liquidará en horas.
        // Solo revisamos la interacción 1 vez cada 30 minutos por solicitud.
        const ultimoCheck = sol._sla.ultimoCheckInteraccion || 0;
        if (ahora - ultimoCheck < 1800000) continue; // 30 minutos = 1800000 ms
        sol._sla.ultimoCheckInteraccion = ahora;

        // ─── VERIFICACIÓN INTELIGENTE ───
        // Antes de alertar, consultar si el ejecutivo ya contactó al solicitante
        const yaContacto = await verificarInteraccion(sol._sla.contactId, sol._sla.ejecutivo?.id);

        if (yaContacto && sol._sla.estado !== 'en_revision') {
            // El ejecutivo ya contactó → actualizar SLA sin alertar
            sol._sla.estado = 'en_revision';
            sol._sla.alertaAmarilla = true; // No enviar alerta

            // Mover pipeline si corresponde
            await moverOportunidadEtapa(sol._sla.contactId, 'contacto_inicial');

            log('INFO', `✅ SLA: #${sol.Codigo} — Ejecutivo ${sol._sla.ejecutivo?.nombre || 'N/A'} ya contactó al solicitante. Cambio a "En Revisión".`);
            alertas++;
            continue;
        }

        // Si ya contactó, no enviar alertas
        if (yaContacto) continue;

        // ─── ALERTA ROJA: más de 24h sin contacto real ───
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
                    body: `⚠️ Han pasado más de ${SLA_CONFIG.ALERTA_ROJA_HORAS}h sin contacto real con el solicitante.\n\n` +
                        `Solicitud: #${sol.Codigo} — ${sol.TipoServicio || 'N/A'}\n` +
                        `Solicitante: ${sol.Nombre} ${sol.Apellido}\n` +
                        `Tel: ${formatPhone(sol.Telefono)}\n` +
                        `Lo que pidió: ${sol.Comentarios || 'Sin detalle'}\n\n` +
                        `ACCIÓN INMEDIATA: Contactar al solicitante o escalar a supervisión.`,
                    dueDate: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
                    completed: false,
                    assignedTo: sol._sla.ejecutivo?.id || undefined,
                });

                await peticionArizarConReintentos('POST', `/contacts/${sol._sla.contactId}/notes`, {
                    body: `[${getTimestamp()}] [SLA] ⚠️ ALERTA ROJA: ${SLA_CONFIG.ALERTA_ROJA_HORAS}h sin contacto. Solicitud #${sol.Codigo}. Ejecutivo: ${sol._sla.ejecutivo?.nombre || 'N/A'}. Caso escalado.`,
                });

                // Enviar email recordatorio urgente al ejecutivo
                await enviarRecordatorioEjecutivo(sol);

                log('WARN', `🔴 SLA VENCIDO: #${sol.Codigo} — ${sol.Nombre} — ${SLA_CONFIG.ALERTA_ROJA_HORAS}h sin contacto`);
            } catch (e) {
                log('WARN', `🔴 Error procesando SLA rojo #${sol.Codigo}: ${e.message}`);
            }
        }
        // ─── ALERTA AMARILLA: más de 12h sin contacto real ───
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
                    body: `Han pasado ${SLA_CONFIG.ALERTA_AMARILLA_HORAS}h desde que se recibió la solicitud y no se registra contacto con el solicitante.\n\n` +
                        `Solicitud: #${sol.Codigo} — ${sol.TipoServicio || 'N/A'}\n` +
                        `Solicitante: ${sol.Nombre} ${sol.Apellido}\n` +
                        `Tel: ${formatPhone(sol.Telefono)}\n\n` +
                        `Por favor contactar lo antes posible.`,
                    dueDate: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
                    completed: false,
                    assignedTo: sol._sla.ejecutivo?.id || undefined,
                });

                // Enviar email recordatorio al ejecutivo
                await enviarRecordatorioEjecutivo(sol);

                await moverOportunidadEtapa(sol._sla.contactId, 'en_analisis');

                log('WARN', `🟡 SLA ALERTA: #${sol.Codigo} — ${sol.Nombre} — ${SLA_CONFIG.ALERTA_AMARILLA_HORAS}h sin contacto`);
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

        // 2. Consultar datos enriquecidos del socio (nuevos endpoints Lambaré)
        let infoSocio = null;
        if (sol.NroDoc) {
            infoSocio = await consultarInfoSocio(sol.NroDoc);
        }

        // 3. Preparar nombre correcto
        let firstName, lastName;
        if (infoSocio) {
            // ✅ Datos del nuevo endpoint: "APELLIDOS, NOMBRES" parseado correctamente
            firstName = infoSocio.firstName;
            lastName = infoSocio.lastName;
        } else {
            // ⚠️ Fallback: parsear campos originales (Nombre=1er apellido, Apellido="2do apellido, nombres")
            const parsed = parsearCamposOriginales(sol.Nombre, sol.Apellido);
            firstName = parsed.firstName;
            lastName = parsed.lastName;
        }

        // 4. Preparar datos del contacto con nombres corregidos
        const emailOriginal = sol.Email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sol.Email) ? sol.Email : null;
        const emailEnriquecido = infoSocio?.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(infoSocio.email) ? infoSocio.email : null;
        const emailFinal = emailOriginal || emailEnriquecido;

        const datosContacto = {
            firstName: firstName,
            lastName: lastName,
            phone: telefono,
            source: 'API Cooperativa Lambaré',
            tags: [sol.TipoServicio || 'Otros'],
            customFields: [],
        };
        if (emailFinal) datosContacto.email = emailFinal;

        // Tag de socio activo si la API lo confirma
        if (infoSocio?.esSocio) {
            datosContacto.tags.push('Socio Activo');
        }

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
            log('INFO', `🔄 Contacto actualizado: ${firstName} ${lastName} (${contactId})${ejecutivo ? ' → ' + ejecutivo.nombre : ''}`);
        } else {
            try {
                const nuevo = await crearContactoArizar(datosContacto);
                contactId = nuevo?.id;
                log('INFO', `🆕 Contacto creado: ${firstName} ${lastName} (${contactId})${ejecutivo ? ' → Asignado a: ' + ejecutivo.nombre : ''}`);
            } catch (createErr) {
                // Si falla por duplicado, extraer el contactId del error y actualizar
                const dupMatch = createErr.message.match(/"contactId"\s*:\s*"([^"]+)"/);
                if (dupMatch && dupMatch[1]) {
                    contactId = dupMatch[1];
                    accion = 'actualizado';
                    log('INFO', `🔄 Contacto ya existía (${contactId}), actualizando...`);
                    try {
                        await actualizarContactoArizar(contactId, datosContacto);
                    } catch (updErr) {
                        log('WARN', `🔄 Error actualizando contacto existente: ${updErr.message}`);
                    }
                } else {
                    throw createErr; // Error no es de duplicado, re-lanzar
                }
            }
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
                    name: `#${sol.Codigo} — ${sol.TipoServicio || 'Servicio'} — ${firstName} ${lastName}`,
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

        // Guardar nombre corregido en la solicitud para uso posterior
        sol._nombreCorregido = `${firstName} ${lastName}`;
        sol._esSocio = infoSocio?.esSocio || false;

        const ms = Date.now() - t0;
        log('INFO', `✅ ARIZAR IA: ${firstName} ${lastName}${infoSocio?.esSocio ? ' [SOCIO]' : ''} — ${accion} — ${ejecutivo ? ejecutivo.nombre + ' (' + ejecutivo.sucursal + ')' : 'N/A'} — 📱${msgResult.enviado ? '✅' : '❌'} 📧${emailFinal ? '✅' : '—'} — ${ms}ms`);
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
        DataRequest: { Opcion: '1', FechaString: fecha, NumVal1: CONFIG.API_MAX_RECORDS, StringVal1: CONFIG.API_ENVIRONMENT },
    });
    if (r.status !== 200) throw new Error(`API error ${r.status}`);
    const sol = JSON.parse(r.body);
    if (!Array.isArray(sol)) throw new Error('Respuesta no es array');
    log('INFO', `API OK — ${sol.length} resultado(s) — ${r.ms}ms`);
    return sol;
}

// ============================================
// DETECCIÓN DE CAMBIOS DE ESTADO (API V2)
// ============================================

/**
 * Revisa si alguna solicitud ya procesada cambió de estado
 * en la API de la cooperativa, y actualiza ARIZAR IA en consecuencia.
 * Todo por API V2 directa — sin webhooks.
 */
async function verificarCambiosEstado(solicitudesAPI) {
    if (!CONFIG.ARIZAR_API_KEY) return;

    const { ESTADO_PIPELINE_MAP } = require('../config');
    let cambios = 0;

    for (const solAPI of solicitudesAPI) {
        if (!solAPI.Codigo) continue;

        // Buscar la solicitud en nuestra base local
        const solLocal = estado.solicitudesDB.find(s => s.Codigo == solAPI.Codigo);
        if (!solLocal || !solLocal._sla?.contactId) continue;

        // Detectar campo de estado de la API (puede ser Estado, EstadoSolicitud, o similar)
        const estadoAPI = solAPI.Estado || solAPI.EstadoSolicitud || solAPI.Estatus || null;
        if (!estadoAPI) continue;

        // Comparar con el último estado conocido
        const estadoAnterior = solLocal._estadoAPI || 'PENDIENTE';
        if (estadoAPI === estadoAnterior) continue;

        // ─── CAMBIO DE ESTADO DETECTADO ───
        cambios++;
        const contactId = solLocal._sla.contactId;
        log('INFO', `🔄 Cambio de estado detectado: #${solAPI.Codigo} — ${estadoAnterior} → ${estadoAPI}`);

        // 1. Mover pipeline según el nuevo estado
        const mapeo = ESTADO_PIPELINE_MAP[estadoAPI] || ESTADO_PIPELINE_MAP[estadoAPI.toUpperCase()];
        if (mapeo) {
            try {
                await moverOportunidadEtapa(contactId, mapeo.etapa);
                log('INFO', `📊 Pipeline: #${solAPI.Codigo} → ${mapeo.etapa}`);

                // Si es estado final (ganado/perdido), actualizar la oportunidad
                if (mapeo.status === 'won' || mapeo.status === 'lost') {
                    try {
                        const r = await peticionArizarConReintentos('GET', '/opportunities/search', null, {
                            location_id: CONFIG.ARIZAR_LOCATION_ID,
                            contact_id: contactId,
                        });
                        const opps = r.datos?.opportunities || [];
                        if (opps.length > 0) {
                            const updateData = { status: mapeo.status };
                            const monto = solAPI.MontoAprobado || solAPI.Monto || null;
                            if (monto) updateData.monetaryValue = monto;
                            await peticionArizarConReintentos('PUT', `/opportunities/${opps[0].id}`, updateData);
                            log('INFO', `💰 Oportunidad #${solAPI.Codigo} → ${mapeo.status}`);
                        }
                    } catch (e) {
                        log('WARN', `💰 Error actualizando oportunidad: ${e.message}`);
                    }
                }
            } catch (e) {
                log('WARN', `📊 Error moviendo pipeline: ${e.message}`);
            }
        }

        // 2. Tag del nuevo estado
        try {
            await peticionArizarConReintentos('POST', `/contacts/${contactId}/tags`, {
                tags: [`estado_${estadoAPI.toLowerCase().replace(/\s+/g, '_')}`],
            });
        } catch (e) { /* silenciar */ }

        // 3. Nota de auditoría
        try {
            const obs = solAPI.Observaciones || solAPI.MotivoRechazo || '';
            await peticionArizarConReintentos('POST', `/contacts/${contactId}/notes`, {
                body: `[${getTimestamp()}] [ESTADO] Solicitud #${solAPI.Codigo}: ${estadoAnterior} → ${estadoAPI}${obs ? '. Obs: ' + obs : ''}. Detectado automáticamente por ARIZAR IA.`,
            });
        } catch (e) { /* silenciar */ }

        // 4. Tareas según estado
        if (estadoAPI === 'APROBADO' || estadoAPI === 'Aprobado') {
            try {
                await peticionArizarConReintentos('POST', `/contacts/${contactId}/tasks`, {
                    title: `✅ Coordinar desembolso — Solicitud #${solAPI.Codigo}`,
                    body: `Crédito aprobado${solAPI.MontoAprobado ? ' por Gs. ' + Number(solAPI.MontoAprobado).toLocaleString('es-PY') : ''}.\nCoordenar firma de contrato y desembolso con el socio.`,
                    dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                    completed: false,
                    assignedTo: solLocal._sla?.ejecutivo?.id || undefined,
                });
            } catch (e) { /* silenciar */ }
        }

        if ((estadoAPI === 'DOCUMENTACION_PENDIENTE' || estadoAPI === 'Documentación Pendiente') && solAPI.DocumentosFaltantes) {
            try {
                const docs = Array.isArray(solAPI.DocumentosFaltantes) ? solAPI.DocumentosFaltantes.join(', ') : solAPI.DocumentosFaltantes;
                await peticionArizarConReintentos('POST', `/contacts/${contactId}/tasks`, {
                    title: `📄 Documentos faltantes — Solicitud #${solAPI.Codigo}`,
                    body: `Documentos pendientes: ${docs}`,
                    dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
                    completed: false,
                    assignedTo: solLocal._sla?.ejecutivo?.id || undefined,
                });
            } catch (e) { /* silenciar */ }
        }

        // 5. Actualizar estado local
        solLocal._estadoAPI = estadoAPI;
        if (solLocal._sla) {
            solLocal._sla.estado = estadoAPI.toLowerCase().replace(/\s+/g, '_');
            const finales = ['DESEMBOLSADO', 'RECHAZADO', 'CANCELADO', 'Desembolsado', 'Rechazado', 'Cancelado'];
            if (finales.includes(estadoAPI)) {
                solLocal._sla.estado = 'resuelto';
            }
        }
    }

    if (cambios > 0) {
        log('INFO', `🔄 ${cambios} cambio(s) de estado detectado(s) y procesado(s)`);
        saveSolicitudes();
    }
}

// ============================================
// VERIFICACIÓN DE ESTADOS VÍA NUEVO ENDPOINT
// ============================================

/**
 * Verifica el estado de préstamos usando el nuevo endpoint /requestEstados.
 * Para cada solicitud procesada recientemente que tenga NroDoc y contactId,
 * consulta el estado del préstamo y actualiza ARIZAR IA si cambió.
 * 
 * Se ejecuta en cada ciclo de polling, pero solo verifica las solicitudes
 * de los últimos 30 días que no estén en estado final.
 */
async function verificarEstadosPrestamos() {
    if (!CONFIG.ARIZAR_API_KEY) return;

    const ahora = Date.now();
    const DIAS_VERIFICAR = 30;
    const limiteMs = DIAS_VERIFICAR * 24 * 60 * 60 * 1000;
    let cambios = 0;

    // Filtrar solicitudes que vale la pena verificar
    const solicitudesVerificar = estado.solicitudesDB.filter(sol => {
        if (!sol.NroDoc || !sol._sla?.contactId) return false;
        if (sol._sla?.estado === 'resuelto') return false;
        // Solo las de los últimos 30 días
        const fechaProcesado = sol._sla?.ingreso || Date.parse(sol._processedAt) || 0;
        return (ahora - fechaProcesado) < limiteMs;
    });

    if (solicitudesVerificar.length === 0) return;

    // Ordenar para verificar los que hace más tiempo no se verifican
    solicitudesVerificar.sort((a, b) => (a._ultimoCheckPrestamo || 0) - (b._ultimoCheckPrestamo || 0));

    // Limitar a 5 consultas por ciclo para recorrer progresivamente todo el historial
    const lote = solicitudesVerificar.slice(0, 5);

    for (const sol of lote) {
        try {
            const estadoPrestamo = await consultarEstadoPrestamo(sol.NroDoc);
            if (!estadoPrestamo) continue;

            const estadoAnterior = sol._estadoPrestamo || 'Pendiente';
            if (estadoPrestamo.estado === estadoAnterior) continue;

            // ─── CAMBIO DE ESTADO DETECTADO ───
            cambios++;
            const contactId = sol._sla.contactId;
            const nombreSol = sol._nombreCorregido || `${sol.Nombre} ${sol.Apellido}`;
            log('INFO', `🔄 Estado préstamo: #${sol.Codigo} (${nombreSol}) — ${estadoAnterior} → ${estadoPrestamo.estado}`);

            // 1. Mover pipeline según el nuevo estado
            const mapeo = ESTADO_PRESTAMO_MAP[estadoPrestamo.estado];
            if (mapeo) {
                try {
                    await moverOportunidadEtapa(contactId, mapeo.etapa);
                    log('INFO', `📊 Pipeline: #${sol.Codigo} → ${mapeo.etapa}`);

                    // Si es estado final (ganado/perdido), actualizar oportunidad
                    if (mapeo.status === 'won' || mapeo.status === 'lost') {
                        try {
                            const r = await peticionArizarConReintentos('GET', '/opportunities/search', null, {
                                location_id: CONFIG.ARIZAR_LOCATION_ID,
                                contact_id: contactId,
                            });
                            const opps = r.datos?.opportunities || [];
                            if (opps.length > 0) {
                                await peticionArizarConReintentos('PUT', `/opportunities/${opps[0].id}`, {
                                    status: mapeo.status,
                                });
                                log('INFO', `💰 Oportunidad #${sol.Codigo} → ${mapeo.status}`);
                            }
                        } catch (e) {
                            log('WARN', `💰 Error actualizando oportunidad: ${e.message}`);
                        }
                    }
                } catch (e) {
                    log('WARN', `📊 Error moviendo pipeline: ${e.message}`);
                }
            }

            // 2. Tag del nuevo estado
            try {
                await peticionArizarConReintentos('POST', `/contacts/${contactId}/tags`, {
                    tags: [`prestamo_${estadoPrestamo.estado.toLowerCase()}`],
                });
            } catch (e) { /* silenciar */ }

            // 3. Nota de auditoría
            try {
                await peticionArizarConReintentos('POST', `/contacts/${contactId}/notes`, {
                    body: `[${getTimestamp()}] [ESTADO PRÉSTAMO] #${sol.Codigo}: ${estadoAnterior} → ${estadoPrestamo.estado}. ` +
                        `Tipo: ${estadoPrestamo.tipoProceso || 'N/A'}. Avance: ${estadoPrestamo.avance || 'N/A'}. ` +
                        `Nro Préstamo: ${estadoPrestamo.nroPrestamo || 'N/A'}. Detectado automáticamente por ARIZAR IA.`,
                });
            } catch (e) { /* silenciar */ }

            // 4. Actualizar estado local
            sol._estadoPrestamo = estadoPrestamo.estado;
            if (sol._sla) {
                const finales = ['Confirmado', 'Rechazado', 'Anulado', 'Suspendido'];
                if (finales.includes(estadoPrestamo.estado)) {
                    sol._sla.estado = 'resuelto';
                } else {
                    sol._sla.estado = estadoPrestamo.estado.toLowerCase();
                }
            }

            sol._ultimoCheckPrestamo = Date.now(); // ─── ACTUALIZA TIEMPO DE REVISIÓN ───
            // Pausa entre consultas para no saturar
            await new Promise(r => setTimeout(r, 500));

        } catch (e) {
            log('WARN', `🔄 Error verificando estado préstamo NroDoc ${sol.NroDoc}: ${e.message}`);
        }
    }

    if (cambios > 0) {
        log('INFO', `🔄 ${cambios} cambio(s) de estado de préstamo detectado(s)`);
        saveSolicitudes();
    }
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

        // Verificar cambios de estado en solicitudes existentes (endpoint original)
        await verificarCambiosEstado(solicitudes);

        // Verificar estados de préstamos (nuevo endpoint /requestEstados)
        await verificarEstadosPrestamos();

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

module.exports = {
    registrarSLAIngreso,
    verificarSLA,
    sendToArizarIA,
    fetchSolicitudes,
    verificarEstadosPrestamos,
    pollCycle,
};

