// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Dashboard de Sincronización en Tiempo Real         ║
// ║  Frontend con SSE para monitoreo en vivo                        ║
// ║  Versión: 4.1.0 · 17 de Marzo 2026                             ║
// ╚══════════════════════════════════════════════════════════════════╝

const { getCSS } = require('./css');

function getSyncPage() {
    return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARIZAR IA — Sincronización de Contactos</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
<style>
${getCSS()}
/* ========= SYNC-SPECIFIC — PREMIUM DESIGN ========= */

/* Animated background particles */
.main-content{position:relative}
.main-content::before{content:'';position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:0;
  background:radial-gradient(ellipse at 20% 50%,rgba(139,92,246,.06) 0%,transparent 50%),
             radial-gradient(ellipse at 80% 20%,rgba(59,130,246,.04) 0%,transparent 50%),
             radial-gradient(ellipse at 60% 80%,rgba(6,182,212,.03) 0%,transparent 50%)}

/* Progress Section */
.progress-section{margin-bottom:24px;animation:fadeIn .5s ease}
.progress-card{background:var(--glass);border:1px solid transparent;border-radius:var(--radius);
  padding:28px;backdrop-filter:blur(20px);box-shadow:0 8px 32px rgba(0,0,0,.4);position:relative;overflow:hidden;
  background-image:linear-gradient(var(--glass),var(--glass)),linear-gradient(135deg,rgba(139,92,246,.4),rgba(59,130,246,.2),rgba(6,182,212,.4));
  background-origin:border-box;background-clip:padding-box,border-box}
.progress-card::before{content:'';position:absolute;top:-50%;left:-50%;width:200%;height:200%;
  background:conic-gradient(from 0deg,transparent,rgba(139,92,246,.08),transparent,rgba(59,130,246,.06),transparent);
  animation:rotateGlow 8s linear infinite;pointer-events:none}
.progress-card::after{content:'';position:absolute;inset:1px;border-radius:calc(var(--radius) - 1px);
  background:var(--glass);pointer-events:none;z-index:0}
.progress-card > *{position:relative;z-index:1}
@keyframes rotateGlow{to{transform:rotate(360deg)}}

.progress-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}
.progress-label{font-size:.82rem;font-weight:700;color:var(--text2)}
.progress-pct{font-size:2.8rem;font-weight:900;letter-spacing:-2px;
  background:linear-gradient(135deg,var(--purple),var(--blue),var(--cyan));background-size:200% 200%;
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;
  animation:gradientShift 3s ease infinite;filter:drop-shadow(0 0 20px rgba(139,92,246,.3))}
@keyframes gradientShift{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}

.progress-bar-wrap{height:14px;background:rgba(5,8,15,.6);border-radius:7px;overflow:hidden;
  box-shadow:inset 0 2px 6px rgba(0,0,0,.5);position:relative}
.progress-bar-fill{height:100%;border-radius:7px;position:relative;
  background:linear-gradient(90deg,#8b5cf6,#6366f1,#3b82f6,#06b6d4,#8b5cf6);
  background-size:300% 100%;animation:flowGradient 2s linear infinite;transition:width 0.5s cubic-bezier(.4,0,.2,1);
  box-shadow:0 0 20px rgba(139,92,246,.4),0 0 40px rgba(59,130,246,.2),inset 0 1px 0 rgba(255,255,255,.15)}
.progress-bar-fill::after{content:'';position:absolute;right:0;top:0;width:60px;height:100%;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.25));border-radius:7px;
  animation:barPulse 1.5s ease-in-out infinite}
@keyframes flowGradient{to{background-position:-300% 0}}
@keyframes barPulse{0%,100%{opacity:.3;width:40px}50%{opacity:.8;width:80px}}

.progress-info{display:flex;justify-content:space-between;margin-top:14px;font-size:.74rem;color:var(--text3)}
.progress-info span{display:flex;align-items:center;gap:5px;padding:4px 10px;border-radius:16px;
  background:rgba(139,92,246,.04);border:1px solid rgba(139,92,246,.06);transition:all .3s}
.progress-info span:hover{background:rgba(139,92,246,.08);border-color:rgba(139,92,246,.15);transform:translateY(-1px)}

