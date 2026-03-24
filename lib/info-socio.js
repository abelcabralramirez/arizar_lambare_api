// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Consulta de Información del Socio                  ║
// ║  Nuevos endpoints de la API Cooperativa Lambaré                 ║
// ║  Versión: 4.1.0 · 17 de Marzo 2026                             ║
// ╚══════════════════════════════════════════════════════════════════╝

const { CONFIG } = require('../config');
const { log } = require('./utilidades');
const { httpRequest } = require('./http');

// ============================================
// URL BASE PARA LOS NUEVOS ENDPOINTS
// ============================================

/**
 * Obtiene la URL base de la API de la cooperativa
 * De: https://secure.lambare.coop.py/arizar/apigdo/request
 * A:  https://secure.lambare.coop.py/arizar/apigdo
 */
function getAPIBase() {
    return CONFIG.API_URL.replace(/\/request$/, '');
}

// ============================================
// PARSEO DE NOMBRES
// ============================================

/**
 * Parsea "APELLIDOS, NOMBRES" → { firstName, lastName }
 * 
 * Formato de la API: "ROJAS SANTACRUZ, ALDO DAVID"
 *   → lastName  = "Rojas Santacruz"
 *   → firstName = "Aldo David"
 * 
 * Formato: "FUHRMANN, DENIZE"
 *   → lastName  = "Fuhrmann"
 *   → firstName = "Denize"
 * 
 * Formato: "VERA DE ORTIZ, LIDUVINA"
 *   → lastName  = "Vera De Ortiz"
 *   → firstName = "Liduvina"
 */
function parsearApellidosNombres(apellidosNombres) {
    if (!apellidosNombres || typeof apellidosNombres !== 'string' || !apellidosNombres.trim()) {
        return { firstName: '', lastName: '' };
    }

    const commaIndex = apellidosNombres.indexOf(',');

    if (commaIndex === -1) {
        // Sin coma → todo va a lastName
        return { firstName: '', lastName: capitalizar(apellidosNombres.trim()) };
    }

    const apellidos = apellidosNombres.substring(0, commaIndex).trim();
    const nombres = apellidosNombres.substring(commaIndex + 1).trim();

    return {
        firstName: capitalizar(nombres),
        lastName: capitalizar(apellidos),
    };
}

/**
 * Capitaliza cada palabra: "ALDO DAVID" → "Aldo David"
 * Maneja casos como "DE ORTIZ" → "De Ortiz"
 */
function capitalizar(str) {
    if (!str) return '';
    return str
        .split(' ')
        .filter(w => w.length > 0)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
}

/**
 * Parseo fallback para los campos originales de la API (/request).
 * 
 * El endpoint original devuelve:
 *   sol.Nombre  = "ORTIZ"                        (primer apellido)
 *   sol.Apellido = "PAREDES, GERARDO SEBASTIAN"   (segundo apellido, nombres)
 * 
 * Combinamos: "ORTIZ PAREDES, GERARDO SEBASTIAN"
 *   → lastName  = "Ortiz Paredes"
 *   → firstName = "Gerardo Sebastian"
 */
function parsearCamposOriginales(nombre, apellido) {
    if (!nombre && !apellido) return { firstName: '', lastName: '' };

    const commaIdx = (apellido || '').indexOf(',');

    if (commaIdx > -1) {
        // Tiene coma: "PAREDES, GERARDO SEBASTIAN"
        const segundoApellido = apellido.substring(0, commaIdx).trim();
        const nombres = apellido.substring(commaIdx + 1).trim();
        const apellidoCompleto = `${nombre || ''} ${segundoApellido}`.trim();

        return {
            firstName: capitalizar(nombres),
            lastName: capitalizar(apellidoCompleto),
        };
    }

    // Sin coma → asumimos Nombre=apellido, Apellido=nombre (están invertidos según lo observado)
    // Pero sin la coma no podemos saber con certeza, dejamos como está
    return {
        firstName: capitalizar(nombre || ''),
        lastName: capitalizar(apellido || ''),
    };
}

// ============================================
// ENDPOINT: /requestInfoSocio (Opción 3 — por NroDoc)
// ============================================

/**
 * Consulta info del socio por número de documento.
 * 
 * Request:  { DataRequest: { NroDoc: "4198533", Opcion: "3" } }
 * Response: { ApellidosNombres, Email, EsSocio, NroDoc, Telefono }
 * 
 * @param {string} nroDoc — Número de documento (cédula)
 * @returns {object|null} — Datos del socio o null si no encontró
 */
async function consultarInfoSocio(nroDoc) {
    if (!nroDoc) return null;

    const url = `${getAPIBase()}/requestInfoSocio`;

    try {
        const r = await httpRequest(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            timeout: 15000,
        }, {
            DataRequest: { NroDoc: String(nroDoc).replace(/\./g, ''), Opcion: '3' },
        });

        if (r.status !== 200) {
            log('WARN', `📋 InfoSocio: HTTP ${r.status} para NroDoc ${nroDoc}`);
            return null;
        }

        const data = JSON.parse(r.body);

        // La API devuelve campos vacíos si no encuentra
        if (!data || !data.ApellidosNombres || data.ApellidosNombres.trim() === '') {
            log('INFO', `📋 InfoSocio: Sin datos para NroDoc ${nroDoc} — ${r.ms}ms`);
            return null;
        }

        const { firstName, lastName } = parsearApellidosNombres(data.ApellidosNombres);

        log('INFO', `📋 InfoSocio: "${data.ApellidosNombres}" → nombre="${firstName}" apellido="${lastName}" — EsSocio=${data.EsSocio} — ${r.ms}ms`);

        return {
            firstName,
            lastName,
            email: data.Email && data.Email.trim() !== '' ? data.Email.trim() : null,
            esSocio: data.EsSocio === 'S',
            nroDoc: data.NroDoc,
            telefono: data.Telefono && data.Telefono.trim() !== '' ? data.Telefono.trim() : null,
            apellidosNombresRaw: data.ApellidosNombres,
        };
    } catch (e) {
        log('WARN', `📋 InfoSocio: Error NroDoc ${nroDoc}: ${e.message}`);
        return null;
    }
}

