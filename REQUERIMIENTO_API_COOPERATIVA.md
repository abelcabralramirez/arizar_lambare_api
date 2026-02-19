# 📋 PROPUESTA TÉCNICA — ECOSISTEMA DE APIs
## Datos Requeridos para Activar la Potencia Completa de ARIZAR IA (GoHighLevel API V2)

**De:** AVANZATEC LLC — Ing. Abel Cabral R.  
**Para:** Gerencia de Sistemas — Cooperativa Multiactiva Lambaré Ltda.  
**Fecha:** 19 de febrero de 2026  
**Ref:** Integración ARIZAR IA — Plataforma de Atención y Seguimiento  

---

## 1. Concepto

ARIZAR IA (basado en GoHighLevel) tiene **113 funcionalidades habilitadas** vía API V2. Actualmente usamos menos del 20% de su potencial porque la API de la cooperativa solo nos provee datos básicos de solicitudes.

Este documento detalla **qué datos necesitamos** de la cooperativa y **qué automatización se activa** con cada uno usando la API V2 de GoHighLevel.

---

## 2. Capacidades de GHL API V2 → Datos que Necesitamos

---

### 📱 CONVERSACIONES MULTICANAL
**Scopes:** `conversations.write`, `conversations/message.write`

**Lo que GHL puede hacer:**
- Enviar WhatsApp, SMS, Email y mensajes internos automáticamente
- Enviar mensajes diferentes según el evento (aprobación, rechazo, mora, etc.)
- Responder automáticamente a mensajes entrantes

**Lo que YA hacemos:**
- ✅ WhatsApp de confirmación al recibir solicitud
- ✅ Email corporativo de confirmación
- ✅ Notificación interna al ejecutivo

**Lo que podríamos hacer con más datos:**

| Dato que necesitamos de la cooperativa | Mensaje automático que envía ARIZAR IA |
|---------------------------------------|---------------------------------------|
| `Estado = DOCUMENTACION_PENDIENTE` + lista de documentos faltantes | 📱 *"Hola Juan, para avanzar con su solicitud #12345 necesitamos: 1) Comprobante de ingresos 2) Certificado de trabajo. Puede acercarse a cualquier sucursal."* |
| `Estado = APROBADO` + monto + plazo + cuota | 📱 *"¡Buenas noticias! Su crédito por Gs. 5.000.000 fue aprobado a 12 meses. Cuota mensual: Gs. 468.000. Un asesor le indicará los pasos para el desembolso."* |
| `Estado = RECHAZADO` + motivo | 📱 *"Lamentablemente su solicitud #12345 no pudo ser aprobada en esta oportunidad. Motivo: [X]. Puede volver a aplicar en 6 meses."* |
| `Estado = DESEMBOLSADO` + cuenta + primer vencimiento | 📱 *"Su crédito fue acreditado en su cuenta. Primer vencimiento: 20/03/2026. Monto cuota: Gs. 468.000."* |
| `DiasEnMora > 0` + monto vencido | 📱 *"Estimado socio, su cuota de Gs. 468.000 venció hace 5 días. Regularice su situación en cualquier sucursal."* |
| `ProximoVencimiento` (3 días antes) | 📱 *"Recordatorio: su cuota de Gs. 468.000 vence el 20/04/2026."* |

**Templates de WhatsApp necesarios (crear en Meta):**
1. `solicitud_aprobada` — UTILITY
2. `solicitud_rechazada` — UTILITY
3. `credito_desembolsado` — UTILITY
4. `documentacion_pendiente` — UTILITY
5. `recordatorio_pago` — UTILITY
6. `aviso_mora` — UTILITY

---

### 📊 PIPELINE Y OPORTUNIDADES
**Scopes:** `opportunities.write`

**Lo que GHL puede hacer:**
- Crear oportunidades con valor monetario
- Mover entre etapas automáticamente
- Cerrar como ganada o perdida
- Reportes de conversión y tiempos

