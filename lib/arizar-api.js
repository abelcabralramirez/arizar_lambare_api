// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Funciones de API GHL (ARIZAR IA)                   ║
// ║  Contactos, Oportunidades, Pipeline, Ejecutivos, WhatsApp, etc. ║
// ╚══════════════════════════════════════════════════════════════════╝

const { CONFIG, SUCURSALES, estado } = require('../config');
const { log, getTimestamp, formatPhone, obtenerTemplateConfig } = require('./utilidades');
const { peticionArizar, peticionArizarConReintentos } = require('./http');

// ============================================
// CONTACTOS
// ============================================

/**
 * Busca un contacto en ARIZAR IA por texto (teléfono, email, nombre)
 */
async function buscarContactoArizar(consulta) {
    try {
        const r = await peticionArizarConReintentos('GET', '/contacts/', null, {
            locationId: CONFIG.ARIZAR_LOCATION_ID,
            query: consulta,
            limit: 1,
        });
        const contactos = r.datos.contacts || [];
        return contactos.length > 0 ? contactos[0] : null;
    } catch (error) {
        log('WARN', `Error buscando contacto "${consulta}": ${error.message}`);
        return null;
    }
}

/**
 * Crea un contacto nuevo en ARIZAR IA
 */
async function crearContactoArizar(datosContacto) {
    const r = await peticionArizarConReintentos('POST', '/contacts/', {
        locationId: CONFIG.ARIZAR_LOCATION_ID,
        ...datosContacto,
    });
    estado.stats.totalContactosCreados++;
    return r.datos.contact || r.datos;
}

/**
 * Actualiza un contacto existente en ARIZAR IA
 */
async function actualizarContactoArizar(contactId, datos) {
    const r = await peticionArizarConReintentos('PUT', `/contacts/${contactId}`, datos);
    estado.stats.totalContactosActualizados++;
    return r.datos.contact || r.datos;
}

// ============================================
// OPORTUNIDADES Y PIPELINE
// ============================================

/**
 * Crea una oportunidad en el pipeline de ARIZAR IA
 */
async function crearOportunidadArizar(datosOportunidad) {
    const r = await peticionArizarConReintentos('POST', '/opportunities/', {
        locationId: CONFIG.ARIZAR_LOCATION_ID,
        ...datosOportunidad,
    });
    return r.datos;
}

/**
 * Detecta el pipeline "Gestión de Solicitudes" y mapea las 7 etapas reales
 */
