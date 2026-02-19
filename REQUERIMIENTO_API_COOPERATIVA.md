# 📋 PROPUESTA TÉCNICA
## Automatización Integral de Atención al Socio con ARIZAR IA
### Cooperativa Multiactiva Lambaré Ltda.

**De:** AVANZATEC LLC — Ing. Abel Cabral R.  
**Para:** Gerencia General y Departamento de Sistemas  
**Fecha:** 19 de febrero de 2026  
**Asunto:** Integración API V2 entre ARIZAR IA y el Sistema de Gestión de la Cooperativa

---

## 1. ¿Qué es ARIZAR IA?

ARIZAR IA es la plataforma de inteligencia artificial que gestiona toda la **atención al socio** de la cooperativa de manera automatizada. Opera las 24 horas del día, los 7 días de la semana, a través de múltiples canales:

- 📱 **WhatsApp** — Mensajes automáticos personalizados
- 📧 **Email** — Notificaciones corporativas
- 💬 **Chat Web / App** — Atención en línea con bot inteligente
- 📞 **Llamadas** — Seguimiento por voz
- 📋 **Tareas internas** — Asignación y control de ejecutivos
- 📊 **Pipeline visual** — Seguimiento de cada solicitud por etapas

ARIZAR IA se conecta con el sistema de la cooperativa (GDO) mediante una **API V2** que permite el intercambio de datos en tiempo real.

---

## 2. Lo que ARIZAR IA ya hace HOY con la API Actual

Con los datos que actualmente provee la API de GDO (`/arizar/apigdo/request`), ARIZAR IA ejecuta automáticamente **14 acciones** por cada solicitud que ingresa:

### Comunicación al Solicitante (1 solo mensaje):
| # | Acción | Detalle |
|---|--------|---------|
| 1 | 📱 WhatsApp automático | Confirma recepción con número de referencia |
| 2 | 📧 Email corporativo | Confirmación con diseño institucional (si tiene email) |

### Gestión Interna Automatizada:
| # | Acción | Detalle |
|---|--------|---------|
| 3 | 👤 Crear/actualizar contacto | Nombre, cédula, teléfono, email, tipo de servicio |
| 4 | 🔄 Asignar ejecutivo | Round-robin entre 18 ejecutivos de 7 sucursales |
| 5 | 💰 Crear oportunidad | En el pipeline "Gestión de Solicitudes" |
| 6 | 🏷️ Clasificar solicitud | Tags por tipo de servicio y prioridad |
| 7 | 📝 Nota de auditoría | Registro completo con timestamp |
| 8 | 📋 Tarea 24h | "Revisar solicitud" asignada al ejecutivo |
| 9 | 🔔 Notificación interna | Detalle completo para el ejecutivo |
| 10 | 💬 Bandeja de entrada | Marca la conversación como pendiente |
| 11 | ⚡ Trigger de workflow | Activa flujos automatizados adicionales |

### Monitoreo SLA Automático:
| # | Acción | Detalle |
|---|--------|---------|
| 12 | 🟡 Alerta 12 horas | Si el ejecutivo no contactó al solicitante: tarea de seguimiento + notificación |
| 13 | 🔴 Alerta 24 horas | Escalamiento urgente: tarea con vencimiento de 2h + nota de escalamiento |
| 14 | � Pipeline automático | La oportunidad se mueve sola entre etapas según el SLA |

### Pipeline Actual (7 etapas):
```
Nueva Solicitud → Contacto Inicial → Documentación Pendiente → En Análisis → Aprobado → Desembolsado → Rechazado
```

**Todo esto funciona HOY**, procesando solicitudes cada 2 minutos, con 18 ejecutivos configurados.

---

## 3. Limitación Actual

La API de GDO actualmente **solo informa solicitudes nuevas**. No informa qué pasó después:

- ❌ No sabemos si la solicitud fue aprobada o rechazada
- ❌ No sabemos si el crédito fue desembolsado
- ❌ No sabemos si el solicitante es socio activo de la cooperativa
- ❌ No sabemos qué documentos le faltan
- ❌ No sabemos si el socio está al día con sus pagos
- ❌ No conocemos los productos y requisitos para informar al solicitante

### El desafío de la visibilidad

Con los datos actuales, la cooperativa **no tiene forma de medir la calidad de atención** de cada solicitud:

- ¿El socio fue contactado a tiempo? → No hay registro
- ¿Cuánto tardó cada solicitud en resolverse? → No se puede medir
- ¿Qué sucursales atienden más rápido? → No hay datos para comparar
- ¿Qué tipos de solicitud demoran más? → No hay métricas
- ¿Cuántas solicitudes quedan sin seguimiento? → No se sabe