/* Control Buttons — Glow effect */
.controls{display:flex;gap:12px;margin-bottom:24px;flex-wrap:wrap;animation:fadeIn .5s ease .1s backwards}
.btn-start{background:linear-gradient(135deg,#10b981,#059669);color:var(--white);
  box-shadow:0 4px 24px rgba(16,185,129,.3);position:relative;overflow:hidden}
.btn-start::before{content:'';position:absolute;inset:-2px;border-radius:inherit;
  background:linear-gradient(135deg,#10b981,#34d399,#059669);z-index:-1;filter:blur(8px);opacity:.5;
  transition:opacity .3s}
.btn-start:hover:not(:disabled){box-shadow:0 8px 35px rgba(16,185,129,.5);transform:translateY(-2px)}
.btn-start:hover:not(:disabled)::before{opacity:.8}
.btn-pause{background:linear-gradient(135deg,#f59e0b,#d97706);color:#000;
  box-shadow:0 4px 24px rgba(245,158,11,.3)}
.btn-pause:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 8px 35px rgba(245,158,11,.5)}
.btn-stop{background:linear-gradient(135deg,#ef4444,#dc2626);color:var(--white);
  box-shadow:0 4px 24px rgba(239,68,68,.3)}
.btn-stop:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 8px 35px rgba(239,68,68,.5)}

/* Grid layout */
.grid-layout{display:grid;grid-template-columns:2fr 1fr;gap:18px;margin-bottom:24px}
@media(max-width:1100px){.grid-layout{grid-template-columns:1fr}}

/* Feed table — animated rows */
.feed-table{width:100%;border-collapse:collapse;font-size:.74rem}
.feed-table thead{position:sticky;top:0;z-index:5}
.feed-table thead th{background:rgba(6,10,20,.97);padding:10px 12px;text-align:left;font-size:.64rem;font-weight:700;
  text-transform:uppercase;letter-spacing:.8px;color:var(--text3);border-bottom:2px solid rgba(139,92,246,.15)}
.feed-table tbody tr{border-bottom:1px solid rgba(139,92,246,.04);transition:all .3s;
  animation:slideInRow .4s cubic-bezier(.16,1,.3,1) backwards}
.feed-table tbody tr:nth-child(1){animation-delay:0s}
.feed-table tbody tr:nth-child(2){animation-delay:.03s}
.feed-table tbody tr:nth-child(3){animation-delay:.06s}
.feed-table tbody tr:hover{background:linear-gradient(135deg,rgba(139,92,246,.08),rgba(59,130,246,.04));
  transform:scale(1.005);box-shadow:0 2px 12px rgba(139,92,246,.1)}
.feed-table td{padding:10px 12px;white-space:nowrap}
.feed-wrap{max-height:500px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(139,92,246,.2) transparent}
@keyframes slideInRow{from{opacity:0;transform:translateX(-20px)}to{opacity:1;transform:translateX(0)}}

/* Badges — Glowing */
.b-fix{background:rgba(139,92,246,.12);color:var(--purple-light);border:1px solid rgba(139,92,246,.2);
  box-shadow:0 0 8px rgba(139,92,246,.15);animation:badgePulse 2s ease infinite}
.b-skip{background:rgba(148,163,184,.08);color:var(--text3);border:1px solid rgba(148,163,184,.1)}
.b-ok{animation:none}
@keyframes badgePulse{0%,100%{box-shadow:0 0 8px rgba(139,92,246,.15)}50%{box-shadow:0 0 16px rgba(139,92,246,.3)}}

/* Current contact card — Orbit animation */
.current-card{padding:20px;position:relative}
.current-label{font-size:.68rem;color:var(--text3);font-weight:600;text-transform:uppercase;letter-spacing:.6px;margin-bottom:8px}
.current-name{font-size:1.3rem;font-weight:800;color:var(--text1);margin-bottom:4px;
  animation:textGlow 2s ease infinite}
@keyframes textGlow{0%,100%{text-shadow:0 0 0 transparent}50%{text-shadow:0 0 20px rgba(139,92,246,.2)}}
.current-ci{font-family:'JetBrains Mono',monospace;font-size:.78rem;color:var(--purple-light);margin-top:8px;
  padding:6px 12px;background:rgba(139,92,246,.06);border-radius:8px;display:inline-block;
  border:1px solid rgba(139,92,246,.1)}
.current-status{margin-top:12px;padding:12px 16px;border-radius:var(--radius-xs);font-size:.72rem;font-weight:600;
  background:linear-gradient(135deg,rgba(139,92,246,.08),rgba(59,130,246,.05));
  border:1px solid rgba(139,92,246,.15);color:var(--purple-light);
  box-shadow:0 4px 16px rgba(139,92,246,.1)}

/* Performance grid */
.perf-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:16px 20px}
.perf-item{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:10px;
  background:rgba(139,92,246,.03);border:1px solid rgba(139,92,246,.06);transition:all .3s}
.perf-item:hover{background:rgba(139,92,246,.06);border-color:rgba(139,92,246,.12);transform:translateY(-2px)}
.perf-label{font-size:.6rem;color:var(--text3);font-weight:600;text-transform:uppercase;letter-spacing:.5px}
.perf-value{font-size:1.05rem;font-weight:800;font-family:'JetBrains Mono',monospace;
  background:linear-gradient(135deg,var(--white),var(--purple-light));-webkit-background-clip:text;
  -webkit-text-fill-color:transparent;background-clip:text}

/* Rate limit — animated bar */
.rate-section{padding:16px 20px}
.rate-bar-wrap{height:10px;background:rgba(5,8,15,.6);border-radius:5px;overflow:hidden;margin-top:10px;
  box-shadow:inset 0 1px 4px rgba(0,0,0,.4)}
.rate-bar-fill{height:100%;border-radius:5px;transition:width .3s cubic-bezier(.4,0,.2,1);
  background:linear-gradient(90deg,#10b981,#f59e0b,#ef4444);box-shadow:0 0 12px rgba(16,185,129,.3)}

/* Idle state — Floating animation */
.idle-state{text-align:center;padding:80px 40px;position:relative}
.idle-icon{font-size:5rem;margin-bottom:20px;animation:float 3s ease-in-out infinite;
  filter:drop-shadow(0 10px 30px rgba(139,92,246,.2))}
@keyframes float{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-15px) scale(1.05)}}
.idle-title{font-size:1.6rem;font-weight:900;margin-bottom:12px;
  background:linear-gradient(135deg,var(--white),var(--purple-light),var(--cyan));background-size:200% 200%;
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;
  animation:gradientShift 4s ease infinite}
.idle-desc{font-size:.88rem;color:var(--text3);line-height:1.8;max-width:500px;margin:0 auto 30px}
.idle-features{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;max-width:600px;margin:0 auto}
.idle-feat{padding:18px;background:rgba(139,92,246,.04);border:1px solid rgba(139,92,246,.08);border-radius:var(--radius-sm);
  text-align:center;transition:all .4s cubic-bezier(.16,1,.3,1);cursor:default}
.idle-feat:hover{border-color:rgba(139,92,246,.3);transform:translateY(-5px) scale(1.02);
  box-shadow:0 12px 40px rgba(139,92,246,.15);background:rgba(139,92,246,.08)}
.idle-feat .fe{font-size:1.8rem;margin-bottom:8px;transition:transform .3s}
.idle-feat:hover .fe{transform:scale(1.2)}
.idle-feat .ft{font-size:.72rem;font-weight:600;color:var(--text2)}

/* Status chip — animated */
.status-chip{display:flex;align-items:center;gap:7px;padding:6px 14px;border-radius:22px;font-size:.7rem;font-weight:600;
  background:var(--glass);border:1px solid var(--glass-border);transition:all .3s}
.status-dot{width:9px;height:9px;border-radius:50%;transition:all .3s}
.status-dot.idle{background:var(--text3)}
.status-dot.running{background:var(--green);box-shadow:0 0 12px var(--green),0 0 24px rgba(16,185,129,.3);animation:pulse 1.5s infinite}
.status-dot.paused{background:var(--yellow);box-shadow:0 0 12px var(--yellow);animation:pulse 2s infinite}
.status-dot.completed{background:var(--cyan);box-shadow:0 0 15px var(--cyan),0 0 30px rgba(6,182,212,.2)}
.status-dot.error,.status-dot.aborted{background:var(--red);box-shadow:0 0 12px var(--red)}

/* Spinner — dual ring */
.spinner{width:16px;height:16px;border:2px solid rgba(255,255,255,.15);border-top-color:var(--purple-light);
  border-right-color:var(--cyan);border-radius:50%;animation:spin .6s linear infinite;display:inline-block}
@keyframes spin{to{transform:rotate(360deg)}}

/* Stats row — counter animation */
.stats-row .stat{transition:all .4s cubic-bezier(.16,1,.3,1)}
.stats-row .stat:hover{transform:translateY(-4px) scale(1.02);box-shadow:0 12px 40px rgba(0,0,0,.3)}
.stats-row .stat .value{transition:all .3s;font-variant-numeric:tabular-nums}
</style>
</head><body>

<!-- SIDEBAR -->
<aside class="sidebar" id="sidebar">
  <div class="sb-header">
    <img src="https://arizar-ia.cloud/logo-dark.png" alt="ARIZAR IA" class="sb-logo">
  </div>
  <div class="sb-section-label">PRINCIPAL</div>
  <nav class="sb-nav">
    <a href="/" class="sb-link" data-section="dashboard">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
      <span class="sb-text">Dashboard</span>
    </a>
  </nav>
  <div class="sb-section-label">HERRAMIENTAS</div>
  <nav class="sb-nav">
    <a href="/sync" class="sb-link active" data-section="sync">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0115.36-6.36L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 01-15.36 6.36L3 16"/></svg>
      <span class="sb-text">Sincronizar</span>
    </a>
    <a href="/usuarios" class="sb-link" data-section="usuarios">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
      <span class="sb-text">Usuarios</span>
    </a>
  </nav>
  <div class="sb-footer">
    <div class="sb-footer-info">
      <span class="sb-version">v4.1</span>
      <span class="sb-author">Ing. Abel Cabral R.</span>
    </div>
    <a href="/logout" class="sb-logout">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
      <span class="sb-text">Cerrar Sesión</span>
    </a>
  </div>
</aside>

<!-- SIDEBAR TOGGLE -->
<button class="sb-toggle" id="sbToggle" onclick="document.getElementById('sidebar').classList.toggle('collapsed');document.getElementById('appWrapper').classList.toggle('expanded');document.getElementById('appFooter').classList.toggle('expanded')">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
</button>

<!-- MAIN WRAPPER -->
<div class="app-wrapper" id="appWrapper">
  <header class="topbar">
    <div class="topbar-left">
      <h1 class="page-title">🔄 Sincronización de Contactos</h1>
      <span class="topbar-sub">Cooperativa Lambaré → GoHighLevel</span>
    </div>
    <div class="topbar-right">
      <div class="status-chip">
        <span class="status-dot idle" id="statusDot"></span>
        <span id="statusText">Inactivo</span>
      </div>
    </div>
  </header>

  <div class="main-content" style="animation:fadeIn .5s ease">

  <!-- IDLE STATE -->
  <div id="idleState" class="idle-state">
    <div class="idle-icon">🔄</div>
    <div class="idle-title">Sincronización Masiva de Contactos</div>
    <div class="idle-desc">
      Corrige los nombres invertidos de los socios en GoHighLevel consultando la API actualizada de la Cooperativa Lambaré.
      También enriquece los datos con email, estado de socio y más.
    </div>
    <div class="idle-features">
      <div class="idle-feat"><div class="fe">🔤</div><div class="ft">Corrige Nombres</div></div>
      <div class="idle-feat"><div class="fe">👥</div><div class="ft">Tag Socio Activo</div></div>
      <div class="idle-feat"><div class="fe">📧</div><div class="ft">Enriquece Emails</div></div>
    </div>
  </div>

  <!-- CONTROLS -->
  <div class="controls">
    <button class="btn btn-start" id="btnStart" onclick="startSync()">🚀 Iniciar Sincronización</button>
    <button class="btn btn-pause" id="btnPause" onclick="pauseSync()" disabled>⏸ Pausar</button>
    <button class="btn btn-stop" id="btnStop" onclick="stopSync()" disabled>⏹ Detener</button>
  </div>

  <!-- PROGRESS -->
  <div class="progress-section" id="progressSection" style="display:none">
    <div class="progress-card">
      <div class="progress-top">
        <span class="progress-label" id="progressLabel">Cargando contactos...</span>
        <span class="progress-pct" id="progressPct">0%</span>
      </div>
      <div class="progress-bar-wrap">
        <div class="progress-bar-fill" id="progressBar" style="width:0%"></div>
      </div>
      <div class="progress-info">
        <span>📊 <span id="progressProcessed">0</span> / <span id="progressTotal">0</span> contactos</span>
        <span>⚡ <span id="progressSpeed">0</span> c/s</span>
        <span>⏱ Restante: <span id="progressETA">--:--</span></span>
      </div>
    </div>
  </div>

  <!-- STAT CARDS -->
  <div class="stats-row" id="statsSection" style="display:none">
    <div class="stat">
      <div class="top"><div class="icon" style="background:rgba(139,92,246,.15);color:var(--purple-light)">🔄</div></div>
      <div class="value" id="statCorregidos">0</div>
      <div class="label">Nombres Corregidos</div>
      <div class="glow" style="background:var(--purple)"></div>
    </div>
    <div class="stat">
      <div class="top"><div class="icon" style="background:rgba(16,185,129,.15);color:var(--green)">✅</div></div>
      <div class="value" id="statOk">0</div>
      <div class="label">Ya Correctos</div>
      <div class="glow" style="background:var(--green)"></div>
    </div>
    <div class="stat">
      <div class="top"><div class="icon" style="background:rgba(148,163,184,.1);color:var(--text3)">⚪</div></div>
      <div class="value" id="statNoEncontrados">0</div>
      <div class="label">No Encontrados</div>
      <div class="glow" style="background:var(--text3)"></div>
    </div>
    <div class="stat">
      <div class="top"><div class="icon" style="background:rgba(239,68,68,.15);color:var(--red)">❌</div></div>
      <div class="value" id="statErrores">0</div>
      <div class="label">Errores</div>
      <div class="glow" style="background:var(--red)"></div>
    </div>
    <div class="stat">
      <div class="top"><div class="icon" style="background:rgba(6,182,212,.15);color:var(--cyan)">👥</div></div>
      <div class="value" id="statSocios">0</div>
      <div class="label">Socios Activos</div>
      <div class="glow" style="background:var(--cyan)"></div>
    </div>
    <div class="stat">
      <div class="top"><div class="icon" style="background:rgba(236,72,153,.15);color:var(--pink)">📧</div></div>
      <div class="value" id="statEmails">0</div>
      <div class="label">Emails Enriquecidos</div>
      <div class="glow" style="background:var(--pink)"></div>
    </div>
  </div>

  <!-- GRID: Feed + Current -->
  <div class="grid-layout" id="gridSection" style="display:none">
    <!-- LIVE FEED -->
    <div class="panel">
      <div class="ph">
        <h2>📡 Feed en Vivo</h2>
        <span class="bc" id="feedCount">0</span>
      </div>
      <div class="feed-wrap" id="feedWrap">
        <table class="feed-table">
          <thead><tr><th>#</th><th>Cédula</th><th>Nombre Original</th><th>Nombre Correcto</th><th>Acción</th><th>ms</th></tr></thead>
          <tbody id="feedBody"></tbody>
        </table>
      </div>
    </div>

    <!-- RIGHT PANEL -->
    <div style="display:flex;flex-direction:column;gap:18px">
      <!-- CURRENT CONTACT -->
      <div class="panel">
        <div class="ph"><h2>🎯 Procesando Ahora</h2></div>
        <div class="current-card" id="currentCard">
          <div style="text-align:center;padding:20px;color:var(--text3);font-size:.82rem">Esperando inicio...</div>
        </div>
      </div>

      <!-- PERFORMANCE -->
      <div class="panel">
        <div class="ph"><h2>⚡ Rendimiento</h2></div>
        <div class="perf-grid">
          <div class="perf-item"><span class="perf-label">Velocidad</span><span class="perf-value" id="perfSpeed">-- c/s</span></div>
          <div class="perf-item"><span class="perf-label">Transcurrido</span><span class="perf-value" id="perfElapsed">00:00</span></div>
          <div class="perf-item"><span class="perf-label">Restante</span><span class="perf-value" id="perfETA">--:--</span></div>
          <div class="perf-item"><span class="perf-label">Procesados</span><span class="perf-value" id="perfProcessed">0</span></div>
        </div>
      </div>

      <!-- RATE LIMIT -->
      <div class="panel">
        <div class="ph"><h2>🛡️ Rate Limit GHL</h2></div>
        <div class="rate-section">
          <div style="display:flex;justify-content:space-between;font-size:.72rem;color:var(--text3);margin-bottom:4px">
            <span>Requests en ventana</span>
            <span id="rateCount">0 / 100</span>
          </div>
          <div class="rate-bar-wrap">
            <div class="rate-bar-fill" id="rateBar" style="width:0%"></div>
          </div>
        </div>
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
        Integración ARIZAR IA API V2 Directa · v4.1 · Ing. Abel Cabral R.
      </div>
    </div>
    <div class="footer-right">AVANZATEC LLC · soporte@arizar-ia.cloud</div>
  </div>
</footer>

<script>
let evtSource = null;
const $ = id => document.getElementById(id);

function formatTime(seconds) {
    if (!seconds || seconds <= 0) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m >= 60) { const h = Math.floor(m / 60); return h + 'h ' + (m % 60) + 'm'; }
    return String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
}

