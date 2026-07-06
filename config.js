// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Configuración General                              ║
// ║  Autor:  Ing. Abel Cabral R. · AVANZATEC LLC                    ║
// ║  Versión: 4.0.0 · Modular · 20 de Febrero 2026                 ║
// ╚══════════════════════════════════════════════════════════════════╝

const path = require('path');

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
    // Interruptor global de mensajes salientes (emails, notificaciones internas,
    // recordatorios SLA). Poner MENSAJES_ENABLED=false para frenar TODO envío
    // sin detener el resto del sistema (contactos, pipeline, tags siguen funcionando).
    MENSAJES_ENABLED: process.env.MENSAJES_ENABLED !== 'false',
};

// ============================================
// RUTAS DE DATOS
// ============================================

const DATA_DIR = '/data';
const PROCESSED_FILE = path.join(DATA_DIR, 'processed_codes.json');
const SOLICITUDES_FILE = path.join(DATA_DIR, 'solicitudes.json');
const LOG_FILE = path.join(DATA_DIR, 'activity.log');

// ============================================
// ESTADO GLOBAL COMPARTIDO
// ============================================

const sessions = new Map();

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

// Pipeline y etapas detectados automáticamente
let pipelineDetectado = null;
let etapasPipeline = {};

// Contadores para control de tráfico de ARIZAR IA
let arizarRequestCount = 0;
let arizarWindowStart = Date.now();

// ============================================
// CONSTANTES DE SLA
// ============================================

const SLA_CONFIG = {
    ALERTA_AMARILLA_HORAS: 3,   // Primer recordatorio si no contactó
    ALERTA_ROJA_HORAS: 12,      // Escalamiento urgente si sigue sin contacto
};

// Mapeo de estados de la cooperativa → etapas del pipeline + acciones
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

// Mapeo de sucursales por email de ejecutivos
const SUCURSALES = {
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

// ============================================
// FUNCIONES DE ACCESO AL ESTADO
// (permiten que los módulos lean/escriban el estado global)
// ============================================

const estado = {
    // CONFIG
    get CONFIG() { return CONFIG; },

    // Sesiones
    get sessions() { return sessions; },

    // Códigos procesados
    get processedCodes() { return processedCodes; },
    set processedCodes(v) { processedCodes = v; },

    // Base de datos de solicitudes
    get solicitudesDB() { return solicitudesDB; },
    set solicitudesDB(v) { solicitudesDB = v; },

    // Estadísticas
    get stats() { return stats; },

    // Ejecutivos
    get ejecutivos() { return ejecutivos; },
    set ejecutivos(v) { ejecutivos = v; },
    get ejecutivoIndex() { return ejecutivoIndex; },
    set ejecutivoIndex(v) { ejecutivoIndex = v; },

    // Pipeline
    get pipelineDetectado() { return pipelineDetectado; },
    set pipelineDetectado(v) { pipelineDetectado = v; },
    get etapasPipeline() { return etapasPipeline; },
    set etapasPipeline(v) { etapasPipeline = v; },

    // Control de tráfico
    get arizarRequestCount() { return arizarRequestCount; },
    set arizarRequestCount(v) { arizarRequestCount = v; },
    get arizarWindowStart() { return arizarWindowStart; },
    set arizarWindowStart(v) { arizarWindowStart = v; },
};

module.exports = {
    CONFIG,
    DATA_DIR,
    PROCESSED_FILE,
    SOLICITUDES_FILE,
    LOG_FILE,
    SLA_CONFIG,
    ESTADO_PIPELINE_MAP,
    SUCURSALES,
    estado,
};