Sin esta visibilidad, la gerencia no puede **identificar oportunidades de mejora**, **reconocer a los equipos que atienden con excelencia**, ni **optimizar los procesos** que más impactan al socio.

ARIZAR IA ya genera información valiosa: registra **cuándo se asignó** cada solicitud, **a quién se asignó**, y **si se superaron los tiempos de SLA**. Pero para completar la trazabilidad — saber si el socio fue efectivamente atendido y su solicitud resuelta — necesitamos que GDO informe los **cambios de estado**.

Con esa información, la gerencia obtiene un **tablero de gestión** con métricas reales:
- ⏱️ Tiempo promedio de atención por sucursal
- 📊 Porcentaje de solicitudes resueltas dentro del SLA
- 📈 Volumen de solicitudes por tipo y por período
- 🏆 Sucursales y equipos con mejor desempeño

**Resultado actual:** ARIZAR IA solo puede automatizar el **ingreso** de la solicitud. El resto del ciclo depende 100% de la gestión manual. Esto significa que estamos usando menos del **20%** del potencial de ARIZAR IA, y la cooperativa no tiene visibilidad sobre la experiencia completa del socio.

---

## 4. Lo que ARIZAR IA PUEDE hacer con datos adicionales

### 4.1 — Con el ESTADO de cada solicitud

Si la API de GDO informa el estado actual de cada solicitud, ARIZAR IA automáticamente:

| Estado que informa GDO | Acción automática de ARIZAR IA |
|------------------------|-------------------------------|
| `PENDIENTE` | ✅ Ya lo hacemos — crea todo al ingreso |
| `EN_REVISION` | Mueve pipeline a "Contacto Inicial" |
| `DOCUMENTACION_PENDIENTE` | Mueve pipeline + envía WhatsApp al socio: *"Para avanzar con su solicitud necesitamos: [lista de documentos]. Puede acercarse a cualquier sucursal."* |
| `EN_ANALISIS` | Mueve pipeline a "En Análisis" + notifica al ejecutivo |
| `APROBADO` | Mueve pipeline + WhatsApp: *"¡Buenas noticias! Su crédito por Gs. X fue aprobado. Un asesor coordinará el desembolso."* + Crea tarea "Coordinar desembolso" |
| `RECHAZADO` | Mueve pipeline + WhatsApp con motivo + Cierra oportunidad |
| `DESEMBOLSADO` | Mueve pipeline + WhatsApp: *"Su crédito fue acreditado. Primer vencimiento: [fecha]."* + Cierra ciclo |
| `CANCELADO` | Cierra oportunidad como cancelada |

**Formato sugerido para el endpoint:**
```json
// POST /arizar/apigdo/estados
// Request:
{ "DataRequest": { "FechaDesde": "19-02-2026", "FechaHasta": "19-02-2026" } }

// Response:
[
  {
    "Codigo": "12345",
    "Estado": "APROBADO",
    "FechaEstado": "2026-02-20T10:30:00",
    "MontoAprobado": 5000000,
    "PlazoMeses": 12,
    "CuotaMensual": 468000,
    "Observaciones": "Aprobado por comité"
  }
]
```

---

### 4.2 — Con DATOS DEL SOCIO (solo datos operativos — sin montos ni saldos)

> ⚠️ **NOTA DE SEGURIDAD:** ARIZAR IA **NO necesita** saldos, montos de ahorro, ni datos financieros sensibles. Solo requiere datos operativos para clasificar y priorizar la atención.

Si la API de GDO permite consultar si una persona es socia y su estado general, ARIZAR IA puede:

| Dato operativo del socio | Acción automática de ARIZAR IA |
|--------------------------|-------------------------------|
| Es socio activo / inactivo | Clasifica como "Socio Activo" y prioriza su atención |
| No es socio | Clasifica como "Prospecto" y activa un flujo de captación |
| Categoría (A / B / C) | Socios categoría A reciben atención preferencial |
| Antigüedad | Socios con más de 5 años: trato VIP |
| Sucursal de origen | Asigna al ejecutivo de la sucursal del socio |
| Servicios que tiene (solo tipo, sin montos) | El ejecutivo sabe qué servicios ya utiliza |
| Estado de pago general (Al día / En mora) | Si tiene mora, alerta al ejecutivo antes de atender |
| Calificación interna | Permite pre-evaluar solicitudes con agilidad |

