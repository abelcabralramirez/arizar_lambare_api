// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Dashboard CSS v5.0 ULTRA PREMIUM                    ║
// ║  Autor:  Ing. Abel Cabral R. · AVANZATEC LLC                     ║
// ║  Versión: 5.0.0 · Premium Design · 20 de Febrero 2026            ║
// ╚══════════════════════════════════════════════════════════════════╝

function getCSS() {
  return `
:root{
  --bg:#030712;--surface:rgba(15,23,42,.85);--card:rgba(12,18,32,.75);--card2:#1e293b;
  --border:rgba(139,92,246,.06);--border-h:rgba(139,92,246,.22);
  --purple:#8B5CF6;--purple-light:#a78bfa;--purple-d:#6D28D9;--blue:#3B82F6;--green:#10B981;--red:#ef4444;
  --yellow:#f59e0b;--cyan:#06b6d4;--pink:#ec4899;--emerald:#059669;
  --text:#f1f5f9;--text1:#e2e8f0;--text2:#94a3b8;--text3:#64748b;--white:#fff;
  --glass:rgba(12,18,32,.65);--glass2:rgba(15,23,42,.5);--glass-border:rgba(148,163,184,.07);
  --shadow-sm:0 2px 8px rgba(0,0,0,.3);
  --shadow-md:0 8px 32px rgba(0,0,0,.4);
  --shadow-lg:0 25px 60px rgba(0,0,0,.55);
  --shadow-glow:0 0 50px rgba(139,92,246,.08);
  --shadow-glow-lg:0 0 80px rgba(139,92,246,.12);
  --radius:18px;--radius-sm:12px;--radius-xs:8px;
  --sb-width:260px;--sb-collapsed:68px;
  --anim-fast:.2s;--anim:.35s;--anim-slow:.6s;
  --ease:cubic-bezier(.4,0,.2,1);--ease-bounce:cubic-bezier(.175,.885,.32,1.275);
}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Inter',system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--text);
  min-height:100vh;overflow-x:hidden;font-size:14px;
  background-image:
    radial-gradient(ellipse 80% 50% at 50% -30%, rgba(139,92,246,.1) 0%, transparent 50%),
    radial-gradient(ellipse 50% 40% at 85% 20%, rgba(59,130,246,.06) 0%, transparent 50%),
    radial-gradient(ellipse 40% 30% at 10% 90%, rgba(16,185,129,.04) 0%, transparent 50%),
    radial-gradient(ellipse 50% 40% at 50% 100%, rgba(236,72,153,.03) 0%, transparent 50%);
  background-attachment:fixed;
}
::-webkit-scrollbar{width:5px;height:5px}::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:linear-gradient(var(--purple),var(--blue));border-radius:3px}
::selection{background:rgba(139,92,246,.35);color:var(--white)}

@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,.5)}50%{box-shadow:0 0 0 10px rgba(16,185,129,0)}}
@keyframes fadeIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@keyframes slideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
@keyframes slideIn{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:translateX(0)}}
@keyframes scaleIn{from{opacity:0;transform:scale(.93)}to{opacity:1;transform:scale(1)}}
@keyframes glowPulse{0%,100%{opacity:.05}50%{opacity:.15}}
@keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes borderGlow{0%,100%{border-color:rgba(139,92,246,.08)}50%{border-color:rgba(139,92,246,.2)}}
@keyframes countUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
@keyframes gradientMove{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
@keyframes orbFloat{0%,100%{transform:translate(0,0) scale(1)}25%{transform:translate(15px,-10px) scale(1.05)}50%{transform:translate(-5px,-20px) scale(1)}75%{transform:translate(-15px,-5px) scale(.95)}}

/* ========== SIDEBAR ========== */
.sidebar{
  position:fixed;left:0;top:0;bottom:0;width:var(--sb-width);z-index:200;
  background:rgba(6,10,20,.95);
  border-right:1px solid var(--glass-border);
  backdrop-filter:blur(40px) saturate(1.8);-webkit-backdrop-filter:blur(40px) saturate(1.8);
  display:flex;flex-direction:column;
  transition:width var(--anim) var(--ease);
  box-shadow:4px 0 50px rgba(0,0,0,.5),inset -1px 0 0 rgba(139,92,246,.05);
  overflow:hidden;
}
.sidebar::before{content:'';position:absolute;top:0;left:0;right:0;height:120px;
  background:linear-gradient(180deg,rgba(139,92,246,.04),transparent);pointer-events:none}
.sidebar.collapsed{width:var(--sb-collapsed)}
.sidebar.collapsed .sb-text,
.sidebar.collapsed .sb-brand,
.sidebar.collapsed .sb-section-label,
.sidebar.collapsed .sb-badge,
.sidebar.collapsed .sb-footer-info,
.sidebar.collapsed .sb-version,
.sidebar.collapsed .sb-author{opacity:0;width:0;overflow:hidden;white-space:nowrap}

.sb-header{
  display:flex;align-items:center;gap:12px;padding:22px 18px;
  border-bottom:1px solid var(--glass-border);flex-shrink:0;
}
.sb-logo{height:32px;filter:drop-shadow(0 4px 16px rgba(139,92,246,.4));transition:all var(--anim);flex-shrink:0}
.sb-logo:hover{filter:drop-shadow(0 4px 24px rgba(139,92,246,.7));transform:scale(1.08)}
.sb-brand{font-size:.88rem;color:var(--text2);white-space:nowrap;transition:all var(--anim);letter-spacing:-.3px}
.sb-brand strong{color:var(--white);font-weight:800}

.sb-section-label{
  font-size:.58rem;font-weight:700;text-transform:uppercase;letter-spacing:1.4px;
  color:var(--text3);padding:22px 20px 8px;white-space:nowrap;transition:all var(--anim);
}

.sb-nav{display:flex;flex-direction:column;gap:3px;padding:0 10px}
.sb-link{
  display:flex;align-items:center;gap:12px;padding:11px 11px;
  border-radius:var(--radius-sm);color:var(--text3);text-decoration:none;
  font-size:.8rem;font-weight:500;white-space:nowrap;
  transition:all .25s var(--ease);position:relative;
}
.sb-link:hover{background:rgba(139,92,246,.07);color:var(--text1);
  box-shadow:0 2px 16px rgba(139,92,246,.06)}
.sb-link.active{
  background:linear-gradient(135deg,rgba(139,92,246,.14),rgba(59,130,246,.1));
  color:var(--purple-light);font-weight:600;
  box-shadow:0 4px 20px rgba(139,92,246,.1),inset 0 0 0 1px rgba(139,92,246,.12);
}
.sb-link.active::before{content:'';position:absolute;left:0;top:18%;bottom:18%;width:3px;
  background:linear-gradient(var(--purple),var(--blue));border-radius:0 4px 4px 0;
  box-shadow:0 0 12px rgba(139,92,246,.3)}
.sb-icon{width:20px;height:20px;flex-shrink:0;stroke-width:1.8}
.sb-text{transition:all var(--anim);overflow:hidden;white-space:nowrap}
.sb-badge{margin-left:auto;background:rgba(139,92,246,.14);color:var(--purple-light);
  padding:2px 8px;border-radius:8px;font-size:.64rem;font-weight:700;
  transition:all var(--anim);flex-shrink:0;box-shadow:0 0 8px rgba(139,92,246,.05)}
.sb-dot{width:8px;height:8px;border-radius:50%;margin-left:auto;transition:all var(--anim);flex-shrink:0}
.sb-dot.on{background:var(--green);box-shadow:0 0 10px var(--green),0 0 20px rgba(16,185,129,.2)}
.sb-dot.off{background:var(--red);box-shadow:0 0 8px rgba(239,68,68,.3)}

.sb-footer{
  margin-top:auto;padding:16px;border-top:1px solid var(--glass-border);flex-shrink:0;
  background:rgba(5,8,15,.3);
}
.sb-footer-info{display:flex;flex-direction:column;gap:3px;margin-bottom:10px;transition:all var(--anim);overflow:hidden}
.sb-version{font-size:.6rem;color:var(--purple-light);font-weight:700;letter-spacing:.5px}
.sb-author{font-size:.62rem;color:var(--text3)}
.sb-logout{
  display:flex;align-items:center;gap:10px;padding:10px 11px;
  border-radius:var(--radius-sm);color:var(--red);text-decoration:none;
  font-size:.78rem;font-weight:500;transition:all .25s;
}
.sb-logout:hover{background:rgba(239,68,68,.08);box-shadow:0 2px 16px rgba(239,68,68,.08)}

.sb-toggle{
  position:fixed;top:16px;left:calc(var(--sb-width) + 12px);z-index:201;
  width:38px;height:38px;border-radius:var(--radius-sm);border:1px solid var(--glass-border);
  background:var(--glass);color:var(--text2);cursor:pointer;
  display:flex;align-items:center;justify-content:center;
  transition:all var(--anim) var(--ease);
  backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
  box-shadow:var(--shadow-sm);
}
.sb-toggle:hover{background:rgba(139,92,246,.12);color:var(--purple);border-color:var(--border-h);
  box-shadow:var(--shadow-md),0 0 20px rgba(139,92,246,.06)}
.sidebar.collapsed ~ .sb-toggle{left:calc(var(--sb-collapsed) + 12px)}

/* ========== MAIN LAYOUT ========== */
.app-wrapper{
  margin-left:var(--sb-width);min-height:100vh;display:flex;flex-direction:column;
  transition:margin-left var(--anim) var(--ease);
}
.app-wrapper.expanded{margin-left:var(--sb-collapsed)}

.topbar{
  background:rgba(6,10,20,.8);border-bottom:1px solid var(--glass-border);
  padding:0 32px;height:64px;display:flex;align-items:center;justify-content:space-between;
  position:sticky;top:0;z-index:100;
  backdrop-filter:blur(30px) saturate(1.3);-webkit-backdrop-filter:blur(30px) saturate(1.3);
  box-shadow:0 4px 30px rgba(0,0,0,.35),inset 0 -1px 0 rgba(139,92,246,.04);
}
.topbar-left{display:flex;align-items:center;gap:14px}
.page-title{font-size:1.1rem;font-weight:800;letter-spacing:-.4px;
  background:linear-gradient(135deg,var(--white),var(--purple-light));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
.topbar-sub{font-size:.72rem;color:var(--text3);font-weight:500;
  padding-left:14px;border-left:1px solid var(--glass-border)}
.topbar-right{display:flex;align-items:center;gap:10px}

.arizar-chip{display:flex;align-items:center;gap:7px;padding:6px 14px;border-radius:22px;
  font-size:.7rem;font-weight:600;background:var(--glass);border:1px solid var(--glass-border);
  transition:all var(--anim)}
.arizar-dot{width:8px;height:8px;border-radius:50%;transition:all var(--anim)}
.arizar-dot.on{background:var(--green);box-shadow:0 0 10px var(--green),0 0 20px rgba(16,185,129,.2);animation:pulse 2s infinite}
.arizar-dot.off{background:var(--red);box-shadow:0 0 8px rgba(239,68,68,.3)}

.live{display:flex;align-items:center;gap:7px;padding:6px 14px;border-radius:22px;
  font-size:.7rem;font-weight:700;color:var(--green);letter-spacing:.3px;
  background:linear-gradient(135deg,rgba(16,185,129,.08),rgba(16,185,129,.03));
  border:1px solid rgba(16,185,129,.15);box-shadow:0 0 25px rgba(16,185,129,.05)}
.live-dot{width:7px;height:7px;border-radius:50%;background:var(--green);animation:pulse 2s infinite}
.cd-badge,.mem-badge{background:var(--glass);border:1px solid var(--glass-border);border-radius:22px;
  padding:6px 14px;font-size:.68rem;font-variant-numeric:tabular-nums;
  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.cd-badge{color:var(--text3)}.mem-badge{color:var(--cyan)}

.main-content{flex:1;padding:20px 24px 0;animation:fadeIn .5s ease}
.section{display:none;animation:fadeIn var(--anim) ease}
.section.active{display:block}

/* ========== FOOTER ========== */
.footer{background:rgba(6,10,20,.85);border-top:1px solid var(--glass-border);margin-top:36px;padding:22px 32px;
  backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);
  margin-left:var(--sb-width);transition:margin-left var(--anim) var(--ease)}
.footer.expanded{margin-left:var(--sb-collapsed)}
.footer-inner{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
.footer-left{display:flex;align-items:center;gap:12px}
.footer-logo{height:22px;opacity:.35;transition:all var(--anim)}.footer-logo:hover{opacity:.6;transform:scale(1.08)}
.footer-text{font-size:.68rem;color:var(--text3);line-height:1.6}
.footer-text a{color:var(--purple);text-decoration:none;transition:color var(--anim-fast)}.footer-text a:hover{color:var(--purple-light)}
.footer-right{font-size:.62rem;color:#334155;text-transform:uppercase;letter-spacing:.6px}

/* ========== STATS ========== */
.stats-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:16px;margin-bottom:24px}
.stat{
  background:var(--glass);border:1px solid var(--glass-border);border-radius:var(--radius);
  padding:16px;transition:all var(--anim) var(--ease);position:relative;overflow:hidden;
  backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);
  box-shadow:var(--shadow-sm);animation:slideUp var(--anim-slow) var(--ease) backwards;
}
.stat:nth-child(1){animation-delay:.04s}.stat:nth-child(2){animation-delay:.08s}.stat:nth-child(3){animation-delay:.12s}
.stat:nth-child(4){animation-delay:.16s}.stat:nth-child(5){animation-delay:.2s}.stat:nth-child(6){animation-delay:.24s}
.stat:nth-child(7){animation-delay:.28s}.stat:nth-child(8){animation-delay:.32s}
.stat:hover{border-color:var(--border-h);transform:translateY(-5px) scale(1.01);
  box-shadow:var(--shadow-md),var(--shadow-glow)}
.stat::after{content:'';position:absolute;inset:0;border-radius:var(--radius);
  background:linear-gradient(135deg,rgba(139,92,246,.03),transparent);opacity:0;transition:opacity var(--anim)}
.stat:hover::after{opacity:1}
.stat .top{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;position:relative;z-index:1}
.stat .icon{width:40px;height:40px;border-radius:var(--radius-sm);display:flex;align-items:center;justify-content:center;
  font-size:1rem;box-shadow:var(--shadow-sm);transition:all var(--anim)}
.stat:hover .icon{transform:scale(1.15) rotate(-8deg)}
.stat .value{font-size:1.6rem;font-weight:900;letter-spacing:-1.2px;line-height:1;position:relative;z-index:1;
  animation:countUp var(--anim) ease backwards}
.stat .label{font-size:.65rem;color:var(--text3);margin-top:5px;font-weight:500;position:relative;z-index:1}
.stat .glow{position:absolute;top:-40px;right:-40px;width:140px;height:140px;border-radius:50%;
  filter:blur(60px);opacity:.06;animation:glowPulse 5s ease infinite;transition:opacity var(--anim)}
.stat:hover .glow{opacity:.18}

/* ========== BUTTONS ========== */
.actions{display:flex;gap:10px;margin-bottom:24px;flex-wrap:wrap}
.btn{padding:10px 20px;border:none;border-radius:var(--radius-sm);font-size:.78rem;font-weight:700;
  cursor:pointer;transition:all var(--anim) var(--ease);display:inline-flex;align-items:center;gap:6px;
  font-family:'Inter',sans-serif;position:relative;overflow:hidden;letter-spacing:-.2px}
.btn::before{content:'';position:absolute;inset:0;background:linear-gradient(rgba(255,255,255,.1),transparent);
  opacity:0;transition:opacity var(--anim-fast)}.btn:hover::before{opacity:1}
.btn:hover{transform:translateY(-2px)}.btn:active{transform:translateY(0) scale(.97)}
.btn-primary{background:linear-gradient(135deg,var(--purple),var(--blue));color:var(--white);
  box-shadow:0 4px 24px rgba(139,92,246,.25),0 2px 4px rgba(0,0,0,.2),inset 0 1px 0 rgba(255,255,255,.1)}
.btn-primary:hover{box-shadow:0 8px 35px rgba(139,92,246,.35),0 2px 4px rgba(0,0,0,.2)}
.btn-ghost{background:var(--glass);color:var(--text2);border:1px solid var(--glass-border);
  backdrop-filter:blur(12px);box-shadow:var(--shadow-sm)}
.btn-ghost:hover{border-color:var(--border-h);color:var(--text);box-shadow:var(--shadow-md)}
.btn:disabled{opacity:.35;cursor:not-allowed;transform:none!important}

/* ========== GRID ========== */
.grid2{display:grid;grid-template-columns:2fr 1fr;gap:18px;margin-bottom:18px}
.grid3{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:18px}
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

/* ========== PANELS ========== */
.panel{
  background:var(--glass);border:1px solid var(--glass-border);border-radius:var(--radius);
  overflow:hidden;transition:all var(--anim) var(--ease);
  backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);
  box-shadow:var(--shadow-sm);
}
.panel:hover{border-color:var(--border-h);box-shadow:var(--shadow-md),var(--shadow-glow)}
.ph{padding:16px 20px;display:flex;align-items:center;justify-content:space-between;
  border-bottom:1px solid var(--glass-border);
  background:linear-gradient(135deg,rgba(15,23,42,.3),rgba(12,18,32,.2))}
.ph h2{font-size:.84rem;font-weight:700;display:flex;align-items:center;gap:8px}
.ph .bc{background:rgba(139,92,246,.1);color:var(--purple-light);padding:4px 12px;border-radius:9px;
  font-size:.7rem;font-weight:700;box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 0 10px rgba(139,92,246,.05)}
.pb{padding:0}.pb.pad{padding:16px 20px}

/* ========== CONTACT STATS ========== */
.contact-stats{display:flex;gap:18px;justify-content:space-around;padding:10px 0}
.cs-item{display:flex;align-items:center;gap:12px}
.cs-icon{width:44px;height:44px;border-radius:var(--radius-sm);display:flex;align-items:center;justify-content:center;
  font-size:1.15rem;box-shadow:var(--shadow-sm);transition:all var(--anim)}
.cs-item:hover .cs-icon{transform:scale(1.18) rotate(-6deg)}
.cs-data{display:flex;flex-direction:column}.cs-num{font-size:1.5rem;font-weight:900;letter-spacing:-1px;line-height:1}
.cs-label{font-size:.66rem;color:var(--text3);margin-top:3px;font-weight:500}

/* ========== TABLES ========== */
.table-wrap{overflow-x:auto;max-height:600px;overflow-y:auto}
table{width:100%;border-collapse:collapse;font-size:.76rem}
thead{position:sticky;top:0;z-index:5}
thead th{background:rgba(6,10,20,.97);padding:11px 14px;text-align:left;font-size:.66rem;font-weight:700;
  text-transform:uppercase;letter-spacing:.8px;color:var(--text3);
  border-bottom:2px solid rgba(139,92,246,.08);backdrop-filter:blur(12px)}
tbody tr{border-bottom:1px solid rgba(139,92,246,.03);transition:all .2s;cursor:pointer}
tbody tr:hover{background:linear-gradient(135deg,rgba(139,92,246,.05),rgba(59,130,246,.03));
  box-shadow:inset 3px 0 0 var(--purple)}
tbody td{padding:11px 14px;white-space:nowrap}
.nc{display:flex;flex-direction:column}.nc .p{font-weight:600;color:var(--text1)}.nc .s{font-size:.66rem;color:var(--text3);margin-top:2px}

/* ========== BADGES ========== */
.badge{display:inline-flex;align-items:center;gap:4px;padding:4px 11px;border-radius:var(--radius-xs);
  font-size:.66rem;font-weight:600;transition:all .2s;box-shadow:var(--shadow-sm)}
.badge:hover{transform:translateY(-1px);box-shadow:var(--shadow-md)}
.b-ok{background:rgba(16,185,129,.1);color:var(--green);border:1px solid rgba(16,185,129,.15)}
.b-warn{background:rgba(245,158,11,.1);color:var(--yellow);border:1px solid rgba(245,158,11,.15)}
.b-err{background:rgba(239,68,68,.1);color:var(--red);border:1px solid rgba(239,68,68,.15)}
.b-info{background:rgba(59,130,246,.1);color:var(--blue);border:1px solid rgba(59,130,246,.15)}
.b-purple{background:rgba(139,92,246,.1);color:var(--purple-light);border:1px solid rgba(139,92,246,.15)}

/* ========== CHART BARS ========== */
.chart-bars{padding:16px 20px;display:flex;flex-direction:column;gap:14px}
.cb{display:flex;align-items:center;gap:12px;animation:slideIn var(--anim-slow) var(--ease) backwards}
.cb:nth-child(1){animation-delay:.06s}.cb:nth-child(2){animation-delay:.12s}.cb:nth-child(3){animation-delay:.18s}
.cb:nth-child(4){animation-delay:.24s}.cb:nth-child(5){animation-delay:.3s}
.cb .n{width:100px;font-size:.72rem;color:var(--text2);text-align:right;flex-shrink:0;font-weight:500}
.cb .track{flex:1;height:32px;background:rgba(5,8,15,.6);border-radius:var(--radius-xs);overflow:hidden;
  box-shadow:inset 0 2px 6px rgba(0,0,0,.4)}
.cb .fill{height:100%;border-radius:var(--radius-xs);display:flex;align-items:center;padding:0 14px;
  font-size:.7rem;font-weight:700;color:var(--white);transition:width 1.2s cubic-bezier(.4,0,.2,1);
  min-width:fit-content;box-shadow:0 2px 10px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.1)}
.cb .v{width:36px;font-size:.88rem;font-weight:800;text-align:center;flex-shrink:0}

/* ========== PIPELINE ========== */
.pipeline-track{display:flex;gap:6px;flex-wrap:wrap;align-items:stretch}

/* ========== LOGS ========== */
.log-list{max-height:480px;overflow-y:auto;padding:12px 16px}
.li{padding:6px 0;font-family:'JetBrains Mono','Fira Code','SF Mono',monospace;font-size:.68rem;line-height:1.6;
  border-bottom:1px solid rgba(139,92,246,.03);display:flex;gap:10px;transition:all .15s}
.li:hover{background:rgba(139,92,246,.03);padding-left:4px}.li .t{color:var(--text3);flex-shrink:0;font-weight:500}
.li.INFO .m{color:var(--green)}.li.WARN .m{color:var(--yellow)}.li.ERROR .m{color:var(--red)}

/* ========== MODAL ========== */
.modal-ov{display:none;position:fixed;inset:0;background:rgba(3,7,18,.8);z-index:1000;
  align-items:center;justify-content:center;
  backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
.modal-ov.on{display:flex}
.modal{background:rgba(6,10,20,.97);border:1px solid var(--border-h);border-radius:22px;
  width:680px;max-width:95vw;max-height:85vh;overflow-y:auto;padding:28px;
  backdrop-filter:blur(40px);-webkit-backdrop-filter:blur(40px);
  box-shadow:var(--shadow-lg),0 0 100px rgba(139,92,246,.08);
  animation:scaleIn var(--anim) var(--ease-bounce)}
.mt{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}
.mt h3{font-size:1.1rem;font-weight:800;
  background:linear-gradient(135deg,var(--white),var(--purple-light));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
.mc{width:34px;height:34px;border-radius:var(--radius-xs);border:1px solid var(--glass-border);
  background:var(--glass);color:var(--text3);font-size:1rem;cursor:pointer;display:flex;
  align-items:center;justify-content:center;transition:all .25s}
.mc:hover{background:rgba(239,68,68,.1);color:var(--red);border-color:rgba(239,68,68,.2);
  transform:rotate(90deg);box-shadow:0 0 20px rgba(239,68,68,.08)}

.modal-section{margin-bottom:18px}
.ms-title{font-size:.8rem;font-weight:700;color:var(--text2);margin-bottom:10px;padding-left:4px;display:flex;align-items:center;gap:7px}
.dg{display:grid;gap:1px;background:var(--glass-border);border-radius:14px;overflow:hidden;box-shadow:var(--shadow-sm)}
.dr{display:grid;grid-template-columns:160px 1fr;background:rgba(6,10,20,.92)}
.dr .dk{padding:11px 16px;font-size:.72rem;color:var(--text3);font-weight:500;background:rgba(15,23,42,.5);border-right:1px solid var(--glass-border)}
.dr .dv{padding:11px 16px;font-size:.8rem;font-weight:500}
.dr:hover{background:rgba(139,92,246,.03)}

/* ========== NOTES ========== */
.note-area{margin-top:18px;padding:16px;background:rgba(15,23,42,.4);border-radius:14px;border:1px solid var(--glass-border)}
.note-area h4{font-size:.8rem;font-weight:700;margin-bottom:12px;color:var(--text2)}
.note-input{display:flex;gap:8px}
.note-input input{flex:1;padding:10px 16px;background:rgba(5,8,15,.6);border:1px solid var(--glass-border);
  border-radius:var(--radius-xs);color:var(--text);font-size:.78rem;font-family:'Inter',sans-serif;
  outline:none;transition:all .25s}
.note-input input:focus{border-color:var(--purple);box-shadow:0 0 20px rgba(139,92,246,.08)}
.note-input button{padding:10px 18px;background:linear-gradient(135deg,var(--purple),var(--blue));
  color:var(--white);border:none;border-radius:var(--radius-xs);font-size:.74rem;font-weight:700;
  cursor:pointer;transition:all .25s;box-shadow:0 2px 12px rgba(139,92,246,.2)}
.note-input button:hover{transform:translateY(-2px);box-shadow:0 6px 20px rgba(139,92,246,.3)}
.notes-list{margin-top:12px;max-height:140px;overflow-y:auto}
.note-item{padding:8px 0;border-bottom:1px solid var(--glass-border);font-size:.74rem;
  padding-left:10px;border-left:2px solid transparent;transition:all .2s}
.note-item:hover{background:rgba(139,92,246,.03);border-left-color:var(--purple)}
.note-item .nt{color:var(--text3);font-size:.66rem;margin-top:3px}

/* ========== TOAST ========== */
.toast{position:fixed;bottom:28px;right:28px;background:rgba(6,10,20,.97);border:1px solid var(--border-h);
  border-radius:16px;padding:16px 24px;font-size:.84rem;z-index:2000;font-weight:600;
  box-shadow:var(--shadow-lg),0 0 50px rgba(139,92,246,.08);
  backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);
  transform:translateX(140%) scale(.9);transition:transform .5s var(--ease-bounce)}
.toast.show{transform:translateX(0) scale(1)}

/* ========== SEARCH/FILTER ========== */
.search{background:rgba(5,8,15,.6);border:1px solid var(--glass-border);border-radius:var(--radius-xs);
  padding:9px 14px;color:var(--text);font-size:.76rem;outline:none;font-family:'Inter',sans-serif;
  transition:all .25s;backdrop-filter:blur(12px)}
.search:focus{border-color:var(--purple);box-shadow:0 0 20px rgba(139,92,246,.1),0 0 4px rgba(139,92,246,.15)}
.search::placeholder{color:var(--text3)}
select.search{appearance:none;padding-right:30px;cursor:pointer;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 10px center}

/* ========== MISC ========== */
.empty{text-align:center;padding:48px 20px;color:var(--text3)}.empty .big{font-size:2.6rem;margin-bottom:12px}
.speed{display:flex;align-items:center;gap:10px;padding:12px 0}
.speed-bar{flex:1;height:10px;background:rgba(5,8,15,.6);border-radius:5px;overflow:hidden;
  box-shadow:inset 0 2px 5px rgba(0,0,0,.35)}
.speed-fill{height:100%;border-radius:5px;transition:width .8s var(--ease);
  box-shadow:0 0 8px currentColor,inset 0 1px 0 rgba(255,255,255,.15)}
.wa-link{display:inline-flex;align-items:center;gap:4px;color:#25d366;text-decoration:none;
  font-size:.72rem;font-weight:700;padding:4px 10px;border-radius:7px;
  background:rgba(37,211,102,.08);border:1px solid rgba(37,211,102,.12);transition:all .25s}
.wa-link:hover{background:rgba(37,211,102,.15);box-shadow:0 4px 16px rgba(37,211,102,.12);transform:translateY(-2px)}
.config-row{display:flex;justify-content:space-between;padding:10px 4px;border-bottom:1px solid var(--glass-border);font-size:.78rem;transition:all .15s;align-items:center;gap:12px}
.config-row:last-child{border:none}.config-row:hover{background:rgba(139,92,246,.03);padding-left:8px}
.config-row .ck{color:var(--text3);font-weight:500;flex-shrink:0}.config-row .cv{font-weight:600;text-align:right;word-break:break-all;min-width:0}
.sparkline{display:flex;align-items:end;gap:3px;height:36px}
.sparkline .bar{width:8px;border-radius:4px;background:linear-gradient(to top,var(--purple),var(--blue));
  transition:height .5s var(--ease);min-height:3px;box-shadow:0 0 6px rgba(139,92,246,.2);opacity:.8}
.sparkline .bar:hover{opacity:1;transform:scaleY(1.12);box-shadow:0 0 14px rgba(139,92,246,.3)}

/* ========== SERVER ARCHITECTURE DIAGRAM ========== */
@keyframes dataFlow{0%{left:-30%;opacity:0}30%{opacity:1}70%{opacity:1}100%{left:110%;opacity:0}}
@keyframes orbPulse{0%,100%{box-shadow:0 0 0 0 currentColor}50%{box-shadow:0 0 0 12px transparent}}
@keyframes srvFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}

.srv-arch{display:flex;align-items:center;justify-content:center;gap:0;padding:32px 16px;flex-wrap:wrap}
.srv-node{display:flex;flex-direction:column;align-items:center;gap:10px;min-width:100px;animation:srvFloat 4s ease infinite}
.srv-node:nth-child(1){animation-delay:0s}.srv-node:nth-child(3){animation-delay:.5s}.srv-node:nth-child(5){animation-delay:1s}
.srv-orb{width:80px;height:80px;border-radius:20px;border:2px solid;display:flex;align-items:center;justify-content:center;
  position:relative;transition:all var(--anim);backdrop-filter:blur(12px)}
.srv-orb-main{width:90px;height:90px;border-radius:24px}
.srv-orb:hover{transform:scale(1.1);box-shadow:0 8px 32px rgba(0,0,0,.3)}
.srv-icon{font-size:2rem;position:relative;z-index:2;filter:drop-shadow(0 2px 8px rgba(0,0,0,.3))}
.srv-pulse{position:absolute;inset:0;border-radius:inherit;opacity:.15;animation:orbPulse 3s ease infinite}
.srv-label{font-size:.82rem;font-weight:800;color:var(--text1);letter-spacing:-.2px}
.srv-sub{font-size:.66rem;color:var(--text3);font-weight:500}

.srv-connector{display:flex;flex-direction:column;align-items:center;gap:6px;width:100px;flex-shrink:1}
.srv-line{height:3px;width:100%;background:rgba(139,92,246,.1);border-radius:2px;position:relative;overflow:hidden}
.srv-data-flow{position:absolute;top:0;height:100%;width:30%;border-radius:2px;
  background:linear-gradient(90deg,transparent,var(--purple),transparent);
  animation:dataFlow 2.5s ease infinite}
.srv-connector:nth-child(4) .srv-data-flow{animation-delay:1s;background:linear-gradient(90deg,transparent,#25D366,transparent)}
.srv-latency{font-size:.68rem;font-weight:700;color:var(--purple-light);
  background:rgba(139,92,246,.08);padding:2px 10px;border-radius:6px;
  border:1px solid rgba(139,92,246,.1)}

/* Output routes */
.srv-outputs{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;padding:8px 0 0;
  border-top:1px solid var(--glass-border);margin-top:12px;padding-top:16px}
.srv-out-item{display:flex;align-items:center;gap:8px;animation:slideUp .5s var(--ease) backwards}
.srv-out-item:nth-child(1){animation-delay:.1s}.srv-out-item:nth-child(2){animation-delay:.15s}
.srv-out-item:nth-child(3){animation-delay:.2s}.srv-out-item:nth-child(4){animation-delay:.25s}
.srv-out-item:nth-child(5){animation-delay:.3s}
.srv-out-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0;animation:pulse 2.5s ease infinite}
.srv-out-line{width:20px;height:2px;flex-shrink:0}
.srv-out-card{display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:10px;
  background:var(--glass);border:1px solid;transition:all .25s;
  backdrop-filter:blur(12px)}
.srv-out-card:hover{transform:translateY(-2px);box-shadow:var(--shadow-md)}
.srv-out-icon{font-size:1.1rem}
.srv-out-info{display:flex;flex-direction:column}
.srv-out-name{font-size:.72rem;font-weight:700;color:var(--text1)}
.srv-out-desc{font-size:.58rem;color:var(--text3)}

@media(max-width:600px){
  .srv-arch{flex-direction:column;gap:8px}
  .srv-connector{width:3px;height:40px;flex-direction:row}
  .srv-line{width:3px;height:100%}
  .srv-data-flow{width:100%;height:30%;left:0;animation-name:dataFlowV}
  @keyframes dataFlowV{0%{top:-30%;opacity:0}30%{opacity:1}70%{opacity:1}100%{top:110%;opacity:0}}
  .srv-outputs{gap:6px}
  .srv-out-line{width:12px}
}

/* ========== TEST CONNECTION FLOATING PANEL ========== */
@keyframes testSpin{to{transform:rotate(360deg)}}
@keyframes testCheckIn{0%{transform:scale(0);opacity:0}60%{transform:scale(1.3)}100%{transform:scale(1);opacity:1}}
@keyframes testSlideIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@keyframes testResultGlow{0%,100%{box-shadow:0 0 20px rgba(16,185,129,.1)}50%{box-shadow:0 0 30px rgba(16,185,129,.2)}}
@keyframes testResultGlowErr{0%,100%{box-shadow:0 0 20px rgba(239,68,68,.1)}50%{box-shadow:0 0 30px rgba(239,68,68,.2)}}
@keyframes testPanelIn{from{opacity:0;transform:translateX(40px) scale(.95)}to{opacity:1;transform:translateX(0) scale(1)}}
@keyframes testGlowPulse{0%,100%{opacity:.3;transform:scale(1)}50%{opacity:.6;transform:scale(1.05)}}
@keyframes testOrbPulse{0%,100%{box-shadow:0 0 12px rgba(139,92,246,.3)}50%{box-shadow:0 0 24px rgba(139,92,246,.6)}}

.test-float{position:fixed;top:80px;right:32px;z-index:10000;pointer-events:none;
  opacity:0;transform:translateX(40px) scale(.95);transition:all .4s cubic-bezier(.16,1,.3,1)}
.test-float.on{opacity:1;transform:translateX(0) scale(1);pointer-events:all}
.test-float-inner{width:480px;max-height:calc(100vh - 120px);overflow-y:auto;padding:20px;
  background:rgba(15,18,35,.92);backdrop-filter:blur(24px) saturate(1.6);-webkit-backdrop-filter:blur(24px) saturate(1.6);
  border:1px solid rgba(139,92,246,.15);border-radius:18px;position:relative;
  box-shadow:0 20px 60px rgba(0,0,0,.5),0 0 40px rgba(139,92,246,.08),inset 0 1px 0 rgba(255,255,255,.05)}
.test-float-glow{position:absolute;top:-30px;right:-30px;width:160px;height:160px;border-radius:50%;
  background:radial-gradient(circle,rgba(139,92,246,.25),transparent 70%);
  filter:blur(40px);animation:testGlowPulse 4s ease infinite;pointer-events:none}

.test-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;padding-bottom:14px;
  border-bottom:1px solid rgba(139,92,246,.1)}
.test-header-left{display:flex;align-items:center;gap:12px}
.test-header-orb{width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(135deg,rgba(139,92,246,.2),rgba(139,92,246,.05));
  border:1px solid rgba(139,92,246,.2);font-size:1.2rem;animation:testOrbPulse 3s ease infinite}
.test-header-title{font-size:.88rem;font-weight:800;color:var(--text1);letter-spacing:-.3px}
.test-header-sub{font-size:.64rem;color:var(--text3);margin-top:1px}
.test-close{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);color:var(--text3);
  width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:.9rem;display:flex;align-items:center;
  justify-content:center;transition:all .2s}
.test-close:hover{background:rgba(239,68,68,.15);color:var(--red);border-color:rgba(239,68,68,.2);transform:rotate(90deg)}

.test-step{display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:10px;
  background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.04);
  margin-bottom:6px;transition:all .4s var(--ease);animation:testSlideIn .4s var(--ease) backwards}
.test-step:nth-child(1){animation-delay:.05s}.test-step:nth-child(2){animation-delay:.1s}
.test-step:nth-child(3){animation-delay:.15s}.test-step:nth-child(4){animation-delay:.2s}
.test-step:nth-child(5){animation-delay:.25s}
.test-step.test-ok{border-color:rgba(16,185,129,.15);background:rgba(16,185,129,.04)}
.test-step.test-err{border-color:rgba(239,68,68,.15);background:rgba(239,68,68,.04)}

.test-status{width:26px;height:26px;flex-shrink:0;display:flex;align-items:center;justify-content:center}
.test-spinner{width:18px;height:18px;border:2.5px solid rgba(139,92,246,.15);border-top-color:var(--purple);
  border-radius:50%;animation:testSpin .8s linear infinite}
.test-check{width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,var(--green),#059669);
  color:#fff;display:flex;align-items:center;justify-content:center;font-size:.78rem;font-weight:900;
  animation:testCheckIn .4s var(--ease);box-shadow:0 4px 12px rgba(16,185,129,.3)}
.test-fail{width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,var(--red),#dc2626);
  color:#fff;display:flex;align-items:center;justify-content:center;font-size:.78rem;font-weight:900;
  animation:testCheckIn .4s var(--ease);box-shadow:0 4px 12px rgba(239,68,68,.3)}

.test-info{flex:1;min-width:0}
.test-name{font-size:.74rem;font-weight:700;color:var(--text1)}
.test-desc{font-size:.62rem;color:var(--text3);margin-top:1px;transition:all .3s}
.test-ok .test-desc{color:var(--green)}.test-err .test-desc{color:var(--red)}
.test-ms{font-size:.7rem;font-weight:800;color:var(--purple-light);min-width:50px;text-align:right;
  font-family:'JetBrains Mono','Fira Code',monospace}
.test-ok .test-ms{color:var(--green)}.test-err .test-ms{color:var(--red)}

.test-result{display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:12px;flex-wrap:wrap;
  animation:testSlideIn .5s var(--ease);backdrop-filter:blur(12px)}
.test-result-ok{background:rgba(16,185,129,.06);border:1px solid rgba(16,185,129,.15);
  animation:testSlideIn .5s var(--ease),testResultGlow 3s ease infinite}
.test-result-err{background:rgba(239,68,68,.06);border:1px solid rgba(239,68,68,.15);
  animation:testSlideIn .5s var(--ease),testResultGlowErr 3s ease infinite}
.test-result-left{display:flex;align-items:center;gap:12px;flex:1}
.test-result-icon{font-size:1.6rem;flex-shrink:0}
.test-result-text{flex:1}
.test-result-title{font-size:.82rem;font-weight:800;color:var(--text1)}
.test-result-sub{font-size:.66rem;color:var(--text3);margin-top:2px}
.test-result-sub strong{color:var(--green);font-size:.76rem}
.test-progress{width:100%;height:4px;background:rgba(255,255,255,.06);border-radius:3px;margin-top:8px;overflow:hidden}
.test-progress-bar{height:100%;border-radius:3px;transition:width 1s var(--ease);
  box-shadow:0 0 8px currentColor}

@media(max-width:600px){
  .test-float{top:auto;bottom:16px;right:16px;left:16px}
  .test-float-inner{width:100%}
}
`;
}

module.exports = { getCSS };