async function detectarPipeline() {
    if (!CONFIG.ARIZAR_API_KEY) return;

    if (CONFIG.ARIZAR_PIPELINE_ID) {
        estado.pipelineDetectado = { id: CONFIG.ARIZAR_PIPELINE_ID };
        log('INFO', `📊 Pipeline configurado manualmente: ${CONFIG.ARIZAR_PIPELINE_ID}`);
        return;
    }

    try {
        const r = await peticionArizarConReintentos('GET', '/opportunities/pipelines', null, {
            locationId: CONFIG.ARIZAR_LOCATION_ID,
        });

        const pipelines = r.datos?.pipelines || [];

        let pipeline = pipelines.find(p =>
            (p.name || '').toLowerCase().includes('solicitud') ||
            (p.name || '').toLowerCase().includes('gestion')
        );

        if (!pipeline && pipelines.length > 0) {
            pipeline = pipelines[0];
        }

        if (pipeline) {
            estado.pipelineDetectado = pipeline;
            CONFIG.ARIZAR_PIPELINE_ID = pipeline.id;

            const stages = pipeline.stages || [];
            const ep = {};
            stages.forEach(s => {
                const nombre = (s.name || '').toLowerCase();
                if (nombre.includes('nueva')) ep.nueva_solicitud = s.id;
                if (nombre.includes('contacto')) ep.contacto_inicial = s.id;
                if (nombre.includes('documentación') || nombre.includes('documentacion') || nombre.includes('pendiente'))
                    ep.documentacion_pendiente = s.id;
                if (nombre.includes('análisis') || nombre.includes('analisis'))
                    ep.en_analisis = s.id;
                if (nombre.includes('aprobado')) ep.aprobado = s.id;
                if (nombre.includes('desembolsado')) ep.desembolsado = s.id;
                if (nombre.includes('rechazado')) ep.rechazado = s.id;
            });

            // Fallback por posición
            if (!ep.nueva_solicitud && stages.length >= 1) ep.nueva_solicitud = stages[0].id;
            if (!ep.contacto_inicial && stages.length >= 2) ep.contacto_inicial = stages[1].id;
            if (!ep.documentacion_pendiente && stages.length >= 3) ep.documentacion_pendiente = stages[2].id;
            if (!ep.en_analisis && stages.length >= 4) ep.en_analisis = stages[3].id;
            if (!ep.aprobado && stages.length >= 5) ep.aprobado = stages[4].id;
            if (!ep.desembolsado && stages.length >= 6) ep.desembolsado = stages[5].id;
            if (!ep.rechazado && stages.length >= 7) ep.rechazado = stages[6].id;

            estado.etapasPipeline = ep;

            log('INFO', `📊 Pipeline detectado: "${pipeline.name}" (${pipeline.id})`);
            log('INFO', `   Etapas: ${stages.map(s => s.name).join(' → ')}`);
        } else {
            log('INFO', `📊 No se encontró pipeline — oportunidades se crearán sin pipeline`);
        }
    } catch (e) {
        log('WARN', `📊 Error detectando pipeline: ${e.message}`);
    }
}

/**
 * Mueve la oportunidad a una etapa del pipeline según el estado SLA
 */
async function moverOportunidadEtapa(contactId, etapaSLA) {
    if (!estado.pipelineDetectado) return;

    const stageId = estado.etapasPipeline[etapaSLA];
    if (!stageId) return;

    try {
        const r = await peticionArizarConReintentos('GET', '/opportunities/search', null, {
            location_id: CONFIG.ARIZAR_LOCATION_ID,
            contact_id: contactId,
            pipeline_id: CONFIG.ARIZAR_PIPELINE_ID,
        });

        const oportunidades = r.datos?.opportunities || [];
        if (oportunidades.length > 0) {
            const oppId = oportunidades[0].id;
            await peticionArizarConReintentos('PUT', `/opportunities/${oppId}`, {
                pipelineStageId: stageId,
            });
            log('INFO', `📊 Oportunidad movida a etapa: ${etapaSLA} (${oppId})`);
        }
    } catch (e) {
        log('WARN', `📊 Error moviendo oportunidad: ${e.message}`);
    }
}

// ============================================
// EJECUTIVOS DE CUENTAS
// ============================================

/**
 * Carga la lista de ejecutivos de cuentas desde ARIZAR IA
 */
async function cargarEjecutivos() {
    if (!CONFIG.ARIZAR_API_KEY) return;
    try {
        const r = await peticionArizarConReintentos('GET', '/users/', null, {
            locationId: CONFIG.ARIZAR_LOCATION_ID,
        });
        const usuarios = r.datos.users || [];

        const emailsAutorizados = (process.env.EJECUTIVOS_EMAILS || '')
            .split(',')
            .map(e => e.trim().toLowerCase())
            .filter(e => e.length > 0);

        if (emailsAutorizados.length > 0) {
            estado.ejecutivos = usuarios
                .filter(u => u.id && u.email && emailsAutorizados.includes(u.email.toLowerCase()))
                .map(u => ({
                    id: u.id,
                    nombre: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
                    email: u.email || '',
                    sucursal: SUCURSALES[u.email.toLowerCase()] || 'Sin asignar',
                }));
        } else {
            estado.ejecutivos = usuarios.filter(u => u.id).map(u => ({
                id: u.id,
                nombre: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
                email: u.email || '',
                sucursal: SUCURSALES[(u.email || '').toLowerCase()] || 'Sin asignar',
            }));
        }

        estado.stats.ejecutivosCount = estado.ejecutivos.length;
        log('INFO', `👥 ${estado.ejecutivos.length} ejecutivo(s) de cuentas autorizados:`);
        estado.ejecutivos.forEach((e, i) => log('INFO', `   ${i + 1}. ${e.nombre} — ${e.sucursal} (${e.email})`));
    } catch (error) {
        log('WARN', `⚠️ No se pudieron cargar ejecutivos: ${error.message}`);
        estado.ejecutivos = [];
    }
}

