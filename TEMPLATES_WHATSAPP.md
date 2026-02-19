# 📱 WhatsApp Template — Cooperativa Lambaré · Meta Approved

> **Template activo:** `confirmacion_solicitud_cooperativa` — Categoría UTILITY — Idioma **es**
> Variables: `{{1}}` = Nombre del solicitante, `{{2}}` = Código de referencia de la solicitud (viene de la API de la cooperativa)

---

## ✅ TEMPLATE ÚNICO ESTANDARIZADO (ACTIVO)

**Nombre:** `confirmacion_solicitud_cooperativa`
**Categoría:** UTILITY
**Idioma:** Español (es)
**Estado:** ✅ Aprobado y activo en Meta
**Encabezado:** Ninguno
**Cuerpo:**

```
Hola {{1}}, buenas tardes.

Le escribimos de la Cooperativa Multiactiva Lambaré Ltda.

Hemos recibido su solicitud. Su número de referencia es #{{2}}.

Nuestro equipo está evaluando su caso y un asesor se comunicará con usted a la brevedad para indicarle los pasos a seguir.

Si tiene alguna consulta, puede respondernos por este medio.

Cooperativa Multiactiva Lambaré Ltda.
```

**Botones:** Ninguno
**Pie:** Cooperativa Multiactiva Lambaré Ltda.

---

## 📌 ¿POR QUÉ UN SOLO TEMPLATE?

Este template único y estandarizado cubre **todos los escenarios** sin asumir nada sobre el solicitante:

| Escenario | ¿Funciona? | Motivo |
|---|---|---|
| Socio activo | ✅ | No promete nada, solo confirma recepción |
| No socio (persona nueva) | ✅ | No dice "socio" ni asume membresía |
| Persona en Informconf | ✅ | No promete aprobación ni pide documentos |
| Cualquier tipo de servicio | ✅ | Es genérico, aplica a préstamos, tarjetas, ahorros, etc. |

### Flujo operativo:
1. **Automático:** El sistema recibe la solicitud → crea/actualiza contacto en ARIZAR IA → envía este template
2. **Manual (asesor):** El asesor revisa internamente (verifica si es socio, Informconf, etc.) → se comunica con los pasos específicos según el caso

---

## 📋 DATOS QUE LLEGAN A ARIZAR IA POR SOLICITUD

Cuando el sistema procesa una solicitud, se guardan los siguientes datos en ARIZAR IA:

| Dato | Campo en ARIZAR IA | Origen |
|---|---|---|
| Nombre | `firstName` | API Cooperativa → `sol.Nombre` |
| Apellido | `lastName` | API Cooperativa → `sol.Apellido` |
| Teléfono | `phone` | API Cooperativa → `sol.Telefono` (formateado +595) |
| Email | `email` | API Cooperativa → `sol.Email` |
| Cédula (CI) | Custom Field: `cedula` | API Cooperativa → `sol.NroDoc` |
| Código solicitud | Custom Field: `codigo_solicitud` | API Cooperativa → `sol.Codigo` |
| Tipo de servicio | Custom Field: `tipo_servicio` | API Cooperativa → `sol.TipoServicio` |
| Detalle | Custom Field: `detalle_solicitud` | API Cooperativa → `sol.Comentarios` |
| Fecha solicitud | Custom Field: `fecha_solicitud` | API Cooperativa → `sol.FechaSolicitud` |
| Tags | Contact Tags | `Cooperativa Lambaré`, tipo de servicio |
| Nota de auditoría | Contact Notes | Registro automático de la solicitud |

---

## ⚙️ CONFIGURACIÓN EN META BUSINESS MANAGER

### Datos del template:
- **Category:** Utility
- **Name:** `confirmacion_solicitud_cooperativa`
- **Language:** Spanish (es)
- **Sample content para variables:**
  - `{{1}}` → `Juan`
  - `{{2}}` → `58545`

### Estado actual:
- ✅ Template aprobado y activo
- ⚠️ Envío automático DESACTIVADO (variable `WHATSAPP_ENABLED=false`)
- Activar cuando se confirme que todo está listo

---

*Actualizado: 19 de Febrero 2026*
*ARIZAR IA · AVANZATEC LLC*