// ============================================
// ENDPOINT: /requestInfoSocio (Opción 4 — por teléfono)
// ============================================

/**
 * Consulta info del socio por teléfono.
 * 
 * Request:  { DataRequest: { StringVal1: "0981217509", Opcion: "4" } }
 * Response: { ApellidosNombres, Email, EsSocio, NroDoc, Telefono }
 * 
 * @param {string} telefono — Teléfono (formato local: 0981...)
 * @returns {object|null}
 */
async function consultarInfoSocioPorTelefono(telefono) {
    if (!telefono) return null;

    const url = `${getAPIBase()}/requestInfoSocio`;

    // La API espera formato local: 0981... (no +595)
    let telLocal = String(telefono).replace(/[^0-9]/g, '');
    if (telLocal.startsWith('595')) {
        telLocal = '0' + telLocal.substring(3);
    }

    try {
        const r = await httpRequest(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            timeout: 15000,
        }, {
            DataRequest: { StringVal1: telLocal, Opcion: '4' },
        });

        if (r.status !== 200) return null;

        const data = JSON.parse(r.body);

        if (!data || !data.ApellidosNombres || data.ApellidosNombres.trim() === '') {
            return null;
        }

        const { firstName, lastName } = parsearApellidosNombres(data.ApellidosNombres);

        log('INFO', `📋 InfoSocio (tel): "${data.ApellidosNombres}" → nombre="${firstName}" apellido="${lastName}" — ${r.ms}ms`);

        return {
            firstName,
            lastName,
            email: data.Email && data.Email.trim() !== '' ? data.Email.trim() : null,
            esSocio: data.EsSocio === 'S',
            nroDoc: data.NroDoc,
            telefono: data.Telefono && data.Telefono.trim() !== '' ? data.Telefono.trim() : null,
            apellidosNombresRaw: data.ApellidosNombres,
        };
    } catch (e) {
        log('WARN', `📋 InfoSocio (tel): Error: ${e.message}`);
        return null;
    }
}

// ============================================
// ENDPOINT: /requestEstados (Opción 2 — estado de préstamo)
// ============================================

/**
 * Consulta el estado de un préstamo por número de documento.
 * 
 * Request:  { DataRequest: { NroDoc: "4198533", Opcion: "2" } }
 * Response: { Avance, FechaSolicitud, PmoEstado, PmoNroPrd, TipoPestamo, TipoProceso }
 * 
 * PmoEstado: Pendiente | EnProceso | Confirmado | Rechazado | Anulado | Suspendido
 *   - Confirmado = desembolsado exitosamente
 *   - Anulado/Suspendido = no procedió
 * 
 * @param {string} nroDoc — Número de documento
 * @returns {object|null}
 */
async function consultarEstadoPrestamo(nroDoc) {
    if (!nroDoc) return null;

    const url = `${getAPIBase()}/requestEstados`;

    try {
        const r = await httpRequest(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            timeout: 15000,
        }, {
            DataRequest: { NroDoc: String(nroDoc).replace(/\./g, ''), Opcion: '2' },
        });

        if (r.status !== 200) return null;

        const data = JSON.parse(r.body);

        // La API devuelve campos vacíos si no hay préstamo
        if (!data || !data.PmoEstado || data.PmoEstado.trim() === '') {
            return null;
        }

        log('INFO', `📋 EstadoPréstamo: NroDoc ${nroDoc} → ${data.PmoEstado} — ${data.TipoProceso || 'N/A'} — Avance ${data.Avance} — ${r.ms}ms`);

        return {
            avance: data.Avance,
            fechaSolicitud: data.FechaSolicitud,
            estado: data.PmoEstado,         // Pendiente | EnProceso | Confirmado | Rechazado | Anulado | Suspendido
            nroPrestamo: data.PmoNroPrd,
            tipoPrestamo: data.TipoPestamo,
            tipoProceso: data.TipoProceso,
        };
    } catch (e) {
        log('WARN', `📋 EstadoPréstamo: Error NroDoc ${nroDoc}: ${e.message}`);
        return null;
    }
}

// ============================================
// MAPEO DE ESTADOS → PIPELINE
// ============================================

/**
 * Mapea PmoEstado de la API → etapa del pipeline en ARIZAR IA
 */
const ESTADO_PRESTAMO_MAP = {
    'Pendiente':    { etapa: 'nueva_solicitud',    status: 'open' },
    'EnProceso':    { etapa: 'en_analisis',        status: 'open' },
    'Confirmado':   { etapa: 'desembolsado',       status: 'won' },     // Confirmado = ya se desembolsó
    'Rechazado':    { etapa: 'rechazado',          status: 'lost' },
    'Anulado':      { etapa: 'rechazado',          status: 'lost' },
    'Suspendido':   { etapa: 'rechazado',          status: 'lost' },
};

module.exports = {
    parsearApellidosNombres,
    parsearCamposOriginales,
    capitalizar,
    consultarInfoSocio,
    consultarInfoSocioPorTelefono,
    consultarEstadoPrestamo,
    ESTADO_PRESTAMO_MAP,
};
