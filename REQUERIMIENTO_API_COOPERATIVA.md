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

**Resultado:** ARIZAR IA solo puede automatizar el **ingreso** de la solicitud. El resto del ciclo depende 100% de la gestión manual del ejecutivo. Esto significa que estamos usando menos del **20%** del potencial de ARIZAR IA.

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

## 5. Resumen: ¿Qué Necesitamos de la API de GDO?

### 🔴 PRIORIDAD ALTA

| # | Endpoint / Dato | Qué activa en ARIZAR IA |
|---|----------------|------------------------|
| 1 | **Estado de cada solicitud** | Pipeline automático completo + WhatsApp en cada cambio |
| 2 | **Monto solicitado y aprobado** | Valor en oportunidades + facturación |
| 3 | **Datos del socio** (es socio, categoría, antigüedad) | Priorización + clasificación + atención preferencial |
| 4 | **Documentos pendientes** | WhatsApp pidiendo docs + seguimiento automático |

### 🟡 PRIORIDAD MEDIA

| # | Endpoint / Dato | Qué activa en ARIZAR IA |
|---|----------------|------------------------|
| 5 | **Estado de pagos y mora** | Recordatorios de pago + gestión de cobranza automática |
| 6 | **Catálogo de productos** | Bot inteligente que responde 24/7 sobre productos |
| 7 | **Datos de crédito aprobado** (plazo, tasa, cuota) | Contratos digitales + cronograma de pagos |

### 🟢 DESEABLE

| # | Endpoint / Dato | Qué activa en ARIZAR IA |
|---|----------------|------------------------|
| 8 | **Sucursales y horarios** | Bot informa ubicaciones y horarios |
| 9 | **Webhook de cambios** | Procesamiento instantáneo (tiempo real) |
| 10 | **FAQ institucional** | Bot responde preguntas frecuentes 24/7 |

---

## 6. Impacto Esperado

| Métrica | Hoy (solo ingreso) | Con API completa |
|---------|-------------------|-----------------|
| Automatización de ARIZAR IA | ~20% | 100% |
| Comunicación automática al socio | Solo al ingreso | En cada etapa del ciclo |
| Tiempo de notificación al socio | Depende del ejecutivo | Instantáneo |
| Seguimiento post-desembolso | Manual | Automático |
| Información del ejecutivo | Datos básicos | Historial completo del socio |
| Firma de contratos | Presencial | Digital |
| Prevención de mora | No existe | Recordatorios automáticos |
| Atención fuera de horario | No existe | Bot IA 24/7 |
| Trazabilidad | Parcial (solo ingreso) | Completa (solicitud → desembolso → cobro) |

---

## 7. Especificaciones Técnicas

```
Protocolo:     HTTPS (ya cumple con secure.lambare.coop.py)
Formato:       JSON con encoding UTF-8
Fechas:        ISO 8601 (ejemplo: 2026-02-19T10:30:00)
Montos:        Números enteros en guaraníes (sin separadores de miles)
Autenticación: API Key en header o Bearer Token
Rate limit:    Mínimo 60 requests/minuto
Base URL:      https://secure.lambare.coop.py/arizar/apigdo/
```

---

## 8. Próximos Pasos

1. **Reunión técnica** entre AVANZATEC y el equipo de Sistemas de la cooperativa
2. **Definir prioridades** (recomendamos empezar por Estado + Datos del Socio)
3. **Desarrollo de endpoints** por parte del equipo de la cooperativa
4. **Pruebas en ambiente de desarrollo** con ARIZAR IA
5. **Capacitación** a los ejecutivos sobre las nuevas automatizaciones
6. **Activación en producción** por fases

---

**AVANZATEC LLC**  
Ing. Abel Cabral R.  
*Propuesta técnica — 19 de febrero de 2026*
