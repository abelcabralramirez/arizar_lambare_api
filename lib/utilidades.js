// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Logger y Utilidades                                ║
// ╚══════════════════════════════════════════════════════════════════╝

const fs = require('fs');
const { CONFIG, LOG_FILE, PROCESSED_FILE, SOLICITUDES_FILE, estado } = require('../config');

// ============================================
// FUNCIONES DE FECHA Y HORA
// ============================================

function getParaguayDate() {
    const n = new Date();
    const py = new Date(n.getTime() + (CONFIG.TZ_OFFSET * 60 + n.getTimezoneOffset()) * 60000);
    return `${String(py.getDate()).padStart(2, '0')}-${String(py.getMonth() + 1).padStart(2, '0')}-${py.getFullYear()}`;
}

function getTimestamp() {
    const n = new Date();
    const py = new Date(n.getTime() + (CONFIG.TZ_OFFSET * 60 + n.getTimezoneOffset()) * 60000);
    return py.toISOString().replace('T', ' ').substring(0, 19);
}

// ============================================
// LOGGER
// ============================================

function log(level, msg, data) {
    const ts = getTimestamp();
    console.log(`[${ts}] [${level}] ${msg}`);
    try {
        fs.appendFileSync(LOG_FILE, `[${ts}] [${level}] ${msg}${data ? ' | ' + JSON.stringify(data) : ''}\n`);
    } catch (e) { }
    estado.stats.recentActivity.unshift({ time: ts, level, message: msg });
    if (estado.stats.recentActivity.length > 300) estado.stats.recentActivity.pop();
}

// ============================================
// PERSISTENCIA DE DATOS
// ============================================

function loadProcessedCodes() {
    try {
        if (fs.existsSync(PROCESSED_FILE)) {
            estado.processedCodes = new Set(JSON.parse(fs.readFileSync(PROCESSED_FILE, 'utf8')));
            log('INFO', `Cargados ${estado.processedCodes.size} códigos`);
        }
    } catch (e) {
        estado.processedCodes = new Set();
    }
}

function saveProcessedCodes() {
    try {
        fs.writeFileSync(PROCESSED_FILE, JSON.stringify([...estado.processedCodes]), 'utf8');
    } catch (e) { }
}

function loadSolicitudes() {
    try {
        if (fs.existsSync(SOLICITUDES_FILE)) {
            estado.solicitudesDB = JSON.parse(fs.readFileSync(SOLICITUDES_FILE, 'utf8'));
        }
    } catch (e) {
        estado.solicitudesDB = [];
    }
}

function saveSolicitudes() {
    try {
        fs.writeFileSync(SOLICITUDES_FILE, JSON.stringify(estado.solicitudesDB, null, 2), 'utf8');
    } catch (e) { }
}

// ============================================
// UTILIDADES
// ============================================

function formatPhone(p) {
    if (!p) return '';
    p = p.trim();
    if (p.startsWith('0')) p = '+595' + p.substring(1);
    else if (!p.startsWith('+')) p = '+595' + p;
    return p;
}

/**
 * Mapea TipoServicio de la API a configuración de template WhatsApp y tag
 */
function obtenerTemplateConfig(tipoServicio) {
    const tipo = (tipoServicio || '').toLowerCase();
    const mapa = {
        'prestamos': { template: 'solicitud_prestamo', tag: 'Préstamos' },
        'préstamos': { template: 'solicitud_prestamo', tag: 'Préstamos' },
        'tarjetacredito': { template: 'solicitud_tarjeta_credito', tag: 'Tarjeta de Crédito' },
        'tarjeta de credito': { template: 'solicitud_tarjeta_credito', tag: 'Tarjeta de Crédito' },
        'tarjeta de crédito': { template: 'solicitud_tarjeta_credito', tag: 'Tarjeta de Crédito' },
        'aumentolineatarjeta': { template: 'solicitud_aumento_linea', tag: 'Aumento Línea Tarjeta' },
        'aumento de linea': { template: 'solicitud_aumento_linea', tag: 'Aumento Línea Tarjeta' },
        'aumento linea tarjeta': { template: 'solicitud_aumento_linea', tag: 'Aumento Línea Tarjeta' },
        'adicionaltarjetacredito': { template: 'solicitud_adicional_tarjeta', tag: 'Adicional Tarjeta' },
        'adicional tarjeta': { template: 'solicitud_adicional_tarjeta', tag: 'Adicional Tarjeta' },
        'seguros': { template: 'solicitud_seguros', tag: 'Seguros' },
        'ahorro': { template: 'solicitud_ahorro', tag: 'Ahorro' },
        'ahorros': { template: 'solicitud_ahorro', tag: 'Ahorro' },
        'tarjetadebito': { template: 'solicitud_tarjeta_debito', tag: 'Tarjeta de Débito' },
        'tarjeta de debito': { template: 'solicitud_tarjeta_debito', tag: 'Tarjeta de Débito' },
        'tarjeta de débito': { template: 'solicitud_tarjeta_debito', tag: 'Tarjeta de Débito' },
        'ahorroplazo fijo': { template: 'solicitud_ahorro_plazo_fijo', tag: 'Ahorro Plazo Fijo' },
        'ahorroplazofijo': { template: 'solicitud_ahorro_plazo_fijo', tag: 'Ahorro Plazo Fijo' },
        'ahorro plazo fijo': { template: 'solicitud_ahorro_plazo_fijo', tag: 'Ahorro Plazo Fijo' },
        'ahorroprogramado': { template: 'solicitud_ahorro_programado', tag: 'Ahorro Programado' },
        'ahorro programado': { template: 'solicitud_ahorro_programado', tag: 'Ahorro Programado' },
        'ahorrocirculo': { template: 'solicitud_ahorro_circulo', tag: 'Ahorro Círculo' },
        'ahorro circulo': { template: 'solicitud_ahorro_circulo', tag: 'Ahorro Círculo' },
        'ahorro círculo': { template: 'solicitud_ahorro_circulo', tag: 'Ahorro Círculo' },
        'nuevosocio': { template: 'solicitud_nuevo_socio', tag: 'Nuevo Socio' },
        'nuevo socio': { template: 'solicitud_nuevo_socio', tag: 'Nuevo Socio' },
        'otroproducto': { template: 'solicitud_otro_producto', tag: 'Otro Producto' },
        'otro producto': { template: 'solicitud_otro_producto', tag: 'Otro Producto' },
        'otro': { template: 'solicitud_otro_producto', tag: 'Otro Producto' },
        'otros': { template: 'solicitud_otro_producto', tag: 'Otro Producto' },
    };

    // Buscar coincidencia directa
    const tipoNorm = tipo.replace(/\s+/g, '').toLowerCase();
    for (const [clave, config] of Object.entries(mapa)) {
        if (tipoNorm === clave.replace(/\s+/g, '').toLowerCase()) return config;
    }

    // Buscar coincidencia parcial
    for (const [clave, config] of Object.entries(mapa)) {
        if (tipo.includes(clave) || clave.includes(tipo)) return config;
    }

    // Fallback genérico
    return { template: 'confirmacion_solicitud_cooperativa', tag: 'Consulta General' };
}

module.exports = {
    getParaguayDate,
    getTimestamp,
    log,
    loadProcessedCodes,
    saveProcessedCodes,
    loadSolicitudes,
    saveSolicitudes,
    formatPhone,
    obtenerTemplateConfig,
};
