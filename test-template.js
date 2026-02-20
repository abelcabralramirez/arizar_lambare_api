/**
 * Prueba de envío con template correcto
 */
const { CONFIG } = require('./config');
const { peticionArizarConReintentos } = require('./lib/http');

const CONTACT_ID = '1vZq4gyCTxspEFmEZFND'; // Abel Cabral

(async () => {
    // Prueba 1: Template con message que coincide con el template renderizado
    console.log('📱 Prueba 1: Template con mensaje renderizado...\n');
    try {
        const r = await peticionArizarConReintentos('POST', '/conversations/messages', {
            type: 'WhatsApp',
            contactId: CONTACT_ID,
            templateName: 'confirmacion_solicitud_cooperativa',
            message: 'Confirmación de Solicitud\nHola Abel Hemos recibido tu solicitud: "Préstamo Personal" y te agradecemos por elegir nuestra cooperativa. Tu numero de referencia es #TEST-002 Si tenés alguna consulta o necesitás más información, no dudes en escribirnos. Estamos aquí para ayudarte. ¡Si tienes alguna consulta adicional, escribenos por aquí!\nCooperativa Multiactiva Lambare Ltda.',
        });
        console.log('✅ Resultado:', JSON.stringify(r.datos, null, 2));
    } catch (e) {
        console.log('❌ Error:', e.message);
    }

    process.exit(0);
})();
