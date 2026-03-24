// ╔══════════════════════════════════════════════════════════════════╗
// ║  ARIZAR IA — Sincronización Masiva de Contactos                 ║
// ║  Corrige nombres invertidos + enriquece con datos de la coop   ║
// ║  Fecha: 17 de Marzo 2026                                       ║
// ╚══════════════════════════════════════════════════════════════════╝
//
// USO:
//   node sincronizar-contactos.js --test       → Muestra qué haría (sin modificar nada)
//   node sincronizar-contactos.js --ejecutar   → Ejecuta la corrección
//
// IMPORTANTE: Ejecutar primero con --test para verificar

const https = require('https');

const API_KEY = 'pit-17025e48-6402-42d7-8b94-5aacbdac43e5';
const GHL_BASE = 'https://services.leadconnectorhq.com';
const LOCATION_ID = 'ACXzHLCJmYwFlpNIm1js';
const API_VERSION = '2021-07-28';
const COOP_BASE = 'https://secure.lambare.coop.py/arizar/apigdo';

const MODO = process.argv[2] || '--test';
const ES_TEST = MODO !== '--ejecutar';

// ============================================
// UTILIDADES HTTP
// ============================================

function ghlRequest(method, path, params = {}, body = null) {
    return new Promise((resolve, reject) => {
        let url = `${GHL_BASE}${path}`;
        if (Object.keys(params).length > 0) {
            params.locationId = LOCATION_ID;
            url += '?' + new URLSearchParams(params).toString();
        }

        const u = new URL(url);
        const payload = body ? JSON.stringify(body) : null;
        const headers = {
            'Authorization': `Bearer ${API_KEY}`,
            'Version': API_VERSION,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        };
        if (payload) headers['Content-Length'] = Buffer.byteLength(payload);

        const req = https.request({
            hostname: u.hostname, port: 443,
            path: u.pathname + u.search,
            method, headers, timeout: 30000,
        }, res => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                try { resolve({ status: res.statusCode, data: JSON.parse(data) }); }
                catch { resolve({ status: res.statusCode, data: { raw: data } }); }
            });
        });
        req.on('error', reject);
        req.on('timeout', () => { req.destroy(); reject(new Error('Timeout GHL')); });
        if (payload) req.write(payload);
        req.end();
    });
}

function coopRequest(endpoint, body) {
    return new Promise((resolve, reject) => {
        const url = `${COOP_BASE}/${endpoint}`;
        const u = new URL(url);
        const payload = JSON.stringify(body);
        const req = https.request({
            hostname: u.hostname, port: 443, path: u.pathname, method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
            timeout: 15000, rejectUnauthorized: false,
        }, res => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                try { resolve(JSON.parse(data)); } catch { resolve({ raw: data }); }
            });
        });
        req.on('error', reject);
        req.on('timeout', () => { req.destroy(); reject(new Error('Timeout Coop')); });
        req.write(payload);
        req.end();
    });
}

// ============================================
// RATE LIMITER — 100 requests / 10 segundos (GHL)
// ============================================

let ghlRequestCount = 0;
let ghlWindowStart = Date.now();

async function esperarRateLimit() {
    const ahora = Date.now();
    if (ahora - ghlWindowStart >= 10000) {
        ghlRequestCount = 0;
        ghlWindowStart = ahora;
    }
    if (ghlRequestCount >= 90) { // margen de seguridad (90 de 100)
        const espera = 10000 - (ahora - ghlWindowStart) + 500;
        console.log(`   ⏳ Rate limit GHL — esperando ${Math.round(espera/1000)}s...`);
        await sleep(espera);
        ghlRequestCount = 0;
        ghlWindowStart = Date.now();
    }
    ghlRequestCount++;
}

function capitalizar(str) {
    if (!str) return '';
    return str.split(' ').filter(w => w.length > 0)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}

function parsearApellidosNombres(an) {
    if (!an || !an.trim()) return null;
    const i = an.indexOf(',');
    if (i === -1) return { firstName: '', lastName: capitalizar(an.trim()) };
    return {
        firstName: capitalizar(an.substring(i + 1).trim()),
        lastName: capitalizar(an.substring(0, i).trim()),
    };
}

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ============================================
// OBTENER TODOS LOS CONTACTOS DE GHL
// ============================================

