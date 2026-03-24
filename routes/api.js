// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Rutas API Express                                  ║
// ╚══════════════════════════════════════════════════════════════════╝

const express = require('express');
const router = express.Router();
const { CONFIG, ESTADO_PIPELINE_MAP, estado } = require('../config');
const { log, getTimestamp, getParaguayDate, saveProcessedCodes, saveSolicitudes } = require('../lib/utilidades');
const { peticionArizar } = require('../lib/http');
const { pollCycle, sendToArizarIA } = require('../lib/solicitudes');
const { enviarResumenDiario } = require('../lib/resumen-diario');
const { getSecurityStats } = require('../lib/seguridad');

// ============================================
// HEALTH CHECK
// ============================================

router.get('/health', (req, res) => res.json({
    status: 'ok', uptime: Math.floor(process.uptime()) + 's',
    timestamp: getTimestamp(), arizarConectado: estado.stats.arizarConectado,
    version: '4.0.0'
}));

// ============================================
// ESTADÍSTICAS
// ============================================

router.get('/api/stats', (req, res) => {
    const mem = process.memoryUsage();
    const avgArizar = estado.stats.arizarResponseTimes.length
        ? Math.round(estado.stats.arizarResponseTimes.reduce((a, b) => a + b.ms, 0) / estado.stats.arizarResponseTimes.length)
        : 0;
    // Calcular byTipo desde BD (persiste entre reinicios)
    const byTipo = {};
    let bdEnviados = 0, bdCreados = 0, bdActualizados = 0;
    for (const sol of estado.solicitudesDB) {
        const tipo = sol.TipoServicio || 'OtroProducto';
        byTipo[tipo] = (byTipo[tipo] || 0) + 1;
        if (sol._status === 'enviado') bdEnviados++;
        if (sol._sla?.contactId && !sol._sla?.actualizado) bdCreados++;
        if (sol._sla?.actualizado) bdActualizados++;
    }
    res.json({
        ...estado.stats, uptime: Math.floor(process.uptime()), pollInterval: CONFIG.POLL_INTERVAL_MIN,
        arizarActivo: !!CONFIG.ARIZAR_API_KEY && estado.stats.arizarConectado,
        apiUrl: CONFIG.API_URL, environment: CONFIG.API_ENVIRONMENT,
        maxRecords: CONFIG.API_MAX_RECORDS, memoryMB: Math.round(mem.heapUsed / 1024 / 1024),
        processedCodesCount: estado.processedCodes.size, solicitudesCount: estado.solicitudesDB.length,
        totalSolicitudes: Math.max(estado.stats.totalSolicitudes, estado.solicitudesDB.length),
        totalNewSent: estado.stats.totalNewSent || bdEnviados,
        totalArizarSuccess: estado.stats.totalArizarSuccess || bdEnviados,
        totalContactosCreados: estado.stats.totalContactosCreados || bdCreados,
        totalContactosActualizados: estado.stats.totalContactosActualizados || bdActualizados,
        byTipo,
        avgResponseTime: estado.stats.apiResponseTimes.length
            ? Math.round(estado.stats.apiResponseTimes.reduce((a, b) => a + b.ms, 0) / estado.stats.apiResponseTimes.length)
            : 0,
        avgArizarResponseTime: avgArizar,
        integracion: 'ARIZAR IA V2 Directa',
        mensajesEnviados: estado.stats.totalMensajesEnviados || bdEnviados,
        mensajesFallidos: estado.stats.totalMensajesFallidos || 0,
    });
});

// ============================================
// SOLICITUDES
// ============================================

router.get('/api/solicitudes', (req, res) => {
    let data = estado.solicitudesDB;
    if (req.query.tipo) data = data.filter(s => s.TipoServicio === req.query.tipo);
    if (req.query.status) data = data.filter(s => s._status === req.query.status);
    if (req.query.search) {
        const q = req.query.search.toLowerCase();
        data = data.filter(s =>
            (s.Nombre + ' ' + s.Apellido + ' ' + s.NroDoc + ' ' + s.Codigo + ' ' + (s.Email || '') + ' ' + (s.Comentarios || '')).toLowerCase().includes(q)
        );
    }
    res.json({ total: data.length, data: data.slice(0, 200) });
});

router.get('/api/solicitud/:codigo', (req, res) => {
    const s = estado.solicitudesDB.find(x => x.Codigo == req.params.codigo);
    s ? res.json(s) : res.status(404).json({ error: 'No encontrada' });
});

