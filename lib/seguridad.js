// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Módulo de Seguridad v1.0                           ║
// ║  Protección contra fuerza bruta, rate limiting, security headers ║
// ╚══════════════════════════════════════════════════════════════════╝

const { log } = require('./utilidades');

// ============================================
// RATE LIMITER — Anti Fuerza Bruta
// ============================================

const loginAttempts = new Map(); // IP → { count, firstAttempt, blocked, blockedUntil }
const SECURITY_CONFIG = {
    MAX_LOGIN_ATTEMPTS: 5,        // Máx intentos antes de bloquear
    BLOCK_DURATION_MS: 15 * 60 * 1000, // 15 minutos de bloqueo
    ATTEMPT_WINDOW_MS: 5 * 60 * 1000,  // Ventana de 5 min para contar intentos
    MAX_REQUESTS_PER_MIN: 120,    // Rate limit global por IP
    SLOW_DOWN_AFTER: 3,           // Después de 3 intentos fallidos, agregar delay
    SLOW_DOWN_MS: 2000,           // 2 segundos de delay por cada intento extra
};

// Limpiar IPs viejas cada 30 minutos
setInterval(() => {
    const now = Date.now();
    for (const [ip, data] of loginAttempts) {
        if (now - data.firstAttempt > SECURITY_CONFIG.BLOCK_DURATION_MS * 2) {
            loginAttempts.delete(ip);
        }
    }
}, 30 * 60 * 1000);

// Rate limiter general por IP
const requestCounts = new Map();
setInterval(() => requestCounts.clear(), 60 * 1000);

/**
 * Obtiene la IP real del cliente (detrás de proxy/nginx)
 */
function getClientIP(req) {
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim()
        || req.headers['x-real-ip']
        || req.connection?.remoteAddress
        || req.ip
        || 'unknown';
}

/**
 * Middleware: Rate limit general — max requests por minuto por IP
 */
function rateLimitMiddleware(req, res, next) {
    const ip = getClientIP(req);
    const count = (requestCounts.get(ip) || 0) + 1;
    requestCounts.set(ip, count);

    if (count > SECURITY_CONFIG.MAX_REQUESTS_PER_MIN) {
        log('WARN', `🛡️ Rate limit excedido: ${ip} (${count} req/min)`);
        return res.status(429).json({
            error: 'Demasiadas solicitudes. Intente más tarde.',
            retryAfter: 60
        });
    }
    next();
}

/**
 * Verifica si una IP está bloqueada por fuerza bruta
 */
function isIPBlocked(ip) {
    const data = loginAttempts.get(ip);
    if (!data) return false;

    if (data.blocked) {
        if (Date.now() < data.blockedUntil) {
            return true; // Todavía bloqueado
        }
        // El bloqueo expiró, resetear
        loginAttempts.delete(ip);
        return false;
    }
    return false;
}

/**
 * Registra un intento de login fallido
 * @returns {{ blocked: boolean, remaining: number, blockMinutes: number }}
 */
function registerFailedLogin(ip) {
    const now = Date.now();
    let data = loginAttempts.get(ip);

    if (!data || (now - data.firstAttempt > SECURITY_CONFIG.ATTEMPT_WINDOW_MS)) {
        data = { count: 0, firstAttempt: now, blocked: false, blockedUntil: 0 };
    }

    data.count++;

    if (data.count >= SECURITY_CONFIG.MAX_LOGIN_ATTEMPTS) {
        data.blocked = true;
        data.blockedUntil = now + SECURITY_CONFIG.BLOCK_DURATION_MS;
        loginAttempts.set(ip, data);

        const blockMin = Math.ceil(SECURITY_CONFIG.BLOCK_DURATION_MS / 60000);
        log('WARN', `🚫 IP BLOQUEADA por fuerza bruta: ${ip} — ${data.count} intentos fallidos. Bloqueado ${blockMin} min`);

        return {
            blocked: true,
            remaining: 0,
            blockMinutes: blockMin
        };
    }

    loginAttempts.set(ip, data);
    const remaining = SECURITY_CONFIG.MAX_LOGIN_ATTEMPTS - data.count;
    log('WARN', `⚠️ Login fallido desde ${ip} — intento ${data.count}/${SECURITY_CONFIG.MAX_LOGIN_ATTEMPTS}`);

    return {
        blocked: false,
        remaining,
        blockMinutes: 0
    };
}

/**
 * Registra un login exitoso y limpia los intentos
 */
function registerSuccessfulLogin(ip) {
    loginAttempts.delete(ip);
}

/**
 * Calcula el delay de slow-down basado en intentos fallidos
 */
function getSlowDownDelay(ip) {
    const data = loginAttempts.get(ip);
    if (!data || data.count < SECURITY_CONFIG.SLOW_DOWN_AFTER) return 0;
    return (data.count - SECURITY_CONFIG.SLOW_DOWN_AFTER + 1) * SECURITY_CONFIG.SLOW_DOWN_MS;
}

/**
 * Middleware: Headers de seguridad HTTP
 */
