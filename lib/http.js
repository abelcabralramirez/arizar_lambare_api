// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Motor HTTP y API de ARIZAR IA                      ║
// ╚══════════════════════════════════════════════════════════════════╝

const https = require('https');
const http = require('http');
const { CONFIG, estado } = require('../config');
const { getTimestamp, log } = require('./utilidades');

// ============================================
// MOTOR HTTP GENÉRICO
// ============================================

function httpRequest(url, options, body) {
    return new Promise((resolve, reject) => {
        const u = new URL(url);
        const lib = u.protocol === 'https:' ? https : http;
        const t0 = Date.now();
        const req = lib.request({
            hostname: u.hostname,
            port: u.port || (u.protocol === 'https:' ? 443 : 80),
            path: u.pathname + u.search,
            method: options.method || 'POST',
            headers: options.headers || {},
            timeout: options.timeout || 30000,
            rejectUnauthorized: false,
        }, res => {
            let d = '';
            res.on('data', c => d += c);
            res.on('end', () => {
                const ms = Date.now() - t0;
                estado.stats.apiResponseTimes.push({ time: getTimestamp(), ms });
                if (estado.stats.apiResponseTimes.length > 100) estado.stats.apiResponseTimes.shift();
                resolve({ status: res.statusCode, body: d, ms });
            });
        });
        req.on('error', reject);
        req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
        if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body));
        req.end();
    });
}

// ============================================
// MOTOR ARIZAR IA — API V2 DIRECTA
// ============================================

/**
 * Control de tráfico para la API de ARIZAR IA
 */
let httpRateLimitWaitPromise = null;

async function esperarLimiteArizar() {
    const ahora = Date.now();
    if (ahora - estado.arizarWindowStart >= 10000) {
        estado.arizarRequestCount = 0;
        estado.arizarWindowStart = ahora;
    }
    if (estado.arizarRequestCount >= 85) {
        if (!httpRateLimitWaitPromise) {
            const espera = 10000 - (ahora - estado.arizarWindowStart) + 500;
            log('WARN', `⏳ Límite ARIZAR IA alcanzado, esperando ${espera}ms...`);
            httpRateLimitWaitPromise = new Promise(r => setTimeout(r, espera)).then(() => {
                estado.arizarRequestCount = 0;
                estado.arizarWindowStart = Date.now();
                httpRateLimitWaitPromise = null;
            });
        }
        await httpRateLimitWaitPromise;
    }
    estado.arizarRequestCount++;
}

/**
 * Petición HTTP directa a ARIZAR IA (API V2)
 */
async function peticionArizar(metodo, ruta, cuerpo = null, parametros = {}) {
    await esperarLimiteArizar();

    let urlCompleta = `${CONFIG.ARIZAR_BASE_URL}${ruta}`;
    const queryStr = new URLSearchParams(parametros).toString();
    if (queryStr) urlCompleta += `?${queryStr}`;

    const url = new URL(urlCompleta);
    const lib = url.protocol === 'https:' ? https : http;
    const inicio = Date.now();

    return new Promise((resolve, reject) => {
        const req = lib.request({
            hostname: url.hostname,
            port: url.port || 443,
            path: url.pathname + url.search,
            method: metodo,
            headers: {
                'Authorization': `Bearer ${CONFIG.ARIZAR_API_KEY}`,
                'Version': CONFIG.ARIZAR_API_VERSION,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            timeout: 30000,
        }, res => {
            let datos = '';
            res.on('data', chunk => datos += chunk);
            res.on('end', () => {
                const ms = Date.now() - inicio;
                estado.stats.arizarResponseTimes.push({ time: getTimestamp(), ms });
                if (estado.stats.arizarResponseTimes.length > 100) estado.stats.arizarResponseTimes.shift();

                let parsed;
                try { parsed = datos ? JSON.parse(datos) : {}; } catch (e) { parsed = { raw: datos }; }

                if (res.statusCode >= 200 && res.statusCode < 300) {
                    resolve({ status: res.statusCode, datos: parsed, ms });
                } else if (res.statusCode === 429) {
                    reject(new Error('Límite de peticiones ARIZAR IA excedido (429)'));
                } else {
                    reject(new Error(`ARIZAR IA Error ${res.statusCode}: ${datos.substring(0, 200)}`));
                }
            });
        });
        req.on('error', reject);
        req.on('timeout', () => { req.destroy(); reject(new Error('Timeout ARIZAR IA')); });
        if (cuerpo && (metodo === 'POST' || metodo === 'PUT' || metodo === 'PATCH')) {
            req.write(JSON.stringify(cuerpo));
        }
        req.end();
    });
}

/**
 * Petición ARIZAR IA con reintentos automáticos (espera exponencial)
 */
async function peticionArizarConReintentos(metodo, ruta, cuerpo = null, parametros = {}) {
    for (let intento = 1; intento <= 3; intento++) {
        try {
            return await peticionArizar(metodo, ruta, cuerpo, parametros);
        } catch (error) {
            log('WARN', `ARIZAR IA intento ${intento}/3 fallido: ${error.message}`);
            if (intento === 3) throw error;
            let waitTime = Math.pow(2, intento - 1) * 1000;
            if (error.message.includes('429')) waitTime = 11000;
            await new Promise(r => setTimeout(r, waitTime));
        }
    }
}

module.exports = {
    httpRequest,
    peticionArizar,
    peticionArizarConReintentos,
};
