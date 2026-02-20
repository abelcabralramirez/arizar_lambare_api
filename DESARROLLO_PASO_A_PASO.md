# 📋 Desarrollo Paso a Paso — ARIZAR IA
## Cooperativa Multiactiva Lambaré Ltda.

**Fecha de desarrollo:** 19-20 de Febrero de 2026
**Desarrollador:** Ing. Abel Cabral R. · AVANZATEC LLC

---

## Sesión 1 — 19 de Febrero de 2026

### 1. Configuración Inicial del Proyecto

**Objetivo:** Crear un bridge (puente) entre la API de la cooperativa (GDO) y ARIZAR IA (GoHighLevel API V2).

**Archivos creados:**
- `config.js` — Configuración centralizada con variables de entorno
- `lib/http.js` — Cliente HTTP con reintentos automáticos y rate limiting
- `lib/utilidades.js` — Funciones auxiliares (timestamps, formateo)
- `lib/arizar-api.js` — Módulo completo para interactuar con ARIZAR IA API V2
- `lib/solicitudes.js` — Lógica principal de procesamiento de solicitudes
- `server.js` — Servidor Express con autenticación y endpoints
- `routes/api.js` — Rutas de la API REST
- `routes/webhook.js` — Webhooks para recibir eventos de ARIZAR IA
- `dashboard/paginas.js` — Dashboard HTML para monitoreo
- `dashboard/html.js` — Generador de HTML para el dashboard
- `Dockerfile` — Contenedor Docker para producción
- `docker-compose.yml` — Orquestación con Docker Compose

### 2. Desarrollo del Módulo arizar-api.js

**Funciones implementadas (en orden de desarrollo):**

1. `verificarConexion()` — Verifica que la API key y location ID sean válidos
2. `buscarContactoPorTelefono(telefono)` — Busca contacto existente por número
3. `buscarContactoPorEmail(email)` — Busca contacto existente por email
4. `buscarContactoPorCedula(cedula)` — Busca por campo personalizado de cédula
5. `crearContacto(datos)` — Crea contacto nuevo con campos personalizados
6. `actualizarContacto(id, datos)` — Actualiza datos de contacto existente
7. `crearOActualizarContacto(sol)` — Lógica inteligente: busca primero, crea si no existe
8. `crearOportunidad(contactId, sol)` — Crea oportunidad en el pipeline
9. `moverOportunidadEtapa(contactId, etapa)` — Mueve oportunidad entre etapas
10. `agregarNota(contactId, texto)` — Agrega nota de auditoría al contacto
11. `crearTarea(contactId, titulo, descripcion, vencimiento)` — Crea tarea asignada
12. `enviarMensajeInterno(contactId, mensaje)` — Notificación interna al ejecutivo
13. `enviarEmail(contactId, asunto, html)` — Envía email corporativo al solicitante
14. `enviarWhatsAppTemplate(contactId, templateName, params)` — WhatsApp vía workflow
15. `marcarConversacionNoLeida(contactId)` — Marca como pendiente en bandeja
16. `agregarTags(contactId, tags)` — Agrega tags de clasificación
17. `clasificarSolicitud(contactId, sol)` — Clasificación automática por prioridad
18. `calcularPrioridad(tipoServicio)` — Determina prioridad según tipo
19. `detectarPipeline()` — Detecta y mapea pipeline automáticamente
20. `cargarEjecutivos()` — Carga lista de ejecutivos filtrada por email
21. `asignarEjecutivoRoundRobin()` — Distribución equitativa de carga

### 3. Desarrollo del Módulo solicitudes.js

**Flujo de los 14 pasos implementados:**

```
Paso 1:  Asignación round-robin de ejecutivo
Paso 2:  Crear/actualizar contacto en ARIZAR IA
Paso 3:  Campos personalizados (cédula, código, tipo, fecha)
Paso 4:  Crear oportunidad en pipeline
Paso 5:  Enviar WhatsApp al solicitante (template UTILITY)
Paso 6:  Agregar tags básicos (cooperativa + tipo servicio + SLA)
Paso 7:  Nota de auditoría con timestamp
Paso 8:  Tarea 24h "Revisar Solicitud" con detalle
Paso 9:  Notificación interna al ejecutivo
Paso 10: Email corporativo al solicitante (si tiene email)
Paso 11: Clasificación por prioridad + tags de tipo socio + sucursal
Paso 12: Marcar conversación como no leída
Paso 13: Workflow trigger via tag
Paso 14: Registrar timestamp SLA
```

**Sistema de SLA implementado:**
- Monitoreo continuo cada ciclo de polling (15 segundos)
- Alerta 12h: Tag + tarea seguimiento + notificación
- Alerta 24h: Tag + tarea URGENTE (2h) + nota escalamiento
- Verificación inteligente: consulta conversaciones reales antes de alertar

