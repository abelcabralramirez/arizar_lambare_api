# 📋 REQUERIMIENTO TÉCNICO — API DE LA COOPERATIVA
## Solicitud de Ampliación de Datos para Automatización Completa

**De:** AVANZATEC LLC — Ing. Abel Cabral R.  
**Para:** Departamento de Sistemas — Cooperativa Multiactiva Lambaré Ltda.  
**Fecha:** 19 de febrero de 2026  
**Ref:** Integración ARIZAR IA — Automatización de Gestión de Solicitudes  
**Prioridad:** Alta

---

## 1. Contexto

Se ha implementado un sistema de automatización que procesa las solicitudes de la cooperativa en tiempo real. Actualmente el sistema:

- ✅ Recibe solicitudes desde la API (`secure.lambare.coop.py/arizar/apigdo/request`)
- ✅ Asigna ejecutivos automáticamente (round-robin, 18 ejecutivos, 7 sucursales)
- ✅ Notifica al solicitante por WhatsApp y email
- ✅ Crea tareas, notas y notificaciones internas automáticamente
- ✅ Monitorea SLA con alertas automáticas (12h y 24h)
- ✅ Gestiona un pipeline visual con 7 etapas: **Nueva Solicitud → Contacto Inicial → Documentación Pendiente → En Análisis → Aprobado → Desembolsado → Rechazado**

**Para activar la automatización completa del ciclo de vida** (desde la solicitud hasta el desembolso), necesitamos que la API proporcione datos adicionales.

---

## 2. Datos que la API Provee Actualmente

| Campo | Ejemplo | Estado |
|-------|---------|--------|
| `Codigo` | `12345` | ✅ OK |
| `Nombre` | `Juan` | ✅ OK |
| `Apellido` | `Pérez` | ✅ OK |
| `NroDoc` | `4.567.890` | ✅ OK |
| `Telefono` | `0981123456` | ✅ OK |
| `Email` | `juan@email.com` | ✅ OK (a veces vacío) |
| `TipoServicio` | `Préstamo Personal` | ✅ OK |
| `FechaSolicitud` | `19/02/2026` | ✅ OK |
| `Comentarios` | `Solicito préstamo de 5.000.000 Gs` | ✅ OK |

---

## 3. Datos Adicionales Requeridos

### 3.1 — Estado de la Solicitud (CRÍTICO ⚠️)

Necesitamos que la API informe el **estado actual** de cada solicitud para mover automáticamente las etapas del pipeline.

| Campo Solicitado | Tipo | Valores Esperados | Uso |
|-----------------|------|-------------------|-----|
| `Estado` | String | `PENDIENTE`, `EN_REVISION`, `DOCUMENTACION`, `EN_ANALISIS`, `APROBADO`, `RECHAZADO`, `DESEMBOLSADO`, `CANCELADO` | Mover la oportunidad automáticamente entre etapas del pipeline |
| `FechaEstado` | DateTime | `2026-02-19T14:30:00` | Registrar cuándo cambió el estado |

**¿Por qué es crítico?** Sin este dato, no podemos detectar cuándo una solicitud fue aprobada o desembolsada. Actualmente solo movemos las etapas por SLA (tiempo), pero no por resolución real.

### 3.2 — Datos Financieros

| Campo Solicitado | Tipo | Ejemplo | Uso |
|-----------------|------|---------|-----|
| `MontoSolicitado` | Decimal | `5000000` | Registrar el monto en la oportunidad del pipeline |
| `MontoAprobado` | Decimal | `4500000` | Actualizar el valor real aprobado |
| `PlazoMeses` | Integer | `12` | Incluir en la información del ejecutivo |
| `TasaInteres` | Decimal | `1.8` | Referencia para el ejecutivo |
| `CuotaMensual` | Decimal | `425000` | Información para el solicitante |
| `Moneda` | String | `PYG` o `USD` | Contexto financiero |

### 3.3 — Identificación del Socio

| Campo Solicitado | Tipo | Ejemplo | Uso |
|-----------------|------|---------|-----|
| `EsSocio` | Boolean/String | `S` o `N` | Clasificar automáticamente y priorizar socios activos |
| `NroSocio` | String | `L-12345` | Vincular con el registro interno de la cooperativa |
| `Sucursal` | String | `Casa Central` | Asignar al ejecutivo de la sucursal correspondiente |
| `CategoríaSocio` | String | `A`, `B`, `C` | Priorización automática |

### 3.4 — Datos del Ejecutivo Asignado (Interno)

