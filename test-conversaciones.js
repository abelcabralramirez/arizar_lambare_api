/**
 * Buscar conversaciones de Facebook/Instagram/WhatsApp paginando
 */
const { CONFIG } = require('./config');
const { peticionArizarConReintentos } = require('./lib/http');

(async () => {
    const ahora = Date.now();
    const hace24h = ahora - 24 * 60 * 60 * 1000;

    let allConvs = [];
    let startAfterDate = null;
    let page = 0;

    // Paginar hasta 500 conversaciones o hasta que salgamos de las 24h
    while (page < 5) {
        page++;
        const params = {
            locationId: CONFIG.ARIZAR_LOCATION_ID,
            limit: 100,
            sortBy: 'last_message_date',
            sortOrder: 'desc',
        };
        if (startAfterDate) params.startAfterDate = startAfterDate;

        const r = await peticionArizarConReintentos('GET', '/conversations/search', null, params);
        const convs = r.datos?.conversations || [];
        if (convs.length === 0) break;

        allConvs = allConvs.concat(convs);

        // Última fecha de esta página
        const lastConv = convs[convs.length - 1];
        const lastTs = typeof lastConv.lastMessageDate === 'string' ? parseInt(lastConv.lastMessageDate) : lastConv.lastMessageDate;
        startAfterDate = lastTs;

        console.log(`Página ${page}: ${convs.length} conv. Última fecha: ${new Date(lastTs).toISOString()}`);

        // Si la última ya es de más de 24h, paramos
        if (lastTs < hace24h) break;
    }

    console.log(`\nTotal traídas: ${allConvs.length}`);

    // Filtrar 24h
    const hoy = allConvs.filter(c => {
        const ts = typeof c.lastMessageDate === 'string' ? parseInt(c.lastMessageDate) : (c.lastMessageDate || 0);
        return ts > hace24h;
    });

    console.log(`Conversaciones últimas 24h: ${hoy.length}`);

    const porTipo = {};
    hoy.forEach(c => {
        const tipo = (c.type || 'N/A').replace('TYPE_', '');
        porTipo[tipo] = (porTipo[tipo] || 0) + 1;
    });
    console.log('Por tipo (24h):', porTipo);

    // Mostrar Facebook/Instagram/WhatsApp
    ['FACEBOOK', 'INSTAGRAM', 'WHATSAPP'].forEach(canal => {
        const found = hoy.filter(c => (c.type || '').includes(canal));
        if (found.length > 0) {
            console.log(`\n--- ${canal} (${found.length}) ---`);
            found.forEach(c => {
                const ts = typeof c.lastMessageDate === 'string' ? parseInt(c.lastMessageDate) : c.lastMessageDate;
                console.log(`  ${c.contactName || '?'} | ${new Date(ts).toISOString()} | No leídos: ${c.unreadCount || 0}`);
            });
        }
    });

    process.exit(0);
})();