**Formato sugerido para el endpoint:**
```json
// GET /arizar/apigdo/socio/{nroDoc}
// Response:
{
  "EsSocio": true,
  "NroSocio": "L-12345",
  "Categoria": "A",
  "Estado": "ACTIVO",
  "Antiguedad": "7 años",
  "Sucursal": "Casa Central",
  "CalificacionInterna": "EXCELENTE",
  "EstadoPagoGeneral": "AL_DIA",
  "ServiciosActivos": [
    { "Tipo": "Ahorro a la Vista", "Estado": "ACTIVO" },
    { "Tipo": "Préstamo Personal", "Estado": "VIGENTE", "EstadoPago": "AL_DIA" },
    { "Tipo": "Tarjeta de Débito", "Estado": "ACTIVO" },
    { "Tipo": "Seguro de Vida", "Estado": "VIGENTE" }
  ]
}
```

> **Lo que NO pedimos:** Saldos, montos de ahorro, montos de préstamo, números de cuenta, ni ningún dato financiero confidencial. Solo el **tipo** de servicio y si está **al día** o no.

---

### 4.3 — Con DOCUMENTOS PENDIENTES

Si la API de GDO informa qué documentos faltan, ARIZAR IA:

- Envía WhatsApp automático al socio con la lista exacta de documentos faltantes
- Envía recordatorio a las 48h si no los presentó
- Mueve el pipeline a "Documentación Pendiente"
- Cuando están todos, mueve automáticamente a "En Análisis"

**Formato sugerido:**
```json
// GET /arizar/apigdo/documentos/{codigoSolicitud}
{
  "Codigo": "12345",
  "Documentos": [
    { "Nombre": "Cédula de identidad", "Estado": "PRESENTADO" },
    { "Nombre": "Comprobante de ingresos", "Estado": "PENDIENTE" },
    { "Nombre": "Certificado de trabajo", "Estado": "PENDIENTE" }
  ]
}
```

---

### 4.4 — Con ESTADO DE PAGOS (solo estado, sin montos sensibles)

> ⚠️ **Sin datos financieros:** Solo necesitamos saber si el socio está al día o en mora, y cuándo vence su próximo compromiso. **No pedimos montos, saldos ni números de cuenta.**

Si la API de GDO informa el estado de pago de servicios vigentes, ARIZAR IA puede gestionar la **prevención de mora** y el **seguimiento post-servicio**:

| Situación | Acción automática de ARIZAR IA |
|-----------|-------------------------------|
| Cuota próxima a vencer (3 días) | 📱 WhatsApp recordatorio amigable |
| Cuota vencida (5 días) | 📱 WhatsApp de aviso + Tarea al ejecutivo |
| Mora > 15 días | Tarea de gestión de cobranza + Tag "en_mora" |
| Mora > 30 días | Escalamiento a supervisión |
| Pago realizado | Quita alertas + Actualiza estado |

**Formato sugerido:**
```json
// GET /arizar/apigdo/estado-pagos/{nroDoc}
{
  "NroDoc": "4567890",
  "ServiciosConVencimiento": [
    {
      "TipoServicio": "Préstamo Personal",
      "ProximoVencimiento": "2026-04-20",
      "DiasEnMora": 0,
      "EstadoPago": "AL_DIA"
    },
    {
      "TipoServicio": "Tarjeta de Crédito",
      "ProximoVencimiento": "2026-03-15",
      "DiasEnMora": 0,
      "EstadoPago": "AL_DIA"
    }
  ]
}
```

> **Lo que NO pedimos:** Montos de cuotas, saldos, números de operación. Solo el **tipo de servicio**, la **fecha de vencimiento** y si está **al día o en mora**.

---

### 4.5 — Con CATÁLOGO COMPLETO DE SERVICIOS

La Cooperativa Lambaré es **multiactiva** — ofrece mucho más que préstamos y ahorros. ARIZAR IA puede informar sobre **todos los servicios** si la API nos provee el catálogo completo.

**Servicios que ARIZAR IA debe conocer para atender correctamente:**

#### 💰 Créditos y Préstamos
| Servicio | Lo que ARIZAR IA informa al socio |
|----------|----------------------------------|
| Préstamo Personal | Requisitos, proceso, tiempos |
| Préstamo Hipotecario | Condiciones, documentación especial |
| Préstamo Vehicular | Financiamiento, garantías |
| Préstamo Estudiantil | Beneficios para estudiantes |
| Préstamo de Emergencia | Proceso rápido, condiciones |
| Microcrédito / PYME | Requisitos para emprendedores |
| Refinanciación | Condiciones y proceso |

