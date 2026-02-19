// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Bridge API V2 · Servidor Principal                  ║
// ║  Autor:  Ing. Abel Cabral R. · AVANZATEC LLC                     ║
// ║  Versión: 3.0.0 · 19 de Febrero 2026                            ║
// ║  Integración directa ARIZAR IA API V2 (sin webhooks)                  ║
// ╚══════════════════════════════════════════════════════════════════╝

const express = require('express');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ============================================
// CONFIGURACIÓN GENERAL
// ============================================

const CONFIG = {
  PORT: process.env.PORT || 3000,
  // API de la Cooperativa
  API_URL: process.env.API_URL || 'https://secure.lambare.coop.py/arizar/apigdo/request',
  API_ENVIRONMENT: process.env.API_ENVIRONMENT || 'development',
  API_MAX_RECORDS: process.env.API_MAX_RECORDS || '50',
  // Integración ARIZAR IA (API V2 directa)
  ARIZAR_API_KEY: process.env.GHL_API_KEY || '',
  ARIZAR_BASE_URL: process.env.GHL_BASE_URL || 'https://services.leadconnectorhq.com',
  ARIZAR_API_VERSION: process.env.GHL_API_VERSION || '2021-07-28',
  ARIZAR_LOCATION_ID: process.env.GHL_LOCATION_ID || '',
  // Pipeline (opcional — se detectará automáticamente si no se configura)
  ARIZAR_PIPELINE_ID: process.env.GHL_PIPELINE_ID || '',
  ARIZAR_STAGE_ID: process.env.GHL_STAGE_ID || '',
  // Polling
  POLL_INTERVAL_MS: parseInt(process.env.POLL_INTERVAL_SEC || '15') * 1000,
  POLL_INTERVAL_MIN: Math.round(parseInt(process.env.POLL_INTERVAL_SEC || '15') / 60 * 10) / 10,
  POLL_INTERVAL_SEC: parseInt(process.env.POLL_INTERVAL_SEC || '15'),
  // Autenticación del dashboard
  AUTH_USER: process.env.AUTH_USER || 'admin',
  AUTH_PASS: process.env.AUTH_PASS || 'Lambare2025',
  TZ_OFFSET: -3,
  // WhatsApp automático
  WHATSAPP_ENABLED: process.env.WHATSAPP_ENABLED !== 'false',
};

const sessions = new Map();
const DATA_DIR = '/data';
const PROCESSED_FILE = path.join(DATA_DIR, 'processed_codes.json');
const SOLICITUDES_FILE = path.join(DATA_DIR, 'solicitudes.json');
const LOG_FILE = path.join(DATA_DIR, 'activity.log');

let processedCodes = new Set();
let solicitudesDB = [];
let stats = {
  startTime: new Date().toISOString(),
  totalPolls: 0, totalSolicitudes: 0, totalNewSent: 0,
  totalDuplicatesSkipped: 0, totalErrors: 0,
  totalArizarSuccess: 0, totalArizarFailed: 0,
  totalContactosCreados: 0, totalContactosActualizados: 0,
  totalMensajesEnviados: 0, totalMensajesFallidos: 0,
  lastPollTime: null, lastPollResult: null, lastError: null,
  recentActivity: [], byTipo: {}, pollHistory: [],
  apiResponseTimes: [], arizarResponseTimes: [],
  arizarConectado: false,
  ejecutivosCount: 0,
};

// Lista de ejecutivos de cuentas (usuarios de ARIZAR IA)
let ejecutivos = [];
let ejecutivoIndex = 0;

// Contadores para control de tráfico de ARIZAR IA
let arizarRequestCount = 0;
let arizarWindowStart = Date.now();

// ============================================
// UTILIDADES GENERALES
// ============================================

function parseCookies(req) {
  const c = {}; (req.headers.cookie || '').split(';').forEach(x => { const [k, v] = x.trim().split('='); if (k) c[k] = v; }); return c;
}
function isAuth(req) { const c = parseCookies(req); return c.sid && sessions.has(c.sid); }
function authMW(req, res, next) {
  if (req.path === '/health' || req.path === '/login') return next();
  if (isAuth(req)) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'No autorizado' });
  return res.redirect('/login');
}

function getParaguayDate() {
  const n = new Date(); const py = new Date(n.getTime() + (CONFIG.TZ_OFFSET * 60 + n.getTimezoneOffset()) * 60000);
  return `${String(py.getDate()).padStart(2, '0')}-${String(py.getMonth() + 1).padStart(2, '0')}-${py.getFullYear()}`;
}
function getTimestamp() {
  const n = new Date(); const py = new Date(n.getTime() + (CONFIG.TZ_OFFSET * 60 + n.getTimezoneOffset()) * 60000);
  return py.toISOString().replace('T', ' ').substring(0, 19);
}
function log(level, msg, data) {
  const ts = getTimestamp(); console.log(`[${ts}] [${level}] ${msg}`);
  try { fs.appendFileSync(LOG_FILE, `[${ts}] [${level}] ${msg}${data ? ' | ' + JSON.stringify(data) : ''}\n`); } catch (e) { }
  stats.recentActivity.unshift({ time: ts, level, message: msg });
  if (stats.recentActivity.length > 300) stats.recentActivity.pop();
}
function loadProcessedCodes() { try { if (fs.existsSync(PROCESSED_FILE)) { processedCodes = new Set(JSON.parse(fs.readFileSync(PROCESSED_FILE, 'utf8'))); log('INFO', `Cargados ${processedCodes.size} códigos`); } } catch (e) { processedCodes = new Set(); } }
function saveProcessedCodes() { try { fs.writeFileSync(PROCESSED_FILE, JSON.stringify([...processedCodes]), 'utf8'); } catch (e) { } }
function loadSolicitudes() { try { if (fs.existsSync(SOLICITUDES_FILE)) { solicitudesDB = JSON.parse(fs.readFileSync(SOLICITUDES_FILE, 'utf8')); } } catch (e) { solicitudesDB = []; } }
function saveSolicitudes() { try { fs.writeFileSync(SOLICITUDES_FILE, JSON.stringify(solicitudesDB, null, 2), 'utf8'); } catch (e) { } }
function formatPhone(p) { if (!p) return ''; p = p.trim(); if (p.startsWith('0')) p = '+595' + p.substring(1); else if (!p.startsWith('+')) p = '+595' + p; return p; }

/**
 * Mapea TipoServicio de la API a configuración de template WhatsApp y tag
 * Basado en TEMPLATES_WHATSAPP.md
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

// ============================================
// MOTOR HTTP GENÉRICO
// ============================================

function httpRequest(url, options, body) {
  return new Promise((resolve, reject) => {
    const u = new URL(url); const lib = u.protocol === 'https:' ? https : http;
    const t0 = Date.now();
    const req = lib.request({ hostname: u.hostname, port: u.port || (u.protocol === 'https:' ? 443 : 80), path: u.pathname + u.search, method: options.method || 'POST', headers: options.headers || {}, timeout: options.timeout || 30000, rejectUnauthorized: false }, res => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => {
        const ms = Date.now() - t0;
        stats.apiResponseTimes.push({ time: getTimestamp(), ms });
        if (stats.apiResponseTimes.length > 100) stats.apiResponseTimes.shift();
        resolve({ status: res.statusCode, body: d, ms });
      });
    });
    req.on('error', reject); req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
    if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body)); req.end();
  });
}

// ============================================
// MOTOR ARIZAR IA — API V2 DIRECTA
// ============================================

/**
 * Control de tráfico para la API de ARIZAR IA
 */
async function esperarLimiteArizar() {
  const ahora = Date.now();
  if (ahora - arizarWindowStart >= 10000) {
    arizarRequestCount = 0;
    arizarWindowStart = ahora;
  }
  if (arizarRequestCount >= 95) { // Margen de seguridad (límite real: 100)
    const espera = 10000 - (ahora - arizarWindowStart) + 200;
    log('WARN', `⏳ Límite ARIZAR IA alcanzado, esperando ${espera}ms...`);
    await new Promise(r => setTimeout(r, espera));
    arizarRequestCount = 0;
    arizarWindowStart = Date.now();
  }
  arizarRequestCount++;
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
        stats.arizarResponseTimes.push({ time: getTimestamp(), ms });
        if (stats.arizarResponseTimes.length > 100) stats.arizarResponseTimes.shift();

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
      await new Promise(r => setTimeout(r, Math.pow(2, intento - 1) * 1000));
    }
  }
}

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
  stats.totalContactosCreados++;
  return r.datos.contact || r.datos;
}

/**
 * Actualiza un contacto existente en ARIZAR IA
 */
async function actualizarContactoArizar(contactId, datos) {
  const r = await peticionArizarConReintentos('PUT', `/contacts/${contactId}`, datos);
  stats.totalContactosActualizados++;
  return r.datos.contact || r.datos;
}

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

// Pipeline y etapas detectados automáticamente
let pipelineDetectado = null;
let etapasPipeline = {};

/**
 * Detecta el pipeline "Gestión de Solicitudes" y mapea las 7 etapas reales:
 *   Nueva Solicitud → Contacto Inicial → Documentación Pendiente → En Análisis → Aprobado → Desembolsado → Rechazado
 */