**Pipeline actual: "Gestión de Solicitudes"**
```
Nueva Solicitud → Contacto Inicial → Documentación Pendiente → En Análisis → Aprobado → Desembolsado → Rechazado
```

**Lo que YA hacemos:**
- ✅ Crear oportunidad en "Nueva Solicitud"
- ✅ Mover a "Alerta SLA" a las 12h
- ✅ Mover a "Vencido SLA" a las 24h

**Lo que podríamos hacer con más datos:**

| Dato de la cooperativa | Acción API GHL V2 | Endpoint |
|----------------------|-------------------|----------|
| `Estado = EN_REVISION` | `PUT /opportunities/{id}` → stage "Contacto Inicial" | Mover etapa |
| `Estado = DOCUMENTACION_PENDIENTE` | `PUT /opportunities/{id}` → stage "Documentación" | Mover etapa |
| `Estado = EN_ANALISIS` | `PUT /opportunities/{id}` → stage "En Análisis" | Mover etapa |
| `Estado = APROBADO` | `PUT /opportunities/{id}` → stage "Aprobado" + `status: won` | Mover y marcar ganada |
| `Estado = DESEMBOLSADO` | `PUT /opportunities/{id}` → stage "Desembolsado" | Cerrar ciclo |
| `Estado = RECHAZADO` | `PUT /opportunities/{id}` → stage "Rechazado" + `status: lost` | Marcar perdida |
| `MontoAprobado` | `PUT /opportunities/{id}` → `monetaryValue: 5000000` | Actualizar valor |

---

### 📋 TAREAS Y SEGUIMIENTO
**Scopes:** `locations/tasks.write`

**Lo que GHL puede hacer:**
- Crear tareas con vencimiento y asignación
- Marcar como completadas
- Crear tareas de seguimiento automáticas

**Lo que YA hacemos:**
- ✅ Tarea "Revisar solicitud" (24h)
- ✅ Tarea de alerta SLA (12h)
- ✅ Tarea urgente SLA (24h)

**Lo que podríamos hacer con más datos:**

| Dato de la cooperativa | Tarea automática en GHL |
|----------------------|------------------------|
| `Estado = DOCUMENTACION_PENDIENTE` | Tarea: "Seguimiento docs faltantes #12345" (48h) |
| `Estado = APROBADO` | Tarea: "Coordinar desembolso #12345" (24h) |
| `Estado = DESEMBOLSADO` | Tarea: "Llamada de bienvenida post-desembolso" (48h) |
| `ProximoVencimiento` (7 días antes) | Tarea: "Verificar pago cuota #3 — socio #L-12345" |
| `DiasEnMora > 15` | Tarea: "Gestión de cobranza — socio #L-12345" |

---

### 🏷️ TAGS Y SEGMENTACIÓN
**Scopes:** `locations/tags.write`, `contacts.write`

**Lo que GHL puede hacer:**
- Agregar/quitar tags para clasificar contactos
- Usar tags como triggers de workflows
- Filtrar y segmentar para campañas

**Tags que YA usamos:**
- ✅ `Cooperativa Lambaré`, tipo servicio, `sla_alerta_12h`, `sla_vencido_24h`
- ✅ `prioridad_alta/media/normal`, `workflow_nueva_solicitud`

**Tags que activaríamos con más datos:**

| Dato de la cooperativa | Tag en GHL | Uso |
|----------------------|-----------|-----|
| `EsSocio = true` | `socio_activo` | Priorizar atención |
| `EsSocio = false` | `prospecto` | Workflow de captación |
| `Categoria = A` | `socio_categoria_a` | VIP |
| `HistorialCrediticio = EXCELENTE` | `buen_pagador` | Pre-aprobados automáticos |
| `DiasEnMora > 0` | `en_mora` | Workflow de cobranza |
| `Estado = APROBADO` | `credito_aprobado` | Trigger workflow post-aprobación |
| `Estado = DESEMBOLSADO` | `credito_vigente` | Campañas de fidelización |

---

### 🤖 CONVERSATION AI (Bot Inteligente)
**Scopes:** `conversation-ai.write`, `knowledge-bases.write`

