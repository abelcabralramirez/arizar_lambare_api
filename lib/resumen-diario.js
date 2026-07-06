/**
 * RESUMEN DIARIO — ARIZAR IA
 * 
 * Reporte diario unificado, premium, enviado a las 22:00 hora Paraguay.
 * Un solo email por destinatario con toda la información.
 */

const { CONFIG, estado } = require('../config');
const { log, getTimestamp } = require('./utilidades');
const { peticionArizarConReintentos } = require('./http');

// ============================================
// DESTINATARIOS DEL RESUMEN DIARIO
// ============================================
const DESTINATARIOS_RESUMEN = [
    { nombre: 'Nestor Torrasca', titulo: 'Lic. Nestor Torrasca', email: 'torrasca.nestor@gmail.com' },
    { nombre: 'Eduardo Irepa', titulo: 'Lic. Eduardo Irepa', email: 'eirepapenayo@gmail.com' },
    { nombre: 'Abel Cabral', titulo: 'Ing. Abel Cabral', email: 'abelcabral@gmail.com' },
    { nombre: 'Eduardo Valenzuela', titulo: 'Lic. Eduardo Valenzuela', email: 'd4r.asesoramientos@gmail.com' },
    { nombre: 'Carlos Fernandez', titulo: 'Lic. Carlos Fernandez', email: 'fcarlitos21@gmail.com' },
    { nombre: 'Nicolas Noguera', titulo: 'Lic. Nicolas Noguera', email: 'nicolas.noguera@gmail.com' },
    { nombre: 'Aldo Rojas', titulo: 'Lic. Aldo Rojas', email: 'davidrojjas@gmail.com' },
];

// ============================================
// OBTENER ESTADÍSTICAS DE CONVERSACIONES
// ============================================

async function obtenerEstadisticasConversaciones() {
    try {
        const ahora = Date.now();
        const hace24h = ahora - 24 * 60 * 60 * 1000;

        // Cargar usuarios para mapear IDs a nombres
        let usersMap = {};
        try {
            const ru = await peticionArizarConReintentos('GET', '/users/', null, { locationId: CONFIG.ARIZAR_LOCATION_ID });
            (ru.datos?.users || []).forEach(u => { usersMap[u.id] = `${u.firstName || ''} ${u.lastName || ''}`.trim(); });
        } catch (e) { }

        // Paginar TODAS las conversaciones hasta salir de las 24h
        let allConvs = [];
        let startAfterDate = null;
        let totalConversaciones = 0;

        for (let page = 0; page < 100; page++) {
            const params = {
                locationId: CONFIG.ARIZAR_LOCATION_ID,
                limit: 100,
                sortBy: 'last_message_date',
                sortOrder: 'desc',
            };
            if (startAfterDate) params.startAfterDate = startAfterDate;

            const r = await peticionArizarConReintentos('GET', '/conversations/search', null, params);
            const convs = r.datos?.conversations || [];
            if (page === 0) totalConversaciones = r.datos?.total || 0;
            if (convs.length === 0) break;

            allConvs = allConvs.concat(convs);

            // Verificar si la última conversación ya salió de las 24h
            const lastConv = convs[convs.length - 1];
            const lastTs = typeof lastConv.lastMessageDate === 'string' ? parseInt(lastConv.lastMessageDate) : (lastConv.lastMessageDate || 0);
            startAfterDate = lastTs;

            if (lastTs < hace24h) break;
        }

        log('INFO', `📊 Conversaciones cargadas: ${allConvs.length} de ${totalConversaciones} total`);

        let hoy = 0, noLeidos = 0, atendidasIA = 0, atendidasHumano = 0;
        const porCanal = {}, porUsuario = {};

        allConvs.forEach(c => {
            const ts = typeof c.lastMessageDate === 'string' ? parseInt(c.lastMessageDate) : (c.lastMessageDate || 0);
            if (ts > hace24h) {
                hoy++;
                noLeidos += c.unreadCount || 0;

                // Normalizar canal
                let tipo = (c.type || c.lastMessageType || 'OTHER').replace('TYPE_', '').replace('CUSTOM_', '');
                // PHONE en GHL = WhatsApp/Teléfono
                if (tipo === 'PHONE') tipo = 'WHATSAPP / TELÉFONO';

                porCanal[tipo] = (porCanal[tipo] || 0) + 1;

                const assigned = c.assignedTo || c.userId || '';
                if (!assigned) { atendidasIA++; }
                else {
                    atendidasHumano++;
                    const nom = usersMap[assigned] || assigned;
                    porUsuario[nom] = (porUsuario[nom] || 0) + 1;
                }
            }
        });

        // Asegurar que Facebook e Instagram siempre aparezcan en el reporte
        if (!porCanal['FACEBOOK']) porCanal['FACEBOOK'] = 0;
        if (!porCanal['INSTAGRAM']) porCanal['INSTAGRAM'] = 0;

        return { totalConversaciones, conversacionesHoy: hoy, noLeidos, porCanal, atendidasIA, atendidasHumano, porUsuario };
    } catch (e) {
        log('WARN', `📊 Error obteniendo conversaciones: ${e.message}`);
        return null;
    }
}