/**
 * Obtiene el siguiente ejecutivo por round-robin
 */
function obtenerSiguienteEjecutivo() {
    if (estado.ejecutivos.length === 0) return null;
    const ejecutivo = estado.ejecutivos[estado.ejecutivoIndex % estado.ejecutivos.length];
    estado.ejecutivoIndex++;
    return ejecutivo;
}

// ============================================
// WHATSAPP Y MENSAJERÍA
// ============================================

/**
 * Genera el mensaje de WhatsApp estandarizado
 */
function generarMensajeWhatsApp(sol) {
    const nombre = sol.Nombre || '';
    const codigo = sol.Codigo || 'N/A';

    return `Hola ${nombre}, buenas tardes.\n\nLe escribimos de la Cooperativa Multiactiva Lambaré Ltda.\n\nHemos recibido su solicitud. Su número de referencia es #${codigo}.\n\nNuestro equipo está evaluando su caso y un asesor se comunicará con usted a la brevedad para indicarle los pasos a seguir.\n\nSi tiene alguna consulta, puede respondernos por este medio.\n\nCooperativa Multiactiva Lambaré Ltda.`;
}

/**
 * Envía un WhatsApp template al contacto vía API V2 de ARIZAR IA
 * Template: confirmacion_solicitud_cooperativa
 */
async function enviarWhatsAppTemplate(contactId, sol) {
    try {
        const templateName = 'confirmacion_solicitud_cooperativa';
        const nombre = sol.Nombre || 'Socio/a';
        const tipoServicio = sol.TipoServicio || 'Solicitud';
        const codigo = String(sol.Codigo || '');

        const mensaje = `Confirmación de Solicitud\nHola ${nombre} Hemos recibido tu solicitud: "${tipoServicio}" y te agradecemos por elegir nuestra cooperativa. Tu número de referencia es #${codigo} Si tenés alguna consulta o necesitás más información, no dudes en escribirnos. Estamos aquí para ayudarte. ¡Si tienes alguna consulta adicional, escribenos por aquí!\nCooperativa Multiactiva Lambare Ltda.`;

        const r = await peticionArizarConReintentos('POST', '/conversations/messages', {
            type: 'WhatsApp',
            contactId: contactId,
            message: mensaje,
            templateName: templateName,
        });

        estado.stats.totalMensajesEnviados++;
        log('INFO', `📱 WhatsApp template enviado a ${sol.Nombre} ${sol.Apellido} (#${sol.Codigo}) — Template: ${templateName}`);
        return { enviado: true, messageId: r.datos?.messageId || r.datos?.id, ms: r.ms };
    } catch (error) {
        estado.stats.totalMensajesFallidos++;
        log('ERROR', `📱❌ WhatsApp falló para ${sol.Nombre} ${sol.Apellido} (#${sol.Codigo}): ${error.message}`);
        return { enviado: false, error: error.message };
    }
}

/**
 * Envía un email de confirmación al solicitante
 */