function showRunningUI() {
    $('idleState').style.display = 'none';
    $('progressSection').style.display = 'block';
    $('statsSection').style.display = 'grid';
    $('gridSection').style.display = 'grid';
}

function updateStatus(status) {
    const dot = $('statusDot');
    dot.className = 'status-dot ' + status;
    const labels = { idle:'Inactivo', loading:'Cargando...', running:'Ejecutando', paused:'Pausado', completed:'Completado', error:'Error', aborted:'Detenido' };
    $('statusText').textContent = labels[status] || status;
    $('btnStart').disabled = (status === 'running' || status === 'loading' || status === 'paused');
    $('btnPause').disabled = (status !== 'running' && status !== 'paused');
    $('btnStop').disabled = (status === 'idle' || status === 'completed' || status === 'aborted');
    $('btnPause').textContent = status === 'paused' ? '▶ Reanudar' : '⏸ Pausar';
}

function updateStats(stats) {
    $('statCorregidos').textContent = stats.corregidos;
    $('statOk').textContent = stats.yaCorrectos;
    $('statNoEncontrados').textContent = stats.noEncontrados;
    $('statErrores').textContent = stats.errores;
    $('statSocios').textContent = stats.sociosActivos;
    $('statEmails').textContent = stats.emailsEnriquecidos;
}