async function detectarPipeline() {
  if (!CONFIG.ARIZAR_API_KEY) return;

  // Si ya está configurado manualmente, usar ese
  if (CONFIG.ARIZAR_PIPELINE_ID) {
    pipelineDetectado = { id: CONFIG.ARIZAR_PIPELINE_ID };
    log('INFO', `📊 Pipeline configurado manualmente: ${CONFIG.ARIZAR_PIPELINE_ID}`);
    return;
  }

  try {
    const r = await peticionArizarConReintentos('GET', '/opportunities/pipelines', null, {
      locationId: CONFIG.ARIZAR_LOCATION_ID,
    });

    const pipelines = r.datos?.pipelines || [];

    // Buscar pipeline "Gestión de Solicitudes" o similar
    let pipeline = pipelines.find(p =>
      (p.name || '').toLowerCase().includes('solicitud') ||
      (p.name || '').toLowerCase().includes('gestion')
    );

    if (!pipeline && pipelines.length > 0) {
      pipeline = pipelines[0];
    }

    if (pipeline) {
      pipelineDetectado = pipeline;
      CONFIG.ARIZAR_PIPELINE_ID = pipeline.id;

      // Mapear etapas por nombre — coincide con las etapas reales creadas
      const stages = pipeline.stages || [];
      stages.forEach(s => {
        const nombre = (s.name || '').toLowerCase();
        // Mapeo exacto a las 7 etapas reales
        if (nombre.includes('nueva')) etapasPipeline.nueva_solicitud = s.id;
        if (nombre.includes('contacto')) etapasPipeline.contacto_inicial = s.id;
        if (nombre.includes('documentación') || nombre.includes('documentacion') || nombre.includes('pendiente'))
          etapasPipeline.documentacion_pendiente = s.id;
        if (nombre.includes('análisis') || nombre.includes('analisis'))
          etapasPipeline.en_analisis = s.id;
        if (nombre.includes('aprobado')) etapasPipeline.aprobado = s.id;
        if (nombre.includes('desembolsado')) etapasPipeline.desembolsado = s.id;
        if (nombre.includes('rechazado')) etapasPipeline.rechazado = s.id;
      });

      // Fallback por posición si no se mapearon
      if (!etapasPipeline.nueva_solicitud && stages.length >= 1) etapasPipeline.nueva_solicitud = stages[0].id;
      if (!etapasPipeline.contacto_inicial && stages.length >= 2) etapasPipeline.contacto_inicial = stages[1].id;
      if (!etapasPipeline.documentacion_pendiente && stages.length >= 3) etapasPipeline.documentacion_pendiente = stages[2].id;
      if (!etapasPipeline.en_analisis && stages.length >= 4) etapasPipeline.en_analisis = stages[3].id;
      if (!etapasPipeline.aprobado && stages.length >= 5) etapasPipeline.aprobado = stages[4].id;
      if (!etapasPipeline.desembolsado && stages.length >= 6) etapasPipeline.desembolsado = stages[5].id;
      if (!etapasPipeline.rechazado && stages.length >= 7) etapasPipeline.rechazado = stages[6].id;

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
  if (!pipelineDetectado) return;

  const stageId = etapasPipeline[etapaSLA];
  if (!stageId) return;

  try {
    // Buscar oportunidad del contacto
    const r = await peticionArizarConReintentos('GET', '/opportunities/search', null, {
      location_id: CONFIG.ARIZAR_LOCATION_ID,
      contact_id: contactId,
      pipeline_id: CONFIG.ARIZAR_PIPELINE_ID,
    });

    const oportunidades = r.datos?.opportunities || [];
    if (oportunidades.length > 0) {
      const oppId = oportunidades[0].id;
      await peticionArizarConReintentos('PUT', `/opportunities/${oppId}`, {
        stageId: stageId,
      });
      log('INFO', `📊 Oportunidad movida a etapa: ${etapaSLA} (${oppId})`);
    }
  } catch (e) {
    log('WARN', `📊 Error moviendo oportunidad: ${e.message}`);
  }
}

/**
 * Carga la lista de ejecutivos de cuentas desde ARIZAR IA
 * Filtra solo los emails configurados en EJECUTIVOS_EMAILS
 */
async function cargarEjecutivos() {
  if (!CONFIG.ARIZAR_API_KEY) return;
  try {
    const r = await peticionArizarConReintentos('GET', '/users/', null, {
      locationId: CONFIG.ARIZAR_LOCATION_ID,
    });
    const usuarios = r.datos.users || [];

    // Emails autorizados para recibir solicitudes
    const emailsAutorizados = (process.env.EJECUTIVOS_EMAILS || '')
      .split(',')
      .map(e => e.trim().toLowerCase())
      .filter(e => e.length > 0);

    // Mapeo de sucursales por email
    const sucursales = {
      'foncecasilvia010@gmail.com': 'Casa Central',
      'ariel140213@gmail.com': 'Casa Central',
      'yessicabernal89@gmail.com': 'Casa Central',
      'lizcanhete8@gmail.com': 'Casa Central',
      'martin.elias.mc@gmail.com': 'Casa Central',
      'monsetalavera206@gmail.com': 'Sucursal 1',
      'aencinaescauriza@gmail.com': 'Sucursal 1',
      'ag48au@gmail.com': 'Sucursal 1',
      'yenibritez1998@gmail.com': 'Sucursal 2',
      'ejacquet15@gmail.com': 'Sucursal 2',
      'derlisfedericoortegaflecha@gmail.com': 'Sucursal 3',
      'albrechthugo85@gmail.com': 'Sucursal 3',
      'launoemi1988@gmail.com': 'Sucursal 3',
      'sotodeisysoto24@gmail.com': 'Sucursal 4',
      'reseda.89@gmail.com': 'Sucursal 6',
      'baezjessica119@gmail.com': 'Sucursal 6',
      'tosparfranco@gmail.com': 'Sucursal 6',
      'mariceldelpuerto1994@gmail.com': 'Sucursal 7',
    };

    if (emailsAutorizados.length > 0) {
      // Filtrar solo los usuarios autorizados
      ejecutivos = usuarios
        .filter(u => u.id && u.email && emailsAutorizados.includes(u.email.toLowerCase()))
        .map(u => ({
          id: u.id,
          nombre: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
          email: u.email || '',
          sucursal: sucursales[u.email.toLowerCase()] || 'Sin asignar',
        }));
    } else {
      // Sin filtro — usar todos
      ejecutivos = usuarios.filter(u => u.id).map(u => ({
        id: u.id,
        nombre: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
        email: u.email || '',
        sucursal: sucursales[(u.email || '').toLowerCase()] || 'Sin asignar',
      }));
    }

    stats.ejecutivosCount = ejecutivos.length;
    log('INFO', `👥 ${ejecutivos.length} ejecutivo(s) de cuentas autorizados:`);
    ejecutivos.forEach((e, i) => log('INFO', `   ${i + 1}. ${e.nombre} — ${e.sucursal} (${e.email})`));
  } catch (error) {
    log('WARN', `⚠️ No se pudieron cargar ejecutivos: ${error.message}`);
    ejecutivos = [];
  }
}

/**
 * Obtiene el siguiente ejecutivo por round-robin
 */
function obtenerSiguienteEjecutivo() {
  if (ejecutivos.length === 0) return null;
  const ejecutivo = ejecutivos[ejecutivoIndex % ejecutivos.length];
  ejecutivoIndex++;
  return ejecutivo;
}

// ============================================
// ENVÍO DE WHATSAPP TEMPLATE AUTOMÁTICO
// ============================================

/**
 * Genera el mensaje de WhatsApp ESTANDARIZADO
 * Un solo mensaje para todos los tipos de solicitud.
 * No asume si es socio o no, ni si será aprobado.
 * El Codigo de solicitud viene tal cual de la API de la cooperativa.
 */
function generarMensajeWhatsApp(sol) {
  const nombre = sol.Nombre || '';
  const codigo = sol.Codigo || 'N/A';

  return `Hola ${nombre}, buenas tardes.\n\nLe escribimos de la Cooperativa Multiactiva Lambaré Ltda.\n\nHemos recibido su solicitud. Su número de referencia es #${codigo}.\n\nNuestro equipo está evaluando su caso y un asesor se comunicará con usted a la brevedad para indicarle los pasos a seguir.\n\nSi tiene alguna consulta, puede respondernos por este medio.\n\nCooperativa Multiactiva Lambaré Ltda.`;
}

/**
 * Envía un WhatsApp template al contacto via API V2 de ARIZAR IA
 * Template: confirmacion_solicitud_cooperativa
 */
async function enviarWhatsAppTemplate(contactId, sol) {
  try {
    const mensaje = generarMensajeWhatsApp(sol);

    const r = await peticionArizarConReintentos('POST', '/conversations/messages', {
      type: 'WhatsApp',
      contactId: contactId,
      message: mensaje,
    });

    stats.totalMensajesEnviados++;
    log('INFO', `📱 WhatsApp enviado a ${sol.Nombre} ${sol.Apellido} (#${sol.Codigo}) — TipoServicio: ${sol.TipoServicio}`);
    return { enviado: true, messageId: r.datos?.messageId || r.datos?.id, ms: r.ms };
  } catch (error) {
    stats.totalMensajesFallidos++;
    log('ERROR', `📱❌ WhatsApp falló para ${sol.Nombre} ${sol.Apellido} (#${sol.Codigo}): ${error.message}`);

    // Reintentar con tipo SMS como fallback
    try {
      const mensajeSMS = generarMensajeWhatsApp(sol);
      const r2 = await peticionArizarConReintentos('POST', '/conversations/messages', {
        type: 'SMS',
        contactId: contactId,
        message: mensajeSMS,
      });
      stats.totalMensajesEnviados++;
      log('INFO', `📱 SMS fallback enviado a ${sol.Nombre} ${sol.Apellido} (#${sol.Codigo})`);
      return { enviado: true, fallback: 'SMS', messageId: r2.datos?.messageId, ms: r2.ms };
    } catch (e2) {
      log('WARN', `📱❌ SMS fallback también falló: ${e2.message}`);
      return { enviado: false, error: error.message };
    }
  }
}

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
 * Crea una tarea asignada al ejecutivo para revisar la solicitud
 * La tarea vence en 24 horas
 */
async function crearTareaSolicitud(contactId, sol, ejecutivo) {
  const vencimiento = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const config = obtenerTemplateConfig(sol.TipoServicio);

  // Extraer monto si existe en los comentarios
  const monto = sol.Monto || sol.MontoSolicitado || '';

  const tarea = {
    title: `Revisar Solicitud #${sol.Codigo} - ${sol.TipoServicio || 'Servicio'}`,
    body: `📥 NUEVA SOLICITUD RECIBIDA\n` +
      `══════════════════════════════\n\n` +
      `� DATOS DEL SOLICITANTE:\n` +
      `   Nombre: ${sol.Nombre} ${sol.Apellido}\n` +
      `   Cédula: ${sol.NroDoc || 'N/A'}\n` +
      `   Teléfono: ${formatPhone(sol.Telefono)}\n` +
      `   Email: ${sol.Email || 'N/A'}\n\n` +
      `� DETALLE DE LA SOLICITUD:\n` +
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

  // Asignar al ejecutivo si existe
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
 * Envía una notificación interna en la conversación del contacto
 * El ejecutivo asignado la verá en su bandeja de ARIZAR IA
 */
async function enviarNotificacionInterna(contactId, sol, ejecutivo) {
  const config = obtenerTemplateConfig(sol.TipoServicio);
  const monto = sol.Monto || sol.MontoSolicitado || '';

  const mensaje =
    `🔔 [SISTEMA] Nueva solicitud asignada\n\n` +
    `� SOLICITUD #${sol.Codigo}\n` +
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
    await peticionArizarConReintentos('POST', '/conversations/messages', {
      type: 'Custom',
      contactId: contactId,
      message: mensaje,
      direction: 'inbound',
    });
    log('INFO', `🔔 Notificación interna enviada para #${sol.Codigo}`);
  } catch (e) {
    log('WARN', `🔔 Error enviando notificación interna: ${e.message}`);
  }
}

/**
 * Envía un email de confirmación al solicitante si tiene email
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
// SISTEMA DE TRAZABILIDAD Y SLA
// Tags como máquina de estados:
//   sla_nuevo → sla_en_revision → sla_alerta_12h → sla_vencido_24h → sla_resuelto
// ============================================

const SLA_CONFIG = {
  ALERTA_AMARILLA_HORAS: 12,
  ALERTA_ROJA_HORAS: 24,
};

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
 * Monitoreo periódico de SLA — se ejecuta en cada ciclo de polling
 * Revisa solicitudes procesadas y escala las que están vencidas
 */
async function verificarSLA() {
  if (!CONFIG.ARIZAR_API_KEY) return;

  const ahora = Date.now();
  const limiteAmarillo = SLA_CONFIG.ALERTA_AMARILLA_HORAS * 60 * 60 * 1000;
  const limiteRojo = SLA_CONFIG.ALERTA_ROJA_HORAS * 60 * 60 * 1000;

  let alertas = 0;

  for (const sol of solicitudesDB) {
    if (!sol._sla || sol._sla.estado === 'resuelto') continue;
    if (!sol._sla.contactId) continue;

    const tiempoTranscurrido = ahora - sol._sla.ingreso;

    // ALERTA ROJA: más de 24h sin resolver
    if (tiempoTranscurrido > limiteRojo && !sol._sla.alertaRoja) {
      sol._sla.alertaRoja = true;
      sol._sla.estado = 'vencido_24h';
      alertas++;

      try {
        // Agregar tag de SLA vencido
        await peticionArizarConReintentos('POST', `/contacts/${sol._sla.contactId}/tags`, {
          tags: ['sla_vencido_24h'],
        });

        // Crear tarea urgente de escalamiento
        await peticionArizarConReintentos('POST', `/contacts/${sol._sla.contactId}/tasks`, {
          title: `🔴 URGENTE: SLA Vencido — Solicitud #${sol.Codigo}`,
          body: `⚠️ Han pasado más de ${SLA_CONFIG.ALERTA_ROJA_HORAS}h sin que se contacte al solicitante.\n\n` +
            `Solicitud: #${sol.Codigo} — ${sol.TipoServicio || 'N/A'}\n` +
            `Solicitante: ${sol.Nombre} ${sol.Apellido}\n` +
            `Tel: ${formatPhone(sol.Telefono)}\n` +
            `Lo que pidió: ${sol.Comentarios || 'Sin detalle'}\n\n` +
            `ACCIÓN INMEDIATA: Contactar al solicitante YA.`,
          dueDate: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
          completed: false,
          assignedTo: sol._sla.ejecutivo?.id || undefined,
        });

        // Notificación interna urgente
        await peticionArizarConReintentos('POST', '/conversations/messages', {
          type: 'Custom',
          contactId: sol._sla.contactId,
          message: `🔴 [SLA VENCIDO] La solicitud #${sol.Codigo} tiene más de ${SLA_CONFIG.ALERTA_ROJA_HORAS}h sin atender.\n\nSolicitante: ${sol.Nombre} ${sol.Apellido}\nEjecutivo: ${sol._sla.ejecutivo?.nombre || 'N/A'}\n\n⚠️ Requiere atención INMEDIATA.`,
          direction: 'inbound',
        });

        // Agregar nota de escalamiento
        await peticionArizarConReintentos('POST', `/contacts/${sol._sla.contactId}/notes`, {
          body: `[${getTimestamp()}] [SLA] ⚠️ ALERTA ROJA: ${SLA_CONFIG.ALERTA_ROJA_HORAS}h sin contactar al solicitante. Solicitud #${sol.Codigo}. Ejecutivo asignado: ${sol._sla.ejecutivo?.nombre || 'N/A'}.`,
        });

        // Mover oportunidad a etapa "vencido" en pipeline
        await moverOportunidadEtapa(sol._sla.contactId, 'rechazado');

        log('WARN', `🔴 SLA VENCIDO: #${sol.Codigo} — ${sol.Nombre} — ${SLA_CONFIG.ALERTA_ROJA_HORAS}h sin atender`);
      } catch (e) {
        log('WARN', `🔴 Error procesando SLA rojo #${sol.Codigo}: ${e.message}`);
      }
    }
    // ALERTA AMARILLA: más de 12h sin resolver
    else if (tiempoTranscurrido > limiteAmarillo && !sol._sla.alertaAmarilla) {
      sol._sla.alertaAmarilla = true;
      sol._sla.estado = 'alerta_12h';
      alertas++;

      try {
        // Agregar tag de alerta
        await peticionArizarConReintentos('POST', `/contacts/${sol._sla.contactId}/tags`, {
          tags: ['sla_alerta_12h'],
        });

        // Crear tarea de seguimiento
        await peticionArizarConReintentos('POST', `/contacts/${sol._sla.contactId}/tasks`, {
          title: `🟡 Seguimiento: Solicitud #${sol.Codigo} sin atender (12h)`,
          body: `Han pasado ${SLA_CONFIG.ALERTA_AMARILLA_HORAS}h desde que se recibió la solicitud.\n\n` +
            `Solicitud: #${sol.Codigo} — ${sol.TipoServicio || 'N/A'}\n` +
            `Solicitante: ${sol.Nombre} ${sol.Apellido}\n` +
            `Lo que pidió: ${sol.Comentarios || 'Sin detalle'}\n\n` +
            `Por favor contactar al solicitante lo antes posible.`,
          dueDate: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
          completed: false,
          assignedTo: sol._sla.ejecutivo?.id || undefined,
        });

        // Notificación interna
        await peticionArizarConReintentos('POST', '/conversations/messages', {
          type: 'Custom',
          contactId: sol._sla.contactId,
          message: `🟡 [SLA ALERTA] La solicitud #${sol.Codigo} lleva ${SLA_CONFIG.ALERTA_AMARILLA_HORAS}h sin atender.\n\nEjecutivo: ${sol._sla.ejecutivo?.nombre || 'N/A'}\nPor favor contactar al solicitante.`,
          direction: 'inbound',
        });

        // Mover oportunidad a etapa "alerta" en pipeline
        await moverOportunidadEtapa(sol._sla.contactId, 'en_analisis');

        log('WARN', `🟡 SLA ALERTA: #${sol.Codigo} — ${sol.Nombre} — ${SLA_CONFIG.ALERTA_AMARILLA_HORAS}h sin atender`);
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
// AUTOMATIZACIONES AVANZADAS
// ============================================

/**
 * Marca la conversación del contacto como no leída
 * Para que aparezca en la bandeja de entrada del ejecutivo
 */
async function marcarConversacionNoLeida(contactId) {
  try {
    // Buscar conversación del contacto
    const r = await peticionArizarConReintentos('GET', '/conversations/search', null, {
      contactId: contactId,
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
 * El tag "workflow_nueva_solicitud" puede usarse como trigger de workflow en GHL
 */
async function dispararWorkflow(contactId, sol) {
  try {
    // Agregar tag que actúa como trigger de workflow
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
 * Préstamos → Alta | Ahorro → Media | Consultas → Baja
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

  // Clasificar si es socio o no basado en datos disponibles
  if (sol.EsSocio === true || sol.EsSocio === 'S') {
    tags.push('es_socio');
  } else if (sol.EsSocio === false || sol.EsSocio === 'N') {
    tags.push('no_socio');
  }

  // Tag por sucursal si podemos inferirla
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

// ============================================
// FUNCIÓN PRINCIPAL: ENVIAR A ARIZAR IA (API V2)
// Automatización completa con trazabilidad y SLA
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

    // 2. Preparar datos del contacto
    const datosContacto = {
      firstName: sol.Nombre || '',
      lastName: sol.Apellido || '',
      phone: telefono,
      email: sol.Email || '',
      source: 'API Cooperativa Lambaré',
      tags: [sol.TipoServicio || 'Otros'],
      customFields: [],
    };

    // Asignar ejecutivo al contacto
    if (ejecutivo) {
      datosContacto.assignedTo = ejecutivo.id;
    }

    // Campos personalizados
    if (sol.NroDoc) datosContacto.customFields.push({ key: 'cedula', value: sol.NroDoc });
    if (sol.Codigo) datosContacto.customFields.push({ key: 'codigo_solicitud', value: String(sol.Codigo) });
    if (sol.TipoServicio) datosContacto.customFields.push({ key: 'tipo_servicio', value: sol.TipoServicio });
    if (sol.Comentarios) datosContacto.customFields.push({ key: 'detalle_solicitud', value: sol.Comentarios });
    if (sol.FechaSolicitud) datosContacto.customFields.push({ key: 'fecha_solicitud', value: sol.FechaSolicitud });

    // 3. Buscar contacto existente (por teléfono o email)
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
      log('INFO', `🔄 Contacto actualizado: ${sol.Nombre} ${sol.Apellido} (${contactId})${ejecutivo ? ' → ' + ejecutivo.nombre : ''}`);
    } else {
      const nuevo = await crearContactoArizar(datosContacto);
      contactId = nuevo?.id;
      log('INFO', `🆕 Contacto creado: ${sol.Nombre} ${sol.Apellido} (${contactId})${ejecutivo ? ' → Asignado a: ' + ejecutivo.nombre : ''}`);
    }

    // 4. Crear oportunidad en pipeline (auto-detectado o manual)
    if ((CONFIG.ARIZAR_PIPELINE_ID || pipelineDetectado) && contactId) {
      try {
        const pipeId = CONFIG.ARIZAR_PIPELINE_ID || pipelineDetectado?.id;
        const stageId = etapasPipeline.nueva_solicitud || CONFIG.ARIZAR_STAGE_ID || undefined;

        // Extraer monto si existe
        const monto = sol.Monto || sol.MontoSolicitado || 0;

        await crearOportunidadArizar({
          pipelineId: pipeId,
          stageId: stageId,
          name: `#${sol.Codigo} — ${sol.TipoServicio || 'Servicio'} — ${sol.Nombre} ${sol.Apellido}`,
          contactId: contactId,
          status: 'open',
          monetaryValue: typeof monto === 'number' ? monto : 0,
        });
        log('INFO', `💰 Oportunidad creada: #${sol.Codigo} en pipeline "${pipelineDetectado?.name || 'manual'}"`);
      } catch (e) {
        log('WARN', `💰 No se pudo crear oportunidad: ${e.message}`);
      }
    }

    // 5. Enviar WhatsApp template automáticamente
    let msgResult = { enviado: false };
    if (contactId && CONFIG.WHATSAPP_ENABLED) {
      // Esperar 2 segundos para que ARIZAR IA procese el contacto
      await new Promise(r => setTimeout(r, 2000));
      msgResult = await enviarWhatsAppTemplate(contactId, sol);

      // Si el WhatsApp se envió, mover a "Contacto Inicial" automáticamente
      if (msgResult.enviado) {
        await moverOportunidadEtapa(contactId, 'contacto_inicial');
        log('INFO', `📊 Pipeline: #${sol.Codigo} → Contacto Inicial (WhatsApp enviado)`);
      }
    } else if (contactId && !CONFIG.WHATSAPP_ENABLED) {
      log('INFO', `📱 WhatsApp desactivado — no se envió mensaje a ${sol.Nombre} (#${sol.Codigo})`);
    }

    // 6. Asignar tags según tipo de servicio
    if (contactId) {
      await asignarTagsSolicitud(contactId, sol);
    }

    // 7. Agregar nota de auditoría al contacto
    if (contactId) {
      await agregarNotaContacto(contactId, sol, accion);
    }

    // 8. Crear tarea para el ejecutivo (revisar solicitud en 24h)
    if (contactId) {
      await crearTareaSolicitud(contactId, sol, ejecutivo);
    }

    // 9. Enviar notificación interna al ejecutivo
    if (contactId) {
      await enviarNotificacionInterna(contactId, sol, ejecutivo);
    }

    // 10. Enviar email de confirmación al solicitante (si tiene email)
    if (contactId && sol.Email) {
      await enviarEmailConfirmacion(contactId, sol);
    }

    // 11. Clasificar solicitud (prioridad + tipo de socio)
    if (contactId) {
      await clasificarSolicitud(contactId, sol);
    }

    // 12. Marcar conversación como no leída (aparece en bandeja del ejecutivo)
    if (contactId) {
      await marcarConversacionNoLeida(contactId);
    }

    // 13. Disparar workflow de ARIZAR IA (tag trigger)
    if (contactId) {
      await dispararWorkflow(contactId, sol);
    }

    // 14. Registrar datos SLA para seguimiento
    registrarSLAIngreso(sol);
    sol._sla.contactId = contactId;
    sol._sla.ejecutivo = ejecutivo;
    sol._sla.estado = 'contacto_inicial';

    const ms = Date.now() - t0;
    log('INFO', `✅ ARIZAR IA: ${sol.Nombre} ${sol.Apellido} — ${accion} — ${ejecutivo ? ejecutivo.nombre + ' (' + ejecutivo.sucursal + ')' : 'N/A'} — 📱${msgResult.enviado ? '✅' : '❌'} 📧${sol.Email ? '✅' : '—'} — ${ms}ms`);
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
  const r = await httpRequest(CONFIG.API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, timeout: 30000 },
    { DataRequest: { FechaString: fecha, NumVal1: CONFIG.API_MAX_RECORDS, StringVal1: CONFIG.API_ENVIRONMENT } });
  if (r.status !== 200) throw new Error(`API error ${r.status}`);
  const sol = JSON.parse(r.body);
  if (!Array.isArray(sol)) throw new Error('Respuesta no es array');
  log('INFO', `API OK — ${sol.length} resultado(s) — ${r.ms}ms`);
  return sol;
}

// ============================================
// CICLO DE POLLING
// ============================================

async function pollCycle() {
  stats.totalPolls++; stats.lastPollTime = getTimestamp();
  log('INFO', `═══ POLL #${stats.totalPolls} ═══`);
  try {
    const solicitudes = await fetchSolicitudes();
    stats.totalSolicitudes += solicitudes.length;
    let nc = 0, dc = 0;
    for (const sol of solicitudes) {
      if (!sol.Codigo) continue;
      if (processedCodes.has(sol.Codigo)) { dc++; continue; }
      log('INFO', `🆕 #${sol.Codigo}: ${sol.Nombre} ${sol.Apellido} — ${sol.TipoServicio}`);
      let st = 'pendiente';
      try {
        const r = await sendToArizarIA(sol);
        if (r.skipped) {
          st = 'sin_api';
        } else if (r.status >= 200 && r.status < 300) {
          st = 'enviado';
          stats.totalArizarSuccess++;
        } else {
          st = 'error';
          stats.totalArizarFailed++;
        }
      } catch (e) { st = 'error'; stats.totalArizarFailed++; stats.totalErrors++; }
      solicitudesDB.unshift({ ...sol, _processedAt: getTimestamp(), _status: st, _phone: formatPhone(sol.Telefono) });
      stats.byTipo[sol.TipoServicio || 'Otros'] = (stats.byTipo[sol.TipoServicio || 'Otros'] || 0) + 1;
      processedCodes.add(sol.Codigo); nc++; stats.totalNewSent++;
    }
    stats.totalDuplicatesSkipped += dc;
    saveProcessedCodes(); saveSolicitudes();
    const result = { total: solicitudes.length, new: nc, duplicates: dc, timestamp: getTimestamp() };
    stats.lastPollResult = result;
    stats.pollHistory.push({ time: getTimestamp(), total: solicitudes.length, new: nc, dup: dc });
    if (stats.pollHistory.length > 50) stats.pollHistory.shift();
    log('INFO', `═══ ${solicitudes.length} total, ${nc} nuevas, ${dc} dup ═══`);

    // Verificar SLA en cada ciclo de polling
    await verificarSLA();

    return result;
  } catch (e) {
    stats.totalErrors++; stats.lastError = { message: e.message, time: getTimestamp() };
    stats.lastPollResult = { error: e.message, timestamp: getTimestamp() };
    log('ERROR', `Poll error: ${e.message}`);
    return null;
  }
}

// ============================================
// VERIFICAR CONEXIÓN ARIZAR IA AL INICIAR
// ============================================

async function verificarConexionArizar() {
  if (!CONFIG.ARIZAR_API_KEY) {
    log('WARN', '⚠️ ARIZAR IA API no configurada — las solicitudes se procesarán sin enviar a ARIZAR IA');
    return;
  }
  try {
    const r = await peticionArizar('GET', '/locations/' + CONFIG.ARIZAR_LOCATION_ID);
    const nombre = r.datos.location?.name || r.datos.name || 'Sub-cuenta OK';
    stats.arizarConectado = true;
    log('INFO', `✅ ARIZAR IA conectado: ${nombre}`);
    log('INFO', `📍 Location ID: ${CONFIG.ARIZAR_LOCATION_ID}`);
  } catch (error) {
    log('ERROR', `❌ Error conectando a ARIZAR IA: ${error.message}`);
    log('WARN', 'Las solicitudes se procesarán pero NO se enviarán a ARIZAR IA');
  }
}

// ============================================
// RUTAS EXPRESS
// ============================================

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(authMW);

app.get('/health', (req, res) => res.json({
  status: 'ok', uptime: Math.floor(process.uptime()) + 's',
  timestamp: getTimestamp(), arizarConectado: stats.arizarConectado,
  version: '3.0.0'
}));

app.get('/login', (req, res) => { res.send(loginPage(req.query.error ? 'Usuario o contraseña incorrectos' : '')); });
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (username === CONFIG.AUTH_USER && password === CONFIG.AUTH_PASS) {
    const sid = crypto.randomBytes(24).toString('hex');
    sessions.set(sid, { user: username, created: Date.now() });
    res.setHeader('Set-Cookie', `sid=${sid}; HttpOnly; Path=/; Max-Age=86400`);
    return res.redirect('/');
  }
  res.redirect('/login?error=1');
});
app.get('/logout', (req, res) => { const c = parseCookies(req); if (c.sid) sessions.delete(c.sid); res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/; Max-Age=0'); res.redirect('/login'); });

app.get('/api/stats', (req, res) => {
  const mem = process.memoryUsage();
  const avgArizar = stats.arizarResponseTimes.length ? Math.round(stats.arizarResponseTimes.reduce((a, b) => a + b.ms, 0) / stats.arizarResponseTimes.length) : 0;
  res.json({
    ...stats, uptime: Math.floor(process.uptime()), pollInterval: CONFIG.POLL_INTERVAL_MIN,
    arizarActivo: !!CONFIG.ARIZAR_API_KEY && stats.arizarConectado,
    apiUrl: CONFIG.API_URL, environment: CONFIG.API_ENVIRONMENT,
    maxRecords: CONFIG.API_MAX_RECORDS, memoryMB: Math.round(mem.heapUsed / 1024 / 1024),
    processedCodesCount: processedCodes.size, solicitudesCount: solicitudesDB.length,
    avgResponseTime: stats.apiResponseTimes.length ? Math.round(stats.apiResponseTimes.reduce((a, b) => a + b.ms, 0) / stats.apiResponseTimes.length) : 0,
    avgArizarResponseTime: avgArizar,
    integracion: 'ARIZAR IA V2 Directa',
    mensajesEnviados: stats.totalMensajesEnviados,
    mensajesFallidos: stats.totalMensajesFallidos,
  });
});
app.get('/api/solicitudes', (req, res) => {
  let data = solicitudesDB;
  if (req.query.tipo) data = data.filter(s => s.TipoServicio === req.query.tipo);
  if (req.query.status) data = data.filter(s => s._status === req.query.status);
  if (req.query.search) { const q = req.query.search.toLowerCase(); data = data.filter(s => (s.Nombre + ' ' + s.Apellido + ' ' + s.NroDoc + ' ' + s.Codigo + ' ' + (s.Email || '') + ' ' + (s.Comentarios || '')).toLowerCase().includes(q)); }
  res.json({ total: data.length, data: data.slice(0, 200) });
});
app.get('/api/solicitud/:codigo', (req, res) => { const s = solicitudesDB.find(x => x.Codigo == req.params.codigo); s ? res.json(s) : res.status(404).json({ error: 'No encontrada' }); });
app.post('/api/poll', async (req, res) => { const r = await pollCycle(); res.json({ success: !!r, result: r }); });
app.get('/api/logs', (req, res) => res.json(stats.recentActivity.slice(0, 150)));
app.delete('/api/processed', (req, res) => { const c = processedCodes.size; processedCodes.clear(); saveProcessedCodes(); log('INFO', `Duplicados reiniciados (${c})`); res.json({ cleared: c }); });
app.get('/api/export/csv', (req, res) => {
  const header = 'Codigo,Nombre,Apellido,NroDoc,Telefono,Email,TipoServicio,Comentarios,FechaSolicitud,Estado,Procesado\n';
  const rows = solicitudesDB.map(s => [s.Codigo, s.Nombre, s.Apellido, s.NroDoc, s._phone || s.Telefono, s.Email, s.TipoServicio, `"${(s.Comentarios || '').replace(/"/g, '""')}"`, s.FechaSolicitud, s._status, s._processedAt].join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv'); res.setHeader('Content-Disposition', `attachment; filename=solicitudes_${getParaguayDate()}.csv`);
  res.send(header + rows);
});
app.post('/api/solicitud/:codigo/note', (req, res) => {
  const s = solicitudesDB.find(x => x.Codigo == req.params.codigo);
  if (!s) return res.status(404).json({ error: 'No encontrada' });
  if (!s._notes) s._notes = [];
  s._notes.push({ text: req.body.note, time: getTimestamp() });
  saveSolicitudes();
  res.json({ ok: true });
});

// Nuevo endpoint: estado de la conexión ARIZAR IA
app.get('/api/arizar/estado', async (req, res) => {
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
// WEBHOOK: Recibir estados desde la cooperativa
// Listo para cuando GDO implemente el envío de estados
// ============================================

/**
 * Mapeo de estados de la cooperativa → etapas del pipeline + acciones
 */
const ESTADO_PIPELINE_MAP = {
  'PENDIENTE': { etapa: 'nueva_solicitud', status: 'open' },
  'CONTACTO_INICIAL': { etapa: 'contacto_inicial', status: 'open' },
  'DOCUMENTACION_PENDIENTE': { etapa: 'documentacion_pendiente', status: 'open' },
  'EN_ANALISIS': { etapa: 'en_analisis', status: 'open' },
  'APROBADO': { etapa: 'aprobado', status: 'open' },
  'DESEMBOLSADO': { etapa: 'desembolsado', status: 'won' },
  'RECHAZADO': { etapa: 'rechazado', status: 'lost' },
  'CANCELADO': { etapa: 'rechazado', status: 'lost' },
};

/**
 * Procesa un cambio de estado recibido de la cooperativa
 */
async function procesarCambioEstado(data) {
  const { Codigo, Estado, FechaEstado, MontoAprobado, MotivoRechazo, Observaciones } = data;

  // Buscar la solicitud en nuestra base local
  const sol = solicitudesDB.find(s => s.Codigo == Codigo);
  if (!sol) {
    log('WARN', `⚡ Webhook: Solicitud #${Codigo} no encontrada en base local`);
    return { procesado: false, motivo: 'Solicitud no encontrada' };
  }

  const contactId = sol._sla?.contactId;
  if (!contactId) {
    log('WARN', `⚡ Webhook: Solicitud #${Codigo} sin contactId`);
    return { procesado: false, motivo: 'Sin contacto vinculado' };
  }

  const estadoAnterior = sol._sla?.estado || 'desconocido';
  log('INFO', `⚡ Webhook: #${Codigo} — ${estadoAnterior} → ${Estado}`);

  // 1. Mover pipeline
  const mapeo = ESTADO_PIPELINE_MAP[Estado];
  if (mapeo) {
    await moverOportunidadEtapa(contactId, mapeo.etapa);

    // Si es won o lost, actualizar status de la oportunidad
    if (mapeo.status === 'won' || mapeo.status === 'lost') {
      try {
        const r = await peticionArizarConReintentos('GET', '/opportunities/search', null, {
          location_id: CONFIG.ARIZAR_LOCATION_ID,
          contact_id: contactId,
          pipeline_id: CONFIG.ARIZAR_PIPELINE_ID,
        });
        const opps = r.datos?.opportunities || [];
        if (opps.length > 0) {
          const updateData = { status: mapeo.status };
          if (MontoAprobado) updateData.monetaryValue = MontoAprobado;
          await peticionArizarConReintentos('PUT', `/opportunities/${opps[0].id}`, updateData);
        }
      } catch (e) { log('WARN', `⚡ Error actualizando oportunidad: ${e.message}`); }
    }
  }

  // 2. Agregar tag del nuevo estado
  try {
    await peticionArizarConReintentos('POST', `/contacts/${contactId}/tags`, {
      tags: [`estado_${Estado.toLowerCase()}`],
    });
  } catch (e) { /* silenciar */ }

  // 3. Agregar nota de auditoría
  try {
    await peticionArizarConReintentos('POST', `/contacts/${contactId}/notes`, {
      body: `[${getTimestamp()}] [ESTADO] Solicitud #${Codigo} cambió de ${estadoAnterior} → ${Estado}${Observaciones ? '. Obs: ' + Observaciones : ''}`,
    });
  } catch (e) { /* silenciar */ }

  // 4. Crear tarea según el estado
  if (Estado === 'APROBADO') {
    try {
      await peticionArizarConReintentos('POST', `/contacts/${contactId}/tasks`, {
        title: `✅ Coordinar desembolso — Solicitud #${Codigo}`,
        body: `El crédito fue aprobado${MontoAprobado ? ' por Gs. ' + MontoAprobado.toLocaleString('es-PY') : ''}.\nCoordenar firma de contrato y desembolso con el socio.`,
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        completed: false,
        assignedTo: sol._sla?.ejecutivo?.id || undefined,
      });
    } catch (e) { /* silenciar */ }
  }

  if (Estado === 'DOCUMENTACION_PENDIENTE' && data.DocumentosFaltantes) {
    try {
      const docs = data.DocumentosFaltantes.join(', ');
      await peticionArizarConReintentos('POST', `/contacts/${contactId}/tasks`, {
        title: `📄 Docs faltantes — Solicitud #${Codigo}`,
        body: `Documentos pendientes: ${docs}`,
        dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        completed: false,
        assignedTo: sol._sla?.ejecutivo?.id || undefined,
      });
    } catch (e) { /* silenciar */ }
  }

  // 5. Actualizar SLA local
  if (sol._sla) {
    sol._sla.estado = Estado.toLowerCase();
    if (Estado === 'DESEMBOLSADO' || Estado === 'RECHAZADO' || Estado === 'CANCELADO') {
      sol._sla.estado = 'resuelto';
    }
  }

  // 6. Actualizar estado en DB local
  sol._estadoGDO = Estado;
  sol._fechaEstado = FechaEstado || new Date().toISOString();
  saveSolicitudes();

  log('INFO', `⚡ Webhook procesado: #${Codigo} → ${Estado}`);
  return { procesado: true, codigo: Codigo, estado: Estado, contactId };
}

// Endpoint webhook — listo para recibir estados de la cooperativa
app.post('/webhook/estado-solicitud', async (req, res) => {
  try {
    const data = req.body;

    // Validación básica
    if (!data.Codigo || !data.Estado) {
      return res.status(400).json({ error: 'Faltan campos requeridos: Codigo, Estado' });
    }

    // Validar que el estado es válido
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
app.post('/webhook/estados-batch', async (req, res) => {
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

// API de SLA — métricas de trazabilidad
app.get('/api/sla', (req, res) => {
  const ahora = Date.now();
  const slaStats = {
    total: 0,
    nuevas: 0,
    en_revision: 0,
    alerta_12h: 0,
    vencido_24h: 0,
    resueltas: 0,
    sin_sla: 0,
    tiempoPromedioAtencion: 0,
    solicitudesPorEjecutivo: {},
    solicitudesPorSucursal: {},
    detalle: [],
  };

  for (const sol of solicitudesDB) {
    slaStats.total++;

    if (!sol._sla) {
      slaStats.sin_sla++;
      continue;
    }

    const estado = sol._sla.estado;
    if (estado === 'nuevo') slaStats.nuevas++;
    else if (estado === 'en_revision') slaStats.en_revision++;
    else if (estado === 'alerta_12h') slaStats.alerta_12h++;
    else if (estado === 'vencido_24h') slaStats.vencido_24h++;
    else if (estado === 'resuelto') slaStats.resueltas++;

    // Por ejecutivo
    const ej = sol._sla.ejecutivo?.nombre || 'Sin asignar';
    slaStats.solicitudesPorEjecutivo[ej] = (slaStats.solicitudesPorEjecutivo[ej] || 0) + 1;

    // Detalle
    const horasTranscurridas = Math.round((ahora - sol._sla.ingreso) / 3600000 * 10) / 10;
    slaStats.detalle.push({
      codigo: sol.Codigo,
      nombre: `${sol.Nombre} ${sol.Apellido}`,
      tipo: sol.TipoServicio,
      ejecutivo: ej,
      estado: estado,
      estadoGDO: sol._estadoGDO || 'N/A',
      horasTranscurridas,
      alertaAmarilla: sol._sla.alertaAmarilla,
      alertaRoja: sol._sla.alertaRoja,
    });
  }

  res.json(slaStats);
});

// API pipeline info
app.get('/api/pipeline', (req, res) => {
  res.json({
    pipeline: pipelineDetectado ? {
      id: pipelineDetectado.id,
      nombre: pipelineDetectado.name,
      etapas: (pipelineDetectado.stages || []).map(s => ({ id: s.id, nombre: s.name })),
    } : null,
    etapasMapeadas: etapasPipeline,
    webhookActivo: true,
    webhookUrl: '/webhook/estado-solicitud',
    estadosAceptados: Object.keys(ESTADO_PIPELINE_MAP),
  });
});

app.get('/', (req, res) => res.send(dashboardPage()));

// Login page generator
function loginPage(errorMsg) {
  const err = errorMsg ? `<div class="error">${errorMsg}</div>` : '';
  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARIZAR IA — Acceso</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Inter',sans-serif;min-height:100vh;display:flex;align-items:center;justify-content:center;
background:#020817;overflow:hidden;position:relative}
body::before{content:'';position:absolute;width:700px;height:700px;border-radius:50%;
background:radial-gradient(circle,rgba(123,63,228,.18),transparent 70%);top:-250px;right:-150px;animation:orb1 15s ease-in-out infinite}
body::after{content:'';position:absolute;width:600px;height:600px;border-radius:50%;
background:radial-gradient(circle,rgba(59,130,246,.14),transparent 70%);bottom:-200px;left:-150px;animation:orb2 18s ease-in-out infinite}
@keyframes orb1{0%,100%{transform:translate(0,0)}50%{transform:translate(30px,20px)}}
@keyframes orb2{0%,100%{transform:translate(0,0)}50%{transform:translate(-20px,-30px)}}
.grid-bg{position:fixed;inset:0;background-image:linear-gradient(rgba(123,63,228,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(123,63,228,.03) 1px,transparent 1px);background-size:60px 60px}
.login-container{position:relative;z-index:10;width:440px}
.login-card{background:rgba(15,23,42,.75);backdrop-filter:blur(40px) saturate(1.8);border:1px solid rgba(123,63,228,.15);
border-radius:28px;padding:52px 44px;box-shadow:0 30px 80px rgba(0,0,0,.5),0 0 120px rgba(123,63,228,.06)}
.logo-area{text-align:center;margin-bottom:40px}
.logo-img{height:48px;margin-bottom:18px;filter:drop-shadow(0 4px 12px rgba(123,63,228,.3))}
.logo-area .sub{font-size:.78rem;color:#64748b;margin-top:4px;display:flex;align-items:center;justify-content:center;gap:6px}
.logo-area .dot{width:6px;height:6px;border-radius:50%;background:#7B3FE4;animation:pulse 2s infinite}
@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(123,63,228,.4)}50%{box-shadow:0 0 0 8px rgba(123,63,228,0)}}
.divider{height:1px;background:linear-gradient(90deg,transparent,rgba(123,63,228,.2),transparent);margin:0 0 28px}
.form-group{margin-bottom:22px}
.form-group label{display:block;font-size:.72rem;font-weight:600;color:#94a3b8;margin-bottom:8px;text-transform:uppercase;letter-spacing:.8px}
.form-group input{width:100%;padding:15px 18px;background:rgba(2,8,23,.7);border:1.5px solid rgba(51,65,85,.5);
border-radius:14px;color:#e2e8f0;font-size:.88rem;font-family:'Inter',sans-serif;outline:none;transition:all .3s}
.form-group input:focus{border-color:#7B3FE4;box-shadow:0 0 0 4px rgba(123,63,228,.1)}
.form-group input::placeholder{color:#475569}
.btn-login{width:100%;padding:15px;background:linear-gradient(135deg,#7B3FE4,#3B82F6);border:none;
border-radius:14px;color:#fff;font-size:.92rem;font-weight:700;cursor:pointer;transition:all .3s;
box-shadow:0 6px 25px rgba(123,63,228,.3);margin-top:10px;position:relative;overflow:hidden}
.btn-login:hover{transform:translateY(-2px);box-shadow:0 10px 35px rgba(123,63,228,.4)}
.btn-login:active{transform:translateY(0)}
.error{background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.2);border-radius:12px;padding:12px 16px;
margin-bottom:20px;color:#f87171;font-size:.82rem;text-align:center}
.footer{text-align:center;margin-top:28px;font-size:.66rem;color:#334155;line-height:1.6}
.footer a{color:#7B3FE4;text-decoration:none}
.particles{position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:1}
.particle{position:absolute;border-radius:50%;animation:float linear infinite}
@keyframes float{0%{transform:translateY(100vh) scale(0);opacity:0}10%{opacity:1}90%{opacity:1}100%{transform:translateY(-10vh) scale(1);opacity:0}}
</style></head><body>
<div class="grid-bg"></div>
<div class="particles" id="p"></div>
<div class="login-container">
<div class="login-card">
<div class="logo-area">
<img src="https://arizar-ia.cloud/logo-dark.png" alt="ARIZAR IA" class="logo-img">
<div class="sub"><span class="dot"></span> Panel de Monitoreo — Cooperativa Lambaré</div>
</div>
<div class="divider"></div>
${err}
<form method="POST" action="/login">
<div class="form-group"><label>Usuario</label><input type="text" name="username" placeholder="Ingresá tu usuario" autofocus required></div>
<div class="form-group"><label>Contraseña</label><input type="password" name="password" placeholder="••••••••" required></div>
<button type="submit" class="btn-login">Iniciar Sesión →</button>
</form>
<div class="footer">
© 2026 <a href="https://arizar-ia.cloud" target="_blank">ARIZAR IA</a> · AVANZATEC LLC<br>
Cooperativa Lambaré Ltda. · Sistema de Integración API v2.0
</div>
</div></div>
<script>
const p=document.getElementById('p');
for(let i=0;i<25;i++){const d=document.createElement('div');d.className='particle';
const s=2+Math.random()*3;const c=Math.random()>.5?'rgba(123,63,228,':'rgba(59,130,246,';
d.style.cssText='left:'+Math.random()*100+'%;width:'+s+'px;height:'+s+'px;background:'+c+(0.2+Math.random()*0.3)+');animation-duration:'+(10+Math.random()*15)+'s;animation-delay:'+Math.random()*10+'s';
p.appendChild(d);}
</script></body></html>`;
}

// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Dashboard CSS v3.0 PREMIUM + SIDEBAR               ║
// ║  Autor:  Ing. Abel Cabral R. · AVANZATEC LLC                     ║
// ║  Versión: 3.0.0 · 19 de Febrero 2026                            ║
// ╚══════════════════════════════════════════════════════════════════╝
function getCSS() {
  return `
:root{
  --bg:#05080f;--surface:rgba(15,23,42,.85);--card:rgba(17,24,39,.7);--card2:#1e293b;
  --border:rgba(139,92,246,.06);--border-h:rgba(139,92,246,.18);
  --purple:#8B5CF6;--purple-d:#6D28D9;--blue:#3B82F6;--green:#10B981;--red:#ef4444;
  --yellow:#f59e0b;--cyan:#06b6d4;--pink:#ec4899;
  --text:#f1f5f9;--text2:#94a3b8;--text3:#64748b;--white:#fff;
  --glass:rgba(15,23,42,.55);--glass-border:rgba(148,163,184,.06);
  --shadow-sm:0 2px 8px rgba(0,0,0,.3);
  --shadow-md:0 8px 30px rgba(0,0,0,.4);
  --shadow-lg:0 20px 60px rgba(0,0,0,.5);
  --shadow-glow:0 0 40px rgba(139,92,246,.06);
  --radius:16px;--radius-sm:10px;--radius-xs:7px;
  --sb-width:260px;--sb-collapsed:68px;
}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Inter',system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--text);
  min-height:100vh;overflow-x:hidden;
  background-image:
    radial-gradient(ellipse 80% 50% at 50% -20%, rgba(139,92,246,.07) 0%, transparent 50%),
    radial-gradient(ellipse 60% 40% at 80% 50%, rgba(59,130,246,.03) 0%, transparent 50%),
    radial-gradient(ellipse 60% 40% at 20% 80%, rgba(16,185,129,.02) 0%, transparent 50%);
  background-attachment:fixed;
}
::-webkit-scrollbar{width:5px;height:5px}::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:linear-gradient(var(--purple),var(--blue));border-radius:3px}
::selection{background:rgba(139,92,246,.3);color:var(--white)}

@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,.5)}50%{box-shadow:0 0 0 8px rgba(16,185,129,0)}}
@keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@keyframes slideUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
@keyframes scaleIn{from{opacity:0;transform:scale(.95)}to{opacity:1;transform:scale(1)}}
@keyframes glowPulse{0%,100%{opacity:.04}50%{opacity:.1}}
@keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}

/* ================================ */
/*  SIDEBAR                         */
/* ================================ */
.sidebar{
  position:fixed;left:0;top:0;bottom:0;width:var(--sb-width);z-index:200;
  background:rgba(8,12,24,.92);
  border-right:1px solid var(--glass-border);
  backdrop-filter:blur(30px);-webkit-backdrop-filter:blur(30px);
  display:flex;flex-direction:column;
  transition:width .3s cubic-bezier(.4,0,.2,1);
  box-shadow:4px 0 40px rgba(0,0,0,.4),inset -1px 0 0 rgba(139,92,246,.04);
  overflow:hidden;
}
.sidebar.collapsed{width:var(--sb-collapsed)}
.sidebar.collapsed .sb-text,
.sidebar.collapsed .sb-brand,
.sidebar.collapsed .sb-section-label,
.sidebar.collapsed .sb-badge,
.sidebar.collapsed .sb-footer-info,
.sidebar.collapsed .sb-version,
.sidebar.collapsed .sb-author{opacity:0;width:0;overflow:hidden;white-space:nowrap}

.sb-header{
  display:flex;align-items:center;gap:12px;padding:20px 18px;
  border-bottom:1px solid var(--glass-border);flex-shrink:0;
}
.sb-logo{height:30px;filter:drop-shadow(0 2px 12px rgba(139,92,246,.35));transition:all .3s;flex-shrink:0}
.sb-logo:hover{filter:drop-shadow(0 2px 20px rgba(139,92,246,.6))}
.sb-brand{font-size:.88rem;color:var(--text2);white-space:nowrap;transition:all .3s;letter-spacing:-.3px}
.sb-brand strong{color:var(--white);font-weight:800}

.sb-section-label{
  font-size:.6rem;font-weight:700;text-transform:uppercase;letter-spacing:1.2px;
  color:var(--text3);padding:20px 20px 6px;white-space:nowrap;transition:all .3s;
}

.sb-nav{display:flex;flex-direction:column;gap:2px;padding:0 10px}
.sb-link{
  display:flex;align-items:center;gap:12px;padding:10px 10px;
  border-radius:var(--radius-sm);color:var(--text3);text-decoration:none;
  font-size:.8rem;font-weight:500;white-space:nowrap;
  transition:all .25s cubic-bezier(.4,0,.2,1);position:relative;
}
.sb-link:hover{background:rgba(139,92,246,.06);color:var(--text);
  box-shadow:0 2px 12px rgba(139,92,246,.06)}
.sb-link.active{background:linear-gradient(135deg,rgba(139,92,246,.12),rgba(59,130,246,.08));
  color:var(--purple);font-weight:600;
  box-shadow:0 2px 16px rgba(139,92,246,.1),inset 0 0 0 1px rgba(139,92,246,.1)}
.sb-link.active::before{content:'';position:absolute;left:0;top:20%;bottom:20%;width:3px;
  background:linear-gradient(var(--purple),var(--blue));border-radius:0 3px 3px 0}
.sb-icon{width:20px;height:20px;flex-shrink:0;stroke-width:1.8}
.sb-text{transition:all .3s;overflow:hidden;white-space:nowrap}
.sb-badge{margin-left:auto;background:rgba(139,92,246,.12);color:var(--purple);
  padding:1px 7px;border-radius:8px;font-size:.64rem;font-weight:700;
  transition:all .3s;flex-shrink:0}
.sb-dot{width:7px;height:7px;border-radius:50%;margin-left:auto;transition:all .3s;flex-shrink:0}
.sb-dot.on{background:var(--green);box-shadow:0 0 8px var(--green)}
.sb-dot.off{background:var(--red);box-shadow:0 0 6px rgba(239,68,68,.3)}

.sb-footer{
  margin-top:auto;padding:14px;border-top:1px solid var(--glass-border);flex-shrink:0;
}
.sb-footer-info{display:flex;flex-direction:column;gap:2px;margin-bottom:10px;transition:all .3s;overflow:hidden}
.sb-version{font-size:.6rem;color:var(--purple);font-weight:700;letter-spacing:.5px}
.sb-author{font-size:.62rem;color:var(--text3)}
.sb-logout{
  display:flex;align-items:center;gap:10px;padding:9px 10px;
  border-radius:var(--radius-sm);color:var(--red);text-decoration:none;
  font-size:.78rem;font-weight:500;transition:all .25s;
}
.sb-logout:hover{background:rgba(239,68,68,.08);box-shadow:0 2px 12px rgba(239,68,68,.08)}

/* TOGGLE BUTTON */
.sb-toggle{
  position:fixed;top:16px;left:calc(var(--sb-width) + 12px);z-index:201;
  width:36px;height:36px;border-radius:var(--radius-sm);border:1px solid var(--glass-border);
  background:var(--glass);color:var(--text2);cursor:pointer;
  display:flex;align-items:center;justify-content:center;
  transition:all .3s cubic-bezier(.4,0,.2,1);
  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
  box-shadow:var(--shadow-sm);
}
.sb-toggle:hover{background:rgba(139,92,246,.1);color:var(--purple);border-color:var(--border-h);
  box-shadow:var(--shadow-md)}
.sidebar.collapsed ~ .sb-toggle{left:calc(var(--sb-collapsed) + 12px)}

/* ================================ */
/*  APP WRAPPER + TOPBAR             */
/* ================================ */
.app-wrapper{
  margin-left:var(--sb-width);min-height:100vh;display:flex;flex-direction:column;
  transition:margin-left .3s cubic-bezier(.4,0,.2,1);
}
.app-wrapper.expanded{margin-left:var(--sb-collapsed)}

.topbar{
  background:var(--glass);border-bottom:1px solid var(--glass-border);
  padding:0 28px;height:60px;display:flex;align-items:center;justify-content:space-between;
  position:sticky;top:0;z-index:100;
  backdrop-filter:blur(24px) saturate(1.2);-webkit-backdrop-filter:blur(24px) saturate(1.2);
  box-shadow:0 4px 24px rgba(0,0,0,.3),inset 0 1px 0 rgba(255,255,255,.02);
}
.topbar-left{display:flex;align-items:center;gap:14px}
.page-title{font-size:1.05rem;font-weight:700;letter-spacing:-.3px}
.topbar-sub{font-size:.72rem;color:var(--text3);font-weight:500;
  padding-left:14px;border-left:1px solid var(--glass-border)}
.topbar-right{display:flex;align-items:center;gap:10px}

.arizar-chip{display:flex;align-items:center;gap:6px;padding:5px 12px;border-radius:20px;
  font-size:.7rem;font-weight:600;background:var(--glass);border:1px solid var(--glass-border);
  transition:all .3s}
.arizar-dot{width:7px;height:7px;border-radius:50%;transition:all .3s}
.arizar-dot.on{background:var(--green);box-shadow:0 0 8px var(--green);animation:pulse 2s infinite}
.arizar-dot.off{background:var(--red);box-shadow:0 0 6px rgba(239,68,68,.3)}

.live{display:flex;align-items:center;gap:7px;background:rgba(16,185,129,.06);
  border:1px solid rgba(16,185,129,.1);border-radius:20px;padding:5px 12px;
  font-size:.7rem;font-weight:600;color:var(--green);box-shadow:0 0 20px rgba(16,185,129,.04)}
.live-dot{width:6px;height:6px;border-radius:50%;background:var(--green);animation:pulse 2s infinite}
.cd-badge,.mem-badge{background:var(--glass);border:1px solid var(--glass-border);border-radius:20px;
  padding:5px 12px;font-size:.68rem;font-variant-numeric:tabular-nums;
  backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.cd-badge{color:var(--text3)}.mem-badge{color:var(--cyan)}

/* SECTIONS */
.main-content{flex:1;padding:24px 28px 0;animation:fadeIn .4s ease}
.section{display:none;animation:fadeIn .35s ease}
.section.active{display:block}

/* FOOTER */
.footer{background:var(--glass);border-top:1px solid var(--glass-border);margin-top:32px;padding:20px 28px;
  backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);
  margin-left:var(--sb-width);transition:margin-left .3s cubic-bezier(.4,0,.2,1)}
.footer.expanded{margin-left:var(--sb-collapsed)}
.footer-inner{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
.footer-left{display:flex;align-items:center;gap:10px}
.footer-logo{height:22px;opacity:.4;transition:opacity .3s}.footer-logo:hover{opacity:.7}
.footer-text{font-size:.68rem;color:var(--text3);line-height:1.5}
.footer-text a{color:var(--purple);text-decoration:none;transition:color .2s}.footer-text a:hover{color:var(--blue)}
.footer-right{font-size:.64rem;color:#334155;text-transform:uppercase;letter-spacing:.5px}

/* STATS CARDS */
.stats-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin-bottom:22px}
.stat{
  background:var(--glass);border:1px solid var(--glass-border);border-radius:var(--radius);
  padding:18px;transition:all .35s cubic-bezier(.4,0,.2,1);position:relative;overflow:hidden;
  backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
  box-shadow:var(--shadow-sm);animation:slideUp .4s ease backwards;
}
.stat:nth-child(1){animation-delay:.03s}.stat:nth-child(2){animation-delay:.06s}.stat:nth-child(3){animation-delay:.09s}
.stat:nth-child(4){animation-delay:.12s}.stat:nth-child(5){animation-delay:.15s}.stat:nth-child(6){animation-delay:.18s}
.stat:nth-child(7){animation-delay:.21s}.stat:nth-child(8){animation-delay:.24s}
.stat:hover{border-color:var(--border-h);transform:translateY(-4px);
  box-shadow:var(--shadow-md),var(--shadow-glow)}
.stat .top{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.stat .icon{width:36px;height:36px;border-radius:var(--radius-sm);display:flex;align-items:center;justify-content:center;
  font-size:.95rem;box-shadow:var(--shadow-sm);transition:transform .3s}
.stat:hover .icon{transform:scale(1.1) rotate(-5deg)}
.stat .value{font-size:1.75rem;font-weight:800;letter-spacing:-1px;line-height:1}
.stat .label{font-size:.7rem;color:var(--text3);margin-top:5px;font-weight:500}
.stat .glow{position:absolute;top:-30px;right:-30px;width:120px;height:120px;border-radius:50%;
  filter:blur(50px);opacity:.05;animation:glowPulse 4s ease infinite;transition:opacity .3s}
.stat:hover .glow{opacity:.12}

/* BUTTONS */
.actions{display:flex;gap:8px;margin-bottom:22px;flex-wrap:wrap}
.btn{padding:9px 18px;border:none;border-radius:var(--radius-sm);font-size:.76rem;font-weight:600;
  cursor:pointer;transition:all .3s cubic-bezier(.4,0,.2,1);display:inline-flex;align-items:center;gap:5px;
  font-family:'Inter',sans-serif;position:relative;overflow:hidden}
.btn::after{content:'';position:absolute;inset:0;background:linear-gradient(rgba(255,255,255,.08),transparent);
  opacity:0;transition:opacity .3s}
.btn:hover::after{opacity:1}
.btn:hover{transform:translateY(-2px)}.btn:active{transform:translateY(0) scale(.98)}
.btn-primary{background:linear-gradient(135deg,var(--purple),var(--blue));color:var(--white);
  box-shadow:0 4px 20px rgba(139,92,246,.2),0 1px 3px rgba(0,0,0,.2)}
.btn-primary:hover{box-shadow:0 8px 30px rgba(139,92,246,.3)}
.btn-ghost{background:var(--glass);color:var(--text2);border:1px solid var(--glass-border);
  backdrop-filter:blur(10px)}
.btn-ghost:hover{border-color:var(--border-h);color:var(--text);box-shadow:var(--shadow-sm)}
.btn:disabled{opacity:.4;cursor:not-allowed;transform:none!important}

/* GRID */
.grid2{display:grid;grid-template-columns:2fr 1fr;gap:16px;margin-bottom:16px}
.grid3{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px}
@media(max-width:1100px){.grid2,.grid3{grid-template-columns:1fr}}
@media(max-width:768px){
  .sidebar{width:var(--sb-collapsed)}.sidebar .sb-text,.sidebar .sb-brand,.sidebar .sb-section-label,
  .sidebar .sb-badge,.sidebar .sb-footer-info{opacity:0;width:0;overflow:hidden}
  .app-wrapper,.footer{margin-left:var(--sb-collapsed)}
  .sb-toggle{left:calc(var(--sb-collapsed) + 8px)}
  .topbar-sub{display:none}.topbar{padding:0 16px}.main-content{padding:16px}
  .stats-row{grid-template-columns:repeat(2,1fr)}
}
@media(max-width:480px){.stats-row{grid-template-columns:1fr}.sidebar{width:0;border:none}
  .app-wrapper,.footer{margin-left:0}.sb-toggle{left:8px}}

/* PANELS */
.panel{
  background:var(--glass);border:1px solid var(--glass-border);border-radius:var(--radius);
  overflow:hidden;transition:all .35s cubic-bezier(.4,0,.2,1);
  backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
  box-shadow:var(--shadow-sm);
}
.panel:hover{border-color:var(--border-h);box-shadow:var(--shadow-md),var(--shadow-glow)}
.ph{padding:14px 18px;display:flex;align-items:center;justify-content:space-between;
  border-bottom:1px solid var(--glass-border);background:rgba(15,23,42,.25)}
.ph h2{font-size:.82rem;font-weight:700;display:flex;align-items:center;gap:7px}
.ph .bc{background:rgba(139,92,246,.08);color:var(--purple);padding:3px 10px;border-radius:8px;
  font-size:.68rem;font-weight:700;box-shadow:inset 0 1px 0 rgba(255,255,255,.04)}
.pb{padding:0}.pb.pad{padding:14px 18px}

/* CONTACT STATS */
.contact-stats{display:flex;gap:16px;justify-content:space-around;padding:8px 0}
.cs-item{display:flex;align-items:center;gap:10px}
.cs-icon{width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;
  font-size:1.1rem;box-shadow:var(--shadow-sm);transition:transform .3s}
.cs-item:hover .cs-icon{transform:scale(1.15) rotate(-5deg)}
.cs-data{display:flex;flex-direction:column}.cs-num{font-size:1.4rem;font-weight:800;letter-spacing:-1px;line-height:1}
.cs-label{font-size:.66rem;color:var(--text3);margin-top:2px;font-weight:500}

/* TABLE */
.table-wrap{overflow-x:auto;max-height:560px;overflow-y:auto}
table{width:100%;border-collapse:collapse;font-size:.76rem}
thead{position:sticky;top:0;z-index:5}
thead th{background:rgba(8,12,24,.95);padding:10px 12px;text-align:left;font-size:.66rem;font-weight:600;
  text-transform:uppercase;letter-spacing:.7px;color:var(--text3);
  border-bottom:1px solid var(--glass-border);backdrop-filter:blur(10px)}
tbody tr{border-bottom:1px solid rgba(139,92,246,.02);transition:all .2s;cursor:pointer}
tbody tr:hover{background:rgba(139,92,246,.04);box-shadow:inset 3px 0 0 var(--purple)}
tbody td{padding:10px 12px;white-space:nowrap}
.nc{display:flex;flex-direction:column}.nc .p{font-weight:600;color:var(--text)}.nc .s{font-size:.66rem;color:var(--text3);margin-top:1px}

/* BADGES */
.badge{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:var(--radius-xs);
  font-size:.66rem;font-weight:600;transition:all .2s;box-shadow:var(--shadow-sm)}
.badge:hover{transform:translateY(-1px)}
.b-ok{background:rgba(16,185,129,.08);color:var(--green);border:1px solid rgba(16,185,129,.12)}
.b-warn{background:rgba(245,158,11,.08);color:var(--yellow);border:1px solid rgba(245,158,11,.12)}
.b-err{background:rgba(239,68,68,.08);color:var(--red);border:1px solid rgba(239,68,68,.12)}
.b-info{background:rgba(59,130,246,.08);color:var(--blue);border:1px solid rgba(59,130,246,.12)}
.b-purple{background:rgba(139,92,246,.08);color:var(--purple);border:1px solid rgba(139,92,246,.12)}

/* CHARTS */
.chart-bars{padding:14px 18px;display:flex;flex-direction:column;gap:12px}
.cb{display:flex;align-items:center;gap:10px;animation:slideUp .4s ease backwards}
.cb:nth-child(1){animation-delay:.05s}.cb:nth-child(2){animation-delay:.1s}.cb:nth-child(3){animation-delay:.15s}
.cb .n{width:95px;font-size:.72rem;color:var(--text2);text-align:right;flex-shrink:0;font-weight:500}
.cb .track{flex:1;height:30px;background:rgba(5,8,15,.5);border-radius:var(--radius-xs);overflow:hidden;
  box-shadow:inset 0 2px 4px rgba(0,0,0,.3)}
.cb .fill{height:100%;border-radius:var(--radius-xs);display:flex;align-items:center;padding:0 12px;
  font-size:.68rem;font-weight:700;color:var(--white);transition:width 1s cubic-bezier(.4,0,.2,1);
  min-width:fit-content;box-shadow:0 2px 8px rgba(0,0,0,.2)}
.cb .v{width:34px;font-size:.85rem;font-weight:800;text-align:center;flex-shrink:0}

/* LOG */
.log-list{max-height:450px;overflow-y:auto;padding:10px 14px}
.li{padding:5px 0;font-family:'JetBrains Mono','Fira Code','SF Mono',monospace;font-size:.68rem;line-height:1.5;
  border-bottom:1px solid rgba(139,92,246,.02);display:flex;gap:8px;transition:background .15s}
.li:hover{background:rgba(139,92,246,.02)}.li .t{color:var(--text3);flex-shrink:0;font-weight:500}
.li.INFO .m{color:var(--green)}.li.WARN .m{color:var(--yellow)}.li.ERROR .m{color:var(--red)}

/* MODAL */
.modal-ov{display:none;position:fixed;inset:0;background:rgba(5,8,15,.75);z-index:1000;
  align-items:center;justify-content:center;
  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.modal-ov.on{display:flex}
.modal{background:rgba(8,12,24,.95);border:1px solid var(--border-h);border-radius:20px;
  width:640px;max-width:95vw;max-height:85vh;overflow-y:auto;padding:24px;
  backdrop-filter:blur(30px);-webkit-backdrop-filter:blur(30px);
  box-shadow:var(--shadow-lg),0 0 80px rgba(139,92,246,.06);
  animation:scaleIn .3s cubic-bezier(.4,0,.2,1)}
.mt{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px}
.mt h3{font-size:1.05rem;font-weight:700}
.mc{width:32px;height:32px;border-radius:var(--radius-xs);border:1px solid var(--glass-border);
  background:var(--glass);color:var(--text3);font-size:1rem;cursor:pointer;display:flex;
  align-items:center;justify-content:center;transition:all .25s}
.mc:hover{background:rgba(239,68,68,.1);color:var(--red);border-color:rgba(239,68,68,.2);
  transform:rotate(90deg);box-shadow:0 0 15px rgba(239,68,68,.08)}

.modal-section{margin-bottom:16px}
.ms-title{font-size:.78rem;font-weight:700;color:var(--text2);margin-bottom:8px;padding-left:4px;display:flex;align-items:center;gap:6px}
.dg{display:grid;gap:1px;background:var(--glass-border);border-radius:12px;overflow:hidden;box-shadow:var(--shadow-sm)}
.dr{display:grid;grid-template-columns:160px 1fr;background:rgba(8,12,24,.9)}
.dr .dk{padding:10px 14px;font-size:.72rem;color:var(--text3);font-weight:500;background:rgba(15,23,42,.5);border-right:1px solid var(--glass-border)}
.dr .dv{padding:10px 14px;font-size:.8rem;font-weight:500}
.dr:hover{background:rgba(139,92,246,.02)}

.note-area{margin-top:16px;padding:14px;background:rgba(15,23,42,.4);border-radius:12px;border:1px solid var(--glass-border)}
.note-area h4{font-size:.78rem;font-weight:600;margin-bottom:10px;color:var(--text2)}
.note-input{display:flex;gap:8px}
.note-input input{flex:1;padding:9px 14px;background:rgba(5,8,15,.5);border:1px solid var(--glass-border);
  border-radius:var(--radius-xs);color:var(--text);font-size:.78rem;font-family:'Inter',sans-serif;
  outline:none;transition:all .25s}
.note-input input:focus{border-color:var(--purple);box-shadow:0 0 15px rgba(139,92,246,.08)}
.note-input button{padding:9px 16px;background:linear-gradient(135deg,var(--purple),var(--blue));
  color:var(--white);border:none;border-radius:var(--radius-xs);font-size:.72rem;font-weight:600;
  cursor:pointer;transition:all .25s;box-shadow:0 2px 10px rgba(139,92,246,.15)}
.note-input button:hover{transform:translateY(-1px);box-shadow:0 4px 15px rgba(139,92,246,.25)}
.notes-list{margin-top:10px;max-height:120px;overflow-y:auto}
.note-item{padding:7px 0;border-bottom:1px solid var(--glass-border);font-size:.72rem;
  padding-left:8px;border-left:2px solid transparent;transition:all .2s}
.note-item:hover{background:rgba(139,92,246,.02);border-left-color:var(--purple)}
.note-item .nt{color:var(--text3);font-size:.66rem;margin-top:2px}

/* TOAST */
.toast{position:fixed;bottom:24px;right:24px;background:rgba(8,12,24,.95);border:1px solid var(--border-h);
  border-radius:14px;padding:14px 20px;font-size:.82rem;z-index:2000;font-weight:500;
  box-shadow:var(--shadow-lg),0 0 40px rgba(139,92,246,.06);
  backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);
  transform:translateX(140%);transition:transform .5s cubic-bezier(.175,.885,.32,1.275)}
.toast.show{transform:translateX(0)}

.search{background:rgba(5,8,15,.5);border:1px solid var(--glass-border);border-radius:var(--radius-xs);
  padding:8px 12px;color:var(--text);font-size:.76rem;outline:none;font-family:'Inter',sans-serif;
  transition:all .25s;backdrop-filter:blur(10px)}
.search:focus{border-color:var(--purple);box-shadow:0 0 15px rgba(139,92,246,.08)}
.search::placeholder{color:var(--text3)}
select.search{appearance:none;padding-right:28px;cursor:pointer;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 8px center}

.empty{text-align:center;padding:40px 18px;color:var(--text3)}.empty .big{font-size:2.4rem;margin-bottom:10px}
.speed{display:flex;align-items:center;gap:8px;padding:10px 0}
.speed-bar{flex:1;height:8px;background:rgba(5,8,15,.5);border-radius:4px;overflow:hidden;box-shadow:inset 0 1px 3px rgba(0,0,0,.3)}
.speed-fill{height:100%;border-radius:4px;transition:width .6s cubic-bezier(.4,0,.2,1);box-shadow:0 0 6px currentColor}
.wa-link{display:inline-flex;align-items:center;gap:4px;color:#25d366;text-decoration:none;
  font-size:.72rem;font-weight:600;padding:3px 8px;border-radius:6px;
  background:rgba(37,211,102,.06);border:1px solid rgba(37,211,102,.08);transition:all .25s}
.wa-link:hover{background:rgba(37,211,102,.12);box-shadow:0 2px 10px rgba(37,211,102,.1);transform:translateY(-1px)}
.config-row{display:flex;justify-content:space-between;padding:8px 2px;border-bottom:1px solid var(--glass-border);font-size:.78rem;transition:background .15s}
.config-row:last-child{border:none}.config-row:hover{background:rgba(139,92,246,.02)}
.config-row .ck{color:var(--text3);font-weight:500}.config-row .cv{font-weight:600;text-align:right}
.sparkline{display:flex;align-items:end;gap:3px;height:32px}
.sparkline .bar{width:7px;border-radius:3px;background:linear-gradient(to top,var(--purple),var(--blue));
  transition:height .4s cubic-bezier(.4,0,.2,1);min-height:2px;box-shadow:0 0 4px rgba(139,92,246,.15);opacity:.8}
.sparkline .bar:hover{opacity:1;transform:scaleY(1.1);box-shadow:0 0 10px rgba(139,92,246,.25)}
`;
}

// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Dashboard HTML v3.0 PREMIUM + SIDEBAR               ║
// ║  Autor:  Ing. Abel Cabral R. · AVANZATEC LLC                     ║
// ║  Versión: 3.0.0 · 19 de Febrero 2026                            ║
// ╚══════════════════════════════════════════════════════════════════╝
function getHTML(POLL_INTERVAL_MS) {
  return `
<!-- SIDEBAR PREMIUM -->
<aside class="sidebar" id="sidebar">
  <div class="sb-header">
    <img src="https://arizar-ia.cloud/logo-dark.png" alt="ARIZAR IA" class="sb-logo" id="sbLogo">
    <span class="sb-brand" id="sbBrand">ARIZAR <strong>IA</strong></span>
  </div>

  <div class="sb-section-label">PRINCIPAL</div>
  <nav class="sb-nav">
    <a href="#" class="sb-link active" onclick="navTo('dashboard');return false" data-section="dashboard">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
      <span class="sb-text">Dashboard</span>
    </a>
    <a href="#" class="sb-link" onclick="navTo('solicitudes');return false" data-section="solicitudes">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
      <span class="sb-text">Solicitudes</span>
      <span class="sb-badge" id="sbSolCount">0</span>
    </a>
    <a href="#" class="sb-link" onclick="navTo('actividad');return false" data-section="actividad">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
      <span class="sb-text">Actividad</span>
    </a>
    <a href="#" class="sb-link" onclick="navTo('pipeline');return false" data-section="pipeline">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 20h20"/><path d="M5 20V8l5-4 5 4v12"/><path d="M10 20v-4h5v4"/></svg>
      <span class="sb-text">Pipeline / SLA</span>
      <span class="sb-badge" id="sbSlaCount">0</span>
    </a>
  </nav>

  <div class="sb-section-label">INTEGRACIÓN</div>
  <nav class="sb-nav">
    <a href="#" class="sb-link" onclick="navTo('arizar');return false" data-section="arizar">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
      <span class="sb-text">ARIZAR IA</span>
      <span class="sb-dot" id="sbArizarDot"></span>
    </a>
    <a href="#" class="sb-link" onclick="testArizar();return false">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.55a11 11 0 0114.08 0"/><path d="M1.42 9a16 16 0 0121.16 0"/><path d="M8.53 16.11a6 6 0 016.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>
      <span class="sb-text">Probar Conexión</span>
    </a>
  </nav>

  <div class="sb-section-label">HERRAMIENTAS</div>
  <nav class="sb-nav">
    <a href="#" class="sb-link" onclick="exportCSV();return false">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
      <span class="sb-text">Exportar CSV</span>
    </a>
    <a href="#" class="sb-link" onclick="clearCodes();return false">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
      <span class="sb-text">Reiniciar Dup.</span>
    </a>
  </nav>

  <!-- sidebar footer -->
  <div class="sb-footer">
    <div class="sb-footer-info">
      <span class="sb-version">v3.0</span>
      <span class="sb-author">Ing. Abel Cabral R.</span>
    </div>
    <a href="/logout" class="sb-logout">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
      <span class="sb-text">Cerrar Sesión</span>
    </a>
  </div>
</aside>

<!-- SIDEBAR TOGGLE -->
<button class="sb-toggle" id="sbToggle" onclick="toggleSidebar()">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
</button>

<!-- MAIN WRAPPER -->
<div class="app-wrapper" id="appWrapper">
  <!-- TOP BAR -->
  <header class="topbar">
    <div class="topbar-left">
      <h1 class="page-title" id="pageTitle">📊 Dashboard</h1>
      <span class="topbar-sub">Cooperativa Lambaré Ltda.</span>
    </div>
    <div class="topbar-right">
      <div class="arizar-chip" id="arizarChip">
        <div class="arizar-dot off" id="arizarDotTop"></div>
        <span id="arizarChipText">ARIZAR IA</span>
      </div>
      <div class="mem-badge" id="memBadge">💾 --MB</div>
      <div class="cd-badge" id="cd">⏱ --:--</div>
      <div class="live"><div class="live-dot"></div>EN VIVO</div>
    </div>
  </header>

  <div class="main-content">

    <!-- ==================== SECTION: DASHBOARD ==================== -->
    <div class="section active" id="sec-dashboard">

      <div class="actions">
        <button class="btn btn-primary" id="btnPoll" onclick="doPoll()">🔄 Consultar API Ahora</button>
        <button class="btn btn-ghost" onclick="refreshAll()">📊 Refrescar Datos</button>
      </div>

      <div class="stats-row" id="statsRow"></div>

      <div class="grid3">
        <div class="panel">
          <div class="ph"><h2>⚡ Rendimiento API</h2><span class="bc" id="avgMs">--ms</span></div>
          <div class="pb pad" id="speedPanel"></div>
        </div>
        <div class="panel">
          <div class="ph"><h2>📈 Historial de Polls</h2></div>
          <div class="pb pad"><div class="sparkline" id="sparkline"></div></div>
        </div>
      </div>

      <div class="grid2">
        <div class="panel">
          <div class="ph"><h2>📊 Distribución por Servicio</h2></div>
          <div class="chart-bars" id="chartBars"></div>
        </div>
        <div class="panel">
          <div class="ph"><h2>⚙️ Configuración</h2></div>
          <div class="pb pad" id="cfgPanel"></div>
        </div>
      </div>
    </div>

    <!-- ==================== SECTION: ARIZAR IA ==================== -->
    <div class="section" id="sec-arizar">

      <div class="grid3">
        <div class="panel">
          <div class="ph"><h2>🔌 Estado ARIZAR IA</h2><span class="bc" id="arizarBadge">--</span></div>
          <div class="pb pad" id="arizarPanel"><div class="empty"><div class="big">⏳</div><p>Verificando...</p></div></div>
        </div>
        <div class="panel">
          <div class="ph"><h2>👥 Contactos Procesados</h2></div>
          <div class="pb pad" id="contactPanel">
            <div class="contact-stats">
              <div class="cs-item"><div class="cs-icon" style="background:rgba(16,185,129,.08)">🆕</div>
                <div class="cs-data"><span class="cs-num" id="cCreados">0</span><span class="cs-label">Creados</span></div></div>
              <div class="cs-item"><div class="cs-icon" style="background:rgba(59,130,246,.08)">🔄</div>
                <div class="cs-data"><span class="cs-num" id="cActualizados">0</span><span class="cs-label">Actualizados</span></div></div>
              <div class="cs-item"><div class="cs-icon" style="background:rgba(239,68,68,.08)">❌</div>
                <div class="cs-data"><span class="cs-num" id="cFallidos">0</span><span class="cs-label">Fallidos</span></div></div>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="ph"><h2>📡 Velocidad ARIZAR IA</h2></div>
        <div class="pb pad" id="arizarSpeedPanel"><div class="empty"><p>Sin datos aún</p></div></div>
      </div>
    </div>

    <!-- ==================== SECTION: SOLICITUDES ==================== -->
    <div class="section" id="sec-solicitudes">
      <div class="panel" id="solP">
        <div class="ph">
          <h2>📋 Solicitudes <span class="bc" id="solC">0</span></h2>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <select class="search" id="fTipo" onchange="loadSol()"><option value="">Todos servicios</option></select>
            <select class="search" id="fStatus" onchange="loadSol()">
              <option value="">Todos estados</option>
              <option value="enviado">✅ Sincronizado</option>
              <option value="error">❌ Error</option>
              <option value="sin_api">⚠️ Sin API</option>
            </select>
            <input type="text" class="search" placeholder="🔍 Buscar nombre, CI, código..." id="sBox" oninput="loadSol()" style="width:220px">
          </div>
        </div>
        <div class="pb"><div class="table-wrap" id="tWrap"></div></div>
      </div>
    </div>

    <!-- ==================== SECTION: ACTIVIDAD ==================== -->
    <div class="section" id="sec-actividad">
      <div class="panel" id="logP">
        <div class="ph"><h2>📜 Registro de Actividad</h2><span class="bc" id="logC">0</span></div>
        <div class="log-list" id="logList"></div>
      </div>
    </div>

    <!-- ==================== SECTION: PIPELINE / SLA ==================== -->
    <div class="section" id="sec-pipeline">

      <!-- Pipeline Visual -->
      <div class="panel">
        <div class="ph"><h2>📊 Pipeline — Gestión de Solicitudes</h2></div>
        <div class="pb pad">
          <div class="pipeline-track" id="pipelineTrack"></div>
        </div>
      </div>

      <!-- SLA Summary Cards -->
      <div class="stats-row" id="slaCards"></div>

      <div class="grid2">
        <!-- Por Ejecutivo -->
        <div class="panel">
          <div class="ph"><h2>👥 Por Ejecutivo</h2></div>
          <div class="chart-bars" id="ejChart"></div>
        </div>
        <!-- SLA Detalle -->
        <div class="panel">
          <div class="ph"><h2>⏱️ SLA Detalle</h2><span class="bc" id="slaTotal">0</span></div>
          <div class="pb"><div class="table-wrap" id="slaTable"></div></div>
        </div>
      </div>
    </div>

  </div>
</div>

<!-- FOOTER -->
<footer class="footer" id="appFooter">
  <div class="footer-inner">
    <div class="footer-left">
      <img src="https://arizar-ia.cloud/logo-dark.png" alt="ARIZAR IA" class="footer-logo">
      <div class="footer-text">
        © 2026 <a href="https://arizar-ia.cloud" target="_blank">ARIZAR IA</a> · Cooperativa Lambaré Ltda.<br>
        Integración ARIZAR IA API V2 Directa · v3.0 · Ing. Abel Cabral R.
      </div>
    </div>
    <div class="footer-right">AVANZATEC LLC · soporte@arizar-ia.cloud</div>
  </div>
</footer>

<!-- MODAL -->
<div class="modal-ov" id="modal" onclick="if(event.target===this)closeModal()">
  <div class="modal" id="modalC"></div>
</div>
<div class="toast" id="toast"></div>
<audio id="notifSound" preload="auto"><source src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2telezo=" type="audio/wav"></audio>

<script>
let allSol=[],lastPoll=null,prevCount=0;
function toast(m,ms=3000){const t=document.getElementById('toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),ms)}
function openModal(h){document.getElementById('modalC').innerHTML=h;document.getElementById('modal').classList.add('on')}
function closeModal(){document.getElementById('modal').classList.remove('on')}
function exportCSV(){window.open('/api/export/csv','_blank');toast('📥 Descargando CSV...')}

// ===== SIDEBAR NAVIGATION =====
function toggleSidebar(){
  document.getElementById('sidebar').classList.toggle('collapsed');
  document.getElementById('appWrapper').classList.toggle('expanded');
  document.getElementById('appFooter').classList.toggle('expanded');
  localStorage.setItem('sb_collapsed',document.getElementById('sidebar').classList.contains('collapsed'));
}
// Restore sidebar state
if(localStorage.getItem('sb_collapsed')==='true'){
  document.getElementById('sidebar').classList.add('collapsed');
  document.getElementById('appWrapper').classList.add('expanded');
  document.getElementById('appFooter').classList.add('expanded');
}

function navTo(section){
  document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.sb-link').forEach(l=>l.classList.remove('active'));
  const sec=document.getElementById('sec-'+section);
  if(sec) sec.classList.add('active');
  const link=document.querySelector('[data-section="'+section+'"]');
  if(link) link.classList.add('active');
  const titles={'dashboard':'📊 Dashboard','solicitudes':'📋 Solicitudes','actividad':'📜 Actividad','pipeline':'📊 Pipeline / SLA','arizar':'🔌 ARIZAR IA'};
  document.getElementById('pageTitle').textContent=titles[section]||section;
  if(section==='pipeline') loadPipeline();
  window.scrollTo({top:0,behavior:'smooth'});
}

// ===== BADGES & HELPERS =====
const stBadge=s=>{
  if(s==='enviado') return '<span class="badge b-ok">✅ Sincronizado</span>';
  if(s==='sin_api') return '<span class="badge b-warn">⚠️ Sin API</span>';
  return '<span class="badge b-err">❌ Error</span>';
};
const tipoColores={'Préstamos':'#8B5CF6','Ahorros':'#10B981','Seguros':'#3B82F6','Tarjetas':'#f59e0b','Inversiones':'#06b6d4','Otros':'#64748b'};
const tBadge=t=>{const tipo=t||'Otros';const color=tipoColores[tipo]||'#8B5CF6';
  return '<span class="badge" style="background:'+color+'12;color:'+color+';border:1px solid '+color+'25">'+tipo+'</span>'};
const fmtFecha=f=>{if(!f) return '—';try{const d=new Date(f);return d.toLocaleDateString('es-PY',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}catch(e){return f}};
const extraerMonto=c=>{if(!c) return null;const m=c.match(/([\\.\\d,]+)\\s*(Gs|guaraní)/i);if(m) return m[1]+' Gs.';const m2=c.match(/monto de\\s*([\\.\\d,]+)/i);return m2?m2[1]+' Gs.':null};
const waLink=p=>p?'<a class="wa-link" href="https://wa.me/'+p.replace(/[^0-9]/g,'')+'" target="_blank">💬 WhatsApp</a>':'';

// ===== LOAD STATS =====
async function loadStats(){
  const s=await(await fetch('/api/stats')).json();
  const h=Math.floor(s.uptime/3600),m=Math.floor((s.uptime%3600)/60);
  const items=[
    {v:s.totalPolls,l:'Consultas API',icon:'📡',c:'var(--purple)',bg:'rgba(139,92,246,.06)'},
    {v:s.totalNewSent,l:'Procesadas',icon:'📤',c:'var(--green)',bg:'rgba(16,185,129,.06)'},
    {v:s.totalArizarSuccess||0,l:'ARIZAR IA OK',icon:'✅',c:'var(--cyan)',bg:'rgba(6,182,212,.06)'},
    {v:s.totalSolicitudes,l:'Total Recibidas',icon:'📋',c:'var(--blue)',bg:'rgba(59,130,246,.06)'},
    {v:s.totalDuplicatesSkipped,l:'Duplicadas',icon:'🔄',c:'var(--yellow)',bg:'rgba(245,158,11,.06)'},
    {v:s.totalErrors,l:'Errores',icon:'⚠️',c:'var(--red)',bg:'rgba(239,68,68,.06)'},
    {v:h+'h '+m+'m',l:'Uptime',icon:'⏱️',c:'var(--cyan)',bg:'rgba(6,182,212,.06)'},
    {v:s.processedCodesCount,l:'Códigos Únicos',icon:'🔐',c:'var(--purple)',bg:'rgba(139,92,246,.06)'},
  ];
  document.getElementById('statsRow').innerHTML=items.map(x=>
    '<div class="stat"><div class="glow" style="background:'+x.c+'"></div><div class="top">'+
    '<div class="icon" style="background:'+x.bg+'">'+x.icon+'</div></div>'+
    '<div class="value" style="color:'+x.c+'">'+x.v+'</div><div class="label">'+x.l+'</div></div>'
  ).join('');
  // Sidebar badge
  document.getElementById('sbSolCount').textContent=s.solicitudesCount||0;
  // Contactos ARIZAR IA
  document.getElementById('cCreados').textContent=s.totalContactosCreados||0;
  document.getElementById('cActualizados').textContent=s.totalContactosActualizados||0;
  document.getElementById('cFallidos').textContent=s.totalArizarFailed||0;
  // ARIZAR IA indicator
  const arizarOn=s.arizarActivo||s.arizarConectado;
  document.getElementById('arizarDotTop').className='arizar-dot '+(arizarOn?'on':'off');
  document.getElementById('arizarChipText').textContent=arizarOn?'ARIZAR IA ✓':'ARIZAR IA ✗';
  document.getElementById('sbArizarDot').className='sb-dot '+(arizarOn?'on':'off');
  const cb=document.getElementById('arizarBadge');
  cb.textContent=arizarOn?'Conectado':'Desconectado';
  cb.style.background=arizarOn?'rgba(16,185,129,.08)':'rgba(239,68,68,.08)';
  cb.style.color=arizarOn?'var(--green)':'var(--red)';
  // ARIZAR IA Panel
  if(s.arizarConectado){
    const ac=s.avgArizarResponseTime||0;
    document.getElementById('arizarPanel').innerHTML=[
      ['Estado','<span class="badge b-ok">✅ Conectado</span>'],
      ['Integración',s.integracion||'API V2 Directa'],
      ['Resp. promedio ARIZAR IA','<span style="color:'+(ac<300?'var(--green)':'var(--yellow)')+'">'+ac+'ms</span>'],
      ['Contactos creados','<span style="color:var(--green)">'+(s.totalContactosCreados||0)+'</span>'],
      ['Contactos actualizados','<span style="color:var(--blue)">'+(s.totalContactosActualizados||0)+'</span>'],
    ].map(([k,v])=>'<div class="config-row"><span class="ck">'+k+'</span><span class="cv">'+v+'</span></div>').join('');
    // ARIZAR IA Speed panel
    document.getElementById('arizarSpeedPanel').innerHTML=
      '<div class="speed"><span style="font-size:.72rem;color:var(--text3)">0ms</span><div class="speed-bar"><div class="speed-fill" style="width:'+Math.min(100,Math.round(ac/500*100))+'%;background:'+(ac<300?'var(--green)':'var(--yellow)')+'"></div></div><span style="font-size:.72rem;color:var(--text3)">500ms</span></div>'+
      '<div style="text-align:center;font-size:1.5rem;font-weight:800;color:'+(ac<300?'var(--green)':'var(--yellow)')+'">'+ac+'ms</div>';
  } else {
    document.getElementById('arizarPanel').innerHTML='<div class="config-row"><span class="ck">Estado</span><span class="cv"><span class="badge b-err">❌ Desconectado</span></span></div>';
    document.getElementById('arizarSpeedPanel').innerHTML='<div class="empty"><p>ARIZAR IA no conectado</p></div>';
  }
  // Memory
  document.getElementById('memBadge').textContent='💾 '+s.memoryMB+'MB';
  // Speed panel (API Cooperativa)
  const avg=s.avgResponseTime||0;
  document.getElementById('avgMs').textContent=avg+'ms';
  const pct=Math.min(100,Math.round(avg/500*100));
  const col=avg<200?'var(--green)':avg<400?'var(--yellow)':'var(--red)';
  document.getElementById('speedPanel').innerHTML=
    '<div style="font-size:.72rem;color:var(--text3);margin-bottom:4px">API Cooperativa Lambaré</div>'+
    '<div class="speed"><span style="font-size:.72rem;color:var(--text3)">0ms</span><div class="speed-bar"><div class="speed-fill" style="width:'+pct+'%;background:'+col+'"></div></div><span style="font-size:.72rem;color:var(--text3)">500ms</span></div>'+
    '<div style="text-align:center;font-size:1.5rem;font-weight:800;color:'+col+'">'+avg+'ms</div>'+
    '<div style="text-align:center;font-size:.7rem;color:var(--text3);margin-top:4px">'+(avg<200?'🟢 Excelente':avg<400?'🟡 Normal':'🔴 Lento')+'</div>';
  // Sparkline
  const ph=s.pollHistory||[];const maxH=Math.max(...ph.map(x=>x.total),1);
  document.getElementById('sparkline').innerHTML=ph.slice(-30).map(x=>
    '<div class="bar" style="height:'+Math.max(4,Math.round(x.total/maxH*28))+'px" title="'+x.time+': '+x.total+'"></div>'
  ).join('')||'<div class="empty" style="padding:10px"><p>Sin datos aún</p></div>';
  // Chart tipos
  const tipos=s.byTipo||{};const maxT=Math.max(...Object.values(tipos),1);
  const cols=['#8B5CF6','#3B82F6','#10B981','#f59e0b','#06b6d4','#ef4444','#ec4899'];let ci=0;
  document.getElementById('chartBars').innerHTML=Object.keys(tipos).length?
    Object.entries(tipos).sort((a,b)=>b[1]-a[1]).map(([k,v])=>{const c=cols[ci++%cols.length];const p=Math.round(v/maxT*100);
      return '<div class="cb"><span class="n">'+k+'</span><div class="track"><div class="fill" style="width:'+p+'%;background:linear-gradient(90deg,'+c+','+c+'88)">'+p+'%</div></div><span class="v" style="color:'+c+'">'+v+'</span></div>'}).join('')
    :'<div class="empty"><div class="big">📊</div><p>Sin datos aún</p></div>';
  // Config
  document.getElementById('cfgPanel').innerHTML=[
    ['API Cooperativa',s.apiUrl?s.apiUrl.substring(0,35)+'...':'—'],
    ['ARIZAR IA',s.arizarActivo?'<span class="badge b-ok">API V2 ✅</span>':'<span class="badge b-err">No config.</span>'],
    ['Intervalo','Cada '+s.pollInterval+' min'],['Ambiente','<span class="badge b-info">'+s.environment+'</span>'],
    ['Max registros',s.maxRecords],['Última consulta','<span style="font-family:monospace;font-size:.72rem">'+(s.lastPollTime||'Pendiente')+'</span>'],
    ['Solicitudes BD',s.solicitudesCount],
  ].map(([k,v])=>'<div class="config-row"><span class="ck">'+k+'</span><span class="cv">'+v+'</span></div>').join('');
  lastPoll=s.lastPollTime?new Date(s.lastPollTime.replace(' ','T')+'Z'):null;
  if(s.totalNewSent>prevCount&&prevCount>0){try{document.getElementById('notifSound').play().catch(()=>{})}catch(e){}}
  prevCount=s.totalNewSent;
}

// ===== SOLICITUDES TABLE =====
async function loadSol(){
  const tipo=document.getElementById('fTipo').value;const status=document.getElementById('fStatus').value;const q=document.getElementById('sBox').value;
  let url='/api/solicitudes?';if(tipo)url+='tipo='+encodeURIComponent(tipo)+'&';if(status)url+='status='+status+'&';if(q)url+='search='+encodeURIComponent(q);
  const d=await(await fetch(url)).json();allSol=d.data||[];
  document.getElementById('solC').textContent=d.total;
  renderTable(allSol);
  const sel=document.getElementById('fTipo');
  if(sel.options.length<=1&&allSol.length){[...new Set(allSol.map(s=>s.TipoServicio).filter(Boolean))].forEach(t=>{const o=document.createElement('option');o.value=t;o.textContent=t;sel.appendChild(o)})}
}
function renderTable(data){
  const w=document.getElementById('tWrap');
  if(!data.length){w.innerHTML='<div class="empty"><div class="big">📭</div><p>Sin solicitudes. Esperando datos...</p></div>';return}
  w.innerHTML='<table><thead><tr><th>Código</th><th>Solicitante</th><th>CI</th><th>Contacto</th><th>Servicio</th><th>Monto</th><th>Fecha</th><th>ARIZAR IA</th><th></th></tr></thead><tbody>'+
    data.map(s=>{const monto=extraerMonto(s.Comentarios);
      return '<tr onclick="showDetail(\\''+s.Codigo+'\\')">'+
      '<td><strong style="color:var(--purple)">#'+s.Codigo+'</strong></td>'+
      '<td><div class="nc"><span class="p">'+s.Nombre+' '+s.Apellido+'</span></div></td>'+
      '<td><span style="font-family:monospace;font-size:.72rem;color:var(--text2)">'+s.NroDoc+'</span></td>'+
      '<td><div class="nc"><span class="p">'+(s._phone||s.Telefono||'—')+'</span><span class="s">'+(s.Email||'')+'</span></div></td>'+
      '<td>'+tBadge(s.TipoServicio)+'</td>'+
      '<td style="font-weight:600;color:var(--green)">'+(monto||'—')+'</td>'+
      '<td style="font-size:.7rem;color:var(--text3)">'+fmtFecha(s.FechaSolicitud)+'</td>'+
      '<td>'+stBadge(s._status)+'</td>'+
      '<td onclick="event.stopPropagation()">'+waLink(s._phone||s.Telefono)+'</td></tr>'}).join('')+'</tbody></table>';
}
function showDetail(cod){
  const s=allSol.find(x=>x.Codigo==cod);if(!s)return;
  const monto=extraerMonto(s.Comentarios);
  const notes=(s._notes||[]).map(n=>'<div class="note-item">'+n.text+'<div class="nt">'+n.time+'</div></div>').join('');
  const tags=[s.TipoServicio||'Otros'].map(t=>'<span class="badge b-purple" style="margin:2px">'+t+'</span>').join('');
  openModal('<div class="mt"><h3>📄 Solicitud #'+s.Codigo+'</h3><button class="mc" onclick="closeModal()">✕</button></div>'+
    '<div class="modal-section"><div class="ms-title">👤 Datos del Solicitante</div><div class="dg">'+
    [['Nombre completo',s.Nombre+' '+s.Apellido],['Cédula (CI)',s.NroDoc||'—'],
     ['Teléfono',(s._phone||s.Telefono||'—')+' '+waLink(s._phone||s.Telefono)],['Email',s.Email||'—'],
    ].map(([k,v])=>'<div class="dr"><span class="dk">'+k+'</span><span class="dv">'+v+'</span></div>').join('')+'</div></div>'+
    '<div class="modal-section"><div class="ms-title">📋 Datos de la Solicitud</div><div class="dg">'+
    [['Código','<strong style="color:var(--purple)">#'+s.Codigo+'</strong>'],['Servicio',tBadge(s.TipoServicio)],
     ['Monto','<strong style="color:var(--green)">'+(monto||'No especificado')+'</strong>'],
     ['Detalle','<span style="font-size:.78rem;line-height:1.5">'+(s.Comentarios||'—')+'</span>'],
     ['Fecha solicitud',fmtFecha(s.FechaSolicitud)],
    ].map(([k,v])=>'<div class="dr"><span class="dk">'+k+'</span><span class="dv">'+v+'</span></div>').join('')+'</div></div>'+
    '<div class="modal-section"><div class="ms-title">🔌 Estado ARIZAR IA</div><div class="dg">'+
    [['Estado',stBadge(s._status)],['Procesado el',s._processedAt||'—'],['Tags asignados',tags],
    ].map(([k,v])=>'<div class="dr"><span class="dk">'+k+'</span><span class="dv">'+v+'</span></div>').join('')+'</div></div>'+
    '<div class="note-area"><h4>📝 Notas</h4><div class="note-input"><input type="text" id="noteInput" placeholder="Agregar nota..."><button onclick="addNote(\\''+s.Codigo+'\\')">Agregar</button></div><div class="notes-list">'+notes+'</div></div>');
}
async function addNote(cod){const inp=document.getElementById('noteInput');const note=inp.value.trim();if(!note)return;
  await fetch('/api/solicitud/'+cod+'/note',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({note})});
  toast('📝 Nota agregada');inp.value='';closeModal();loadSol();}
async function testArizar(){toast('🔌 Probando conexión ARIZAR IA...');
  try{const r=await(await fetch('/api/arizar/estado')).json();
    toast(r.conectado?'✅ ARIZAR IA conectado: '+r.nombre+' ('+r.ms+'ms)':'❌ '+r.mensaje);await loadStats();
  }catch(e){toast('❌ Error: '+e.message)}}
async function loadLogs(){const d=await(await fetch('/api/logs')).json();
  document.getElementById('logC').textContent=d.length;
  document.getElementById('logList').innerHTML=d.slice(0,100).map(a=>
    '<div class="li '+a.level+'"><span class="t">'+a.time.substring(11)+'</span><span class="m">'+a.message+'</span></div>'
  ).join('')||'<div class="empty"><p>Sin actividad</p></div>';}
async function doPoll(){const b=document.getElementById('btnPoll');b.disabled=true;b.textContent='⏳ Consultando...';
  try{const r=await(await fetch('/api/poll',{method:'POST'})).json();
    toast(r.success?'✅ '+r.result.new+' nuevas, '+r.result.duplicates+' dup':'❌ Error');await refreshAll();
  }catch(e){toast('❌ '+e.message)}b.disabled=false;b.textContent='🔄 Consultar API Ahora';}
async function clearCodes(){if(!confirm('¿Reiniciar conteo de duplicados?'))return;
  await fetch('/api/processed',{method:'DELETE'});toast('🗑️ Reiniciado');refreshAll();}

// ===== PIPELINE / SLA =====
async function loadPipeline(){
  try {
    const [sla, pipe] = await Promise.all([
      (await fetch('/api/sla')).json(),
      (await fetch('/api/pipeline')).json()
    ]);

    // Pipeline visual
    const etapas = pipe.pipeline?.etapas || [];
    const stageColors = ['#8B5CF6','#3B82F6','#06b6d4','#f59e0b','#10B981','#059669','#ef4444'];
    const stageCounts = {};
    (sla.detalle||[]).forEach(d => {
      // Map SLA estado to pipeline stage name
      const mapeo = {'nuevo':'Nueva Solicitud','contacto_inicial':'Contacto Inicial','documentacion_pendiente':'Documentación Pendiente','en_analisis':'En Análisis','aprobado':'Aprobado','desembolsado':'Desembolsado','rechazado':'Rechazado','resuelto':'Desembolsado','alerta_12h':'En Análisis','vencido_24h':'Rechazado'};
      const stage = mapeo[d.estado] || d.estado;
      stageCounts[stage] = (stageCounts[stage] || 0) + 1;
    });

    const pt = document.getElementById('pipelineTrack');
    if (etapas.length) {
      pt.innerHTML = '<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:stretch">' +
        etapas.map((e, i) => {
          const cnt = stageCounts[e.nombre] || 0;
          const color = stageColors[i % stageColors.length];
          const isActive = cnt > 0;
          return '<div style="flex:1;min-width:110px;padding:12px 10px;border-radius:10px;text-align:center;' +
            'background:' + (isActive ? color + '15' : 'rgba(255,255,255,.02)') + ';' +
            'border:1px solid ' + (isActive ? color + '40' : 'rgba(255,255,255,.06)') + ';position:relative">' +
            '<div style="font-size:1.6rem;font-weight:800;color:' + (isActive ? color : 'var(--text3)') + '">' + cnt + '</div>' +
            '<div style="font-size:.68rem;color:' + (isActive ? 'var(--text1)' : 'var(--text3)') + ';margin-top:4px;font-weight:500">' + e.nombre + '</div>' +
            (i < etapas.length - 1 ? '<div style="position:absolute;right:-10px;top:50%;transform:translateY(-50%);color:var(--text3);font-size:.8rem">→</div>' : '') +
            '</div>';
        }).join('') + '</div>';
    }

    // SLA Cards
    const cards = [
      {v:sla.nuevas||0, l:'Nuevas', icon:'🆕', c:'var(--blue)', bg:'rgba(59,130,246,.06)'},
      {v:(sla.en_revision||0), l:'En Proceso', icon:'🔄', c:'var(--cyan)', bg:'rgba(6,182,212,.06)'},
      {v:sla.alerta_12h||0, l:'Alerta 12h', icon:'🟡', c:'var(--yellow)', bg:'rgba(245,158,11,.06)'},
      {v:sla.vencido_24h||0, l:'Vencido 24h', icon:'🔴', c:'var(--red)', bg:'rgba(239,68,68,.06)'},
      {v:sla.resueltas||0, l:'Resueltas', icon:'✅', c:'var(--green)', bg:'rgba(16,185,129,.06)'},
      {v:sla.total||0, l:'Total SLA', icon:'📊', c:'var(--purple)', bg:'rgba(139,92,246,.06)'},
    ];
    document.getElementById('slaCards').innerHTML = cards.map(x =>
      '<div class="stat"><div class="glow" style="background:'+x.c+'"></div><div class="top">' +
      '<div class="icon" style="background:'+x.bg+'">'+x.icon+'</div></div>' +
      '<div class="value" style="color:'+x.c+'">'+x.v+'</div><div class="label">'+x.l+'</div></div>'
    ).join('');

    // SLA badge in sidebar
    const active = (sla.alerta_12h||0) + (sla.vencido_24h||0);
    const badge = document.getElementById('sbSlaCount');
    badge.textContent = active;
    badge.style.background = active > 0 ? 'rgba(239,68,68,.15)' : '';
    badge.style.color = active > 0 ? 'var(--red)' : '';

    // Por Ejecutivo
    const ejData = sla.solicitudesPorEjecutivo || {};
    const maxEj = Math.max(...Object.values(ejData), 1);
    const ejColors = ['#8B5CF6','#3B82F6','#10B981','#f59e0b','#06b6d4','#ef4444','#ec4899'];
    let eci = 0;
    document.getElementById('ejChart').innerHTML = Object.keys(ejData).length ?
      Object.entries(ejData).sort((a,b) => b[1]-a[1]).map(([k,v]) => {
        const c = ejColors[eci++ % ejColors.length]; const p = Math.round(v/maxEj*100);
        return '<div class="cb"><span class="n">'+k+'</span><div class="track"><div class="fill" style="width:'+p+'%;background:linear-gradient(90deg,'+c+','+c+'88)">'+v+'</div></div></div>';
      }).join('') : '<div class="empty"><p>Sin datos de ejecutivos aún</p></div>';

    // SLA Detail Table
    document.getElementById('slaTotal').textContent = (sla.detalle||[]).length;
    const det = sla.detalle || [];
    if (det.length) {
      const slaBadge = s => {
        if(s==='resuelto') return '<span class="badge b-ok">✅ Resuelto</span>';
        if(s==='vencido_24h') return '<span class="badge b-err">🔴 Vencido</span>';
        if(s==='alerta_12h') return '<span class="badge b-warn">🟡 Alerta</span>';
        if(s==='contacto_inicial') return '<span class="badge b-info">📱 Contactado</span>';
        return '<span class="badge" style="background:rgba(59,130,246,.08);color:var(--blue)">🆕 '+s+'</span>';
      };
      document.getElementById('slaTable').innerHTML = '<table><thead><tr><th>Código</th><th>Solicitante</th><th>Tipo</th><th>Ejecutivo</th><th>Estado SLA</th><th>Horas</th></tr></thead><tbody>' +
        det.map(d => '<tr><td><strong style="color:var(--purple)">#'+d.codigo+'</strong></td>' +
          '<td>'+d.nombre+'</td><td>'+tBadge(d.tipo)+'</td><td style="font-size:.72rem">'+d.ejecutivo+'</td>' +
          '<td>'+slaBadge(d.estado)+'</td>' +
          '<td style="font-weight:600;color:'+(d.horasTranscurridas>24?'var(--red)':d.horasTranscurridas>12?'var(--yellow)':'var(--green)')+'">'+d.horasTranscurridas+'h</td></tr>'
        ).join('') + '</tbody></table>';
    } else {
      document.getElementById('slaTable').innerHTML = '<div class="empty"><div class="big">📊</div><p>Sin datos SLA aún</p></div>';
    }
  } catch(e) { console.error('Pipeline load error:', e); }
}

async function refreshAll(){await Promise.all([loadStats(),loadSol(),loadLogs(),loadPipeline()])}
setInterval(()=>{if(!lastPoll)return;const next=new Date(lastPoll.getTime()+${POLL_INTERVAL_MS});
  const diff=Math.max(0,Math.floor((next-new Date())/1000));
  document.getElementById('cd').textContent='⏱ '+Math.floor(diff/60)+':'+String(diff%60).padStart(2,'0');},1000);
refreshAll();setInterval(refreshAll,15000);
</script>`;
}


function dashboardPage() {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARIZAR IA — Dashboard</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>${getCSS()}</style></head><body>${getHTML(CONFIG.POLL_INTERVAL_MS)}</body></html>`;
}


try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) { }
loadProcessedCodes();
loadSolicitudes();

app.listen(CONFIG.PORT, '0.0.0.0', async () => {
  log('INFO', '═══════════════════════════════════════════');
  log('INFO', '🧠 ARIZAR IA — API Bridge v3.0');
  log('INFO', '   Autor: Ing. Abel Cabral R. · AVANZATEC LLC');
  log('INFO', `📡 Puerto ${CONFIG.PORT}`);
  log('INFO', `🔗 API Cooperativa: ${CONFIG.API_URL}`);
  log('INFO', `🔌 ARIZAR IA: API V2 Directa (${CONFIG.ARIZAR_API_KEY ? 'Configurado' : '⚠️ SIN CONFIGURAR'})`);
  log('INFO', `📍 Sub-cuenta: ${CONFIG.ARIZAR_LOCATION_ID || '⚠️ SIN CONFIGURAR'}`);
  log('INFO', `⏱️  Poll cada ${CONFIG.POLL_INTERVAL_SEC} segundos (tiempo real)`);
  log('INFO', `🔒 Auth: ${CONFIG.AUTH_USER}`);
  log('INFO', `📱 WhatsApp: ${CONFIG.WHATSAPP_ENABLED ? '✅ ACTIVO' : '❌ DESACTIVADO'}`);
  log('INFO', '═══════════════════════════════════════════');

  // Verificar conexión ARIZAR IA al arrancar
  await verificarConexionArizar();

  // Cargar lista de ejecutivos de cuentas para asignación round-robin
  await cargarEjecutivos();

  // Detectar pipeline y etapas
  await detectarPipeline();

  setTimeout(() => pollCycle(), 5000);
  setInterval(() => pollCycle(), CONFIG.POLL_INTERVAL_MS);
});

process.on('uncaughtException', err => log('ERROR', 'Uncaught: ' + err.message));
process.on('unhandledRejection', err => log('ERROR', 'Unhandled: ' + (err?.message || err)));