async function enviarEmailConfirmacion(contactId, sol) {
    if (!sol.Email) return;

    const codigo = sol.Codigo || 'N/A';
    const nombre = sol.Nombre || '';

    const asunto = `Cooperativa Lambaré — Solicitud #${codigo} recibida`;
    const cuerpo = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
    <div style="background:#8B1A1F;padding:20px;text-align:center;border-radius:8px 8px 0 0">
      <h2 style="color:#fff;margin:0">Cooperativa Multiactiva Lambaré Ltda.</h2>
    </div>
    <div style="background:#fff;padding:30px;border:1px solid #eee">
      <p>Hola <strong>${nombre}</strong>,</p>
      <p>Hemos recibido su solicitud. Su número de referencia es:</p>
      <div style="background:#f5f5f5;padding:15px;text-align:center;border-radius:6px;margin:20px 0">
        <span style="font-size:28px;font-weight:bold;color:#8B1A1F">#${codigo}</span>
      </div>
      <p>Nuestro equipo está evaluando su caso y un asesor se comunicará con usted a la brevedad para indicarle los pasos a seguir.</p>
      <p>Si tiene alguna consulta, puede responder a este correo o comunicarse con nosotros.</p>
      <hr style="border:none;border-top:1px solid #eee;margin:25px 0">
      <p style="color:#888;font-size:12px;text-align:center">
        Cooperativa Multiactiva Lambaré Ltda.<br>
        Este es un mensaje automático generado por nuestro sistema.
      </p>
    </div>
  </div>`;

    try {
        await peticionArizarConReintentos('POST', '/conversations/messages', {
            type: 'Email',
            contactId: contactId,
            subject: asunto,
            message: cuerpo,
            html: cuerpo,
        });
        log('INFO', `📧 Email enviado a ${sol.Email} (#${sol.Codigo})`);
    } catch (e) {
        log('WARN', `📧 Error enviando email: ${e.message}`);
    }
}

// ============================================
// TAGS, NOTAS, TAREAS Y NOTIFICACIONES
// ============================================

/**
 * Asigna tags relevantes al contacto según TipoServicio
 */
async function asignarTagsSolicitud(contactId, sol) {
    const config = obtenerTemplateConfig(sol.TipoServicio);
    const tags = ['Cooperativa Lambaré', 'sla_contacto_inicial', config.tag];

    try {
        await peticionArizarConReintentos('POST', `/contacts/${contactId}/tags`, { tags });
        log('INFO', `🏷️ Tags asignados a ${sol.Nombre}: ${tags.join(', ')}`);
    } catch (e) {
        log('WARN', `🏷️ Error asignando tags: ${e.message}`);
    }
}

/**
 * Agrega una nota de auditoría al contacto en ARIZAR IA
 */
async function agregarNotaContacto(contactId, sol, accion) {
    const ts = getTimestamp();
    const config = obtenerTemplateConfig(sol.TipoServicio);
    const nota = `[${ts}] [SISTEMA] Solicitud recibida desde API Cooperativa.\nTipo: ${sol.TipoServicio || 'N/A'}\nCódigo: #${sol.Codigo}\nFecha: ${sol.FechaSolicitud || 'N/A'}\nAcción: Contacto ${accion}\nTemplate WhatsApp: ${config.template}\nMensaje de bienvenida enviado automáticamente.`;

    try {
        await peticionArizarConReintentos('POST', `/contacts/${contactId}/notes`, {
            body: nota,
        });
        log('INFO', `📝 Nota agregada al contacto ${contactId}`);
    } catch (e) {
        log('WARN', `📝 Error agregando nota: ${e.message}`);
    }
}

/**
 * Crea una tarea asignada al ejecutivo para revisar la solicitud (vence en 24h)
 */
