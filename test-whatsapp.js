/**
 * Buscar templates de WhatsApp y probar envío directo
 */
const { CONFIG } = require('./config');
const { peticionArizarConReintentos } = require('./lib/http');

const CONTACT_ID = '1vZq4gyCTxspEFmEZFND'; // Abel Cabral

(async () => {
    // 1. Intentar enviar mensaje directo (sin template)
    console.log('📱 Prueba 1: Envío directo WhatsApp (sin template)...\n');
    try {
        const r = await peticionArizarConReintentos('POST', '/conversations/messages', {
            type: 'WhatsApp',
            contactId: CONTACT_ID,
            message: '✅ Confirmación de Solicitud\n\nHola Abel, hemos recibido tu solicitud de Préstamo Personal.\n\nTu número de referencia es: #TEST-001\n\nUn ejecutivo de cuentas se pondrá en contacto contigo a la brevedad.\n\nCooperativa Multiactiva Lambaré Ltda.',
        });
        console.log('Resultado:', JSON.stringify(r.datos, null, 2));
        console.log('Status:', r.status);
    } catch (e) {
        console.log('Error Prueba 1:', e.message);
    }

    // 2. Intentar con tipo SMS
    console.log('\n📱 Prueba 2: Envío SMS...\n');
    try {
        const r2 = await peticionArizarConReintentos('POST', '/conversations/messages', {
            type: 'SMS',
            contactId: CONTACT_ID,
            message: 'Cooperativa Lambaré: Recibimos tu solicitud #TEST-001 de Préstamo Personal. Un ejecutivo te contactará pronto.',
        });
        console.log('Resultado:', JSON.stringify(r2.datos, null, 2));
    } catch (e) {
        console.log('Error Prueba 2:', e.message);
    }

    process.exit(0);
})();