router.post('/api/solicitud/:codigo/note', (req, res) => {
    const s = estado.solicitudesDB.find(x => x.Codigo == req.params.codigo);
    if (!s) return res.status(404).json({ error: 'No encontrada' });
    if (!s._notes) s._notes = [];
    s._notes.push({ text: req.body.note, time: getTimestamp() });
    saveSolicitudes();
    res.json({ ok: true });
});

// ============================================
// POLLING Y RESYNC
// ============================================

router.post('/api/poll', async (req, res) => {
    const r = await pollCycle();
    res.json({ success: !!r, result: r });
});

router.post('/api/resync', async (req, res) => {
    const pendientes = estado.solicitudesDB.filter(s => !s._sla?.contactId);
    log('INFO', `🔄 Re-sync: ${pendientes.length} solicitudes sin contactId`);
    const resultados = [];
    for (const sol of pendientes) {
        try {
            const r = await sendToArizarIA(sol);
            resultados.push({ codigo: sol.Codigo, ok: true, contactId: r.contactId });
        } catch (e) {
            resultados.push({ codigo: sol.Codigo, ok: false, error: e.message });
        }
    }
    saveSolicitudes();
    res.json({ total: pendientes.length, resultados });
});

// ============================================
// RESUMEN DIARIO
// ============================================

