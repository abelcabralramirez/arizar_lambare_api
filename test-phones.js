/**
 * Script para listar números de WhatsApp disponibles en ARIZAR IA
 */
const { CONFIG } = require('./config');
const { peticionArizarConReintentos } = require('./lib/http');

(async () => {
    console.log('📱 Buscando números de WhatsApp en ARIZAR IA...\n');

    try {
        // Intentar obtener números de teléfono de la location
        const r = await peticionArizarConReintentos('GET', '/phone-number/search', null, {
            locationId: CONFIG.ARIZAR_LOCATION_ID,
        });

        const phones = r.datos?.phoneNumbers || r.datos || [];
        console.log(`Encontrados: ${Array.isArray(phones) ? phones.length : 'N/A'} número(s)\n`);

        if (Array.isArray(phones)) {
            phones.forEach((p, i) => {
                console.log(`${i + 1}. ID: ${p.id}`);
                console.log(`   Nombre: ${p.name || 'N/A'}`);
                console.log(`   Número: ${p.phone || p.phoneNumber || 'N/A'}`);
                console.log(`   Tipo: ${p.type || 'N/A'}`);
                console.log(`   WhatsApp: ${p.isWhatsApp || p.capabilities?.whatsapp || 'N/A'}`);
                console.log('');
            });
        } else {
            console.log('Respuesta completa:', JSON.stringify(r.datos, null, 2));
        }
    } catch (e) {
        console.log('Error buscando números:', e.message);
    }

    // También intentar por otra ruta
    try {
        console.log('\n--- Intentando ruta alternativa ---\n');
        const r2 = await peticionArizarConReintentos('GET', `/locations/${CONFIG.ARIZAR_LOCATION_ID}`, null);
        const loc = r2.datos?.location || r2.datos || {};
        console.log('Location:', loc.name);
        console.log('Phone:', loc.phone || 'N/A');
        console.log('WhatsApp numbers:', JSON.stringify(loc.whatsapp || loc.whatsappNumbers || 'N/A'));
    } catch (e) {
        console.log('Error:', e.message);
    }

    process.exit(0);
})();