// ============================================
// GENERAR DATOS DEL RESUMEN
// ============================================

function generarDatosResumen() {
    const ahora = new Date();
    const hoyStr = ahora.toISOString().slice(0, 10);

    const solicitudesHoy = estado.solicitudesDB.filter(s => (s._processedAt || s.FechaSolicitud || '').includes(hoyStr));

    const porTipo = {};
    solicitudesHoy.forEach(s => { const t = s.TipoServicio || 'Otros'; porTipo[t] = (porTipo[t] || 0) + 1; });

    const porEjecutivo = {};
    solicitudesHoy.forEach(s => {
        const ej = s._sla?.ejecutivo?.nombre || 'Sin asignar';
        if (!porEjecutivo[ej]) porEjecutivo[ej] = { total: 0, contactados: 0, pendientes: 0, slaVencido: 0 };
        porEjecutivo[ej].total++;
        const est = s._sla?.estado || '';
        if (est === 'en_revision' || est === 'resuelto') porEjecutivo[ej].contactados++;
        else if (est === 'alerta_roja' || est === 'escalado') porEjecutivo[ej].slaVencido++;
        else porEjecutivo[ej].pendientes++;
    });

    const slaVencidos = estado.solicitudesDB.filter(s => {
        const e = s._sla?.estado || '';
        return e === 'alerta_roja' || e === 'escalado' || e === 'alerta_amarilla';
    });

    const ejecutivosSlaVencido = {};
    slaVencidos.forEach(s => {
        const ej = s._sla?.ejecutivo?.nombre || 'Sin asignar';
        if (!ejecutivosSlaVencido[ej]) ejecutivosSlaVencido[ej] = [];
        ejecutivosSlaVencido[ej].push({
            codigo: s.Codigo,
            nombre: `${s.Nombre || ''} ${s.Apellido || ''}`.trim(),
            estado: s._sla?.estado,
            horas: s._sla?.ingreso ? Math.round((Date.now() - new Date(s._sla.ingreso).getTime()) / 3600000) : 0,
        });
    });

    return {
        fecha: hoyStr,
        fechaFormateada: ahora.toLocaleDateString('es-PY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        totalHoy: solicitudesHoy.length,
        porTipo, porEjecutivo,
        slaVencidos: slaVencidos.length,
        ejecutivosSlaVencido,
        totalGeneral: estado.solicitudesDB.length,
        conversaciones: null,
    };
}

// ============================================
// GENERAR EMAIL HTML UNIFICADO PREMIUM
// ============================================

function generarHTMLResumen(datos, destinatario) {
    const saludo = destinatario?.titulo || 'Director/a';
    const conv = datos.conversaciones;

    // ── Narrativas inteligentes ──
    const tipoTop = Object.entries(datos.porTipo).sort((a, b) => b[1] - a[1])[0];
    const mejorEj = Object.entries(datos.porEjecutivo).filter(([_, s]) => s.contactados > 0).sort((a, b) => b[1].contactados - a[1].contactados)[0];
    const ejConSLA = Object.keys(datos.ejecutivosSlaVencido);

    let intro = '';
    if (datos.totalHoy === 0 && (!conv || conv.conversacionesHoy === 0)) {
        intro = 'No se registró actividad significativa durante la jornada. El sistema permaneció activo monitoreando en tiempo real todos los canales de comunicación.';
    } else {
        intro = `Durante la jornada se procesaron <strong>${datos.totalHoy} solicitud(es)</strong> de servicios financieros`;
        if (conv && conv.conversacionesHoy > 0) {
            intro += ` y se gestionaron <strong>${conv.conversacionesHoy} conversaciones</strong> de atención al socio a través de los distintos canales de comunicación`;
        }
        intro += '. Cada solicitud fue capturada automáticamente, clasificada, asignada a un ejecutivo y notificada al solicitante por WhatsApp en fracciones de segundo.';
        if (conv && conv.atendidasIA > 0) {
            const pctIA = Math.round((conv.atendidasIA / conv.conversacionesHoy) * 100);
            intro += ` <strong>La inteligencia artificial atendió el ${pctIA}% de las consultas</strong> de forma autónoma.`;
        }
    }

    // ── Construir secciones ──
    const iconosCanal = { 'WHATSAPP / TELÉFONO': '📱 WhatsApp / Teléfono', WHATSAPP: '📱 WhatsApp', EMAIL: '📧 Email', SMS: '💬 SMS', FACEBOOK: '👤 Facebook Messenger', INSTAGRAM: '📸 Instagram DM', PHONE: '📞 Teléfono', NO_SHOW: '🚫 Sin respuesta' };

    // KPIs row 1: Solicitudes
    const kpi1 = kpiCard(datos.totalHoy, 'SOLICITUDES', '#8B1A1F', '#A52228');
    const kpi2 = kpiCard(datos.slaVencidos, 'SLA VENCIDOS', datos.slaVencidos > 0 ? '#DC2626' : '#10B981', datos.slaVencidos > 0 ? '#B91C1C' : '#059669');
    const kpi3 = kpiCard(datos.totalGeneral, 'TOTAL ACUMULADO', '#3B82F6', '#2563EB');

    // KPIs row 2: Conversaciones
    let kpiConv = '';
    if (conv) {
        kpiConv = `<table style="width:100%;border-collapse:collapse;margin-bottom:25px"><tr>
            ${kpiCard(conv.conversacionesHoy, 'CONSULTAS', '#7C3AED', '#6D28D9')}
            <td style="width:3%"></td>
            ${kpiCard(conv.atendidasIA, '🤖 RESPONDIÓ IA', '#0891B2', '#0E7490')}
            <td style="width:3%"></td>
            ${kpiCard(conv.atendidasHumano, '👤 HUMANOS', '#059669', '#047857')}
            <td style="width:3%"></td>
            ${kpiCard(conv.noLeidos, '💬 SIN LEER', conv.noLeidos > 0 ? '#DC2626' : '#10B981', conv.noLeidos > 0 ? '#B91C1C' : '#059669')}
        </tr></table>`;
    }

    // Tabla tipos
    const filasTipo = Object.entries(datos.porTipo).sort((a, b) => b[1] - a[1]).map(([tipo, cant]) => {
        const pct = datos.totalHoy > 0 ? Math.round((cant / datos.totalHoy) * 100) : 0;
        return `<tr>
            <td style="padding:10px 15px;border-bottom:1px solid #f0f0f0">${tipo}</td>
            <td style="padding:10px 15px;border-bottom:1px solid #f0f0f0;text-align:center;font-weight:bold;color:#8B1A1F">${cant}</td>
            <td style="padding:10px 15px;border-bottom:1px solid #f0f0f0"><div style="background:#FEE2E2;border-radius:4px;height:8px"><div style="background:linear-gradient(90deg,#8B1A1F,#DC2626);border-radius:4px;height:8px;width:${Math.max(pct, 8)}%"></div></div></td>
            <td style="padding:10px 15px;border-bottom:1px solid #f0f0f0;text-align:center;color:#6B7280;font-size:12px">${pct}%</td>
        </tr>`;
    }).join('');

    // Tabla ejecutivos
    const filasEj = Object.entries(datos.porEjecutivo).sort((a, b) => b[1].total - a[1].total).map(([nom, s]) => {
        const ef = s.total > 0 ? Math.round((s.contactados / s.total) * 100) : 0;
        const colEf = ef >= 80 ? '#10B981' : ef >= 50 ? '#F59E0B' : '#DC2626';
        return `<tr>
            <td style="padding:9px 12px;border-bottom:1px solid #f0f0f0">${nom}</td>
            <td style="padding:9px 12px;border-bottom:1px solid #f0f0f0;text-align:center;font-weight:bold">${s.total}</td>
            <td style="padding:9px 12px;border-bottom:1px solid #f0f0f0;text-align:center;color:#10B981;font-weight:bold">${s.contactados}</td>
            <td style="padding:9px 12px;border-bottom:1px solid #f0f0f0;text-align:center;color:#F59E0B">${s.pendientes}</td>
            <td style="padding:9px 12px;border-bottom:1px solid #f0f0f0;text-align:center;color:${s.slaVencido > 0 ? '#DC2626' : '#10B981'};font-weight:bold">${s.slaVencido > 0 ? '🔴 ' : '🟢 '}${s.slaVencido}</td>
            <td style="padding:9px 12px;border-bottom:1px solid #f0f0f0;text-align:center"><span style="background:${colEf};color:#fff;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:bold">${ef}%</span></td>
        </tr>`;
    }).join('');

    // SLA vencidos
    let seccionSLA = '';
    if (ejConSLA.length > 0) {
        let filas = '';
        for (const [ej, sols] of Object.entries(datos.ejecutivosSlaVencido)) {
            sols.forEach(s => {
                const etiq = s.estado === 'alerta_roja' ? '🔴 URGENTE' : s.estado === 'escalado' ? '🚨 ESCALADO' : '🟡 ALERTA';
                const col = s.estado === 'alerta_roja' || s.estado === 'escalado' ? '#DC2626' : '#F59E0B';
                filas += `<tr>
                    <td style="padding:8px 12px;border-bottom:1px solid #FEE2E2;font-weight:bold">${ej}</td>
                    <td style="padding:8px 12px;border-bottom:1px solid #FEE2E2;color:#555">#${s.codigo} — ${s.nombre}</td>
                    <td style="padding:8px 12px;border-bottom:1px solid #FEE2E2;text-align:center"><span style="background:${col};color:#fff;padding:2px 8px;border-radius:10px;font-size:10px;font-weight:bold">${etiq}</span></td>
                    <td style="padding:8px 12px;border-bottom:1px solid #FEE2E2;text-align:center;color:#DC2626;font-weight:bold">${s.horas}h</td>
                </tr>`;
            });
        }
        seccionSLA = `<div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;padding:15px;margin-top:10px">
            <table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>
                <th style="padding:8px 12px;text-align:left;color:#991B1B;border-bottom:2px solid #FCA5A5;font-size:10px;text-transform:uppercase">Ejecutivo</th>
                <th style="padding:8px 12px;text-align:left;color:#991B1B;border-bottom:2px solid #FCA5A5;font-size:10px;text-transform:uppercase">Solicitud</th>
                <th style="padding:8px 12px;text-align:center;color:#991B1B;border-bottom:2px solid #FCA5A5;font-size:10px;text-transform:uppercase">Nivel</th>
                <th style="padding:8px 12px;text-align:center;color:#991B1B;border-bottom:2px solid #FCA5A5;font-size:10px;text-transform:uppercase">Demora</th>
            </tr></thead><tbody>${filas}</tbody></table>
        </div>`;
    } else {
        seccionSLA = `<div style="background:#ECFDF5;padding:18px;border-radius:8px;text-align:center;margin-top:10px">
            <span style="font-size:20px">✅</span>
            <p style="color:#065F46;font-weight:bold;margin:8px 0 0;font-size:13px">Todos los ejecutivos dentro de los tiempos de SLA</p>
        </div>`;
    }

    // Sección canales
    let seccionCanales = '';
    if (conv && Object.keys(conv.porCanal).length > 0) {
        const filasCanal = Object.entries(conv.porCanal).sort((a, b) => b[1] - a[1]).map(([canal, cant]) => {
            const pct = conv.conversacionesHoy > 0 ? Math.round((cant / conv.conversacionesHoy) * 100) : 0;
            const label = iconosCanal[canal] || `💬 ${canal}`;
            return `<tr>
                <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0">${label}</td>
                <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:center;font-weight:bold;color:#7C3AED">${cant}</td>
                <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:center;color:#6B7280;font-size:12px">${pct}%</td>
            </tr>`;
        }).join('');

        const filasAgente = Object.entries(conv.porUsuario || {}).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([nom, cant]) =>
            `<tr><td style="padding:7px 12px;border-bottom:1px solid #f0f0f0">${nom}</td><td style="padding:7px 12px;border-bottom:1px solid #f0f0f0;text-align:center;font-weight:bold">${cant}</td></tr>`
        ).join('');

        seccionCanales = `
            <table style="width:48%;border-collapse:collapse;font-size:12px;display:inline-table;vertical-align:top"><thead><tr style="background:#F5F3FF">
                <th style="padding:8px 12px;text-align:left;color:#6D28D9;border-bottom:2px solid #DDD6FE;font-size:10px;text-transform:uppercase">Canal</th>
                <th style="padding:8px 12px;text-align:center;color:#6D28D9;border-bottom:2px solid #DDD6FE;font-size:10px;text-transform:uppercase">Cant.</th>
                <th style="padding:8px 12px;text-align:center;color:#6D28D9;border-bottom:2px solid #DDD6FE;font-size:10px;text-transform:uppercase">%</th>
            </tr></thead><tbody>${filasCanal}</tbody></table>
            <table style="width:48%;border-collapse:collapse;font-size:12px;display:inline-table;vertical-align:top;margin-left:4%"><thead><tr style="background:#F0FDF4">
                <th style="padding:8px 12px;text-align:left;color:#166534;border-bottom:2px solid #BBF7D0;font-size:10px;text-transform:uppercase">Agente Humano</th>
                <th style="padding:8px 12px;text-align:center;color:#166534;border-bottom:2px solid #BBF7D0;font-size:10px;text-transform:uppercase">Atendidas</th>
            </tr></thead><tbody>${filasAgente || '<tr><td colspan="2" style="padding:10px;text-align:center;color:#9CA3AF;font-size:12px">Solo IA</td></tr>'}</tbody></table>`;
    }

    // Narrativa SLA
    let narrSLA = '';
    if (datos.slaVencidos > 0) {
        narrSLA = `Se detectaron <strong style="color:#DC2626">${datos.slaVencidos} caso(s)</strong> con SLA vencido en ${ejConSLA.length} ejecutivo(s). Se enviaron alertas automáticas.`;
    } else {
        narrSLA = 'Todos los ejecutivos contactaron a sus solicitantes dentro de los plazos establecidos.';
    }

    // Narrativa ejecutivos
    let narrEj = `<strong>${Object.keys(datos.porEjecutivo).length}</strong> ejecutivo(s) con asignaciones.`;
    if (mejorEj) narrEj += ` Destaca <strong>${mejorEj[0]}</strong> con ${mejorEj[1].contactados} contactado(s).`;

    // ── HTML UNIFICADO ──
    return `<!DOCTYPE html><html><head><style>
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
        @keyframes slideRight { from { width: 0; } to { width: 100%; } }
        .fade { animation: fadeIn 0.6s ease-out; }
        .pulse { animation: pulse 2s infinite; }
    </style></head><body style="margin:0;padding:20px;background:#f0f2f5;font-family:'Segoe UI',Arial,sans-serif">
    <div class="fade" style="max-width:700px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08)">

        <!-- ▌HEADER ▌-->
        <div style="background:linear-gradient(135deg,#8B1A1F 0%,#5B0F14 50%,#1F2937 100%);padding:35px 30px;text-align:center">
            <div style="font-size:36px;margin-bottom:10px">🧠</div>
            <h1 style="color:#fff;margin:0;font-size:24px;font-weight:700;letter-spacing:0.5px">Reporte Diario de Gestión</h1>
            <div style="width:60px;height:3px;background:linear-gradient(90deg,#F59E0B,#EF4444);margin:12px auto;border-radius:2px"></div>
            <p style="color:rgba(255,255,255,0.85);margin:0;font-size:14px">Cooperativa Multiactiva Lambaré Ltda.</p>
            <p style="color:rgba(255,255,255,0.5);margin:6px 0 0;font-size:12px;text-transform:capitalize">${datos.fechaFormateada}</p>
        </div>

        <!-- ▌CONTENIDO ▌-->
        <div style="padding:30px">

            <!-- Saludo -->
            <p style="font-size:15px;color:#1F2937;margin:0 0 20px">Estimado/a <strong>${saludo}</strong>, buenas noches.</p>

            <!-- Análisis IA -->
            <div style="background:linear-gradient(135deg,#F0F9FF,#E0F2FE);padding:20px;border-radius:10px;border-left:4px solid #0284C7;margin-bottom:28px">
                <p style="margin:0 0 6px;font-size:12px;color:#0369A1;font-weight:bold;text-transform:uppercase;letter-spacing:1px">🧠 Análisis Automático de la Jornada</p>
                <p style="margin:0;font-size:14px;color:#1E3A5F;line-height:1.7">${intro}</p>
            </div>

            <!-- ═══ SECCIÓN 1: SOLICITUDES ═══ -->
            <div style="background:#F9FAFB;border-radius:12px;padding:22px;margin-bottom:22px;border:1px solid #E5E7EB">
                <h2 style="font-size:15px;color:#1F2937;margin:0 0 15px;font-weight:700">📋 Solicitudes de Servicios Financieros</h2>
                <table style="width:100%;border-collapse:collapse;margin-bottom:18px"><tr>
                    ${kpi1}<td style="width:3%"></td>${kpi2}<td style="width:3%"></td>${kpi3}
                </tr></table>

                ${filasTipo ? `<p style="color:#6B7280;font-size:12px;margin:0 0 10px;line-height:1.5">${tipoTop ? `El servicio más demandado fue <strong>"${tipoTop[0]}"</strong> con ${tipoTop[1]} solicitud(es) (${datos.totalHoy > 0 ? Math.round((tipoTop[1] / datos.totalHoy) * 100) : 0}% del total).` : ''}</p>
                <table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="background:#F3F4F6">
                    <th style="padding:9px 12px;text-align:left;color:#6B7280;border-bottom:2px solid #E5E7EB;font-size:10px;text-transform:uppercase">Tipo de Servicio</th>
                    <th style="padding:9px 12px;text-align:center;color:#6B7280;border-bottom:2px solid #E5E7EB;font-size:10px;text-transform:uppercase">Cant.</th>
                    <th style="padding:9px 12px;text-align:left;color:#6B7280;border-bottom:2px solid #E5E7EB;font-size:10px;text-transform:uppercase">Proporción</th>
                    <th style="padding:9px 12px;text-align:center;color:#6B7280;border-bottom:2px solid #E5E7EB;font-size:10px;text-transform:uppercase">%</th>
                </tr></thead><tbody>${filasTipo}</tbody></table>` : '<p style="color:#9CA3AF;text-align:center;font-size:13px;margin:10px 0">Sin solicitudes registradas hoy</p>'}
            </div>

            <!-- ═══ SECCIÓN 2: EJECUTIVOS ═══ -->
            <div style="background:#F9FAFB;border-radius:12px;padding:22px;margin-bottom:22px;border:1px solid #E5E7EB">
                <h2 style="font-size:15px;color:#1F2937;margin:0 0 8px;font-weight:700">👥 Rendimiento de Ejecutivos</h2>
                <p style="color:#6B7280;font-size:12px;margin:0 0 12px;line-height:1.5">${narrEj}</p>

                ${filasEj ? `<table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="background:#F3F4F6">
                    <th style="padding:9px 10px;text-align:left;color:#6B7280;border-bottom:2px solid #E5E7EB;font-size:10px;text-transform:uppercase">Ejecutivo</th>
                    <th style="padding:9px 8px;text-align:center;color:#6B7280;border-bottom:2px solid #E5E7EB;font-size:10px;text-transform:uppercase">Asignadas</th>
                    <th style="padding:9px 8px;text-align:center;color:#6B7280;border-bottom:2px solid #E5E7EB;font-size:10px;text-transform:uppercase">Contactados</th>
                    <th style="padding:9px 8px;text-align:center;color:#6B7280;border-bottom:2px solid #E5E7EB;font-size:10px;text-transform:uppercase">Pendientes</th>
                    <th style="padding:9px 8px;text-align:center;color:#6B7280;border-bottom:2px solid #E5E7EB;font-size:10px;text-transform:uppercase">SLA</th>
                    <th style="padding:9px 8px;text-align:center;color:#6B7280;border-bottom:2px solid #E5E7EB;font-size:10px;text-transform:uppercase">Eficiencia</th>
                </tr></thead><tbody>${filasEj}</tbody></table>` : '<p style="color:#9CA3AF;text-align:center;font-size:13px;margin:10px 0">Sin actividad</p>'}
            </div>

            <!-- ═══ SECCIÓN 3: SLA ═══ -->
            <div style="background:${datos.slaVencidos > 0 ? '#FEF2F2' : '#F0FDF4'};border-radius:12px;padding:22px;margin-bottom:22px;border:1px solid ${datos.slaVencidos > 0 ? '#FECACA' : '#BBF7D0'}">
                <h2 style="font-size:15px;color:${datos.slaVencidos > 0 ? '#991B1B' : '#166534'};margin:0 0 8px;font-weight:700">${datos.slaVencidos > 0 ? '🔴' : '⏱️'} Control de SLA — Tiempos de Respuesta</h2>
                <p style="color:#6B7280;font-size:12px;margin:0 0 8px;line-height:1.5">${narrSLA}</p>
                ${seccionSLA}
            </div>

            <!-- ═══ SECCIÓN 4: ATENCIÓN AL SOCIO ═══ -->
            ${conv ? `<div style="background:#F9FAFB;border-radius:12px;padding:22px;margin-bottom:22px;border:1px solid #E5E7EB">
                <h2 style="font-size:15px;color:#1F2937;margin:0 0 8px;font-weight:700">💬 Atención al Socio — Canales de Comunicación</h2>
                <p style="color:#6B7280;font-size:12px;margin:0 0 15px;line-height:1.5">
                    Se gestionaron <strong>${conv.conversacionesHoy} conversaciones</strong> en las últimas 24 horas.
                    ${conv.atendidasIA > 0 ? `La IA respondió <strong>${conv.atendidasIA} (${Math.round((conv.atendidasIA / conv.conversacionesHoy) * 100)}%)</strong> de forma autónoma.` : ''}
                    ${conv.noLeidos > 0 ? `<span style="color:#DC2626"><strong>${conv.noLeidos} mensaje(s)</strong> pendiente(s) de lectura.</span>` : '<span style="color:#10B981">Todos los mensajes atendidos.</span>'}
                </p>
                ${kpiConv}
                ${seccionCanales}
            </div>` : ''}

            <!-- ═══ GLOSARIO ═══ -->
            <div style="background:#1F2937;border-radius:10px;padding:20px;margin-bottom:0">
                <p style="margin:0 0 10px;font-size:11px;color:#F9FAFB;font-weight:bold;text-transform:uppercase;letter-spacing:1px">ℹ️ Guía de Indicadores</p>
                <table style="width:100%;font-size:11px;color:#D1D5DB;line-height:1.6"><tr>
                    <td style="vertical-align:top;padding-right:15px;width:50%">
                        <strong style="color:#F9FAFB">📊 SLA</strong>: Acuerdo de nivel de servicio. Cada solicitante debe ser contactado en máximo <strong>3 horas</strong>.<br>
                        <strong style="color:#F9FAFB">📈 Eficiencia</strong>: % de solicitantes contactados sobre el total asignado.
                    </td>
                    <td style="vertical-align:top;width:50%">
                        <strong style="color:#F9FAFB">🤖 IA</strong>: Consultas respondidas por la inteligencia artificial sin intervención humana.<br>
                        <strong style="color:#10B981">🟢</strong> Dentro de SLA &nbsp; <strong style="color:#F59E0B">🟡</strong> Advertencia &nbsp; <strong style="color:#DC2626">🔴</strong> Vencido
                    </td>
                </tr></table>
            </div>
        </div>

        <!-- ▌FOOTER ▌-->
        <div style="background:linear-gradient(135deg,#111827,#1F2937);padding:25px;text-align:center">
            <div style="font-size:18px;margin-bottom:6px">🧠</div>
            <p style="color:#9CA3AF;font-size:11px;margin:0;line-height:1.6">
                Generado por <strong style="color:#F9FAFB">ARIZAR IA</strong> — Motor de Inteligencia Artificial<br>
                <span style="color:#6B7280">Desarrollado por AVANZATEC LLC · ${getTimestamp()}</span><br>
                <span style="color:#4B5563">Cooperativa Multiactiva Lambaré Ltda.</span>
            </p>
        </div>
    </div>
    </body></html>`;
}