async function crearTareaSolicitud(contactId, sol, ejecutivo) {
    const vencimiento = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const monto = sol.Monto || sol.MontoSolicitado || '';

    const tarea = {
        title: `Revisar Solicitud #${sol.Codigo} - ${sol.TipoServicio || 'Servicio'}`,
        body: `📥 NUEVA SOLICITUD RECIBIDA\n` +
            `══════════════════════════════\n\n` +
            `👤 DATOS DEL SOLICITANTE:\n` +
            `   Nombre: ${sol.Nombre} ${sol.Apellido}\n` +
            `   Cédula: ${sol.NroDoc || 'N/A'}\n` +
            `   Teléfono: ${formatPhone(sol.Telefono)}\n` +
            `   Email: ${sol.Email || 'N/A'}\n\n` +
            `📋 DETALLE DE LA SOLICITUD:\n` +
            `   Tipo: ${sol.TipoServicio || 'N/A'}\n` +
            `   Código: #${sol.Codigo}\n` +
            (monto ? `   Monto solicitado: ${monto}\n` : '') +
            `   Fecha: ${sol.FechaSolicitud || 'N/A'}\n\n` +
            `💬 LO QUE PIDIÓ EL SOLICITANTE:\n` +
            `   ${sol.Comentarios || 'No especificó detalles adicionales'}\n\n` +
            `══════════════════════════════\n` +
            `⚠️ ACCIONES REQUERIDAS:\n` +
            `   1. Verificar si es socio activo de la cooperativa\n` +
            `   2. Consultar estado en Informconf\n` +
            `   3. Evaluar la solicitud según políticas internas\n` +
            `   4. Comunicarse con el solicitante con la resolución\n\n` +
            `📱 Se envió WhatsApp automático confirmando recepción (Ref #${sol.Codigo})`,
        dueDate: vencimiento,
        completed: false,
    };

    if (ejecutivo) {
        tarea.assignedTo = ejecutivo.id;
    }

    try {
        await peticionArizarConReintentos('POST', `/contacts/${contactId}/tasks`, tarea);
        log('INFO', `✅ Tarea creada: Revisar #${sol.Codigo}${ejecutivo ? ' → ' + ejecutivo.nombre : ''} (vence en 24h)`);
    } catch (e) {
        log('WARN', `📋 Error creando tarea: ${e.message}`);
    }
}

/**
 * Envía una notificación interna (como nota del contacto)
 */
async function enviarNotificacionInterna(contactId, sol, ejecutivo) {
    const monto = sol.Monto || sol.MontoSolicitado || '';

    const mensaje =
        `🔔 [SISTEMA] Nueva solicitud asignada\n\n` +
        `📋 SOLICITUD #${sol.Codigo}\n` +
        `   Tipo: ${sol.TipoServicio || 'N/A'}\n` +
        (monto ? `   Monto: ${monto}\n` : '') +
        `   Fecha: ${sol.FechaSolicitud || 'N/A'}\n\n` +
        `👤 SOLICITANTE:\n` +
        `   ${sol.Nombre} ${sol.Apellido}\n` +
        `   CI: ${sol.NroDoc || 'N/A'}\n` +
        `   Tel: ${formatPhone(sol.Telefono)}\n` +
        `   Email: ${sol.Email || 'N/A'}\n\n` +
        `💬 LO QUE PIDIÓ:\n` +
        `   ${sol.Comentarios || 'No especificó detalles'}\n\n` +
        `👤 Asignado a: ${ejecutivo ? ejecutivo.nombre + ' (' + ejecutivo.sucursal + ')' : 'Sin asignar'}\n\n` +
        `⚠️ Verificar: socio activo + Informconf antes de proceder.`;

    try {
        await peticionArizarConReintentos('POST', `/contacts/${contactId}/notes`, {
            body: mensaje,
        });
        log('INFO', `🔔 Notificación interna enviada para #${sol.Codigo}`);
    } catch (e) {
        log('WARN', `🔔 Error enviando notificación interna: ${e.message}`);
    }
}

// ============================================
// AUTOMATIZACIONES AVANZADAS
// ============================================

/**
 * Marca la conversación del contacto como no leída
 */
async function marcarConversacionNoLeida(contactId) {
    try {
        const r = await peticionArizarConReintentos('GET', '/conversations/search', null, {
            contactId: contactId,
            locationId: CONFIG.ARIZAR_LOCATION_ID,
        });
        const conversaciones = r.datos?.conversations || [];
        if (conversaciones.length > 0) {
            const convId = conversaciones[0].id;
            await peticionArizarConReintentos('PUT', `/conversations/${convId}`, {
                unreadCount: 1,
            });
            log('INFO', `💬 Conversación marcada como no leída (${convId})`);
        }
    } catch (e) {
        log('WARN', `💬 Error marcando conversación: ${e.message}`);
    }
}

