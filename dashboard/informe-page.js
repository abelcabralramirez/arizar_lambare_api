// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Informe API Cooperativa para Gerencia              ║
// ╚══════════════════════════════════════════════════════════════════╝

function getInformePage() {
    return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Informe API Cooperativa — ARIZAR IA</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>
/* ===== RESET ===== */
*{margin:0;padding:0;box-sizing:border-box}

/* ===== SCREEN STYLES ===== */
body{font-family:'Inter',sans-serif;background:#0a0e1a;color:#1a1a2e;line-height:1.6;min-height:100vh}

/* Toolbar - screen only */
.toolbar{position:fixed;top:0;left:0;right:0;z-index:100;padding:12px 24px;
  background:rgba(10,14,26,.95);backdrop-filter:blur(20px);border-bottom:1px solid rgba(139,92,246,.1);
  display:flex;align-items:center;justify-content:space-between}
.toolbar-left{display:flex;align-items:center;gap:12px}
.toolbar-logo{height:28px}
.toolbar-title{font-size:.82rem;font-weight:700;color:#a78bfa}
.toolbar-btns{display:flex;gap:10px}
.toolbar-btn{padding:8px 20px;border-radius:10px;border:none;font-family:'Inter',sans-serif;font-size:.78rem;
  font-weight:600;cursor:pointer;transition:all .3s;display:flex;align-items:center;gap:6px}
.btn-print{background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;box-shadow:0 4px 20px rgba(139,92,246,.3)}
.btn-print:hover{transform:translateY(-2px);box-shadow:0 8px 30px rgba(139,92,246,.4)}
.btn-back{background:rgba(139,92,246,.1);color:#a78bfa;border:1px solid rgba(139,92,246,.15)}
.btn-back:hover{background:rgba(139,92,246,.15)}

/* Report container */
.report{
  width:210mm;max-width:210mm;
  margin:70px auto 40px;
  padding:0;
  background:#fff;
  box-shadow:0 4px 40px rgba(0,0,0,.4);
  color:#1a1a2e;
}

/* Header */
.report-header{
  padding:32px 40px 24px;
  background:#1a1040;
  color:#fff;
}
.report-header h1{font-size:1.4rem;font-weight:900;margin-bottom:4px;color:#fff}
.report-subtitle{font-size:.95rem;font-weight:600;color:#c4b5fd;margin-bottom:14px}
.report-meta{display:flex;gap:20px;flex-wrap:wrap;font-size:.72rem;color:#94a3b8}
.report-meta span{display:flex;align-items:center;gap:5px}

/* Body */
.report-body{padding:28px 40px 32px;font-size:.82rem}

/* Headings */
h2{font-size:1rem;font-weight:800;margin:24px 0 10px;padding-bottom:6px;
  border-bottom:2px solid #e5e7eb;color:#1a1a2e}
h2:first-child{margin-top:0}
h3{font-size:.88rem;font-weight:700;margin:14px 0 6px;color:#4c1d95}
p{font-size:.82rem;color:#374151;margin-bottom:8px;line-height:1.6}

/* Tables */
table{width:100%;border-collapse:collapse;margin:8px 0 14px;font-size:.75rem}
thead th{background:#f3f0ff;padding:8px 10px;text-align:left;font-weight:700;font-size:.65rem;
  text-transform:uppercase;letter-spacing:.5px;color:#4c1d95;border-bottom:2px solid #ddd8fe}
tbody td{padding:7px 10px;border-bottom:1px solid #f0f0f0;color:#374151;vertical-align:top}
tbody tr:nth-child(even){background:#faf9ff}

/* Code */
code{background:#f3f0ff;padding:1px 5px;border-radius:4px;font-size:.72rem;color:#4c1d95;font-family:monospace}

/* Badges */
.badge{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:10px;font-size:.65rem;font-weight:600;white-space:nowrap}
.badge-green{background:#d1fae5;color:#065f46;border:1px solid #a7f3d0}
.badge-yellow{background:#fef3c7;color:#92400e;border:1px solid #fde68a}
.badge-purple{background:#ede9fe;color:#5b21b6;border:1px solid #ddd6fe}

/* Blockquote */
blockquote{padding:10px 14px;margin:8px 0 12px;border-left:3px solid #8b5cf6;
  background:#f5f3ff;border-radius:0 6px 6px 0;font-size:.78rem;color:#4b5563}

/* Conclusion box */
.conclusion{padding:16px 20px;margin:12px 0;border-radius:8px;
  background:#f5f3ff;border:1px solid #ddd6fe;font-size:.8rem;color:#374151;line-height:1.7}

/* Footer */
.report-footer{padding:14px 40px;background:#f9fafb;border-top:1px solid #e5e7eb;
  display:flex;justify-content:space-between;font-size:.65rem;color:#6b7280}

/* Section spacing */
.section{margin-bottom:6px}

/* ===== PRINT / PDF STYLES ===== */
@media print{
  @page{
    size:A4;
    margin:15mm 12mm 15mm 12mm;
  }
  body{background:#fff!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .no-print{display:none!important}
  .report{
    width:100%!important;max-width:100%!important;
    margin:0!important;padding:0!important;
    box-shadow:none!important;border:none!important;
  }
  .report-header{
    padding:20px 24px 16px!important;
    -webkit-print-color-adjust:exact;print-color-adjust:exact;
  }
  .report-body{padding:16px 24px 20px!important}
  .report-footer{padding:10px 24px!important}
  h2{margin:16px 0 8px!important;font-size:.9rem!important}
  h3{margin:10px 0 4px!important;font-size:.8rem!important}
  p{font-size:.78rem!important;margin-bottom:6px!important}
  table{font-size:.7rem!important;margin:6px 0 10px!important}
  thead th{padding:6px 8px!important;font-size:.6rem!important}
  tbody td{padding:5px 8px!important}
  blockquote{padding:8px 12px!important;margin:6px 0 8px!important;font-size:.72rem!important}
  .conclusion{padding:12px 16px!important;font-size:.75rem!important}
  .badge{font-size:.6rem!important;padding:1px 6px!important}
  .section{page-break-inside:avoid}
  table{page-break-inside:avoid}
  h2{page-break-after:avoid}
}
</style>
</head><body>

<!-- TOOLBAR -->
<div class="toolbar no-print">
  <div class="toolbar-left">
    <img src="https://arizar-ia.cloud/logo-dark.png" alt="ARIZAR IA" class="toolbar-logo">
    <span class="toolbar-title">Informe para Gerencia</span>
  </div>
  <div class="toolbar-btns">
    <button class="toolbar-btn btn-back" onclick="window.location.href='/'">← Volver al Dashboard</button>
    <button class="toolbar-btn btn-print" onclick="window.print()">🖨️ Descargar PDF</button>
  </div>
</div>

<!-- REPORT -->
<div class="report">

  <div class="report-header">
    <h1>Informe Técnico para Gerencia</h1>
    <div class="report-subtitle">Integración API Cooperativa Lambaré — ARIZAR IA</div>
    <div class="report-meta">
      <span>📅 17 de Marzo de 2026</span>
      <span>👤 Ing. Abel Cabral R. · AVANZATEC Group</span>
      <span>🤖 Sistema: ARIZAR IA</span>
    </div>
  </div>

  <div class="report-body">

    <!-- 1. RESUMEN EJECUTIVO -->
    <div class="section">
      <h2>1. Resumen Ejecutivo</h2>
      <p>El presente informe tiene como objetivo dejar constancia del estado actual de la integración entre el sistema <strong>ARIZAR IA</strong> y la API provista por la Cooperativa Multiactiva Lambaré Ltda. Se detallan los servicios disponibles, las funcionalidades implementadas, y la documentación oficial entregada para una integración completa.</p>
    </div>

    <!-- 2. SERVICIOS -->
    <div class="section">
      <h2>2. Servicios disponibles en la API de la Cooperativa</h2>
      <p>La cooperativa provee <strong>3 servicios</strong> mediante su API REST:</p>

      <h3>2.1 Consulta de Datos del Socio — <code>/requestInfoSocio</code></h3>
      <p>Permite buscar información básica de un socio por <strong>cédula</strong> o por <strong>teléfono</strong>.</p>
      <table>
        <thead><tr><th>Campo</th><th>Descripción</th><th>Ejemplo</th></tr></thead>
        <tbody>
          <tr><td>ApellidosNombres</td><td>Nombre completo</td><td>FUHRMANN, DENIZE</td></tr>
          <tr><td>Email</td><td>Correo electrónico</td><td>dzhfuh@gmail.com</td></tr>
          <tr><td>EsSocio</td><td>Si es socio activo</td><td>S</td></tr>
          <tr><td>NroDoc</td><td>Número de cédula</td><td>4198533</td></tr>
          <tr><td>Telefono</td><td>Teléfono celular</td><td>0981217509</td></tr>
        </tbody>
      </table>
      <blockquote>
        <strong>Nota:</strong> Requiere que ARIZAR IA ya cuente con la cédula o teléfono del socio previamente cargado para poder consultar.
      </blockquote>

      <h3>2.2 Estado de Préstamo — <code>/requestEstados</code></h3>
      <p>Permite consultar <strong>únicamente si el socio tiene o no un trámite de préstamo en curso</strong>. Requiere la cédula. No devuelve montos, saldos, cuotas, ni detalles financieros — solo indica si existe un proceso y su estado básico (Pendiente, Confirmado, Rechazado).</p>
      <blockquote>
        <strong>Nota:</strong> No proporciona información financiera. No se puede saber cuánto debe el socio, cuántas cuotas tiene, ni el monto del préstamo.
      </blockquote>

      <h3>2.3 Solicitudes del Día — <code>/request</code></h3>
      <p>Devuelve las solicitudes de crédito ingresadas en una fecha. Es el <strong>único servicio que funciona de forma autónoma</strong> sin requerir datos previos del socio.</p>
    </div>

    <!-- 3. ALCANCE -->
    <div class="section">
      <h2>3. Alcance actual de la API</h2>
      <p>La API opera bajo un modelo de <strong>consulta individual</strong>: para obtener información de un socio, ARIZAR IA debe enviar previamente su cédula o teléfono.</p>
      <table>
        <thead><tr><th>Servicio</th><th>Dato requerido</th><th>¿Funciona sin datos previos?</th></tr></thead>
        <tbody>
          <tr><td>Datos del Socio (por cédula)</td><td>Cédula</td><td><span class="badge badge-yellow">Requiere cédula</span></td></tr>
          <tr><td>Datos del Socio (por teléfono)</td><td>Teléfono</td><td><span class="badge badge-yellow">Requiere teléfono</span></td></tr>
          <tr><td>Estado de Préstamo</td><td>Cédula</td><td><span class="badge badge-yellow">Requiere cédula</span></td></tr>
          <tr><td>Solicitudes del Día</td><td>Fecha</td><td><span class="badge badge-green">✅ Autónomo</span></td></tr>
        </tbody>
      </table>
    </div>

    <!-- 4. FUNCIONALIDADES -->
    <div class="section">
      <h2>4. Funcionalidades implementadas con la API actual</h2>
      <p>Con los datos disponibles, ARIZAR IA tiene actualmente <strong>8 funcionalidades operativas</strong>:</p>
      <table>
        <thead><tr><th>#</th><th>Funcionalidad</th><th>Estado</th></tr></thead>
        <tbody>
          <tr><td>1</td><td><strong>Sincronización masiva</strong> — Corrección de nombres de los 22,014 contactos</td><td><span class="badge badge-green">✅ Operativo</span></td></tr>
          <tr><td>2</td><td><strong>Enriquecimiento de datos</strong> — Completar email y teléfono de contactos</td><td><span class="badge badge-green">✅ Operativo</span></td></tr>
          <tr><td>3</td><td><strong>Clasificación de socios</strong> — Etiquetado automático de socios activos</td><td><span class="badge badge-green">✅ Operativo</span></td></tr>
          <tr><td>4</td><td><strong>Estado del crédito</strong> — Solo si tiene o no un trámite activo (sin datos financieros)</td><td><span class="badge badge-green">✅ Operativo</span></td></tr>
          <tr><td>5</td><td><strong>Detección de solicitudes</strong> — Captura automática en tiempo real</td><td><span class="badge badge-green">✅ Operativo</span></td></tr>
          <tr><td>6</td><td><strong>Notificación WhatsApp</strong> — Aviso automático al socio</td><td><span class="badge badge-green">✅ Operativo</span></td></tr>
          <tr><td>7</td><td><strong>Asignación a ejecutivos</strong> — Distribución entre 18 ejecutivos de 7 sucursales</td><td><span class="badge badge-green">✅ Operativo</span></td></tr>
          <tr><td>8</td><td><strong>Verificación por teléfono</strong> — Identificación del socio por WhatsApp</td><td><span class="badge badge-green">✅ Operativo</span></td></tr>
        </tbody>
      </table>
      <p>Estas funcionalidades representan el máximo aprovechamiento posible de los datos disponibles a través de la API actual.</p>
    </div>

    <!-- 5. POTENCIAL ARIZAR IA -->
    <div class="section">
      <h2>5. Potencial completo de ARIZAR IA con una integración ampliada</h2>
      <p>ARIZAR IA cuenta con capacidades avanzadas de inteligencia artificial y automatización que podrían activarse con una integración más completa. A continuación se detallan las funcionalidades disponibles en la plataforma:</p>
      <table>
        <thead><tr><th>Módulo de IA</th><th>Descripción</th><th>Requiere de la Cooperativa</th></tr></thead>
        <tbody>
          <tr><td><strong>IA Conversacional</strong></td><td>Asistente virtual inteligente que atiende consultas de socios por WhatsApp 24/7 con lenguaje natural, resolviendo preguntas sobre productos, requisitos y trámites</td><td>Datos de productos y requisitos</td></tr>
          <tr><td><strong>IA de Cobranzas</strong></td><td>Gestión automatizada de mora con recordatorios inteligentes, escalamiento progresivo y negociación de planes de pago por WhatsApp</td><td>Datos de mora, cuotas y saldos</td></tr>
          <tr><td><strong>IA de Seguimiento</strong></td><td>Seguimiento automático de solicitudes en curso, recontacto inteligente a socios que no respondieron, y nurturing de leads fríos</td><td>Historial de interacciones</td></tr>
          <tr><td><strong>IA de Ofertas Personalizadas</strong></td><td>Recomendación automatizada de productos (préstamos, seguros, ahorro) basada en el perfil y comportamiento del socio</td><td>Datos de saldos, productos y antigüedad</td></tr>
          <tr><td><strong>Automatización de Workflows</strong></td><td>Flujos automáticos multicanal (WhatsApp, email, SMS) para onboarding de nuevos socios, renovación de productos y fechas clave</td><td>Datos de productos y vencimientos</td></tr>
          <tr><td><strong>Pipeline de Ventas Inteligente</strong></td><td>Gestión visual completa del embudo de ventas con movimiento automático de etapas, alertas SLA y scoring de oportunidades</td><td>Integración bidireccional</td></tr>
          <tr><td><strong>Reportes con IA</strong></td><td>Generación automática de reportes gerenciales con análisis de IA, predicciones de tendencia y recomendaciones operativas</td><td>Datos históricos de operaciones</td></tr>
          <tr><td><strong>Campañas Masivas Inteligentes</strong></td><td>Envío masivo segmentado por WhatsApp y email con personalización por IA, A/B testing y optimización de horarios</td><td>Segmentación de socios</td></tr>
        </tbody>
      </table>
      <blockquote>
        Todas estas funcionalidades están disponibles en la plataforma ARIZAR IA y pueden activarse cuando la cooperativa provea los datos necesarios mediante su API.
      </blockquote>
    </div>

    <!-- 6. DOCUMENTACIÓN -->
    <div class="section">
      <h2>6. Documentación Oficial y Constancia de Entrega</h2>
      <p>Se deja constancia de que la documentación oficial completa de la API V2 de ARIZAR IA ha sido entregada a la cooperativa.</p>

      <div class="conclusion" style="border-left:3px solid #8b5cf6">
        <strong>📖 Documentación Oficial:</strong> <a href="https://doc.arizar-ia.cloud/" target="_blank" style="color:#5b21b6;font-weight:700;text-decoration:underline">https://doc.arizar-ia.cloud/</a>
      </div>

      <table>
        <thead><tr><th>Concepto</th><th>Detalle</th></tr></thead>
        <tbody>
          <tr><td><strong>Documentación API V2</strong></td><td>Disponible en <a href="https://doc.arizar-ia.cloud/" style="color:#5b21b6">doc.arizar-ia.cloud</a></td></tr>
          <tr><td><strong>Accesos entregados</strong></td><td>Credenciales y accesos entregados al equipo de informática (Lic. Aldo Rojas SRL)</td></tr>
          <tr><td><strong>Contacto de enlace</strong></td><td>Ing. Abel Cabral R. — enlace entre ARIZAR IA / AVANZATEC Group y la Cooperativa</td></tr>
        </tbody>
      </table>
    </div>

    <!-- 7. CONCLUSIÓN -->
    <div class="section">
      <h2>7. Conclusión</h2>
      <div class="conclusion">
        Con la API actualmente provista, ARIZAR IA tiene implementadas <strong>8 funcionalidades operativas</strong>. La documentación oficial ha sido entregada al equipo de informática para cuando la cooperativa desee avanzar con una integración más profunda que habilite las capacidades avanzadas de inteligencia artificial detalladas en la sección 5.
        <br><br>
        Desde <strong>AVANZATEC Group</strong> y <strong>ARIZAR IA</strong> estamos a las órdenes para acompañar y asistir en todo lo que se requiera.
      </div>
    </div>

  </div>

  <div class="report-footer">
    <span>© 2026 ARIZAR IA · AVANZATEC Group</span>
    <span>Ing. Abel Cabral R. · soporte@arizar-ia.cloud</span>
  </div>

</div>

</body></html>`;
}

module.exports = { getInformePage };
