/**
 * Resumen diario DEMO + conversaciones REALES — solo Abel Cabral
 */
const { CONFIG, estado } = require('./config');
const { verificarConexionArizar } = require('./lib/arizar-api');
const { peticionArizarConReintentos } = require('./lib/http');
const { generarDatosResumen, generarHTMLResumen, obtenerEstadisticasConversaciones } = require('./lib/resumen-diario');

// === DATOS DEMO de solicitudes ===
const ejecutivos = ['Alejandra Encina', 'Ariel Centurion', 'Celeste Del Puerto', 'Deisy Soto', 'Derlis Ortega', 'Digna Jacquet', 'Digna Vera', 'Eugenia Ayala', 'Fatima Veron', 'Hugo Albrecht', 'Laura Gonzalez', 'Liz Cañete', 'Martin Molinas', 'Pastor Franco', 'Silvia Fonseca', 'Yeni Britez'];
const tipos = ['Préstamo Personal', 'Préstamo Personal', 'Préstamo Personal', 'Crédito Hipotecario', 'Crédito Hipotecario', 'Tarjeta de Crédito', 'Tarjeta de Crédito', 'Ahorro Programado', 'Refinanciación', 'Préstamo Vehicular', 'Préstamo Estudiantil', 'Microcrédito Empresarial'];
const nombres = [['María', 'González'], ['Juan', 'López'], ['Carlos', 'Martínez'], ['Ana', 'Rodríguez'], ['Pedro', 'Fernández'], ['Laura', 'García'], ['Diego', 'Ramírez'], ['Sofía', 'Torres'], ['Miguel', 'Flores'], ['Lucía', 'Benítez'], ['Roberto', 'Acosta'], ['Valentina', 'Giménez'], ['Fernando', 'Villalba'], ['Carmen', 'Espínola'], ['José', 'Duarte'], ['Patricia', 'Vera'], ['Ricardo', 'Cabañas'], ['Gabriela', 'Lezcano'], ['Marcos', 'Ayala'], ['Elena', 'Barrios'], ['Sergio', 'Paredes'], ['Andrea', 'Figueredo'], ['Daniel', 'Sanabria']];
const estadosSLA = ['nuevo', 'en_revision', 'en_revision', 'alerta_amarilla', 'alerta_roja', 'resuelto', 'resuelto', 'resuelto'];

const hoy = new Date().toISOString().slice(0, 10);
for (let i = 0; i < 23; i++) {
    const [nombre, apellido] = nombres[i % nombres.length];
    const slaEstado = estadosSLA[i % estadosSLA.length];
    estado.solicitudesDB.push({
        Codigo: 1000 + i, Nombre: nombre, Apellido: apellido,
        TipoServicio: tipos[i % tipos.length],
        _processedAt: `${hoy}T${String(8 + Math.floor(i / 3)).padStart(2, '0')}:${String(Math.floor(Math.random() * 59)).padStart(2, '0')}:00`,
        _status: 'enviado',
        _sla: { estado: slaEstado, ingreso: new Date(Date.now() - (Math.floor(Math.random() * 10) + 1) * 3600000).toISOString(), ejecutivo: { nombre: ejecutivos[i % ejecutivos.length] }, contactId: 'demo-' + i, alertaAmarilla: slaEstado === 'alerta_amarilla', alertaRoja: slaEstado === 'alerta_roja' },
    });
}

(async () => {
    console.log('📊 Generando resumen DEMO + conversaciones REALES...\n');
    await verificarConexionArizar();

    // Datos de solicitudes (demo)
    const datos = generarDatosResumen();

    // Datos de conversaciones (REALES de la API)
    console.log('💬 Obteniendo estadísticas de conversaciones reales...');
    datos.conversaciones = await obtenerEstadisticasConversaciones();

    if (datos.conversaciones) {
        console.log(`   Consultas hoy: ${datos.conversaciones.conversacionesHoy}`);
        console.log(`   🤖 IA: ${datos.conversaciones.atendidasIA} | 👤 Humano: ${datos.conversaciones.atendidasHumano}`);
        console.log(`   💬 Sin leer: ${datos.conversaciones.noLeidos}`);
        console.log(`   Canales:`, datos.conversaciones.porCanal);
    }

    const dest = { nombre: 'Abel Cabral', titulo: 'Ing. Abel Cabral', email: 'abelcabral@gmail.com' };
    const html = generarHTMLResumen(datos, dest);
    const asunto = `📊 [DEMO] Reporte Diario ARIZAR IA — ${datos.fechaFormateada} — ${datos.totalHoy} solicitudes`;

    const r = await peticionArizarConReintentos('GET', '/contacts/', null, {
        locationId: CONFIG.ARIZAR_LOCATION_ID, query: 'abelcabral@gmail.com', limit: 1,
    });
    const contactId = r.datos?.contacts?.[0]?.id || '1vZq4gyCTxspEFmEZFND';

    await peticionArizarConReintentos('POST', '/conversations/messages', {
        type: 'Email', contactId, subject: asunto, message: html, html,
    });
    console.log('\n✅ Resumen DEMO + conversaciones reales enviado a Ing. Abel Cabral');
    process.exit(0);
})();