function updatePerf(perf) {
    $('perfSpeed').textContent = perf.velocidad + ' c/s';
    $('perfElapsed').textContent = formatTime(perf.tiempoTranscurrido);
    $('perfETA').textContent = formatTime(perf.tiempoEstimado);
    $('progressSpeed').textContent = perf.velocidad;
    $('progressETA').textContent = formatTime(perf.tiempoEstimado);
}

function addFeedRow(registro, indice) {
    const tbody = $('feedBody');
    const tr = document.createElement('tr');
    const antes = registro.nombreAntes ? (registro.nombreAntes.firstName + ' ' + registro.nombreAntes.lastName) : '';
    const despues = registro.nombreDespues ? (registro.nombreDespues.firstName + ' ' + registro.nombreDespues.lastName) : '-';
    const badges = { corregido:'<span class="badge b-fix">🔄 Corregido</span>', ya_correcto:'<span class="badge b-ok">✅ OK</span>', no_encontrado:'<span class="badge b-skip">⚪ Skip</span>', error:'<span class="badge b-err">❌ Error</span>' };
    tr.innerHTML = '<td style="color:var(--text3)">' + indice + '</td><td style="font-family:JetBrains Mono,monospace;font-size:.7rem;color:var(--purple-light)">' + registro.cedula + '</td><td style="color:var(--text3);font-size:.72rem">' + antes + '</td><td style="color:var(--green);font-weight:600;font-size:.72rem">' + despues + '</td><td>' + (badges[registro.accion] || registro.accion) + '</td><td style="font-family:JetBrains Mono,monospace;font-size:.68rem;color:var(--cyan)">' + (registro.msAPI || 0) + 'ms</td>';
    tbody.insertBefore(tr, tbody.firstChild);
    if (tbody.children.length > 50) tbody.removeChild(tbody.lastChild);
    $('feedCount').textContent = tbody.children.length;
}

