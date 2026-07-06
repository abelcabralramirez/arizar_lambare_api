// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Funciones de API                                   ║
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
 * Envía confirmación de WhatsApp al solicitante via Workflow.
 *
 * En vez de enviar el template directo por API (que falla por la ventana
 * de 24h de Meta), agrega el tag `enviar_confirmacion_whatsapp` al contacto.
 * Esto dispara el workflow de ARIZAR IA que envía el template HSM
 * `confirmacion_solicitud_cooperativa` correctamente.
 *
 * Requisito: los campos custom (codigo_solicitud, detalle_solicitud)
 * deben estar guardados en el contacto ANTES de llamar esta función.
 */
async function enviarWhatsAppTemplate(contactId, sol) {
    if (!CONFIG.MENSAJES_ENABLED) {
        log('WARN', `⛔ MENSAJES_ENABLED=false — WhatsApp NO enviado a ${sol.Nombre} ${sol.Apellido} (#${sol.Codigo})`);
        return { enviado: false, bloqueado: true };
    }
    try {
        const TAG_WHATSAPP = 'enviar_confirmacion_whatsapp';

        // Agregar el tag que dispara el workflow de WhatsApp
        await peticionArizarConReintentos('POST', `/contacts/${contactId}/tags`, {
            tags: [TAG_WHATSAPP],
        });

        estado.stats.totalMensajesEnviados++;
        log('INFO', `📱 WhatsApp: Tag '${TAG_WHATSAPP}' agregado → Workflow enviará template a ${sol.Nombre} ${sol.Apellido} (#${sol.Codigo})`);
        return { enviado: true, via: 'workflow', ms: 0 };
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
    if (!CONFIG.MENSAJES_ENABLED) {
        log('WARN', `⛔ MENSAJES_ENABLED=false — Email de confirmación NO enviado (#${sol.Codigo})`);
        return;
    }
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
 * Envía notificaciones internas al ejecutivo asignado.
 *
 * Usa 3 canales de ARIZAR IA para máxima visibilidad:
 *
 *   1. InternalComment con @mention → 🔔 Campana de ARIZAR IA (notificación push/in-app)
 *   2. Email interno al ejecutivo  → 📧 Notificación por correo
 *   3. Nota de auditoría            → 📝 Registro permanente en el contacto
 */
async function enviarNotificacionInterna(contactId, sol, ejecutivo) {
    if (!CONFIG.MENSAJES_ENABLED) {
        log('WARN', `⛔ MENSAJES_ENABLED=false — Notificación interna NO enviada (#${sol.Codigo})`);
        return;
    }
    const monto = sol.Monto || sol.MontoSolicitado || '';
    const telefono = formatPhone(sol.Telefono);
    let notificacionesEnviadas = 0;

    const mensajeBase =
        `🔔 NUEVA SOLICITUD ASIGNADA\n` +
        `═══════════════════════\n\n` +
        `📋 Solicitud #${sol.Codigo}\n` +
        `   Tipo: ${sol.TipoServicio || 'N/A'}\n` +
        (monto ? `   Monto: ${monto}\n` : '') +
        `   Fecha: ${sol.FechaSolicitud || 'N/A'}\n\n` +
        `👤 Solicitante:\n` +
        `   ${sol.Nombre} ${sol.Apellido}\n` +
        `   CI: ${sol.NroDoc || 'N/A'}\n` +
        `   Tel: ${telefono}\n` +
        `   Email: ${sol.Email || 'N/A'}\n\n` +
        `💬 Lo que pidió:\n` +
        `   ${sol.Comentarios || 'No especificó detalles'}\n\n` +
        `👤 Asignado a: ${ejecutivo ? ejecutivo.nombre + ' (' + ejecutivo.sucursal + ')' : 'Sin asignar'}\n\n` +
        `⚠️ Acciones: verificar socio activo + Informconf antes de proceder.`;

    // ─────────────────────────────────────────
    // 1. INTERNAL COMMENT con @mention
    //    → Esto activa la 🔔 campana de ARIZAR IA
    //    → El ejecutivo ve la alerta in-app
    // ─────────────────────────────────────────
    try {
        // Primero buscar/crear la conversación del contacto
        const convR = await peticionArizarConReintentos('GET', '/conversations/search', null, {
            contactId: contactId,
            locationId: CONFIG.ARIZAR_LOCATION_ID,
        });
        const conversaciones = convR.datos?.conversations || [];

        if (conversaciones.length > 0) {
            const convId = conversaciones[0].id;

            // Construir el @mention del ejecutivo (formato ARIZAR IA: @nombre<userId>ID</userId>)
            const mention = ejecutivo
                ? `@${ejecutivo.nombre}<userId>${ejecutivo.id}</userId>`
                : '';

            const mentionIds = ejecutivo ? [ejecutivo.id] : [];

            // Enviar InternalComment con @mention — ACTIVA la 🔔 campana
            await peticionArizarConReintentos('POST', '/conversations/messages', {
                type: 'InternalComment',
                conversationId: convId,
                message: `${mention} 🔔 NUEVA SOLICITUD #${sol.Codigo}\n\n` +
                    `📋 ${sol.TipoServicio || 'Solicitud'}\n` +
                    `👤 ${sol.Nombre} ${sol.Apellido}\n` +
                    `📱 ${telefono}\n` +
                    (monto ? `💰 ${monto}\n` : '') +
                    `💬 ${sol.Comentarios || 'Sin detalle'}\n\n` +
                    `⚡ Verificar y contactar al solicitante.`,
                mentions: mentionIds,
            });

            notificacionesEnviadas++;
            log('INFO', `🔔 InternalComment con @mention enviado → Campana activada para ${ejecutivo?.nombre || 'N/A'} (#${sol.Codigo})`);
        } else {
            log('WARN', `🔔 No se encontró conversación para contacto ${contactId} — se omite InternalComment`);
        }
    } catch (e) {
        log('WARN', `🔔 Error enviando InternalComment: ${e.message}`);
    }

    // ─────────────────────────────────────────
    // 2. EMAIL INTERNO AL EJECUTIVO
    //    → Email real con los datos de la solicitud
    // ─────────────────────────────────────────
    if (ejecutivo?.email) {
        try {
            // Buscar contacto del ejecutivo en ARIZAR IA para enviarle el email
            let ejContactId = null;
            try {
                const ejSearch = await peticionArizarConReintentos('GET', '/contacts/', null, {
                    locationId: CONFIG.ARIZAR_LOCATION_ID,
                    query: ejecutivo.email,
                    limit: 1,
                });
                const ejContacts = ejSearch.datos?.contacts || [];
                if (ejContacts.length > 0) {
                    ejContactId = ejContacts[0].id;
                }
            } catch (searchErr) {
                log('WARN', `🔔 No se encontró contacto del ejecutivo ${ejecutivo.email}`);
            }

            if (ejContactId) {
                // Enviar email PREMIUM al ejecutivo vía ARIZAR IA
                const prioridad = calcularPrioridad(sol.TipoServicio);
                const prioridadLabel = prioridad === 'alta' ? '🔴 ALTA' : prioridad === 'media' ? '� MEDIA' : '🟢 NORMAL';
                const prioridadColor = prioridad === 'alta' ? '#DC2626' : prioridad === 'media' ? '#D97706' : '#059669';
                const ahora = getTimestamp();

                const asuntoEmail = `🔔 ${ejecutivo.nombre.split(' ')[0]}, tenés una nueva solicitud — #${sol.Codigo} de ${sol.Nombre} ${sol.Apellido}`;

                // Generar resumen ejecutivo según el tipo de servicio
                const tipoLower = (sol.TipoServicio || '').toLowerCase();
                let narrativaIntro = '';
                let narrativaContexto = '';
                if (tipoLower.includes('préstamo') || tipoLower.includes('prestamo') || tipoLower.includes('crédito') || tipoLower.includes('credito')) {
                    narrativaIntro = `<strong>${sol.Nombre} ${sol.Apellido}</strong> solicitó un <strong>${sol.TipoServicio}</strong>${monto ? ` por <strong style="color:#34d399">${monto}</strong>` : ''}. Ya recibió la confirmación automática por WhatsApp con su referencia <strong style="color:#a78bfa">#${sol.Codigo}</strong>. El solicitante está esperando tu contacto.`;
                    narrativaContexto = `Producto financiero de alto valor. Requiere verificación de Informconf y evaluación crediticia antes de proceder.`;
                } else if (tipoLower.includes('ahorro') || tipoLower.includes('inversión') || tipoLower.includes('inversion') || tipoLower.includes('plazo fijo')) {
                    narrativaIntro = `<strong>${sol.Nombre} ${sol.Apellido}</strong> solicitó información sobre <strong>${sol.TipoServicio}</strong>${monto ? ` por un monto de <strong style="color:#34d399">${monto}</strong>` : ''}. Ya se le confirmó la recepción por WhatsApp (Ref. <strong style="color:#a78bfa">#${sol.Codigo}</strong>).`;
                    narrativaContexto = `Solicitud de producto de captación. Verificar condiciones vigentes y disponibilidad antes de contactar.`;
                } else if (tipoLower.includes('tarjeta')) {
                    narrativaIntro = `<strong>${sol.Nombre} ${sol.Apellido}</strong> solicitó una <strong>${sol.TipoServicio}</strong>. Confirmación enviada automáticamente con referencia <strong style="color:#a78bfa">#${sol.Codigo}</strong>.`;
                    narrativaContexto = `Verificar elegibilidad del socio, límite disponible y documentación requerida.`;
                } else {
                    narrativaIntro = `<strong>${sol.Nombre} ${sol.Apellido}</strong> presentó una solicitud de <strong>${sol.TipoServicio || 'servicio'}</strong>${monto ? ` por <strong style="color:#34d399">${monto}</strong>` : ''}. ARIZAR IA procesó la solicitud y envió la confirmación automática al solicitante (Ref. <strong style="color:#a78bfa">#${sol.Codigo}</strong>).`;
                    narrativaContexto = `Revisar los datos del solicitante y comunicarse para gestionar los próximos pasos.`;
                }

                const cuerpoEmail = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:'Segoe UI',Roboto,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0f172a;padding:32px 16px">
<tr><td align="center">
<table width="620" cellpadding="0" cellspacing="0" style="background:#1e293b;border-radius:16px;overflow:hidden;box-shadow:0 25px 50px rgba(0,0,0,.5)">

<!-- HEADER -->
<tr><td style="background:linear-gradient(135deg,#1e1b4b 0%,#312e81 40%,#4338ca 100%);padding:0">
  <table width="100%" cellpadding="0" cellspacing="0">
  <tr><td style="padding:32px 36px 8px">
    <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td><span style="color:#a78bfa;font-size:16px;font-weight:800;letter-spacing:1px">✦ ARIZAR IA</span></td>
      <td align="right"><span style="background:${prioridadColor};color:#fff;padding:5px 16px;border-radius:20px;font-size:11px;font-weight:700;letter-spacing:.5px">${prioridadLabel}</span></td>
    </tr>
    </table>
  </td></tr>
  <tr><td style="padding:18px 36px 8px">
    <h1 style="margin:0;color:#fff;font-size:24px;font-weight:800;letter-spacing:-.5px;line-height:1.3">Hola ${ejecutivo.nombre.split(' ')[0]}, <br>tenés una solicitud nueva.</h1>
  </td></tr>
  <tr><td style="padding:0 36px 28px">
    <p style="margin:0;color:rgba(255,255,255,.5);font-size:12px;letter-spacing:.3px">${ahora} · Cooperativa Multiactiva Lambaré · ${ejecutivo.sucursal}</p>
  </td></tr>
  </table>
</td></tr>

<!-- REFERENCIA GRANDE -->
<tr><td style="padding:28px 36px 0">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,rgba(99,102,241,.12),rgba(139,92,246,.08));border:1px solid rgba(99,102,241,.18);border-radius:12px">
  <tr>
    <td style="padding:22px 28px;text-align:center">
      <p style="margin:0 0 2px;color:rgba(255,255,255,.4);font-size:10px;text-transform:uppercase;letter-spacing:2px;font-weight:600">Referencia</p>
      <p style="margin:0;color:#a78bfa;font-size:36px;font-weight:900;letter-spacing:-1px">#${sol.Codigo}</p>
    </td>
    <td style="padding:22px 28px;text-align:center;border-left:1px solid rgba(99,102,241,.12)">
      <p style="margin:0 0 2px;color:rgba(255,255,255,.4);font-size:10px;text-transform:uppercase;letter-spacing:2px;font-weight:600">Servicio</p>
      <p style="margin:0;color:#e2e8f0;font-size:16px;font-weight:700">${sol.TipoServicio || 'Solicitud'}</p>
    </td>
    ${monto ? `<td style="padding:22px 28px;text-align:center;border-left:1px solid rgba(99,102,241,.12)">
      <p style="margin:0 0 2px;color:rgba(255,255,255,.4);font-size:10px;text-transform:uppercase;letter-spacing:2px;font-weight:600">Monto</p>
      <p style="margin:0;color:#34d399;font-size:18px;font-weight:800">${monto}</p>
    </td>` : ''}
  </tr>
  </table>
</td></tr>

<!-- NARRATIVA — QUÉ PASÓ -->
<tr><td style="padding:28px 36px 0">
  <p style="margin:0 0 16px;color:#e2e8f0;font-size:15px;line-height:1.8">
    ${narrativaIntro}
  </p>
  <p style="margin:0;color:#94a3b8;font-size:14px;line-height:1.7;font-style:italic;border-left:3px solid #6366f1;padding-left:16px">
    ${narrativaContexto}
  </p>
</td></tr>

<!-- QUIÉN ES -->
<tr><td style="padding:28px 36px 0">
  <p style="margin:0 0 16px;color:#a78bfa;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px">👤 Sobre el solicitante</p>
  <table width="100%" cellpadding="0" cellspacing="0" style="background:rgba(15,23,42,.5);border:1px solid rgba(148,163,184,.06);border-radius:12px;overflow:hidden">
    <tr style="border-bottom:1px solid rgba(148,163,184,.04)">
      <td style="padding:14px 20px;color:#64748b;font-weight:500;font-size:13px;width:130px">Nombre</td>
      <td style="padding:14px 20px;color:#f1f5f9;font-weight:700;font-size:15px">${sol.Nombre} ${sol.Apellido}</td>
    </tr>
    <tr style="border-bottom:1px solid rgba(148,163,184,.04)">
      <td style="padding:14px 20px;color:#64748b;font-weight:500;font-size:13px">Cédula</td>
      <td style="padding:14px 20px;color:#f1f5f9;font-family:'Courier New',monospace;font-size:15px;letter-spacing:1px">${sol.NroDoc || 'No proporcionada'}</td>
    </tr>
    <tr style="border-bottom:1px solid rgba(148,163,184,.04)">
      <td style="padding:14px 20px;color:#64748b;font-weight:500;font-size:13px">WhatsApp</td>
      <td style="padding:14px 20px"><a href="https://wa.me/${(telefono || '').replace(/[^0-9]/g, '')}" style="color:#22c55e;text-decoration:none;font-weight:700;font-size:15px">📱 ${telefono}</a></td>
    </tr>
    <tr>
      <td style="padding:14px 20px;color:#64748b;font-weight:500;font-size:13px">Email</td>
      <td style="padding:14px 20px;color:#f1f5f9;font-size:14px">${sol.Email || 'No proporcionado'}</td>
    </tr>
  </table>
</td></tr>

<!-- EN SUS PROPIAS PALABRAS -->
${sol.Comentarios ? `<tr><td style="padding:24px 36px 0">
  <p style="margin:0 0 12px;color:#fbbf24;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px">💬 En sus propias palabras</p>
  <table width="100%" cellpadding="0" cellspacing="0" style="background:rgba(245,158,11,.03);border:1px solid rgba(245,158,11,.1);border-radius:12px">
  <tr><td style="padding:18px 22px">
    <p style="margin:0;color:#fef3c7;font-size:15px;line-height:1.7;font-style:italic">"${sol.Comentarios}"</p>
  </td></tr>
  </table>
</td></tr>` : ''}

<!-- QUÉ TENÉS QUE HACER -->
<tr><td style="padding:28px 36px 0">
  <p style="margin:0 0 14px;color:#34d399;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px">⚡ Tus próximos pasos</p>
  <table width="100%" cellpadding="0" cellspacing="0" style="background:rgba(16,185,129,.03);border:1px solid rgba(16,185,129,.1);border-radius:12px">
  <tr><td style="padding:18px 22px">
    <p style="margin:0 0 14px;color:#d1fae5;font-size:14px;line-height:1.7">
      Antes de contactar a <strong>${sol.Nombre}</strong>, completá estas verificaciones:
    </p>
    <table cellpadding="0" cellspacing="0" style="font-size:14px;color:#d1fae5;width:100%">
      <tr><td style="padding:6px 0;vertical-align:top;width:28px"><span style="display:inline-block;width:22px;height:22px;background:rgba(34,197,94,.15);border:1px solid rgba(34,197,94,.3);border-radius:4px;text-align:center;line-height:22px;font-size:11px;color:#34d399;font-weight:700">1</span></td><td style="padding:6px 12px">Verificá que sea <strong>socio activo</strong> de la cooperativa</td></tr>
      <tr><td style="padding:6px 0;vertical-align:top"><span style="display:inline-block;width:22px;height:22px;background:rgba(34,197,94,.15);border:1px solid rgba(34,197,94,.3);border-radius:4px;text-align:center;line-height:22px;font-size:11px;color:#34d399;font-weight:700">2</span></td><td style="padding:6px 12px">Consultá su estado en <strong>Informconf</strong></td></tr>
      <tr><td style="padding:6px 0;vertical-align:top"><span style="display:inline-block;width:22px;height:22px;background:rgba(34,197,94,.15);border:1px solid rgba(34,197,94,.3);border-radius:4px;text-align:center;line-height:22px;font-size:11px;color:#34d399;font-weight:700">3</span></td><td style="padding:6px 12px">Evaluá la solicitud según <strong>políticas internas</strong></td></tr>
      <tr><td style="padding:6px 0;vertical-align:top"><span style="display:inline-block;width:22px;height:22px;background:rgba(34,197,94,.15);border:1px solid rgba(34,197,94,.3);border-radius:4px;text-align:center;line-height:22px;font-size:11px;color:#34d399;font-weight:700">4</span></td><td style="padding:6px 12px">Contactá a <strong>${sol.Nombre}</strong> con la resolución o próximos pasos</td></tr>
    </table>
  </td></tr>
  </table>
</td></tr>

<!-- BOTÓN DE ACCIÓN -->
<tr><td style="padding:28px 36px 0" align="center">
  <table cellpadding="0" cellspacing="0"><tr>
    <td style="padding-right:12px"><a href="https://wa.me/${(telefono || '').replace(/[^0-9]/g, '')}" style="display:inline-block;background:linear-gradient(135deg,#22c55e,#16a34a);color:#fff;text-decoration:none;padding:14px 28px;border-radius:10px;font-size:14px;font-weight:700;box-shadow:0 4px 15px rgba(34,197,94,.25)">📱 Escribir por WhatsApp</a></td>
    <td><a href="tel:${(telefono || '').replace(/[^0-9+]/g, '')}" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#4f46e5);color:#fff;text-decoration:none;padding:14px 28px;border-radius:10px;font-size:14px;font-weight:700;box-shadow:0 4px 15px rgba(99,102,241,.25)">� Llamar ahora</a></td>
  </tr></table>
</td></tr>

<!-- SLA -->
<tr><td style="padding:24px 36px 0">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:rgba(239,68,68,.03);border:1px solid rgba(239,68,68,.08);border-radius:10px">
  <tr><td style="padding:16px 20px">
    <p style="margin:0;color:#fca5a5;font-size:13px;line-height:1.7">
      <strong>⏱️ Seguimiento automático:</strong> ARIZAR IA monitorea esta solicitud. Si no se registra interacción con el solicitante, recibirás un recordatorio a las <strong>3 horas</strong> y una alerta urgente a las <strong>12 horas</strong>. Tu tiempo de respuesta queda registrado en el sistema.
    </p>
  </td></tr>
  </table>
</td></tr>

<!-- FOOTER -->
<tr><td style="padding:28px 36px;text-align:center">
  <table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid rgba(148,163,184,.06);padding-top:20px">
  <tr><td style="padding-top:20px">
    <p style="margin:0 0 4px;color:rgba(255,255,255,.25);font-size:11px">Procesado automáticamente por <strong style="color:rgba(255,255,255,.4)">ARIZAR IA</strong></p>
    <p style="margin:0;color:rgba(255,255,255,.15);font-size:10px;letter-spacing:.5px">Cooperativa Multiactiva Lambaré Ltda. · © 2026 AVANZATEC LLC</p>
  </td></tr>
  </table>
</td></tr>

</table>
</td></tr>
</table>
</body></html>`;

                await peticionArizarConReintentos('POST', '/conversations/messages', {
                    type: 'Email',
                    contactId: ejContactId,
                    subject: asuntoEmail,
                    message: cuerpoEmail,
                    html: cuerpoEmail,
                    emailTo: ejecutivo.email,
                });
                notificacionesEnviadas++;
                log('INFO', `📧 Email premium enviado al ejecutivo ${ejecutivo.nombre} (${ejecutivo.email}) — Solicitud #${sol.Codigo}`);
            } else {
                log('WARN', `📧 No se pudo enviar email al ejecutivo — contacto no encontrado en ARIZAR IA`);
            }
        } catch (e) {
            log('WARN', `📧 Error enviando email al ejecutivo: ${e.message}`);
        }
    }

    // ─────────────────────────────────────────
    // 3. NOTA DE AUDITORÍA en el contacto
    //    → Registro permanente
    // ─────────────────────────────────────────
    try {
        await peticionArizarConReintentos('POST', `/contacts/${contactId}/notes`, {
            body: mensajeBase,
        });
        notificacionesEnviadas++;
        log('INFO', `📝 Nota de auditoría agregada para #${sol.Codigo}`);
    } catch (e) {
        log('WARN', `📝 Error agregando nota de auditoría: ${e.message}`);
    }

    // Conteo total
    if (notificacionesEnviadas > 0) {
        log('INFO', `🔔 Notificación interna: ${notificacionesEnviadas}/3 canal(es) exitoso(s) para #${sol.Codigo}`);
    } else {
        log('WARN', `🔔 No se pudo enviar ninguna notificación para #${sol.Codigo}`);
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