#### 🏦 Ahorro e Inversiones
| Servicio | Lo que ARIZAR IA informa al socio |
|----------|----------------------------------|
| Ahorro a la Vista | Cómo abrir, beneficios |
| Ahorro a Plazo Fijo / CDA | Plazos, beneficios |
| Ahorro Programado | Cómo funciona, condiciones |
| Ahorro Infantil / Juvenil | Requisitos, beneficios |
| Ahorro Navideño | Fechas, cómo participar |

#### 💳 Tarjetas
| Servicio | Lo que ARIZAR IA informa al socio |
|----------|----------------------------------|
| Tarjeta de Débito | Cómo solicitar, red de cajeros |
| Tarjeta de Crédito | Requisitos, beneficios |

#### 🛡️ Seguros
| Servicio | Lo que ARIZAR IA informa al socio |
|----------|----------------------------------|
| Seguro de Vida | Cobertura, proceso |
| Seguro de Salud | Planes disponibles |
| Seguro del Hogar | Cobertura |
| Seguro Vehicular | Condiciones |

#### 🔄 Servicios de Pago y Transferencias
| Servicio | Lo que ARIZAR IA informa al socio |
|----------|----------------------------------|
| Pago de Servicios (ANDE, ESSAP, Copaco, etc.) | Cómo pagar, sucursales |
| Giros y Remesas | Envío/recepción, horarios |
| Transferencias | Cómo hacer, requisitos |
| Débito automático de cuotas | Cómo activar |
| Pago de salarios (empresas) | Servicio corporativo |

#### 🎓 Beneficios Sociales
| Servicio | Lo que ARIZAR IA informa al socio |
|----------|----------------------------------|
| Becas de estudio | Requisitos, fechas |
| Asistencia médica | Cobertura, cómo acceder |
| Beneficios por antigüedad | Qué obtiene el socio |
| Asamblea y participación | Fechas, requisitos de voz y voto |

**Formato sugerido para el endpoint:**
```json
// GET /arizar/apigdo/servicios
[
  {
    "Codigo": "PP01",
    "Categoria": "Créditos",
    "Nombre": "Préstamo Personal",
    "Descripcion": "Crédito personal para cualquier finalidad",
    "Requisitos": [
      "Ser socio activo con mínimo 3 meses de antigüedad",
      "Cédula de identidad vigente",
      "Comprobante de ingresos del último mes",
      "Certificado de trabajo (dependientes)",
      "RUC y declaración de IVA (independientes)"
    ],
    "TiempoAprobacion": "24 a 48 horas",
    "Disponible": true,
    "SucursalesDisponibles": ["Casa Central", "Sucursal 1", "Sucursal 2", "Sucursal 3"]
  },
  {
    "Codigo": "TD01",
    "Categoria": "Tarjetas",
    "Nombre": "Tarjeta de Débito",
    "Descripcion": "Tarjeta para retiro de cajeros y compras",
    "Requisitos": ["Ser socio activo", "Tener cuenta de ahorro a la vista"],
    "TiempoEntrega": "48 horas",
    "Disponible": true
  },
  {
    "Codigo": "SV01",
    "Categoria": "Seguros",
    "Nombre": "Seguro de Vida",
    "Descripcion": "Cobertura por fallecimiento e invalidez",
    "Requisitos": ["Ser socio activo", "Completar declaración de salud"],
    "Disponible": true
  }
]
```

**¿Qué hace ARIZAR IA con este catálogo?**

El **bot inteligente** de ARIZAR IA responde automáticamente por WhatsApp, 24/7:

| Pregunta del socio | Respuesta automática del bot |
|--------------------|-----------------------------|
| *"¿Qué servicios ofrecen?"* | Lista las categorías: Créditos, Ahorro, Tarjetas, Seguros, Pagos, etc. |
| *"¿Cómo saco un préstamo?"* | Explica requisitos y proceso según el tipo de préstamo |
| *"¿Tienen seguro de vida?"* | Informa cobertura y cómo solicitarlo |
| *"¿Puedo pagar ANDE en la cooperativa?"* | *"Sí, puede pagar ANDE, ESSAP y Copaco en cualquier sucursal."* |
| *"¿Qué necesito para la tarjeta de débito?"* | *"Debe ser socio activo y tener cuenta de ahorro."* |
| *"¿Tienen becas?"* | Informa requisitos y fechas del programa |
| *"¿Cómo va mi solicitud #12345?"* | Consulta el estado y responde al instante |
| *"Quiero abrir un ahorro navideño"* | Explica el proceso y lo deriva a un ejecutivo |
| *"¿Cómo envío un giro?"* | Informa requisitos y sucursales disponibles |

**El bot atiende 24/7** y transfiere al ejecutivo humano cuando la consulta requiere gestión.

---