function securityHeadersMiddleware(req, res, next) {
    // Prevenir clickjacking
    res.setHeader('X-Frame-Options', 'DENY');
    // Prevenir MIME type sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // XSS Protection
    res.setHeader('X-XSS-Protection', '1; mode=block');
    // Referrer Policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    // Permissions Policy — desactivar cámara, mic, geoloc
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    // Content Security Policy
    res.setHeader('Content-Security-Policy',
        "default-src 'self'; " +
        "script-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
        "font-src 'self' https://fonts.gstatic.com; " +
        "img-src 'self' data: https://arizar-ia.cloud https://*.arizar-ia.cloud; " +
        "connect-src 'self'; " +
        "frame-ancestors 'none';"
    );
    // No cache para páginas de login
    if (req.path === '/login') {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
    }
    // Strict Transport Security (HTTPS)
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

    next();
}

/**
 * Middleware: Protección del login contra fuerza bruta
 */
function loginProtectionMiddleware(req, res, next) {
    if (req.method !== 'POST' || req.path !== '/login') return next();

    const ip = getClientIP(req);

    // ¿IP bloqueada?
    if (isIPBlocked(ip)) {
        const data = loginAttempts.get(ip);
        const remaining = Math.ceil((data.blockedUntil - Date.now()) / 60000);
        log('WARN', `🚫 Intento de login desde IP bloqueada: ${ip} — ${remaining} min restantes`);

        return res.status(429).send(getBlockedPage(remaining));
    }

    // Slow-down: agregar delay después de varios intentos
    const delay = getSlowDownDelay(ip);
    if (delay > 0) {
        setTimeout(() => next(), delay);
    } else {
        next();
    }
}

/**
 * Obtener estadísticas de seguridad para el dashboard
 */
function getSecurityStats() {
    const now = Date.now();
    const blockedIPs = [];
    const recentAttempts = [];

    for (const [ip, data] of loginAttempts) {
        if (data.blocked && now < data.blockedUntil) {
            blockedIPs.push({
                ip,
                attempts: data.count,
                blockedUntil: new Date(data.blockedUntil).toISOString(),
                remainingMin: Math.ceil((data.blockedUntil - now) / 60000),
            });
        }
        if (now - data.firstAttempt < 3600000) { // última hora
            recentAttempts.push({
                ip,
                attempts: data.count,
                blocked: data.blocked,
                time: new Date(data.firstAttempt).toISOString(),
            });
        }
    }

    return {
        blockedIPs,
        recentAttempts,
        totalBlockedNow: blockedIPs.length,
        config: {
            maxAttempts: SECURITY_CONFIG.MAX_LOGIN_ATTEMPTS,
            blockDurationMin: Math.ceil(SECURITY_CONFIG.BLOCK_DURATION_MS / 60000),
            rateLimitPerMin: SECURITY_CONFIG.MAX_REQUESTS_PER_MIN,
        },
    };
}

/**
 * Página de IP bloqueada
 */
function getBlockedPage(remainingMin) {
    return `<!DOCTYPE html><html><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Acceso Bloqueado</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Inter',system-ui,sans-serif;background:#0a0d1a;color:#e2e8f0;
  display:flex;align-items:center;justify-content:center;min-height:100vh;padding:20px}
.card{max-width:440px;width:100%;background:rgba(15,18,35,.9);border:1px solid rgba(239,68,68,.2);
  border-radius:20px;padding:48px 36px;text-align:center;backdrop-filter:blur(20px);
  box-shadow:0 20px 60px rgba(239,68,68,.08),0 0 40px rgba(239,68,68,.04)}
.shield{font-size:4rem;margin-bottom:16px;animation:pulse 2s ease infinite}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}
h1{font-size:1.4rem;font-weight:800;color:#ef4444;margin-bottom:8px}
p{font-size:.85rem;color:#94a3b8;line-height:1.6;margin-bottom:16px}
.timer{font-size:2.5rem;font-weight:900;color:#ef4444;font-family:monospace;
  background:rgba(239,68,68,.06);padding:16px 32px;border-radius:12px;
  border:1px solid rgba(239,68,68,.1);display:inline-block;margin:16px 0}
.info{font-size:.72rem;color:#64748b;margin-top:20px;padding-top:16px;
  border-top:1px solid rgba(255,255,255,.05)}
</style></head><body>
<div class="card">
<div class="shield">🛡️</div>
<h1>Acceso Temporalmente Bloqueado</h1>
<p>Se detectaron múltiples intentos fallidos de inicio de sesión desde su dirección IP.</p>
<div class="timer">${remainingMin} min</div>
<p>Por seguridad, el acceso ha sido restringido temporalmente. Intente nuevamente después del tiempo indicado.</p>
<div class="info">🔒 ARIZAR IA — Sistema de Protección contra Fuerza Bruta<br>Contacte al administrador si necesita asistencia</div>
</div></body></html>`;
}

module.exports = {
    SECURITY_CONFIG,
    getClientIP,
    rateLimitMiddleware,
    securityHeadersMiddleware,
    loginProtectionMiddleware,
    isIPBlocked,
    registerFailedLogin,
    registerSuccessfulLogin,
    getSecurityStats,
};
