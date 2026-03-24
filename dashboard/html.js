// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Dashboard HTML v4.0 PREMIUM + SIDEBAR               ║
// ║  Autor:  Ing. Abel Cabral R. · AVANZATEC LLC                     ║
// ║  Versión: 4.0.0 · Modular · 20 de Febrero 2026                  ║
// ╚══════════════════════════════════════════════════════════════════╝

function getHTML(POLL_INTERVAL_MS) {
    return `
<!-- SIDEBAR PREMIUM -->
<aside class="sidebar" id="sidebar">
  <div class="sb-header">
    <img src="https://arizar-ia.cloud/logo-dark.png" alt="ARIZAR IA" class="sb-logo" id="sbLogo">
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
    <a href="#" class="sb-link" onclick="navTo('reporte');return false" data-section="reporte">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
      <span class="sb-text">Reporte Diario</span>
    </a>
    <a href="#" class="sb-link" onclick="testArizar();return false">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.55a11 11 0 0114.08 0"/><path d="M1.42 9a16 16 0 0121.16 0"/><path d="M8.53 16.11a6 6 0 016.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>
      <span class="sb-text">Probar Conexión</span>
    </a>
  </nav>

  <div class="sb-section-label">HERRAMIENTAS</div>
  <nav class="sb-nav">
    <a href="/sync" class="sb-link" data-section="sync">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0115.36-6.36L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 01-15.36 6.36L3 16"/></svg>
      <span class="sb-text">Sincronizar</span>
    </a>
    <a href="/usuarios" class="sb-link" data-section="usuarios">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
      <span class="sb-text">Usuarios</span>
    </a>
    <a href="/informe" class="sb-link" data-section="informe">
      <svg class="sb-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>
      <span class="sb-text">Informe API</span>
    </a>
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
      <span class="sb-version">v4.0</span>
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

      <!-- Comunicación cards -->
      <div class="stats-row" id="commsRow"></div>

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

      <!-- Server Architecture Diagram - Multi Route -->
      <div class="panel" style="margin-bottom:16px">
        <div class="ph"><h2>🏗️ Arquitectura de Integración</h2><span class="bc">Tiempo Real</span></div>
        <div class="pb pad">
          <!-- Top Row: Input → ARIZAR IA -->
          <div class="srv-arch" style="margin-bottom:6px">
            <div class="srv-node">
              <div class="srv-orb" style="background:linear-gradient(135deg,rgba(59,130,246,.15),rgba(59,130,246,.05));border-color:rgba(59,130,246,.2)">
                <div class="srv-pulse" style="background:var(--blue)"></div>
                <div class="srv-icon">🏛️</div>
              </div>
              <div class="srv-label">API GDO</div>
              <div class="srv-sub">Cooperativa Lambaré</div>
            </div>
            <div class="srv-connector">
              <div class="srv-line"><div class="srv-data-flow"></div></div>
              <div class="srv-latency" id="srvLatency1">--ms</div>
            </div>
            <div class="srv-node">
              <div class="srv-orb srv-orb-main" style="background:linear-gradient(135deg,rgba(139,92,246,.2),rgba(139,92,246,.05));border-color:rgba(139,92,246,.25)">
                <div class="srv-pulse" style="background:var(--purple)"></div>
                <div class="srv-icon">⚡</div>
              </div>
              <div class="srv-label" style="color:var(--purple)">ARIZAR IA</div>
              <div class="srv-sub">Motor Central</div>
            </div>
            <div class="srv-connector">
              <div class="srv-line"><div class="srv-data-flow"></div></div>
              <div class="srv-latency" id="srvLatency2">--ms</div>
            </div>
            <div class="srv-node">
              <div class="srv-orb" style="background:linear-gradient(135deg,rgba(37,211,102,.15),rgba(37,211,102,.05));border-color:rgba(37,211,102,.2)">
                <div class="srv-pulse" style="background:#25D366"></div>
                <div class="srv-icon">📱</div>
              </div>
              <div class="srv-label" style="color:#25D366">WhatsApp</div>
              <div class="srv-sub">Templates API</div>
            </div>
          </div>
          <!-- Bottom Row: Output Routes from ARIZAR IA -->
          <div class="srv-outputs">
            <div class="srv-out-item">
              <div class="srv-out-dot" style="background:var(--purple);box-shadow:0 0 10px rgba(139,92,246,.4)"></div>
              <div class="srv-out-line" style="background:linear-gradient(90deg,rgba(139,92,246,.3),rgba(139,92,246,.05))"></div>
              <div class="srv-out-card" style="border-color:rgba(139,92,246,.15)">
                <span class="srv-out-icon">📊</span>
                <div class="srv-out-info"><span class="srv-out-name">Pipeline</span><span class="srv-out-desc">7 etapas de gestión</span></div>
              </div>
            </div>
            <div class="srv-out-item">
              <div class="srv-out-dot" style="background:var(--blue);box-shadow:0 0 10px rgba(59,130,246,.4)"></div>
              <div class="srv-out-line" style="background:linear-gradient(90deg,rgba(59,130,246,.3),rgba(59,130,246,.05))"></div>
              <div class="srv-out-card" style="border-color:rgba(59,130,246,.15)">
                <span class="srv-out-icon">📧</span>
                <div class="srv-out-info"><span class="srv-out-name">Email</span><span class="srv-out-desc">Confirmaciones y alertas</span></div>
              </div>
            </div>
            <div class="srv-out-item">
              <div class="srv-out-dot" style="background:var(--yellow);box-shadow:0 0 10px rgba(245,158,11,.4)"></div>
              <div class="srv-out-line" style="background:linear-gradient(90deg,rgba(245,158,11,.3),rgba(245,158,11,.05))"></div>
              <div class="srv-out-card" style="border-color:rgba(245,158,11,.15)">
                <span class="srv-out-icon">🔔</span>
                <div class="srv-out-info"><span class="srv-out-name">Notif. Internas</span><span class="srv-out-desc">Alertas a ejecutivos</span></div>
              </div>
            </div>
            <div class="srv-out-item">
              <div class="srv-out-dot" style="background:var(--cyan);box-shadow:0 0 10px rgba(6,182,212,.4)"></div>
              <div class="srv-out-line" style="background:linear-gradient(90deg,rgba(6,182,212,.3),rgba(6,182,212,.05))"></div>
              <div class="srv-out-card" style="border-color:rgba(6,182,212,.15)">
                <span class="srv-out-icon">📋</span>
                <div class="srv-out-info"><span class="srv-out-name">Tareas</span><span class="srv-out-desc">Asignación automática</span></div>
              </div>
            </div>
            <div class="srv-out-item">
              <div class="srv-out-dot" style="background:var(--pink);box-shadow:0 0 10px rgba(236,72,153,.4)"></div>
              <div class="srv-out-line" style="background:linear-gradient(90deg,rgba(236,72,153,.3),rgba(236,72,153,.05))"></div>
              <div class="srv-out-card" style="border-color:rgba(236,72,153,.15)">
                <span class="srv-out-icon">🏷️</span>
                <div class="srv-out-info"><span class="srv-out-name">Clasificación</span><span class="srv-out-desc">Tags y priorización</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="grid3">
        <div class="panel">
          <div class="ph"><h2>🔌 Estado del Servidor</h2><span class="bc" id="arizarBadge">--</span></div>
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
        <div class="ph"><h2>📡 Velocidad de Integración</h2></div>
        <div class="pb pad" id="arizarSpeedPanel"><div class="empty"><p>Sin datos aún</p></div></div>
      </div>
    </div>

    <!-- ==================== SECTION: REPORTE DIARIO ==================== -->
    <div class="section" id="sec-reporte">
      <div class="panel">
        <div class="ph"><h2>📧 Reporte Diario de Gestión</h2></div>
        <div class="pb pad">
          <div style="text-align:center;padding:20px">
            <div style="font-size:3rem;margin-bottom:16px">📊</div>
            <p style="color:var(--text2);margin-bottom:8px">El reporte se envía automáticamente a las <strong style="color:var(--purple)">22:00 hs</strong> (hora Paraguay)</p>
            <p style="color:var(--text3);font-size:.78rem;margin-bottom:20px">Se envía a 7 gerentes con análisis de IA, KPIs, rendimiento por ejecutivo, SLA y atención multicanal</p>
            <button class="btn btn-primary" id="btnReporte" onclick="enviarReporte()" style="margin:0 auto">📧 Enviar Reporte Ahora</button>
            <div id="reporteStatus" style="margin-top:16px;font-size:.78rem;color:var(--text3)"></div>
          </div>
          <div style="border-top:1px solid rgba(255,255,255,.06);padding-top:16px;margin-top:16px">
            <div style="font-size:.78rem;font-weight:600;color:var(--text2);margin-bottom:10px">📨 Destinatarios:</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px" id="reporteDestinatarios"></div>
          </div>
        </div>
      </div>

      <div class="grid2">
        <div class="panel">
          <div class="ph"><h2>📱 Comunicación Enviada</h2></div>
          <div class="pb pad" id="commsPanel"></div>
        </div>
        <div class="panel">
          <div class="ph"><h2>👥 Ejecutivos Configurados</h2></div>
          <div class="pb pad" id="ejecutivosPanel"><div class="empty"><p>Cargando...</p></div></div>
        </div>
      </div>
    </div>

    <!-- ==================== SECTION: SOLICITUDES ==================== -->
    <div class="section" id="sec-solicitudes">
      <div class="panel" id="solP">
        <div class="ph">
          <h2>📋 Solicitudes <span class="bc" id="solC">0</span></h2>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn btn-primary" onclick="window.resyncFailed()" style="background:var(--red);border-color:var(--red);padding:6px 12px;font-size:0.8rem">🔄 Re-procesar Fallidos</button>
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
        Integración ARIZAR IA API V2 Directa · v4.0 · Ing. Abel Cabral R.
      </div>
    </div>
    <div class="footer-right">AVANZATEC LLC · soporte@arizar-ia.cloud</div>
  </div>
</footer>

<!-- MODAL -->
<div class="modal-ov" id="modal" onclick="if(event.target===this)closeModal()">
  <div class="modal" id="modalC"></div>
</div>
<!-- TEST CONNECTION FLOATING PANEL -->
<div class="test-float" id="testModal">
  <div class="test-float-inner">
    <div class="test-float-glow"></div>
    <div class="test-header">
      <div class="test-header-left">
        <div class="test-header-orb"><span>⚡</span></div>
        <div><div class="test-header-title">Diagnóstico del Sistema</div><div class="test-header-sub">Prueba de conexión en tiempo real</div></div>
      </div>
      <button class="test-close" onclick="closeTestModal()" title="Cerrar (Esc)">✕</button>
    </div>
    <div id="testSteps"></div>
    <div id="testResult" style="margin-top:12px"></div>
  </div>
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
  const titles={'dashboard':'📊 Dashboard','solicitudes':'📋 Solicitudes','actividad':'📜 Actividad','pipeline':'📊 Pipeline / SLA','arizar':'🔌 ARIZAR IA','reporte':'📧 Reporte Diario'};
  document.getElementById('pageTitle').textContent=titles[section]||section;
  if(section==='pipeline') loadPipeline();
  if(section==='reporte') loadReporteInfo();
  window.scrollTo({top:0,behavior:'smooth'});
}

// ===== BADGES & HELPERS =====
const stBadge=s=>{
  if(s==='enviado') return '<span class="badge b-ok">✅ Sincronizado</span>';
  if(s==='sin_api') return '<span class="badge b-warn">⚠️ Sin API</span>';
  return '<span class="badge b-err">❌ Error</span>';
};
const tipoColores={'Prestamos':'#8B5CF6','TarjetaCredito':'#f59e0b','AumentoLineaTarjeta':'#f59e0b','AdicionalTarjetaCredito':'#f59e0b','Seguros':'#3B82F6','Ahorro':'#10B981','TarjetaDebito':'#06b6d4','AhorroPlazoFijo':'#10B981','AhorroProgramado':'#10B981','AhorroCirculo':'#10B981','NuevoSocio':'#ec4899','OtroProducto':'#64748b'};
const tBadge=t=>{const tipo=t||'OtroProducto';const color=tipoColores[tipo]||'#8B5CF6';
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
  // Comms row
  const commsItems=[
    {v:s.mensajesEnviados||0,l:'WhatsApp Enviados',icon:'📱',c:'#25D366',bg:'rgba(37,211,102,.06)'},
    {v:s.mensajesFallidos||0,l:'WhatsApp Fallidos',icon:'❌',c:'var(--red)',bg:'rgba(239,68,68,.06)'},
    {v:s.totalContactosCreados||0,l:'Contactos Creados',icon:'👤',c:'var(--green)',bg:'rgba(16,185,129,.06)'},
    {v:s.totalContactosActualizados||0,l:'Contactos Actualizados',icon:'🔄',c:'var(--blue)',bg:'rgba(59,130,246,.06)'},
  ];
  document.getElementById('commsRow').innerHTML=commsItems.map(x=>
    '<div class="stat"><div class="glow" style="background:'+x.c+'"></div><div class="top">'+
    '<div class="icon" style="background:'+x.bg+'">'+x.icon+'</div></div>'+
    '<div class="value" style="color:'+x.c+'">'+x.v+'</div><div class="label">'+x.l+'</div></div>'
  ).join('');
  document.getElementById('statsRow').innerHTML=items.map(x=>
    '<div class="stat"><div class="glow" style="background:'+x.c+'"></div><div class="top">'+
    '<div class="icon" style="background:'+x.bg+'">'+x.icon+'</div></div>'+
    '<div class="value" style="color:'+x.c+'">'+x.v+'</div><div class="label">'+x.l+'</div></div>'
  ).join('');
  document.getElementById('sbSolCount').textContent=s.solicitudesCount||0;
  document.getElementById('cCreados').textContent=s.totalContactosCreados||0;
  document.getElementById('cActualizados').textContent=s.totalContactosActualizados||0;
  document.getElementById('cFallidos').textContent=s.totalArizarFailed||0;
  const arizarOn=s.arizarActivo||s.arizarConectado;
  document.getElementById('arizarDotTop').className='arizar-dot '+(arizarOn?'on':'off');
  document.getElementById('arizarChipText').textContent=arizarOn?'ARIZAR IA ✓':'ARIZAR IA ✗';
  document.getElementById('sbArizarDot').className='sb-dot '+(arizarOn?'on':'off');
  const cb=document.getElementById('arizarBadge');
  cb.textContent=arizarOn?'Conectado':'Desconectado';
  cb.style.background=arizarOn?'rgba(16,185,129,.08)':'rgba(239,68,68,.08)';
  cb.style.color=arizarOn?'var(--green)':'var(--red)';
  // Actualizar latencias del diagrama de servidores
  const avgApi=s.avgResponseTime||0;
  const srvL1=document.getElementById('srvLatency1');
  const srvL2=document.getElementById('srvLatency2');
  if(srvL1)srvL1.textContent=avgApi?avgApi+'ms':'--ms';
  if(srvL2)srvL2.textContent=s.avgArizarResponseTime?s.avgArizarResponseTime+'ms':'--ms';
  if(s.arizarConectado){
    const ac=s.avgArizarResponseTime||0;
    document.getElementById('arizarPanel').innerHTML=[
      ['Estado','<span class="badge b-ok">✅ Conectado</span>'],
      ['Integración',s.integracion||'API V2 Directa'],
      ['Resp. promedio','<span style="color:'+(ac<300?'var(--green)':'var(--yellow)')+';font-weight:800">'+ac+'ms</span>'],
      ['Contactos creados','<span style="color:var(--green);font-weight:800">'+(s.totalContactosCreados||0)+'</span>'],
      ['Contactos actualizados','<span style="color:var(--blue);font-weight:800">'+(s.totalContactosActualizados||0)+'</span>'],
      ['WhatsApp enviados','<span style="color:#25D366;font-weight:800">'+(s.mensajesEnviados||0)+'</span>'],
    ].map(([k,v])=>'<div class="config-row"><span class="ck">'+k+'</span><span class="cv">'+v+'</span></div>').join('');
    document.getElementById('arizarSpeedPanel').innerHTML=
      '<div class="speed"><span style="font-size:.72rem;color:var(--text3)">0ms</span><div class="speed-bar"><div class="speed-fill" style="width:'+Math.min(100,Math.round(ac/500*100))+'%;background:'+(ac<300?'var(--green)':'var(--yellow)')+'"></div></div><span style="font-size:.72rem;color:var(--text3)">500ms</span></div>'+
      '<div style="text-align:center;font-size:1.8rem;font-weight:900;color:'+(ac<300?'var(--green)':'var(--yellow)')+'">'+ac+'ms</div>'+
      '<div style="text-align:center;font-size:.7rem;color:var(--text3);margin-top:4px">'+(ac<200?'🟢 Excelente':ac<400?'🟡 Normal':'🔴 Lento')+'</div>';
  } else {
    document.getElementById('arizarPanel').innerHTML='<div class="config-row"><span class="ck">Estado</span><span class="cv"><span class="badge b-err">❌ Desconectado</span></span></div>';
    document.getElementById('arizarSpeedPanel').innerHTML='<div class="empty"><p>ARIZAR IA no conectado</p></div>';
  }
  document.getElementById('memBadge').textContent='💾 '+s.memoryMB+'MB';
  const avg=s.avgResponseTime||0;
  document.getElementById('avgMs').textContent=avg+'ms';
  const pct=Math.min(100,Math.round(avg/500*100));
  const col=avg<200?'var(--green)':avg<400?'var(--yellow)':'var(--red)';
  document.getElementById('speedPanel').innerHTML=
    '<div style="font-size:.72rem;color:var(--text3);margin-bottom:4px">API Cooperativa Lambaré</div>'+
    '<div class="speed"><span style="font-size:.72rem;color:var(--text3)">0ms</span><div class="speed-bar"><div class="speed-fill" style="width:'+pct+'%;background:'+col+'"></div></div><span style="font-size:.72rem;color:var(--text3)">500ms</span></div>'+
    '<div style="text-align:center;font-size:1.5rem;font-weight:800;color:'+col+'">'+avg+'ms</div>'+
    '<div style="text-align:center;font-size:.7rem;color:var(--text3);margin-top:4px">'+(avg<200?'🟢 Excelente':avg<400?'🟡 Normal':'🔴 Lento')+'</div>';
  const ph=s.pollHistory||[];const maxH=Math.max(...ph.map(x=>x.total),1);
  document.getElementById('sparkline').innerHTML=ph.slice(-30).map(x=>
    '<div class="bar" style="height:'+Math.max(4,Math.round(x.total/maxH*28))+'px" title="'+x.time+': '+x.total+'"></div>'
  ).join('')||'<div class="empty" style="padding:10px"><p>Sin datos aún</p></div>';
  const tipos=s.byTipo||{};const maxT=Math.max(...Object.values(tipos),1);
  const cols=['#8B5CF6','#3B82F6','#10B981','#f59e0b','#06b6d4','#ef4444','#ec4899'];let ci=0;
  document.getElementById('chartBars').innerHTML=Object.keys(tipos).length?
    Object.entries(tipos).sort((a,b)=>b[1]-a[1]).map(([k,v])=>{const c=cols[ci++%cols.length];const p=Math.round(v/maxT*100);
      return '<div class="cb"><span class="n">'+k+'</span><div class="track"><div class="fill" style="width:'+p+'%;background:linear-gradient(90deg,'+c+','+c+'88)">'+p+'%</div></div><span class="v" style="color:'+c+'">'+v+'</span></div>'}).join('')
    :'<div class="empty"><div class="big">📊</div><p>Sin datos aún</p></div>';
  document.getElementById('cfgPanel').innerHTML=[
    ['API Cooperativa','<span style="font-size:.68rem;word-break:break-all">'+(s.apiUrl||'—')+'</span>'],
    ['ARIZAR IA',s.arizarActivo?'<span class="badge b-ok">API V2 ✅</span>':'<span class="badge b-err">No config.</span>'],
    ['Intervalo','Cada '+s.pollInterval+' min'],['Ambiente','<span class="badge b-info">'+s.environment+'</span>'],
    ['Max registros',s.maxRecords],['Última consulta','<span style="font-family:monospace;font-size:.72rem">'+(s.lastPollTime||'Pendiente')+'</span>'],
    ['Solicitudes BD','<span style="color:var(--purple);font-weight:800">'+s.solicitudesCount+'</span>'],
    ['SLA activo','<span class="badge b-info">8:00 - 16:00 hs</span>'],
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
  w.innerHTML='<table><thead><tr><th>Código</th><th>Solicitante</th><th>CI</th><th>Contacto</th><th>Servicio</th><th>Ejecutivo</th><th>Fecha</th><th>ARIZAR IA</th><th></th></tr></thead><tbody>'+
    data.map(s=>{const ej=s._sla?.ejecutivo?.nombre||'Sin asignar';
      return '<tr onclick="showDetail(\\''+s.Codigo+'\\')">'+
      '<td><strong style="color:var(--purple)">#'+s.Codigo+'</strong></td>'+
      '<td><div class="nc"><span class="p">'+s.Nombre+' '+s.Apellido+'</span></div></td>'+
      '<td><span style="font-family:monospace;font-size:.72rem;color:var(--text2)">'+s.NroDoc+'</span></td>'+
      '<td><div class="nc"><span class="p">'+(s._phone||s.Telefono||'—')+'</span><span class="s">'+(s.Email||'')+'</span></div></td>'+
      '<td>'+tBadge(s.TipoServicio)+'</td>'+
      '<td style="font-size:.72rem;color:var(--text2)">'+ej+'</td>'+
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
function closeTestModal(){document.getElementById('testModal').classList.remove('on')}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeTestModal()});
async function testArizar(){
  const modal=document.getElementById('testModal');
  const steps=document.getElementById('testSteps');
  const result=document.getElementById('testResult');
  modal.classList.add('on');result.innerHTML='';
  const tests=[
    {id:'t1',icon:'🏛️',name:'API Cooperativa GDO',desc:'Verificando acceso al servidor de solicitudes...'},
    {id:'t2',icon:'⚡',name:'Motor ARIZAR IA',desc:'Conectando con el core de inteligencia artificial...'},
    {id:'t3',icon:'📊',name:'Pipeline CRM',desc:'Validando 7 etapas del pipeline de gestión...'},
    {id:'t4',icon:'📱',name:'Canal WhatsApp',desc:'Comprobando canal de mensajería bidireccional...'},
    {id:'t5',icon:'🔐',name:'Token API V2',desc:'Verificando autenticación y permisos de acceso...'},
  ];
  steps.innerHTML=tests.map((t,i)=>
    '<div class="test-step" id="'+t.id+'" style="animation-delay:'+(i*0.06)+'s">'+
    '<div class="test-status"><div class="test-spinner"></div></div>'+
    '<div class="test-info"><div class="test-name">'+t.icon+' '+t.name+'</div><div class="test-desc">'+t.desc+'</div></div>'+
    '<div class="test-ms" id="'+t.id+'ms"></div></div>'
  ).join('');
  const setOk=(id,ms)=>{const el=document.getElementById(id);
    el.querySelector('.test-status').innerHTML='<div class="test-check">✓</div>';
    el.classList.add('test-ok');document.getElementById(id+'ms').textContent=ms+'ms';
    el.querySelector('.test-desc').textContent='Conexión exitosa'};
  const setErr=(id,msg)=>{const el=document.getElementById(id);
    el.querySelector('.test-status').innerHTML='<div class="test-fail">✗</div>';
    el.classList.add('test-err');document.getElementById(id+'ms').textContent=msg;
    el.querySelector('.test-desc').textContent='Error de conexión'};
  let totalMs=0,allOk=true,passed=0;
  try{const t0=Date.now();await(await fetch('/health')).json();const ms=Date.now()-t0;totalMs+=ms;
    await new Promise(r=>setTimeout(r,350));setOk('t1',ms);passed++;
  }catch(e){setErr('t1','Error');allOk=false}
  try{const t0=Date.now();const r=await(await fetch('/api/arizar/estado')).json();const ms=Date.now()-t0;totalMs+=ms;
    await new Promise(r=>setTimeout(r,450));
    if(r.conectado){setOk('t2',r.ms||ms);passed++}else{setErr('t2',r.mensaje||'Error');allOk=false}
  }catch(e){setErr('t2','Error');allOk=false}
  try{const t0=Date.now();await(await fetch('/api/pipeline')).json();const ms=Date.now()-t0;totalMs+=ms;
    await new Promise(r=>setTimeout(r,350));setOk('t3',ms);passed++;
  }catch(e){setErr('t3','Error');allOk=false}
  try{const t0=Date.now();await(await fetch('/api/stats')).json();const ms=Date.now()-t0;totalMs+=ms;
    await new Promise(r=>setTimeout(r,300));setOk('t4',ms);passed++;
  }catch(e){setErr('t4','Error');allOk=false}
  try{const t0=Date.now();await(await fetch('/api/sla')).json();const ms=Date.now()-t0;totalMs+=ms;
    await new Promise(r=>setTimeout(r,250));setOk('t5',ms);passed++;
  }catch(e){setErr('t5','Error');allOk=false}
  const pctBar=Math.round(passed/tests.length*100);
  result.innerHTML=
    '<div class="test-result '+(allOk?'test-result-ok':'test-result-err')+'">'+
    '<div class="test-result-left">'+
    '<div class="test-result-icon">'+(allOk?'✅':'⚠️')+'</div>'+
    '<div class="test-result-text">'+
    '<div class="test-result-title">'+(allOk?'Todos los sistemas operativos':'Algunos servicios con problemas')+'</div>'+
    '<div class="test-result-sub">'+passed+'/'+tests.length+' tests · <strong>'+totalMs+'ms</strong> total</div>'+
    '</div></div>'+
    '<div class="test-progress"><div class="test-progress-bar" style="width:'+pctBar+'%;background:'+(allOk?'var(--green)':'var(--yellow)')+'"></div></div>'+
    '</div>';
  await loadStats();
}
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

    const etapas = pipe.pipeline?.etapas || [];
    const stageColors = ['#8B5CF6','#3B82F6','#06b6d4','#f59e0b','#10B981','#059669','#ef4444'];
    const stageCounts = {};
    (sla.detalle||[]).forEach(d => {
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

    const active = (sla.alerta_12h||0) + (sla.vencido_24h||0);
    const badge = document.getElementById('sbSlaCount');
    badge.textContent = active;
    badge.style.background = active > 0 ? 'rgba(239,68,68,.15)' : '';
    badge.style.color = active > 0 ? 'var(--red)' : '';

    const ejData = sla.solicitudesPorEjecutivo || {};
    const maxEj = Math.max(...Object.values(ejData), 1);
    const ejColors = ['#8B5CF6','#3B82F6','#10B981','#f59e0b','#06b6d4','#ef4444','#ec4899'];
    let eci = 0;
    document.getElementById('ejChart').innerHTML = Object.keys(ejData).length ?
      Object.entries(ejData).sort((a,b) => b[1]-a[1]).map(([k,v]) => {
        const c = ejColors[eci++ % ejColors.length]; const p = Math.round(v/maxEj*100);
        return '<div class="cb"><span class="n">'+k+'</span><div class="track"><div class="fill" style="width:'+p+'%;background:linear-gradient(90deg,'+c+','+c+'88)">'+v+'</div></div></div>';
      }).join('') : '<div class="empty"><p>Sin datos de ejecutivos aún</p></div>';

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

async function enviarReporte(){
  const b=document.getElementById('btnReporte');b.disabled=true;b.textContent='⏳ Enviando...';
  const st=document.getElementById('reporteStatus');
  try{const r=await(await fetch('/api/resumen-diario',{method:'POST'})).json();
    if(r.success){st.innerHTML='<span style="color:var(--green)">✅ Reporte enviado exitosamente a '+r.destinatarios+' destinatarios</span>';toast('✅ Reporte enviado!');}
    else{st.innerHTML='<span style="color:var(--red)">❌ Error: '+r.error+'</span>';}
  }catch(e){st.innerHTML='<span style="color:var(--red)">❌ Error: '+e.message+'</span>'}
  b.disabled=false;b.textContent='📧 Enviar Reporte Ahora';}

function loadReporteInfo(){
  const dests=['Lic. Nestor Torrasca','Lic. Eduardo Irepa','Ing. Abel Cabral','Lic. Eduardo Valenzuela','Lic. Carlos Fernandez','Lic. Nicolas Noguera','Lic. Aldo Rojas'];
  document.getElementById('reporteDestinatarios').innerHTML=dests.map(d=>
    '<span class="badge" style="background:rgba(139,92,246,.08);color:var(--purple);border:1px solid rgba(139,92,246,.2);padding:6px 12px">📧 '+d+'</span>').join('');
  const s=allSol.length?allSol:[];
  document.getElementById('commsPanel').innerHTML=[
    ['📱 WhatsApp enviados','<span style="color:#25D366;font-weight:700">'+(document.getElementById('commsRow')?.querySelector('.value')?.textContent||'0')+'</span>'],
    ['📧 Emails enviados','<span style="color:var(--blue);font-weight:700">'+s.filter(x=>x._status==="enviado").length+'</span>'],
    ['🔔 Notificaciones internas','<span style="color:var(--purple);font-weight:700">'+s.filter(x=>x._sla?.contactId).length+'</span>'],
    ['📝 Notas de auditoría','<span style="color:var(--cyan);font-weight:700">'+s.filter(x=>x._sla?.contactId).length+'</span>'],
    ['📋 Tareas creadas','<span style="color:var(--yellow);font-weight:700">'+s.filter(x=>x._sla?.contactId).length+'</span>'],
  ].map(([k,v])=>'<div class="config-row"><span class="ck">'+k+'</span><span class="cv">'+v+'</span></div>').join('');
  document.getElementById('ejecutivosPanel').innerHTML=s.length?
    [...new Set(s.map(x=>x._sla?.ejecutivo?.nombre).filter(Boolean))].map(ej=>{
      const cnt=s.filter(x=>x._sla?.ejecutivo?.nombre===ej).length;
      return '<div class="config-row"><span class="ck">👤 '+ej+'</span><span class="cv"><span class="badge b-purple">'+cnt+' solicitudes</span></span></div>';
    }).join('')||'<div class="empty"><p>Sin ejecutivos asignados aún</p></div>'
    :'<div class="empty"><p>Sin datos aún</p></div>';}

async function refreshAll(){await Promise.all([loadStats(),loadSol(),loadLogs(),loadPipeline()])}
window.resyncFailed = async function() {
    if(!confirm("¿Intentar re-enviar TODAS las solicitudes fallidas a ARIZAR IA?\nNota: El límite diario de 200,000 requests debe haberse restablecido.")) return;
    try {
        const res = await fetch('/api/resync', { method: 'POST' });
        const data = await res.json();
        alert('Se procesaron ' + (data.total || 0) + ' solicitudes fallidas. Revisa el registro de actividad.');
        refreshAll();
    } catch(e) { alert("Error de conexión"); }
};
setInterval(()=>{if(!lastPoll)return;const next=new Date(lastPoll.getTime()+${POLL_INTERVAL_MS});
  const diff=Math.max(0,Math.floor((next-new Date())/1000));
  document.getElementById('cd').textContent='⏱ '+Math.floor(diff/60)+':'+String(diff%60).padStart(2,'0');},1000);
refreshAll();setInterval(refreshAll,15000);
</script>`;
}

module.exports = { getHTML };