### 4. WhatsApp Templates

**Problema encontrado:** La API V2 de GHL no permite enviar templates HSM directamente fuera de la ventana de 24 horas de Meta.

**Solución implementada:** Sistema de workflows por tags. En lugar de llamar la API de mensajes directamente, se agrega el tag `enviar_confirmacion_whatsapp` al contacto, que dispara un workflow en ARIZAR IA configurado para enviar el template aprobado.

**Archivo modificado:** `lib/arizar-api.js` — función `enviarWhatsAppTemplate()`

### 5. Deploy Inicial

```bash
docker compose up -d --build
```

Pipeline detectado automáticamente: "Gestión de Solicitudes" con 7 etapas.
18 ejecutivos cargados de 7 sucursales.
Polling activo cada 15 segundos.

---

## Sesión 2 — 19-20 de Febrero de 2026

### 6. Reporte Diario de Gestión

**Archivo creado:** `lib/resumen-diario.js`

**Desarrollo paso a paso:**

a) **Primera versión:** Reporte básico con datos demo (solicitudes del día, tipos de servicio, ejecutivos).

b) **Integración de conversaciones reales:** Se agregó la función `obtenerEstadisticasConversaciones()` que consulta la API de ARIZAR IA para obtener:
   - Total de conversaciones en las últimas 24h
   - Mensajes no leídos
   - Distribución por canal (WhatsApp, Facebook, Instagram, Email, SMS)
   - Conversaciones atendidas por IA vs. humanos
   - Desglose por usuario asignado

c) **Problema de paginación:** La API solo devuelve 100 conversaciones por request. Las de Facebook/Instagram quedaban fuera de las primeras 100. Se implementó paginación automática hasta cubrir todas las conversaciones de las últimas 24h.

d) **Normalización de canales:** GHL clasifica las conversaciones de WhatsApp como `TYPE_PHONE`. Se renombró a "WhatsApp / Teléfono" para mayor claridad. Facebook aparece como "Facebook Messenger" e Instagram como "Instagram DM".

e) **Canales siempre visibles:** Se agregó lógica para que Facebook e Instagram siempre aparezcan en el reporte aunque tengan 0 consultas, para demostrar que el sistema los monitorea.

f) **Diseño premium unificado:** Reescritura completa del HTML del email:
   - Un solo email cohesivo (no múltiples emails)
   - Gradientes corporativos bordó (#8B1A1F → #A52228)
   - KPIs con cards individuales y bordes redondeados
   - Barras de proporción animadas para distribución por tipo
   - Badges de eficiencia por ejecutivo (🟢 🟡 🔴)
   - Sección de SLA vencidos con detalle
   - Narrativa inteligente contextual generada por IA
   - Glosario integrado
   - Footer profesional AVANZATEC
   - Saludo personalizado con título profesional

g) **Scheduler:** Se programó el envío automático a las 22:00 hora Paraguay (UTC-3). Función `iniciarSchedulerResumen()` llamada desde `server.js`.

h) **Destinatarios configurados (7):**
   - Lic. Nestor Torrasca
   - Lic. Eduardo Irepa
   - Ing. Abel Cabral
   - Lic. Eduardo Valenzuela
   - Lic. Carlos Fernandez
   - Lic. Nicolas Noguera
   - Lic. Aldo Rojas

i) **Endpoint manual:** Se agregó `POST /api/resumen-diario` en `routes/api.js` para disparar el reporte fuera del horario programado.

### 7. Integración en server.js

Se agregó la llamada a `iniciarSchedulerResumen()` en el arranque del servidor, después de la verificación de conexión con ARIZAR IA.

### 8. Scripts de Prueba

**Archivos creados:**
- `test-resumen.js` — Prueba el reporte con datos demo + conversaciones reales
- `test-conversaciones.js` — Explora datos de conversaciones de la API
- `test-envio.js` — Prueba envío de WhatsApp via workflow
- `test-buscar.js` — Prueba búsqueda de contactos

### 9. Documentación

**Archivos creados:**
- `AUTOMATIZACION_ARIZAR_IA.md` — Documentación técnica completa del sistema (flujo de 14 pasos, SLA, ejecutivos, scopes, templates, variables de entorno)
- `REQUERIMIENTO_API_COOPERATIVA.md` — Propuesta técnica para Informática con endpoints sugeridos
- `ARIZAR_IA_RESUMEN_SISTEMA.md` — Resumen ejecutivo del sistema para presentaciones
- `NOTA_TECNICA_ARIZAR_IA.md` — Nota formal dirigida al Gerente General con estado actual y requerimientos