### 4.6 — Con SUCURSALES Y HORARIOS

ARIZAR IA puede informar al socio la sucursal más cercana, horarios de atención, y servicios disponibles por sucursal.

---

### 4.7 — Con WEBHOOK (Notificación en tiempo real)

En vez de que ARIZAR IA consulte cada 2 minutos, **la cooperativa notifica a ARIZAR IA** instantáneamente cuando cambia algo:

```
POST https://[servidor-arizar]/webhook/estado-solicitud
{
  "Codigo": "12345",
  "Estado": "APROBADO",
  "FechaEstado": "2026-02-20T10:30:00",
  "Datos": { ... }
}
```

**Resultado:** El socio recibe el WhatsApp de aprobación en **segundos**, no en minutos.

---

## 5. Resumen General de la API

### 5.1 — Lo que la API de GDO YA nos provee (endpoint actual)

```
POST https://secure.lambare.coop.py/arizar/apigdo/request
```

| Campo | Tipo | Ejemplo | Estado |
|-------|------|---------|--------|
| `Codigo` | Integer | `12345` | ✅ Funciona |
| `Nombre` | String | `Juan Carlos` | ✅ Funciona |
| `Apellido` | String | `Pérez López` | ✅ Funciona |
| `NroDoc` | String | `4.567.890` | ✅ Funciona |
| `Telefono` | String | `0981123456` | ✅ Funciona |
| `Email` | String | `juan@email.com` | ✅ Funciona (a veces viene vacío) |
| `TipoServicio` | String | `Préstamo Personal` | ✅ Funciona |
| `FechaSolicitud` | String | `19/02/2026` | ✅ Funciona |
| `Comentarios` | String | `Solicito préstamo de 5.000.000` | ✅ Funciona |

### 5.2 — Lo que DEBE AGREGAR al endpoint existente

Estos campos se pueden agregar a la respuesta actual del endpoint `/arizar/apigdo/request`:

| Campo | Tipo | Ejemplo | Prioridad | Para qué lo usa ARIZAR IA |
|-------|------|---------|-----------|--------------------------|
| `Estado` | String | `PENDIENTE`, `APROBADO`, `DESEMBOLSADO` | 🔴 CRÍTICO | Mover pipeline + notificar al socio |
| `FechaEstado` | DateTime | `2026-02-20T10:30:00` | 🔴 CRÍTICO | Registrar cuándo cambió el estado |
| `MontoSolicitado` | Integer | `5000000` | 🔴 ALTA | Valor de la oportunidad en el pipeline |
| `EsSocio` | Boolean | `true` / `false` | 🔴 ALTA | Clasificar como Socio Activo o Prospecto |
| `NroSocio` | String | `L-12345` | 🔴 ALTA | Identificar al socio en el sistema |
| `Categoria` | String | `A`, `B`, `C` | 🟡 MEDIA | Priorizar atención (categoría A = VIP) |
| `Sucursal` | String | `Casa Central` | 🟡 MEDIA | Asignar al ejecutivo de esa sucursal |
| `Antiguedad` | String | `7 años` | 🟡 MEDIA | Trato preferencial a socios antiguos |
| `EstadoPagoGeneral` | String | `AL_DIA`, `EN_MORA` | 🟡 MEDIA | Alertar al ejecutivo si tiene mora |
| `CalificacionInterna` | String | `EXCELENTE`, `BUENA`, `REGULAR` | 🟢 DESEABLE | Pre-evaluación de la solicitud |
| `MotivoRechazo` | String | `Informconf negativo` | 🟡 MEDIA | Informar al socio el motivo |
| `MontoAprobado` | Integer | `4500000` | 🟡 MEDIA | Actualizar valor en pipeline |
| `Observaciones` | String | `Requiere aval` | 🟢 DESEABLE | Info adicional para el ejecutivo |

### 5.3 — Endpoints NUEVOS solicitados

| # | Endpoint | Método | Prioridad | Descripción |
|---|----------|--------|-----------|-------------|
| 1 | `/arizar/apigdo/estados` | POST | 🔴 ALTA | Solicitudes que cambiaron de estado en un rango de fechas |
| 2 | `/arizar/apigdo/socio/{nroDoc}` | GET | 🔴 ALTA | Datos operativos del socio (sin montos ni saldos) |
| 3 | `/arizar/apigdo/documentos/{codigo}` | GET | 🟡 MEDIA | Lista de documentos presentados y pendientes |
| 4 | `/arizar/apigdo/estado-pagos/{nroDoc}` | GET | 🟡 MEDIA | Estado de pago por servicio (solo AL_DIA / EN_MORA + fecha vencimiento) |
| 5 | `/arizar/apigdo/servicios` | GET | 🟡 MEDIA | Catálogo completo de servicios con requisitos |
| 6 | `/arizar/apigdo/sucursales` | GET | 🟢 DESEABLE | Sucursales, direcciones, horarios |
| 7 | Webhook `/webhook/estado` | POST (de coop → nosotros) | 🟢 DESEABLE | Notificación en tiempo real cuando cambia un estado |