**Lo que GHL puede hacer:**
- Bot de IA que responde automáticamente por WhatsApp/Chat
- Se alimenta de una base de conocimientos
- Transfiere al ejecutivo cuando es necesario

**Lo que necesitamos de la cooperativa para alimentar el bot:**

| Dato | Para qué lo usa el bot |
|------|----------------------|
| Catálogo de productos (tipos, montos, plazos, tasas, requisitos) | *"¿Cuánto puedo pedir de préstamo?"* → Bot responde con info real |
| Requisitos documentales por producto | *"¿Qué documentos necesito?"* → Bot da la lista exacta |
| Horarios y direcciones de sucursales | *"¿Dónde puedo ir?"* → Bot informa dirección |
| Estado de solicitud por código | *"¿Cómo va mi solicitud #12345?"* → Bot consulta y responde |
| FAQ de la cooperativa | Respuestas a preguntas frecuentes |

**Formato:** Pueden enviarnos un documento PDF/Word con toda esta información, o un endpoint API. Nosotros lo cargamos en la **Knowledge Base** de GHL.

---

### 📅 CALENDARIOS Y CITAS
**Scopes:** `calendars.write`, `calendars/events.write`

**Lo que GHL puede hacer:**
- Crear calendarios por ejecutivo o sucursal
- Agendar citas automáticamente
- Enviar recordatorio por WhatsApp/Email
- El socio puede auto-agendar via link

**Lo que necesitamos de la cooperativa:**

| Dato | Automatización GHL |
|------|-------------------|
| `Estado = APROBADO` | Agendar cita: "Firma de contrato" con el ejecutivo |
| Horarios de atención por sucursal | Crear calendarios con disponibilidad real |
| Lista de ejecutivos con sucursal (ya tenemos) | Asignar citas al ejecutivo correcto |

---

### 💳 FACTURACIÓN
**Scopes:** `invoices.write`, `invoices/schedule.write`

**Lo que GHL puede hacer:**
- Crear facturas/estimaciones
- Programar cobros recurrentes
- Enviar facturas por email/WhatsApp

**Lo que necesitamos de la cooperativa:**

| Dato | Automatización GHL |
|------|-------------------|
| `MontoAprobado`, `PlazoMeses`, `CuotaMensual` | Crear cronograma de pagos como factura recurrente |
| `NroOperacion` | Vincular pagos al crédito |

---

### 📄 DOCUMENTOS Y CONTRATOS
**Scopes:** `documents_contracts/sendLink.write`, `documents_contracts/templates.read`

**Lo que GHL puede hacer:**
- Crear plantillas de contratos
- Enviar link para firma digital
- Seguimiento de firma

**Lo que necesitamos de la cooperativa:**

| Dato | Automatización GHL |
|------|-------------------|
| `Estado = APROBADO` + datos del crédito | Generar contrato con datos auto-completados y enviar para firma digital |
| Plantilla de contrato (Word/PDF) | Crear template en GHL |

---

### 📊 CUSTOM OBJECTS (Datos Estructurados)
**Scopes:** `objects/schema.write`, `objects/record.write`

**Lo que GHL puede hacer:**
- Crear objetos personalizados (ej: "Solicitud", "Crédito", "Pago")
- Vincular a contactos
- Reportes y filtros avanzados

**Lo que necesitamos de la cooperativa:**

| Objeto | Campos | Fuente |
|--------|--------|--------|
| Solicitud | Código, Tipo, Monto, Estado, Fechas | API de solicitudes + estados |
| Crédito | NroOp, MontoOriginal, Saldo, Cuota, EstadoPago | API de pagos |
| Pago | NroCuota, Monto, FechaVencimiento, FechaPago, Estado | API de pagos |

---

### 📢 SOCIAL PLANNER
**Scopes:** `socialplanner/post.write`

**Lo que GHL puede hacer:**
- Publicar automáticamente en redes sociales