---

## Arquitectura del Sistema

```
┌──────────────────┐     cada 15 seg     ┌──────────────────────┐
│  API Cooperativa  │ ◄──────────────────► │   Bridge ARIZAR IA   │
│  (GDO)           │    POST /request     │   (Node.js/Docker)   │
└──────────────────┘                      └──────────┬───────────┘
                                                     │
                                          14 pasos automáticos
                                                     │
                                          ┌──────────▼───────────┐
                                          │    ARIZAR IA (GHL)    │
                                          │  • Contactos          │
                                          │  • Pipeline           │
                                          │  • WhatsApp           │
                                          │  • Email              │
                                          │  • Tareas             │
                                          │  • Notas              │
                                          │  • Tags               │
                                          │  • Workflows          │
                                          │  • Conversaciones     │
                                          │  • FB / IG / SMS      │
                                          └──────────────────────┘
                                                     │
                                             22:00 cada noche
                                                     │
                                          ┌──────────▼───────────┐
                                          │  Reporte Diario      │
                                          │  Email a 7 Gerentes  │
                                          └──────────────────────┘
```

---

## Archivos del Proyecto (Estructura Final)

```
/opt/cooperativa-lambare/
├── config.js                          # Configuración centralizada
├── server.js                          # Servidor Express principal
├── Dockerfile                         # Contenedor Docker
├── docker-compose.yml                 # Orquestación
├── package.json                       # Dependencias
├── lib/
│   ├── arizar-api.js                  # API ARIZAR IA (21 funciones)
│   ├── http.js                        # Cliente HTTP con reintentos
│   ├── resumen-diario.js              # Reporte diario automatizado
│   ├── solicitudes.js                 # Lógica de 14 pasos + SLA
│   └── utilidades.js                  # Funciones auxiliares
├── routes/
│   ├── api.js                         # Endpoints REST
│   └── webhook.js                     # Webhooks ARIZAR IA
├── dashboard/
│   ├── paginas.js                     # Páginas del dashboard
│   └── html.js                        # Generador HTML
├── datos/                             # Persistencia en disco
├── test-resumen.js                    # Test reporte diario
├── test-conversaciones.js             # Test conversaciones API
├── test-envio.js                      # Test WhatsApp
├── test-buscar.js                     # Test búsqueda contactos
├── AUTOMATIZACION_ARIZAR_IA.md        # Doc técnica completa
├── REQUERIMIENTO_API_COOPERATIVA.md   # Propuesta para Informática
├── ARIZAR_IA_RESUMEN_SISTEMA.md       # Resumen ejecutivo
├── NOTA_TECNICA_ARIZAR_IA.md          # Nota al Gerente General
└── DESARROLLO_PASO_A_PASO.md          # Este documento
```

---

## Variables de Entorno (docker-compose.yml)

```yaml
GHL_API_KEY=              # Token API ARIZAR IA (privado)
GHL_LOCATION_ID=          # Sub-cuenta cooperativa
WHATSAPP_ENABLED=true     # WhatsApp activado
EJECUTIVOS_EMAILS=        # Lista de 18 ejecutivos (separados por coma)
POLL_INTERVAL_MIN=0.25    # Cada 15 segundos (0.25 minutos)
AUTH_USER=                # Usuario dashboard
AUTH_PASS=                # Contraseña dashboard
PORT=3600                 # Puerto del servidor
```

---

## Decisiones Técnicas Clave

1. **WhatsApp via workflows, no API directa** — Meta no permite enviar templates HSM fuera de la ventana de 24h por API directa. Se usa tag → workflow → template.

2. **Paginación de conversaciones** — La API de GHL devuelve máximo 100 conversaciones por request. Para datos exactos, se pagina hasta cubrir las 24h completas.

3. **TYPE_PHONE = WhatsApp** — GHL clasifica WhatsApp como TYPE_PHONE. Se renombra en el reporte para claridad.

4. **Round-robin por email** — Los ejecutivos se filtran por email configurado en variable de entorno, no por todos los usuarios de la subcuenta.

5. **SLA con verificación inteligente** — Antes de alertar, el sistema consulta las conversaciones reales para verificar si el ejecutivo ya contactó al solicitante.

6. **Un solo email de reporte** — El reporte diario es un solo email unificado con todo, no múltiples emails por sección.

7. **Persistencia en disco** — Los datos se guardan en JSON en el directorio `datos/` para sobrevivir reinicios de Docker.

8. **Detección automática de pipeline** — El sistema detecta automáticamente el pipeline y sus etapas por nombre, con fallback por posición.

---

*Documento generado el 20 de febrero de 2026*
*AVANZATEC LLC*
