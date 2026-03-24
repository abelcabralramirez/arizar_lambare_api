// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Rutas API de Sincronización                       ║
// ╚══════════════════════════════════════════════════════════════════╝

const express = require('express');
const router = express.Router();
const {
    syncState, sseClients, ejecutarSincronizacion,
    pausarSync, detenerSync,
} = require('../lib/sync-engine');

// ============================================
// GET /api/sync/status — Estado actual
// ============================================

router.get('/api/sync/status', (req, res) => {
    res.json({ ...syncState, registros: undefined }); // sin registros completos para status
});

// ============================================
// GET /api/sync/log — Últimos registros procesados
// ============================================

router.get('/api/sync/log', (req, res) => {
    const limit = parseInt(req.query.limit) || 50;
    res.json({
        total: syncState.registros.length,
        registros: syncState.registros.slice(0, limit),
    });
});

// ============================================
// POST /api/sync/start — Iniciar sincronización
// ============================================

router.post('/api/sync/start', (req, res) => {
    if (syncState.status === 'running' || syncState.status === 'loading') {
        return res.status(409).json({ error: 'Ya hay una sincronización en curso' });
    }

    // Ejecutar en background (no bloquear la respuesta)
    ejecutarSincronizacion().catch(e => {
        console.error('Sync error:', e);
    });

    res.json({ ok: true, msg: 'Sincronización iniciada' });
});

// ============================================
// POST /api/sync/pause — Pausar/reanudar
// ============================================

router.post('/api/sync/pause', (req, res) => {
    if (syncState.status !== 'running' && syncState.status !== 'paused') {
        return res.status(400).json({ error: 'No hay sincronización en curso' });
    }
    pausarSync();
    res.json({ ok: true, paused: syncState.status === 'paused' });
});

// ============================================
// POST /api/sync/stop — Detener
// ============================================

router.post('/api/sync/stop', (req, res) => {
    if (syncState.status === 'idle' || syncState.status === 'completed') {
        return res.status(400).json({ error: 'No hay sincronización en curso' });
    }
    detenerSync();
    res.json({ ok: true, msg: 'Deteniendo sincronización...' });
});

// ============================================
// GET /api/sync/events — SSE (Server-Sent Events)
// ============================================

router.get('/api/sync/events', (req, res) => {
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
    });

    // Enviar estado actual inmediatamente
    res.write(`event: status\ndata: ${JSON.stringify({ status: syncState.status })}\n\n`);
    if (syncState.status !== 'idle') {
        res.write(`event: snapshot\ndata: ${JSON.stringify({
            ...syncState,
            registros: syncState.registros.slice(0, 20),
        })}\n\n`);
    }

    sseClients.add(res);

    // Heartbeat cada 15s
    const hb = setInterval(() => {
        try { res.write(`:heartbeat\n\n`); } catch (e) { clearInterval(hb); sseClients.delete(res); }
    }, 15000);

    req.on('close', () => {
        clearInterval(hb);
        sseClients.delete(res);
    });
});

module.exports = router;
