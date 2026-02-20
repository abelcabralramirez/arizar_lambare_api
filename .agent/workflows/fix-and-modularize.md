---
description: Arreglar errores pendientes de ARIZAR IA, modularizar el código, probar y desplegar
---

# Arreglar y Modularizar la Integración ARIZAR IA

// turbo-all

## Fase 1: Arreglar Template de WhatsApp

1. Consultar la API de GHL para obtener el nombre exacto del template de WhatsApp:
```bash
curl -s -X GET "https://services.leadconnectorhq.com/conversations/messages" \
  -H "Authorization: Bearer pit-17025e48-6402-42d7-8b94-5aacbdac43e5" \
  -H "Version: 2021-07-28" \
  -H "Accept: application/json" 2>&1 | head -50
```

2. Actualizar `enviarWhatsAppTemplate` en server.js con el nombre correcto del template

## Fase 2: Modularizar el Código

3. Crear estructura de directorios:
```bash
mkdir -p /opt/cooperativa-lambare/lib /opt/cooperativa-lambare/routes /opt/cooperativa-lambare/dashboard
```

4. Extraer `config.js` — Toda la configuración, variables de entorno, lista de ejecutivos

5. Extraer `lib/utilidades.js` — log(), estadísticas, getTimestamp(), formatPhone()

6. Extraer `lib/http.js` — httpRequest(), peticionArizar(), peticionArizarConReintentos()

7. Extraer `lib/arizar-api.js` — Todas las funciones de la API GHL:
   - buscarContactoArizar()
   - crearContactoArizar()
   - actualizarContactoArizar()
   - crearOportunidadArizar()
   - moverOportunidadEtapa()
   - detectarPipeline()
   - cargarEjecutivos()
   - asignarTagsSolicitud()
   - agregarNotaContacto()
   - crearTareaSolicitud()
   - enviarNotificacionInterna()
   - enviarWhatsAppTemplate()
   - enviarEmailConfirmacion()
   - marcarConversacionNoLeida()
   - dispararWorkflow()

8. Extraer `lib/solicitudes.js` — sendToArizarIA(), clasificarPrioridad(), pollCycle(), funciones de SLA, procesarCambioEstado()

9. Extraer `routes/api.js` — Todos los endpoints Express (/api/stats, /api/solicitudes, /api/poll, etc.)

10. Extraer `routes/webhook.js` — Endpoints de webhook

11. Extraer `dashboard/css.js` — función getCSS()

12. Extraer `dashboard/html.js` — función getHTML()

13. Extraer `dashboard/paginas.js` — loginPage(), dashboardPage()

14. Reescribir `server.js` como punto de entrada liviano:
    - Importar todos los módulos
    - Inicializar Express
    - Montar rutas
    - Arrancar polling
    - ~50 líneas en total

## Fase 3: Probar

15. Reconstruir y arrancar:
```bash
cd /opt/cooperativa-lambare && docker compose up -d --build 2>&1 | tail -5
```

16. Esperar arranque y verificar logs:
```bash
sleep 12 && docker logs cooperativa-lambare-bridge --tail 20 2>&1
```

17. Probar endpoints de la API:
```bash
SID=$(curl -s -c - http://localhost:3050/login -X POST -d 'username=admin&password=Lambare2025' 2>&1 | grep sid | awk '{print $NF}')
echo "=== ESTADISTICAS ===" && curl -s -H "Cookie: sid=$SID" http://localhost:3050/api/stats | python3 -c "import sys,json;d=json.load(sys.stdin);print('OK' if d.get('totalPolls') is not None else 'FALLO')"
echo "=== SLA ===" && curl -s -H "Cookie: sid=$SID" http://localhost:3050/api/sla | python3 -c "import sys,json;d=json.load(sys.stdin);print('OK' if 'total' in d else 'FALLO')"
echo "=== PIPELINE ===" && curl -s -H "Cookie: sid=$SID" http://localhost:3050/api/pipeline | python3 -c "import sys,json;d=json.load(sys.stdin);print('OK' if 'pipeline' in d else 'FALLO')"
echo "=== SOLICITUDES ===" && curl -s -H "Cookie: sid=$SID" http://localhost:3050/api/solicitudes | python3 -c "import sys,json;d=json.load(sys.stdin);print('OK' if 'total' in d else 'FALLO')"
```

18. Verificar que el dashboard carga:
```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:3050/ -H "Cookie: sid=$SID"
```

## Fase 4: Git y Despliegue

19. Hacer commit y push:
```bash
cd /opt/cooperativa-lambare && git add -A && git commit -m "🏗️ Modularizar: dividir server.js en módulos, arreglar template WhatsApp, compatibilidad API V2 GHL" && git push origin master
```