function updateCurrent(data) {
    if (!data || !data.cedula) {
        $('currentCard').innerHTML = '<div style="text-align:center;padding:20px;color:var(--text3);font-size:.82rem">Esperando...</div>';
        return;
    }
    $('currentCard').innerHTML = '<div class="current-label">Contacto ' + (data.indice || '') + '</div>' +
        '<div class="current-ci">CI: ' + data.cedula + '</div>' +
        '<div class="current-name">' + (data.nombre || '') + '</div>' +
        '<div class="current-status"><span class="spinner" style="margin-right:8px"></span> ' + 
        (data.estado === 'consultando' ? 'Consultando API Cooperativa...' : 'Actualizando GoHighLevel...') + '</div>';
}

function connectSSE() {
    if (evtSource) evtSource.close();
    evtSource = new EventSource('/api/sync/events');
    
    evtSource.addEventListener('status', e => {
        const d = JSON.parse(e.data);
        updateStatus(d.status);
    });

    evtSource.addEventListener('snapshot', e => {
        const d = JSON.parse(e.data);
        showRunningUI();
        updateStatus(d.status);
        updateStats(d.stats);
        if(d.performance) updatePerf(d.performance);
        if(d.progress) {
            $('progressPct').textContent = d.progress.porcentaje + '%';
            $('progressBar').style.width = d.progress.porcentaje + '%';
            $('progressProcessed').textContent = d.progress.procesados;
            $('progressTotal').textContent = d.progress.totalConCedula;
            $('perfProcessed').textContent = d.progress.procesados;
        }
        (d.registros || []).reverse().forEach((r,i) => addFeedRow(r, i+1));
    });

    evtSource.addEventListener('started', () => { showRunningUI(); updateStatus('loading'); });

    evtSource.addEventListener('loading', e => {
        const d = JSON.parse(e.data);
        $('progressLabel').textContent = 'Descargando contactos de GHL... Página ' + d.pagina;
    });

    evtSource.addEventListener('ready', e => {
        const d = JSON.parse(e.data);
        $('progressLabel').textContent = 'Procesando contactos...';
        $('progressTotal').textContent = d.totalConCedula;
    });

    evtSource.addEventListener('processing', e => {
        const d = JSON.parse(e.data);
        updateCurrent(d);
    });

    evtSource.addEventListener('processed', e => {
        const d = JSON.parse(e.data);
        $('progressPct').textContent = d.porcentaje + '%';
        $('progressBar').style.width = d.porcentaje + '%';
        $('progressProcessed').textContent = d.indice;
        $('progressTotal').textContent = d.total;
        $('perfProcessed').textContent = d.indice;
        updateStats(d.stats);
        updatePerf(d.performance);
        addFeedRow(d.registro, d.indice);
        // Rate limit en tiempo real
        if (d.rateLimit) {
            const pct = Math.round((d.rateLimit.requestsEnVentana / 100) * 100);
            $('rateCount').textContent = d.rateLimit.requestsEnVentana + ' / 100';
            $('rateBar').style.width = pct + '%';
        }
    });

    evtSource.addEventListener('rateLimit', e => {
        const d = JSON.parse(e.data);
        if(d.esperando) { $('rateCount').textContent = '⏳ Esperando...'; $('rateBar').style.width = '100%'; }
    });

    evtSource.addEventListener('finished', e => {
        const d = JSON.parse(e.data);
        updateStatus(d.status);
        updateStats(d.stats);
        updatePerf(d.performance);
        $('currentCard').innerHTML = '<div style="text-align:center;padding:20px"><div style="font-size:2rem;margin-bottom:10px">' + 
            (d.status === 'completed' ? '🎉' : '⚠️') + '</div><div style="font-weight:800;font-size:1.1rem;color:var(--text1)">' +
            (d.status === 'completed' ? 'Sincronización Completada' : 'Sincronización Detenida') + '</div></div>';
    });

    evtSource.onerror = () => { setTimeout(connectSSE, 3000); };
}