router.post('/api/resumen-diario', async (req, res) => {
    try {
        log('INFO', '📊 Resumen diario disparado manualmente');
        const resultado = await enviarResumenDiario();
        res.json({ success: true, ...resultado });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ============================================
// LOGS Y HERRAMIENTAS
// ============================================

router.get('/api/logs', (req, res) => res.json(estado.stats.recentActivity.slice(0, 150)));

router.delete('/api/processed', (req, res) => {
    const c = estado.processedCodes.size;
    estado.processedCodes.clear();
    saveProcessedCodes();
    log('INFO', `Duplicados reiniciados (${c})`);
    res.json({ cleared: c });
});

router.get('/api/export/csv', (req, res) => {
    const { formatPhone } = require('../lib/utilidades');
    const header = 'Codigo,Nombre,Apellido,NroDoc,Telefono,Email,TipoServicio,Comentarios,FechaSolicitud,Estado,Procesado\n';
    const rows = estado.solicitudesDB.map(s =>
        [s.Codigo, s.Nombre, s.Apellido, s.NroDoc, s._phone || s.Telefono, s.Email, s.TipoServicio,
        `"${(s.Comentarios || '').replace(/"/g, '""')}"`, s.FechaSolicitud, s._status, s._processedAt].join(',')
    ).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=solicitudes_${getParaguayDate()}.csv`);
    res.send(header + rows);
});

// ============================================
// ESTADO ARIZAR IA
// ============================================

router.get('/api/arizar/estado', async (req, res) => {
    try {
        if (!CONFIG.ARIZAR_API_KEY) return res.json({ conectado: false, mensaje: 'ARIZAR IA API no configurada' });
        const r = await peticionArizar('GET', '/locations/' + CONFIG.ARIZAR_LOCATION_ID);
        const loc = r.datos.location || r.datos;
        res.json({
            conectado: true, nombre: loc.name, id: loc.id,
            email: loc.email, telefono: loc.phone,
            ms: r.ms, integracion: 'ARIZAR IA V2 Directa',
        });
    } catch (error) {
        res.json({ conectado: false, mensaje: error.message });
    }
});

// ============================================
// SLA Y PIPELINE
// ============================================

router.get('/api/sla', (req, res) => {
    const ahora = Date.now();

    // Calcula horas hábiles (8:00-16:00 Paraguay UTC-3) entre dos timestamps
    function calcularHorasHabiles(desde, hasta) {
        const HORA_INICIO = 8, HORA_FIN = 16, HORAS_DIA = HORA_FIN - HORA_INICIO;
        const offsetPY = -3 * 3600000; // UTC-3
        let horas = 0;
        let cursor = desde;
        while (cursor < hasta) {
            const dPY = new Date(cursor + offsetPY);
            const h = dPY.getUTCHours();
            const m = dPY.getUTCMinutes();
            const dow = dPY.getUTCDay(); // 0=dom, 6=sab
            if (dow >= 1 && dow <= 5 && h >= HORA_INICIO && h < HORA_FIN) {
                // Estamos en horario hábil — contar hasta fin de esta hora o hasta 'hasta'
                const finHora = Math.min(hasta, cursor + (60 - m) * 60000);
                horas += (finHora - cursor) / 3600000;
                cursor = finHora;
            } else {
                // Fuera de horario — saltar al próximo horario hábil
                let nextDay = new Date(cursor + offsetPY);
                if (h >= HORA_FIN || dow === 0 || dow === 6) {
                    // Saltar al siguiente día hábil a las 8:00
                    nextDay.setUTCHours(HORA_INICIO, 0, 0, 0);
                    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
                    while (nextDay.getUTCDay() === 0 || nextDay.getUTCDay() === 6) {
                        nextDay.setUTCDate(nextDay.getUTCDate() + 1);
                    }
                } else {
                    // Antes de las 8:00 — saltar a las 8:00 de hoy
                    nextDay.setUTCHours(HORA_INICIO, 0, 0, 0);
                }
                cursor = nextDay.getTime() - offsetPY;
            }
        }
        return Math.round(horas * 10) / 10;
    }

    const slaStats = {
        total: 0, nuevas: 0, en_revision: 0, alerta_12h: 0,
        vencido_24h: 0, resueltas: 0, sin_sla: 0,
        tiempoPromedioAtencion: 0,
        solicitudesPorEjecutivo: {},
        solicitudesPorSucursal: {},
        detalle: [],
    };

    for (const sol of estado.solicitudesDB) {
        slaStats.total++;
        if (!sol._sla) { slaStats.sin_sla++; continue; }

        const est = sol._sla.estado;
        if (est === 'nuevo') slaStats.nuevas++;
        else if (est === 'en_revision') slaStats.en_revision++;
        else if (est === 'alerta_12h') slaStats.alerta_12h++;
        else if (est === 'vencido_24h') slaStats.vencido_24h++;
        else if (est === 'resuelto') slaStats.resueltas++;

        const ej = sol._sla.ejecutivo?.nombre || 'Sin asignar';
        slaStats.solicitudesPorEjecutivo[ej] = (slaStats.solicitudesPorEjecutivo[ej] || 0) + 1;

        const horasTranscurridas = calcularHorasHabiles(sol._sla.ingreso, ahora);
        slaStats.detalle.push({
            codigo: sol.Codigo,
            nombre: `${sol.Nombre} ${sol.Apellido}`,
            tipo: sol.TipoServicio,
            ejecutivo: ej,
            estado: est,
            estadoGDO: sol._estadoGDO || 'N/A',
            horasTranscurridas,
            alertaAmarilla: sol._sla.alertaAmarilla,
            alertaRoja: sol._sla.alertaRoja,
        });
    }

    res.json(slaStats);
});

router.get('/api/pipeline', (req, res) => {
    res.json({
        pipeline: estado.pipelineDetectado ? {
            id: estado.pipelineDetectado.id,
            nombre: estado.pipelineDetectado.name,
            etapas: (estado.pipelineDetectado.stages || []).map(s => ({ id: s.id, nombre: s.name })),
        } : null,
        etapasMapeadas: estado.etapasPipeline,
        deteccionEstados: 'Polling API V2 (sin webhooks)',
        estadosAceptados: Object.keys(ESTADO_PIPELINE_MAP),
    });
});

// ============================================
// SEGURIDAD
// ============================================

router.get('/api/security', (req, res) => {
    res.json(getSecurityStats());
});

// ============================================
// USUARIOS (CRUD)
// ============================================

const { getUsuarios, addUsuario, updateUsuario, deleteUsuario } = require('../lib/usuarios');

router.get('/api/usuarios', (req, res) => res.json(getUsuarios()));

router.post('/api/usuarios', (req, res) => {
    const { username, password, role, nombre } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Faltan datos' });
    const u = addUsuario({ username, password, role: role || 'user', nombre: nombre || username });
    res.json(u);
});

router.put('/api/usuarios/:id', (req, res) => {
    const success = updateUsuario(req.params.id, req.body);
    success ? res.json({ success: true }) : res.status(404).json({ error: 'No encontrado' });
});

router.delete('/api/usuarios/:id', (req, res) => {
    const success = deleteUsuario(req.params.id);
    success ? res.json({ success: true }) : res.status(404).json({ error: 'No encontrado' });
});

module.exports = router;