async function obtenerTodosContactos() {
    const todos = [];
    const limit = 100;
    let startAfter = null;
    let startAfterId = null;
    let pagina = 0;

    console.log('📡 Obteniendo contactos de GoHighLevel...');

    while (true) {
        pagina++;
        await esperarRateLimit();

        const params = { locationId: LOCATION_ID, limit };
        if (startAfter && startAfterId) {
            params.startAfter = startAfter;
            params.startAfterId = startAfterId;
        }

        const r = await ghlRequest('GET', '/contacts/', params);
        const contacts = r.data?.contacts || [];
        const meta = r.data?.meta || {};

        if (contacts.length === 0) break;
        todos.push(...contacts);
        console.log(`   ... página ${pagina}: ${contacts.length} contactos (total: ${todos.length} de ${meta.total || '?'})`);

        // Cursor para la siguiente página
        if (meta.startAfter && meta.startAfterId) {
            startAfter = meta.startAfter;
            startAfterId = meta.startAfterId;
        } else {
            break; // No hay más páginas
        }

        await sleep(100);
        if (contacts.length < limit) break;
    }

    console.log(`✅ Total descargados: ${todos.length} contactos\n`);
    return todos;
}

// ============================================
// IDENTIFICAR CONTACTOS CON CÉDULA
// ============================================

function extraerCedula(contact) {
    // Buscar NroDoc en customFields
    const cf = contact.customFields || [];
    for (const field of cf) {
        // El campo "cedula" que se carga desde la API
        if (field.value && /^\d{4,10}$/.test(field.value.replace(/\./g, ''))) {
            return field.value.replace(/\./g, '');
        }
    }
    return null;
}

// ============================================
// PROCESO PRINCIPAL
// ============================================

