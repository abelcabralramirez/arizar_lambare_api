// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — API Bridge v4.0 · Modular                         ║
// ║  Autor:  Ing. Abel Cabral R. · AVANZATEC LLC                     ║
// ║  Versión: 4.0.0 · 20 de Febrero 2026                            ║
// ║                                                                  ║
// ║  Punto de entrada liviano — toda la lógica                       ║
// ║  se encuentra en los módulos importados abajo.                   ║
// ╚══════════════════════════════════════════════════════════════════╝

const fs = require('fs');
const crypto = require('crypto');
const express = require('express');

// ============================================
// MÓDULOS INTERNOS
// ============================================

const { CONFIG, DATA_DIR, estado } = require('./config');
const { log, loadProcessedCodes, loadSolicitudes } = require('./lib/utilidades');
const { verificarConexionArizar, cargarEjecutivos, detectarPipeline } = require('./lib/arizar-api');
const { pollCycle } = require('./lib/solicitudes');
const { enviarResumenDiario, iniciarSchedulerResumen } = require('./lib/resumen-diario');
const { dashboardPage, loginPage } = require('./dashboard/paginas');
const apiRoutes = require('./routes/api');

// ============================================
// EXPRESS — INICIALIZACIÓN
// ============================================

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================
// AUTENTICACIÓN
// ============================================

function parseCookies(req) {
  const c = {};
  (req.headers.cookie || '').split(';').forEach(x => {
    const [k, v] = x.trim().split('=');
    if (k) c[k] = v;
  });
  return c;
}

function isAuth(req) {
  const c = parseCookies(req);
  return c.sid && estado.sessions.has(c.sid);
}

function authMW(req, res, next) {
  if (req.path === '/health' || req.path === '/login') return next();
  if (isAuth(req)) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'No autorizado' });
  return res.redirect('/login');
}

app.use(authMW);

// ============================================
// LOGIN / LOGOUT
// ============================================

app.get('/login', (req, res) => {
  if (isAuth(req)) return res.redirect('/');
  res.send(loginPage());
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (username === CONFIG.AUTH_USER && password === CONFIG.AUTH_PASS) {
    const sid = crypto.randomUUID();
    estado.sessions.set(sid, { user: username, created: new Date().toISOString() });
    res.setHeader('Set-Cookie', `sid=${sid}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`);
    log('INFO', `🔐 Login exitoso: ${username}`);
    return res.redirect('/');
  }
  log('WARN', `🔐 Login fallido para: ${username}`);
  res.send(loginPage('Usuario o contraseña incorrectos'));
});

app.get('/logout', (req, res) => {
  const c = parseCookies(req);
  if (c.sid) estado.sessions.delete(c.sid);
  res.setHeader('Set-Cookie', 'sid=; Path=/; HttpOnly; Max-Age=0');
  res.redirect('/login');
});

// ============================================
// DASHBOARD
// ============================================

app.get('/', (req, res) => res.send(dashboardPage()));

// ============================================
// MONTAR RUTAS API
// ============================================

app.use(apiRoutes);

// ============================================
// INICIALIZACIÓN
// ============================================

try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) { }
loadProcessedCodes();
loadSolicitudes();

app.listen(CONFIG.PORT, '0.0.0.0', async () => {
  log('INFO', '═══════════════════════════════════════════');
  log('INFO', '🧠 ARIZAR IA — API Bridge v4.0 (Modular)');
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

  // Activar scheduler de resumen diario (22:00 hora Paraguay)
  iniciarSchedulerResumen();

  setTimeout(() => pollCycle(), 5000);
  setInterval(() => pollCycle(), CONFIG.POLL_INTERVAL_MS);
});

process.on('uncaughtException', err => log('ERROR', 'Uncaught: ' + err.message));
process.on('unhandledRejection', err => log('ERROR', 'Unhandled: ' + (err?.message || err)));