### 5.4 — Resumen visual

```
┌──────────────────────────────────────────────────────────────┐
│                    API DE GDO → ARIZAR IA                    │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  YA EXISTE ✅                                                │
│  └─ /request → Nombre, Apellido, Cédula, Tel, Email,        │
│                TipoServicio, Código, Fecha, Comentarios      │
│                                                              │
│  AGREGAR AL EXISTENTE 🔴                                     │
│  └─ /request → + Estado, FechaEstado, MontoSolicitado,      │
│                  EsSocio, NroSocio, Categoría, Sucursal      │
│                                                              │
│  ENDPOINTS NUEVOS                                            │
│  ├─ 🔴 /estados          → Cambios de estado por fecha      │
│  ├─ 🔴 /socio/{nroDoc}   → Info operativa del socio         │
│  ├─ 🟡 /documentos/{cod} → Docs presentados y pendientes    │
│  ├─ 🟡 /estado-pagos     → AL_DIA o EN_MORA + vencimiento   │
│  ├─ 🟡 /servicios        → Catálogo: créditos, ahorro,      │
│  │                         tarjetas, seguros, pagos, etc.    │
│  ├─ 🟢 /sucursales       → Direcciones y horarios           │
│  └─ 🟢 webhook           → La coop nos avisa en tiempo real │
│                                                              │
│  🔒 SEGURIDAD: No se solicitan saldos, montos de ahorro,    │
│     números de cuenta ni datos financieros confidenciales.   │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

## 6. Escenarios Reales: HOY vs. con ARIZAR IA al 100%

### Escenario 1: El socio que pide un préstamo

**❌ HOY (sin datos adicionales):**
1. Juan solicita un préstamo desde la app → Llega a ARIZAR IA
2. ARIZAR IA envía WhatsApp de confirmación → ✅ Bien
3. El ejecutivo recibe la tarea... pero no sabe si Juan es socio, qué productos tiene, ni su historial
4. El ejecutivo debe buscar en GDO manualmente → **pierde 15 minutos**
5. Llama a Juan, le pide documentos → Juan no sabe cuáles
6. Pasan 3 días. Juan llama a la cooperativa: *"¿Cómo va mi solicitud?"* → Nadie le sabe decir rápido
7. Aprueban el crédito. Nadie le avisa a Juan hasta que él vuelve a llamar
8. Se desembolsa. Juan no sabe cuándo vence su primera cuota

**✅ CON ARIZAR IA AL 100%:**
1. Juan solicita un préstamo desde la app → Llega a ARIZAR IA
2. ARIZAR IA envía WhatsApp: *"Hola Juan, recibimos su solicitud #12345."* → ✅
3. ARIZAR IA consulta la API de GDO → Sabe que Juan es socio categoría A, 7 años de antigüedad, al día, tiene ahorro a la vista y seguro de vida
4. El ejecutivo recibe la notificación con TODO: *"Socio L-12345, categoría A, buen historial, al día. Servicios activos: Ahorro, Seguro de Vida."* → **Ahorra 15 min**
5. ARIZAR IA envía WhatsApp a Juan: *"Para su préstamo necesita: cédula vigente y comprobante de ingresos."* → Juan sabe exactamente qué traer
6. Juan escribe: *"¿Cómo va mi solicitud?"* → El bot responde: *"Su solicitud #12345 está en Análisis."*
7. Se aprueba → WhatsApp automático: *"¡Buenas noticias! Su crédito fue aprobado."*
8. Se desembolsa → WhatsApp: *"Crédito acreditado. Primer vencimiento: 20/03/2026."*
9. 3 días antes del vencimiento → WhatsApp recordatorio amigable

**Resultado:** Juan tuvo una experiencia impecable. Nunca tuvo que llamar. El ejecutivo ahorró tiempo. La cooperativa se ve profesional y moderna.

---

### Escenario 2: El socio con mora

**❌ HOY:**
1. El socio tiene 15 días de mora → Nadie se da cuenta hasta que Cobranzas revisa manualmente
2. Llaman al socio tardíamente → El socio se siente presionado y descontento
3. La mora crece → Aumenta el riesgo de incobrabilidad

**✅ CON ARIZAR IA AL 100%:**
1. 3 días antes del vencimiento → WhatsApp amigable: *"Recordatorio: su próximo vencimiento es el 20/03."*
2. 5 días de mora → WhatsApp: *"Le invitamos a regularizar su situación en cualquier sucursal."*
3. 15 días → Tarea automática al ejecutivo para contactar personalmente
4. 30 días → Escalamiento a supervisión

**Resultado:** El socio fue avisado a tiempo. La mora se reduce porque el socio simplemente se olvidó y el recordatorio lo resolvió.

---

### Escenario 3: Fuera de horario laboral

**❌ HOY:**
- Son las 9 PM. Un socio escribe por WhatsApp: *"¿Qué necesito para un préstamo vehicular?"*
- Nadie responde hasta las 7 AM del día siguiente → El socio se frustra

**✅ CON ARIZAR IA AL 100%:**
- Son las 9 PM. El socio escribe: *"¿Qué necesito para un préstamo vehicular?"*
- El bot responde en 5 segundos: *"Para un préstamo vehicular necesita: cédula vigente, comprobante de ingresos, factura o cotización del vehículo. ¿Desea iniciar su solicitud?"*
- El socio inicia la solicitud a las 9 PM → A las 7 AM el ejecutivo ya la tiene con todos los datos

**Resultado:** La cooperativa atiende 24/7 sin contratar personal nocturno.

---

## 7. Impacto Financiero Estimado

### Reducción de Mora
| Métrica | Sin recordatorios | Con recordatorios ARIZAR IA |
|---------|------------------|-----------------------------|
| Socios que pagan a tiempo | ~80% | ~95% (estimado) |
| Mora promedio (días) | 15-20 días | 3-5 días |
| Impacto en cartera | Riesgo alto | Riesgo controlado |

> 📊 **Dato de la industria:** Las cooperativas que implementan recordatorios automáticos de pago reducen la mora entre un **30% y 40%**. Si la cooperativa tiene 5.000 créditos vigentes y reduce la mora en un 30%, el impacto en la cartera es significativo.

### Ahorro de Tiempo por Ejecutivo
| Tarea | Tiempo HOY (manual) | Tiempo con ARIZAR IA al 100% |
|-------|--------------------|-----------------------------|
| Buscar datos del socio en GDO | 10-15 min | 0 min (ARIZAR IA lo muestra) |
| Informar al socio sobre estado | 5-10 min por llamada | 0 min (WhatsApp automático) |
| Pedir documentos faltantes | 10 min por socio | 0 min (WhatsApp automático) |
| Recordar pagos vencidos | 5 min por llamada | 0 min (WhatsApp automático) |
| **Total por solicitud** | **30-40 min** | **5 min (solo revisión y decisión)** |

> 📊 Con 18 ejecutivos procesando un promedio de 10 solicitudes diarias, se ahorran aproximadamente **5 a 6 horas diarias de trabajo por ejecutivo** en tareas repetitivas que ARIZAR IA hace automáticamente.

### Atención 24/7
| Métrica | Sin bot | Con bot ARIZAR IA |
|---------|---------|-------------------|
| Horario de atención | Lunes a viernes, 07:00 a 15:00 | 24 horas, 7 días |
| Consultas fuera de horario | Perdidas | Atendidas por bot |
| Socios que desisten por no obtener respuesta | ~15% | ~2% |

---

## 8. ¿Qué Están Haciendo Otras Cooperativas?

Las cooperativas más competitivas de Paraguay y la región ya están automatizando su atención al socio:

- 📱 **Recordatorios automáticos de pago** por WhatsApp → Reducción de mora
- 🤖 **Bots que responden 24/7** → Atención sin horario
- 📊 **Pipelines visuales** → Trazabilidad completa de cada solicitud
- ⚡ **Notificaciones en tiempo real** → El socio sabe qué pasa con su trámite

**La cooperativa que automatiza primero, retiene más socios.** El socio moderno espera respuestas inmediatas. Si no las obtiene en su cooperativa, las busca en otra.

---

## 9. Riesgo de NO Actuar

| Problema actual | Consecuencia si no se soluciona |
|----------------|--------------------------------|
| El socio no sabe el estado de su solicitud | Llama repetidamente → Sobrecarga al ejecutivo → Frustración |
| No hay recordatorios de pago | Mora evitable → Deterioro de cartera → Pérdida financiera |
| Atención solo en horario laboral | Socios migran a instituciones con atención digital 24/7 |
| Ejecutivos buscan datos manualmente | Tiempo perdido → Menos solicitudes procesadas → Crecimiento lento |
| Sin trazabilidad completa | No se puede medir la calidad de atención → No se puede mejorar |

**El costo de NO integrar los datos es mayor que el costo de desarrollar los endpoints.** Cada día sin la integración completa es un día donde:
- Se pierden oportunidades de prevenir mora
- Los ejecutivos pierden horas en tareas que ARIZAR IA puede hacer en segundos
- Los socios no reciben la atención que esperan

---

## 10. Impacto Esperado (Resumen)

| Métrica | Hoy (20% de ARIZAR IA) | Con API completa (100%) |
|---------|------------------------|------------------------|
| Automatización | Solo ingreso de solicitud | Ciclo completo: solicitud → desembolso → cobro |
| Comunicación al socio | 1 mensaje al ingreso | Mensajes en cada etapa + recordatorios |
| Tiempo de respuesta | Depende del ejecutivo | Instantáneo (segundos) |
| Atención fuera de horario | No existe | Bot IA 24/7 — responde sobre TODOS los servicios |
| Seguimiento post-desembolso | Manual | Automático con recordatorios |
| Prevención de mora | No existe | Recordatorios 3 días antes del vencimiento |
| Info del ejecutivo | Solo nombre y teléfono | Categoría, antigüedad, servicios activos, estado de pago |
| Trazabilidad | Parcial | Completa con pipeline visual de 7 etapas |
| Satisfacción del socio | Variable | Alta — el socio siempre sabe qué está pasando |

---

## 11. Especificaciones Técnicas

```
Protocolo:     HTTPS (ya cumple con secure.lambare.coop.py)
Formato:       JSON con encoding UTF-8
Fechas:        ISO 8601 (ejemplo: 2026-02-19T10:30:00)
Autenticación: API Key en header o Bearer Token
Rate limit:    Mínimo 60 requests/minuto
Base URL:      https://secure.lambare.coop.py/arizar/apigdo/
```

### Endpoints solicitados:
```
Existente:  POST /arizar/apigdo/request           → Solicitudes nuevas (ya funciona ✅)
Nuevo:      POST /arizar/apigdo/estados            → Cambios de estado de solicitudes
Nuevo:      GET  /arizar/apigdo/socio/{nroDoc}     → Datos operativos del socio
Nuevo:      GET  /arizar/apigdo/documentos/{codigo} → Documentos de una solicitud
Nuevo:      GET  /arizar/apigdo/estado-pagos/{nroDoc} → Estado de pagos (sin montos)
Nuevo:      GET  /arizar/apigdo/servicios          → Catálogo de servicios
Nuevo:      GET  /arizar/apigdo/sucursales         → Sucursales y horarios
Opcional:   POST https://[servidor]/webhook/estado  → Webhook tiempo real
```

---

## 12. Plan de Implementación por Fases

### Fase 1 — Inmediata (1-2 semanas)
- Endpoint de **estados** de solicitudes
- ARIZAR IA mueve el pipeline automáticamente y notifica al socio en cada cambio
- **Resultado inmediato:** Socio informado + Pipeline visual funcionando al 100%

### Fase 2 — Corto plazo (2-4 semanas)
- Endpoint de **datos del socio** (operativos, sin montos)
- Endpoint de **documentos pendientes**
- **Resultado:** Ejecutivo con info completa + Socio sabe qué docs le faltan

### Fase 3 — Mediano plazo (1-2 meses)
- Endpoint de **estado de pagos** (sin montos)
- **Resultado:** Recordatorios automáticos → Reducción de mora

### Fase 4 — Completa (2-3 meses)
- Catálogo de **servicios** + **sucursales**
- Activar **bot inteligente 24/7**
- **Resultado:** Atención 24/7 sobre los 27+ servicios de la cooperativa

---

## 13. Próximos Pasos

1. ✅ **ARIZAR IA ya está operativo** — Procesando solicitudes cada 2 minutos con 18 ejecutivos
2. 📋 **Reunión técnica** entre AVANZATEC y el equipo de Sistemas de la cooperativa
3. 🎯 **Definir Fase 1** — El endpoint de estados es el de mayor impacto con menor esfuerzo
4. 🔧 **Desarrollo** — El equipo de la cooperativa desarrolla los endpoints
5. 🧪 **Pruebas** — AVANZATEC integra y prueba con datos reales
6. 🚀 **Activación** — Por fases, con medición de resultados en cada una

**La infraestructura de ARIZAR IA ya está lista.** Solo esperamos los datos para desbloquear el 80% de capacidad restante.

---

**AVANZATEC LLC**  
Ing. Abel Cabral R.  
*Propuesta técnica — 19 de febrero de 2026*