/**
 * Dispara un workflow de ARIZAR IA mediante tag trigger
 */
async function dispararWorkflow(contactId, sol) {
    try {
        await peticionArizarConReintentos('POST', `/contacts/${contactId}/tags`, {
            tags: ['workflow_nueva_solicitud'],
        });
        log('INFO', `⚡ Workflow trigger activado para #${sol.Codigo}`);
    } catch (e) {
        log('WARN', `⚡ Error disparando workflow: ${e.message}`);
    }
}

/**
 * Asigna prioridad al contacto basado en el tipo de servicio
 */
function calcularPrioridad(tipoServicio) {
    const tipo = (tipoServicio || '').toLowerCase();
    if (tipo.includes('préstamo') || tipo.includes('prestamo') || tipo.includes('crédito') || tipo.includes('credito')) return 'alta';
    if (tipo.includes('tarjeta') || tipo.includes('ahorro') || tipo.includes('inversión')) return 'media';
    return 'normal';
}

/**
 * Agrega tags de prioridad y clasificación al contacto
 */
async function clasificarSolicitud(contactId, sol) {
    const prioridad = calcularPrioridad(sol.TipoServicio);
    const tags = [`prioridad_${prioridad}`];

    if (sol.EsSocio === true || sol.EsSocio === 'S') {
        tags.push('es_socio');
    } else if (sol.EsSocio === false || sol.EsSocio === 'N') {
        tags.push('no_socio');
    }

    if (sol.Sucursal) {
        tags.push(`sucursal_${sol.Sucursal.toLowerCase().replace(/\s+/g, '_')}`);
    }

    try {
        await peticionArizarConReintentos('POST', `/contacts/${contactId}/tags`, { tags });
        log('INFO', `🏷️ Clasificación: ${tags.join(', ')} (#${sol.Codigo})`);
    } catch (e) {
        log('WARN', `🏷️ Error clasificando: ${e.message}`);
    }
}

/**
 * Verificar conexión ARIZAR IA al iniciar
 */
async function verificarConexionArizar() {
    if (!CONFIG.ARIZAR_API_KEY) {
        log('WARN', '⚠️ ARIZAR IA API no configurada — las solicitudes se procesarán sin enviar a ARIZAR IA');
        return;
    }
    try {
        const r = await peticionArizar('GET', '/locations/' + CONFIG.ARIZAR_LOCATION_ID);
        const nombre = r.datos.location?.name || r.datos.name || 'Sub-cuenta OK';
        estado.stats.arizarConectado = true;
        log('INFO', `✅ ARIZAR IA conectado: ${nombre}`);
        log('INFO', `📍 Location ID: ${CONFIG.ARIZAR_LOCATION_ID}`);
    } catch (error) {
        log('ERROR', `❌ Error conectando a ARIZAR IA: ${error.message}`);
        log('WARN', 'Las solicitudes se procesarán pero NO se enviarán a ARIZAR IA');
    }
}

module.exports = {
    buscarContactoArizar,
    crearContactoArizar,
    actualizarContactoArizar,
    crearOportunidadArizar,
    detectarPipeline,
    moverOportunidadEtapa,
    cargarEjecutivos,
    obtenerSiguienteEjecutivo,
    generarMensajeWhatsApp,
    enviarWhatsAppTemplate,
    enviarEmailConfirmacion,
    asignarTagsSolicitud,
    agregarNotaContacto,
    crearTareaSolicitud,
    enviarNotificacionInterna,
    marcarConversacionNoLeida,
    dispararWorkflow,
    calcularPrioridad,
    clasificarSolicitud,
    verificarConexionArizar,
};
