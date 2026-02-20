// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Dashboard CSS v4.0 PREMIUM + SIDEBAR               ║
// ║  Autor:  Ing. Abel Cabral R. · AVANZATEC LLC                     ║
// ║  Versión: 4.0.0 · Modular · 20 de Febrero 2026                  ║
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

.main-content{flex:1;padding:24px 28px 0;animation:fadeIn .4s ease}
.section{display:none;animation:fadeIn .35s ease}
.section.active{display:block}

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

.contact-stats{display:flex;gap:16px;justify-content:space-around;padding:8px 0}
.cs-item{display:flex;align-items:center;gap:10px}
.cs-icon{width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;
  font-size:1.1rem;box-shadow:var(--shadow-sm);transition:transform .3s}
.cs-item:hover .cs-icon{transform:scale(1.15) rotate(-5deg)}
.cs-data{display:flex;flex-direction:column}.cs-num{font-size:1.4rem;font-weight:800;letter-spacing:-1px;line-height:1}
.cs-label{font-size:.66rem;color:var(--text3);margin-top:2px;font-weight:500}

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

.badge{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:var(--radius-xs);
  font-size:.66rem;font-weight:600;transition:all .2s;box-shadow:var(--shadow-sm)}
.badge:hover{transform:translateY(-1px)}
.b-ok{background:rgba(16,185,129,.08);color:var(--green);border:1px solid rgba(16,185,129,.12)}
.b-warn{background:rgba(245,158,11,.08);color:var(--yellow);border:1px solid rgba(245,158,11,.12)}
.b-err{background:rgba(239,68,68,.08);color:var(--red);border:1px solid rgba(239,68,68,.12)}
.b-info{background:rgba(59,130,246,.08);color:var(--blue);border:1px solid rgba(59,130,246,.12)}
.b-purple{background:rgba(139,92,246,.08);color:var(--purple);border:1px solid rgba(139,92,246,.12)}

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

.log-list{max-height:450px;overflow-y:auto;padding:10px 14px}
.li{padding:5px 0;font-family:'JetBrains Mono','Fira Code','SF Mono',monospace;font-size:.68rem;line-height:1.5;
  border-bottom:1px solid rgba(139,92,246,.02);display:flex;gap:8px;transition:background .15s}
.li:hover{background:rgba(139,92,246,.02)}.li .t{color:var(--text3);flex-shrink:0;font-weight:500}
.li.INFO .m{color:var(--green)}.li.WARN .m{color:var(--yellow)}.li.ERROR .m{color:var(--red)}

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

module.exports = { getCSS };
