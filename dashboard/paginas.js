// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Páginas del Dashboard (Login + Dashboard)          ║
// ╚══════════════════════════════════════════════════════════════════╝

const { CONFIG } = require('../config');
const { getCSS } = require('./css');
const { getHTML } = require('./html');

// ============================================
// PÁGINA DE DASHBOARD
// ============================================

function dashboardPage() {
    return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARIZAR IA — Dashboard</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>${getCSS()}</style></head><body>${getHTML(CONFIG.POLL_INTERVAL_MS)}</body></html>`;
}

// ============================================
// PÁGINA DE LOGIN
// ============================================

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
Cooperativa Lambaré Ltda. · Sistema de Integración API v4.0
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

module.exports = { dashboardPage, loginPage };