| Campo Solicitado | Tipo | Ejemplo | Uso |
|-----------------|------|---------|-----|
| `EjecutivoAsignado` | String | `Juan López` | Sincronizar asignación entre sistemas |
| `EmailEjecutivo` | String | `jlopez@lambare.coop.py` | Identificar ejecutivo en ARIZAR IA |

### 3.5 — Historial y Seguimiento

| Campo Solicitado | Tipo | Ejemplo | Uso |
|-----------------|------|---------|-----|
| `FechaAprobacion` | DateTime | `2026-02-20T10:00:00` | Mover a etapa "Aprobado" automáticamente |
| `FechaDesembolso` | DateTime | `2026-02-21T15:30:00` | Mover a etapa "Desembolsado" y cerrar |
| `FechaRechazo` | DateTime | `2026-02-20T10:00:00` | Mover a etapa "Rechazado" |
| `MotivoRechazo` | String | `Informconf negativo` | Registrar en la nota de auditoría |
| `Observaciones` | String | `Requiere aval` | Información adicional para el ejecutivo |

### 3.6 — Documentos Adjuntos (Opcional pero Deseable)

| Campo Solicitado | Tipo | Ejemplo | Uso |
|-----------------|------|---------|-----|
| `Documentos` | Array de URLs | `["https://...cedula.pdf"]` | Adjuntar documentos al contacto en ARIZAR IA |

---

## 4. Endpoint Sugerido para Estados

Además del endpoint actual de solicitudes, sería ideal contar con un endpoint que devuelva **solicitudes con cambios de estado recientes**:

### Opción A — Modificar endpoint existente
Agregar los campos `Estado` y `FechaEstado` a la respuesta actual de `/arizar/apigdo/request`.

### Opción B — Nuevo endpoint de estados (preferido)
```
POST /arizar/apigdo/estados
{
  "DataRequest": {
    "FechaDesde": "19-02-2026",
    "FechaHasta": "19-02-2026"
  }
}

Respuesta:
[
  {
    "Codigo": "12345",
    "Estado": "APROBADO",
    "FechaEstado": "2026-02-20T10:00:00",
    "MontoAprobado": 4500000,
    "Observaciones": "Aprobado por comité"
  }
]
```

### Opción C — Webhook (ideal para tiempo real)
La cooperativa envía un POST a nuestro servidor cuando cambia el estado:
```
POST https://[nuestro-servidor]/webhook/estado
{
  "Codigo": "12345",
  "Estado": "DESEMBOLSADO",
  "FechaEstado": "2026-02-21T15:30:00",
  "MontoDesembolsado": 5000000
}
```

---

## 5. Prioridad de Implementación

| # | Campo/Funcionalidad | Prioridad | Impacto |
|---|---------------------|-----------|---------|
| 1 | `Estado` + `FechaEstado` | 🔴 ALTA | Sin esto no podemos cerrar el ciclo automáticamente |
| 2 | `MontoSolicitado` | 🔴 ALTA | Necesario para el pipeline financiero |
| 3 | `EsSocio` + `NroSocio` | 🟡 MEDIA | Permite clasificación y priorización automática |
| 4 | `Sucursal` | 🟡 MEDIA | Permite asignación inteligente por sucursal |
| 5 | `MontoAprobado` + `PlazoMeses` | 🟡 MEDIA | Enriquece la información del pipeline |
| 6 | Endpoint de estados o Webhook | 🟢 DESEABLE | Automatización en tiempo real |
| 7 | `Documentos` | 🟢 DESEABLE | Reduce trabajo manual |

---

## 6. Beneficios de la Ampliación

Con estos datos adicionales, el sistema podrá:

1. **Mover automáticamente** las solicitudes por todas las etapas del pipeline (Nueva → Contacto → Documentación → Análisis → Aprobado/Rechazado → Desembolsado)
2. **Notificar al solicitante** automáticamente cuando su solicitud sea aprobada o rechazada
3. **Generar reportes** de tiempos de procesamiento por tipo de solicitud
4. **Asignar por sucursal** al ejecutivo más cercano al solicitante
5. **Priorizar socios activos** sobre no socios
6. **Cerrar el ciclo completo** sin intervención manual

---

## 7. Contacto Técnico

Para consultas técnicas sobre la integración:

**AVANZATEC LLC**  
Ing. Abel Cabral R.  
📧 [email de contacto]  
📱 [teléfono de contacto]

**Servidor de integración:** `cooperativa-lambare-bridge`  
**API consumida:** `https://secure.lambare.coop.py/arizar/apigdo/request`  
**Sistema destino:** ARIZAR IA (GoHighLevel API V2)  
**Pipeline activo:** Gestión de Solicitudes (7 etapas)  
**Polling:** Cada 2 minutos

---

*Documento generado el 19/02/2026 — AVANZATEC LLC*