// Helper: KPI Card
function kpiCard(valor, label, c1, c2) {
    return `<td style="width:30%;background:linear-gradient(135deg,${c1},${c2});padding:18px 10px;border-radius:10px;text-align:center">
        <div style="font-size:28px;font-weight:bold;color:#fff">${valor}</div>
        <div style="color:rgba(255,255,255,0.8);font-size:10px;margin-top:3px;text-transform:uppercase;letter-spacing:0.5px">${label}</div>
    </td>`;
}

// ============================================
// ENVÍO DEL RESUMEN
// ============================================

async function enviarResumenDiario() {
    if (!CONFIG.MENSAJES_ENABLED) {
        log('WARN', '⛔ MENSAJES_ENABLED=false — Resumen diario NO enviado');
        return;
    }
    log('INFO', '📊 ═══ GENERANDO RESUMEN DIARIO ═══');

    const datos = generarDatosResumen();
    datos.conversaciones = await obtenerEstadisticasConversaciones();

    const asunto = `📊 Reporte Diario ARIZAR IA — ${datos.fechaFormateada}${datos.slaVencidos > 0 ? ` — ⚠️ ${datos.slaVencidos} SLA vencido(s)` : ''}`;

    let enviados = 0, errores = 0;

    for (const dest of DESTINATARIOS_RESUMEN) {
        try {
            const html = generarHTMLResumen(datos, dest);

            let contactId = null;
            try {
                const r = await peticionArizarConReintentos('GET', '/contacts/', null, {
                    locationId: CONFIG.ARIZAR_LOCATION_ID, query: dest.email, limit: 1,
                });
                contactId = r.datos?.contacts?.[0]?.id;
            } catch (e) { }

            if (!contactId) {
                try {
                    const parts = dest.nombre.split(' ');
                    const nc = await peticionArizarConReintentos('POST', '/contacts/', {
                        firstName: parts[0], lastName: parts.slice(1).join(' '),
                        email: dest.email, locationId: CONFIG.ARIZAR_LOCATION_ID,
                        tags: ['directivo', 'resumen_diario'],
                    });
                    contactId = nc.datos?.contact?.id;
                } catch (ce) {
                    const m = ce.message.match(/"contactId"\s*:\s*"([^"]+)"/);
                    if (m?.[1]) contactId = m[1];
                }
            }

            if (!contactId) { errores++; log('WARN', `📊 Sin contacto: ${dest.nombre}`); continue; }

            await peticionArizarConReintentos('POST', '/conversations/messages', {
                type: 'Email', contactId, subject: asunto, message: html, html,
            });

            enviados++;
            log('INFO', `📊 Resumen → ${dest.titulo} (${dest.email})`);
        } catch (e) {
            errores++;
            log('WARN', `📊 Error → ${dest.nombre}: ${e.message}`);
        }
    }

    log('INFO', `📊 ═══ RESUMEN: ${enviados}/${DESTINATARIOS_RESUMEN.length} enviados ═══`);
    return { enviados, errores, datos };
}

// ============================================
// SCHEDULER — 22:00 hora Paraguay (UTC-3)
// ============================================

let schedulerActivo = false;

function iniciarSchedulerResumen() {
    if (schedulerActivo) return;
    schedulerActivo = true;

    const HORA_ENVIO = 22;
    let ultimoEnvio = null;

    setInterval(() => {
        const ahora = new Date();
        const horaPY = new Date(ahora.getTime() - 3 * 60 * 60 * 1000);
        const hora = horaPY.getUTCHours();
        const hoyStr = horaPY.toISOString().slice(0, 10);

        if (hora === HORA_ENVIO && ultimoEnvio !== hoyStr) {
            ultimoEnvio = hoyStr;
            enviarResumenDiario().catch(e => log('ERROR', `📊 Error resumen: ${e.message}`));
        }
    }, 60 * 1000);

    log('INFO', `📊 Scheduler resumen diario → 22:00 hora Paraguay`);
}

module.exports = {
    enviarResumenDiario,
    iniciarSchedulerResumen,
    generarDatosResumen,
    generarHTMLResumen,
    obtenerEstadisticasConversaciones,
    DESTINATARIOS_RESUMEN,
};
