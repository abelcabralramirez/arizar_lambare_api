/**
 * Prueba de envío con Workflow de WhatsApp
 */
const { CONFIG, estado } = require('./config');
const { log } = require('./lib/utilidades');
const { verificarConexionArizar, cargarEjecutivos, detectarPipeline } = require('./lib/arizar-api');
const { sendToArizarIA } = require('./lib/solicitudes');

const solicitudPrueba = {
    Codigo: 'TEST-' + Date.now(),
    Nombre: 'Abel',
    Apellido: 'Cabral',
    Telefono: '+595986833214',
    Email: 'abelcabral@gmail.com',
    NroDoc: '12345678',
    TipoServicio: 'Préstamo Personal',
    Comentarios: 'Préstamo personal de Gs. 15.000.000 para capital de trabajo',
    FechaSolicitud: new Date().toISOString(),
    Monto: 15000000,
};

(async () => {
    console.log('🧪 PRUEBA WhatsApp via Workflow');
    console.log(`📋 #${solicitudPrueba.Codigo} — ${solicitudPrueba.Nombre} ${solicitudPrueba.Apellido}`);
    console.log('═══════════════════════════════════════\n');

    await verificarConexionArizar();
    await cargarEjecutivos();
    await detectarPipeline();

    console.log('\n📱 Enviando solicitud...\n');
    const r = await sendToArizarIA(solicitudPrueba);

    console.log('\n═══════════════════════════════════════');
    console.log(`📇 Contacto: ${r.contactId} (${r.accion})`);
    console.log(`👨‍💼 Ejecutivo: ${r.ejecutivo}`);
    console.log(`📱 WhatsApp: ${r.whatsapp?.enviado ? '✅ TAG AGREGADO → Workflow se encarga' : '❌ ' + (r.whatsapp?.error || '')}`);
    console.log(`⏱️  ${r.ms}ms`);
    console.log('═══════════════════════════════════════');

    process.exit(0);
})();
