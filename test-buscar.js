const { CONFIG } = require('./config');
const { peticionArizarConReintentos } = require('./lib/http');
(async () => {
    const r = await peticionArizarConReintentos('GET', '/users/', null, { locationId: CONFIG.ARIZAR_LOCATION_ID });
    const users = r.datos?.users || [];
    const found = users.find(u => `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase().includes('aldo') && `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase().includes('rojas'));
    if (found) {
        console.log(`✅ Aldo Rojas — Email: ${found.email} — ID: ${found.id}`);
    } else {
        console.log('❌ No encontrado. Buscando parcial...');
        users.filter(u => `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase().includes('aldo')).forEach(u => console.log(`   ${u.firstName} ${u.lastName} — ${u.email}`));
        users.filter(u => `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase().includes('rojas')).forEach(u => console.log(`   ${u.firstName} ${u.lastName} — ${u.email}`));
    }
    process.exit(0);
})();
