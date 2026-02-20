// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Rutas de Webhooks                                  ║
// ╚══════════════════════════════════════════════════════════════════╝

const express = require('express');
const router = express.Router();
const { ESTADO_PIPELINE_MAP } = require('../config');
const { log } = require('../lib/utilidades');
const { procesarCambioEstado } = require('../lib/solicitudes');

// ============================================
// WEBHOOK: Recibir estados desde la cooperativa
// ============================================

router.post('/webhook/estado-solicitud', async (req, res) => {
    try {
        const data = req.body;

        if (!data.Codigo || !data.Estado) {
            return res.status(400).json({ error: 'Faltan campos requeridos: Codigo, Estado' });
        }

        const estadosValidos = Object.keys(ESTADO_PIPELINE_MAP);
        if (!estadosValidos.includes(data.Estado)) {
            return res.status(400).json({
                error: `Estado inválido: ${data.Estado}`,
                estadosValidos,
            });
        }

        const result = await procesarCambioEstado(data);
        res.json(result);
    } catch (error) {
        log('ERROR', `⚡ Error en webhook: ${error.message}`);
        res.status(500).json({ error: error.message });
    }
});

// Endpoint webhook — recibir múltiples estados
router.post('/webhook/estados-batch', async (req, res) => {
    try {
        const estados = req.body.estados || req.body;
        if (!Array.isArray(estados)) {
            return res.status(400).json({ error: 'Se espera un array de estados' });
        }

        const resultados = [];
        for (const estado of estados) {
            if (estado.Codigo && estado.Estado) {
                const r = await procesarCambioEstado(estado);
                resultados.push(r);
            }
        }

        res.json({ procesados: resultados.length, resultados });
    } catch (error) {
        log('ERROR', `⚡ Error en webhook batch: ${error.message}`);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