**Uso potencial:**
- Publicar logros: *"Este mes procesamos 150 solicitudes con un tiempo promedio de 6 horas"*
- Publicar promociones de productos
- Requiere: datos agregados de la cooperativa (cantidad de solicitudes por mes, promedios)

---

## 3. Resumen: ¿Qué Necesitamos de la Cooperativa?

### 🔴 PRIORIDAD ALTA — Activa el 60% de GHL restante

| # | API / Dato | Activa en GHL |
|---|-----------|--------------|
| 1 | **Estado de cada solicitud** (PENDIENTE → EN_REVISION → APROBADO → DESEMBOLSADO / RECHAZADO) | Pipeline automático + WhatsApp de aprobación/rechazo + Tareas de seguimiento |
| 2 | **Monto solicitado y aprobado** | Valor en oportunidades + Facturación |
| 3 | **Info del socio** (EsSocio, NroSocio, Categoría, Antigüedad) | Tags + Priorización + Segmentación |
| 4 | **Documentos pendientes** (lista de lo que falta) | WhatsApp pidiendo docs + Pipeline "Documentación Pendiente" |

### 🟡 PRIORIDAD MEDIA — Activa el 80% de GHL

| # | API / Dato | Activa en GHL |
|---|-----------|--------------|
| 5 | **Datos de cuotas y pagos** (MontoOriginal, Cuota, Vencimientos, DiasEnMora) | Recordatorios de pago + Gestión de mora + Tareas de cobranza |
| 6 | **Catálogo de productos** (tipos, montos, plazos, tasas, requisitos) | Conversation AI (bot responde sobre productos) + Knowledge Base |
| 7 | **Datos de crédito aprobado** (Plazo, Tasa, CuotaMensual, FechaDesembolso) | Contratos digitales + Facturación + Pipeline completo |

### 🟢 DESEABLE — Activa el 100% de GHL

| # | API / Dato | Activa en GHL |
|---|-----------|--------------|
| 8 | **Horarios y sucursales** | Conversation AI + Calendarios de citas |
| 9 | **Webhook de cambio de estado** (la cooperativa nos notifica en tiempo real) | Procesamiento instantáneo sin polling |
| 10 | **FAQ y contenido institucional** | Knowledge Base para el bot IA |

---

## 4. Formato Técnico Sugerido

```
Protocolo:    HTTPS (ya cumple)
Formato:      JSON con UTF-8
Fechas:       ISO 8601 (2026-02-19T10:30:00)
Montos:       Enteros (sin separadores, en guaraníes)
Auth:         API Key en header o Bearer Token
Rate limit:   Mínimo 60 req/min
```

### Endpoints sugeridos:
```
GET  /arizar/apigdo/socio/{nroDoc}          → Consulta de socio
POST /arizar/apigdo/estados                 → Solicitudes con cambios de estado
GET  /arizar/apigdo/documentos/{codigo}     → Documentos de una solicitud  
GET  /arizar/apigdo/pagos/{nroOperacion}    → Estado de pagos de un crédito
GET  /arizar/apigdo/productos               → Catálogo de productos
GET  /arizar/apigdo/sucursales              → Sucursales y horarios
POST /webhook/estado-solicitud              → Webhook (cooperativa → nosotros)
```

---

## 5. Beneficio Final

| Métrica | Sin APIs adicionales | Con APIs completas |
|---------|---------------------|-------------------|
| % de GHL utilizado | ~20% | 100% |
| Canales automáticos | Solo al ingreso | En cada etapa del ciclo |
| Tiempo de respuesta | Depende del ejecutivo | Inmediato (bot + WhatsApp) |
| Seguimiento post-desembolso | Manual | Automático (recordatorios + mora) |
| Información del ejecutivo | Solo datos básicos | Historial completo del socio |
| Firma de contratos | Presencial | Digital vía GHL |
| Mora | Se detecta tarde | Prevención con recordatorios |
| Atención 24/7 | No | Sí (Conversation AI) |

---

**AVANZATEC LLC**  
Ing. Abel Cabral R.  
*Documento técnico — 19 de febrero de 2026*