async function main() {
    console.log('╔══════════════════════════════════════════════════════════════╗');
    console.log('║  ARIZAR IA — Sincronización Masiva de Contactos            ║');
    console.log(`║  Modo: ${ES_TEST ? '🧪 TEST (solo muestra, no modifica)' : '🚀 EJECUCIÓN (modifica GHL)'}       ║`);
    console.log('╚══════════════════════════════════════════════════════════════╝\n');

    // 1. Obtener todos los contactos
    const contactos = await obtenerTodosContactos();

    // 2. Filtrar los que tienen cédula (son socios cargados desde la API)
    const conCedula = [];
    for (const c of contactos) {
        const cedula = extraerCedula(c);
        if (cedula) {
            conCedula.push({ ...c, _cedula: cedula });
        }
    }

    console.log(`📋 Contactos con cédula (socios): ${conCedula.length}`);
    console.log(`📋 Contactos sin cédula (otros): ${contactos.length - conCedula.length}\n`);

    if (conCedula.length === 0) {
        console.log('⚠️ No se encontraron contactos con cédula para sincronizar.');
        return;
    }

    // 3. Para cada socio, consultar la API de la coop y comparar
    let corregidos = 0, sinCambios = 0, errores = 0, noEncontrados = 0;
    const resultados = [];

    console.log('═'.repeat(120));
    console.log('  #  │ Cédula     │ ACTUAL en GHL                          │ CORRECTO (API Coop)                    │ Estado');
    console.log('═'.repeat(120));

    for (let i = 0; i < conCedula.length; i++) {
        const c = conCedula[i];
        const num = String(i + 1).padStart(3);

        try {
            // Consultar API de la cooperativa
            const info = await coopRequest('requestInfoSocio', {
                DataRequest: { NroDoc: c._cedula, Opcion: '3' }
            });

            await sleep(200); // Rate limiting API coop

            if (!info.ApellidosNombres || info.ApellidosNombres.trim() === '') {
                noEncontrados++;
                console.log(`  ${num} │ ${c._cedula.padEnd(10)} │ ${(c.firstName + ' ' + (c.lastName || '')).padEnd(38)} │ ${'(no encontrado en coop)'.padEnd(38)} │ ⚪ Skip`);
                continue;
            }

            const parsed = parsearApellidosNombres(info.ApellidosNombres);
            if (!parsed) continue;

            const actualFN = (c.firstName || '').trim();
            const actualLN = (c.lastName || '').trim();
            const nuevoFN = parsed.firstName;
            const nuevoLN = parsed.lastName;
            const esSocio = info.EsSocio === 'S';
            const emailCoop = info.Email && info.Email.trim() !== '' ? info.Email.trim() : null;

            // ¿Necesita corrección?
            const nombreCambia = actualFN.toLowerCase() !== nuevoFN.toLowerCase() || actualLN.toLowerCase() !== nuevoLN.toLowerCase();
            const emailCambia = emailCoop && (!c.email || c.email.trim() === '');
            const necesitaCambio = nombreCambia || emailCambia;

            const actualStr = `${actualFN} ${actualLN}`.padEnd(38);
            const nuevoStr = `${nuevoFN} ${nuevoLN}`.padEnd(38);

            if (necesitaCambio) {
                corregidos++;
                const cambios = [];
                if (nombreCambia) cambios.push('nombre');
                if (emailCambia) cambios.push('email');

                console.log(`  ${num} │ ${c._cedula.padEnd(10)} │ ${actualStr} │ ${nuevoStr} │ 🔄 ${cambios.join('+')}`);

                if (!ES_TEST) {
                    // EJECUTAR la corrección
                    const updateData = {
                        firstName: nuevoFN,
                        lastName: nuevoLN,
                    };
                    if (emailCambia) updateData.email = emailCoop;

                    try {
                        await esperarRateLimit();
                        await ghlRequest('PUT', `/contacts/${c.id}`, {}, updateData);

                        // Agregar tag "Socio Activo" si es socio
                        if (esSocio) {
                            await esperarRateLimit();
                            await ghlRequest('POST', `/contacts/${c.id}/tags`, {}, { tags: ['Socio Activo'] });
                        }

                        await sleep(100); // Pausa entre contactos
                    } catch (updErr) {
                        console.log(`       ❌ Error actualizando: ${updErr.message}`);
                        errores++;
                    }
                }

                resultados.push({
                    cedula: c._cedula,
                    antes: `${actualFN} ${actualLN}`,
                    despues: `${nuevoFN} ${nuevoLN}`,
                    esSocio,
                });
            } else {
                sinCambios++;
                console.log(`  ${num} │ ${c._cedula.padEnd(10)} │ ${actualStr} │ ${nuevoStr} │ ✅ OK`);
            }

        } catch (e) {
            errores++;
            console.log(`  ${num} │ ${c._cedula.padEnd(10)} │ ${(c.firstName + ' ' + (c.lastName || '')).padEnd(38)} │ ${'ERROR'.padEnd(38)} │ ❌ ${e.message.substring(0, 30)}`);
        }
    }

    console.log('═'.repeat(120));

    // Resumen
    console.log('\n╔══════════════════════════════════════════╗');
    console.log('║            RESUMEN                       ║');
    console.log('╚══════════════════════════════════════════╝');
    console.log(`  📊 Total contactos analizados:  ${conCedula.length}`);
    console.log(`  🔄 Necesitan corrección:        ${corregidos}`);
    console.log(`  ✅ Ya están correctos:           ${sinCambios}`);
    console.log(`  ⚪ No encontrados en coop:       ${noEncontrados}`);
    console.log(`  ❌ Errores:                      ${errores}`);
    console.log('');

    if (ES_TEST && corregidos > 0) {
        console.log('  ⚠️  Modo TEST — No se modificó nada en GoHighLevel.');
        console.log('  💡 Para ejecutar la corrección, correr con: --ejecutar');
        console.log('     node sincronizar-contactos.js --ejecutar');
    } else if (!ES_TEST) {
        console.log(`  ✅ Se corrigieron ${corregidos} contacto(s) en GoHighLevel.`);
    }
    console.log('');
}

main().catch(e => {
    console.error('\n❌ Error fatal:', e.message);
    console.error(e.stack);
});