async function startSync() {
    $('btnStart').disabled = true;
    $('btnStart').innerHTML = '<span class="spinner"></span> Iniciando...';
    try {
        await fetch('/api/sync/start', { method: 'POST' });
    } catch(e) { alert('Error: ' + e.message); }
    $('btnStart').innerHTML = '🚀 Iniciar Sincronización';
}

async function pauseSync() {
    try { await fetch('/api/sync/pause', { method: 'POST' }); } catch(e) {}
}

async function stopSync() {
    if(!confirm('¿Detener la sincronización?')) return;
    try { await fetch('/api/sync/stop', { method: 'POST' }); } catch(e) {}
}

// Init: check status & connect SSE
(async () => {
    try {
        const r = await fetch('/api/sync/status');
        const d = await r.json();
        updateStatus(d.status);
        if (d.status !== 'idle') {
            showRunningUI();
            updateStats(d.stats);
            if(d.performance) updatePerf(d.performance);
            if(d.progress) {
                $('progressPct').textContent = d.progress.porcentaje + '%';
                $('progressBar').style.width = d.progress.porcentaje + '%';
                $('progressProcessed').textContent = d.progress.procesados;
                $('progressTotal').textContent = d.progress.totalConCedula;
            }
        }
    } catch(e) {}
    connectSSE();
})();
</script>
</body></html>`;
}

module.exports = { getSyncPage };
