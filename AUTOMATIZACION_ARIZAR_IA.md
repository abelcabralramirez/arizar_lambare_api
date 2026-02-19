# 🧠 ARIZAR IA — Automatización Completa
## Cooperativa Multiactiva Lambaré Ltda.
**Última actualización:** 19 de febrero de 2026  
**Autor:** Ing. Abel Cabral R. · AVANZATEC LLC

---

## 📋 Resumen

Sistema de automatización que conecta la API de la cooperativa con ARIZAR IA (GoHighLevel API V2).
Cada solicitud que ingresa por la API se procesa automáticamente en **14 pasos** sin intervención manual.

---

## 🔄 Flujo Completo (14 Pasos)

### Al solicitante (UN SOLO MENSAJE):
| Paso | Acción | Detalle |
|------|--------|---------|
| 5 | 📱 WhatsApp | Template `confirmacion_solicitud_cooperativa` (UTILITY) — confirma recepción con # de referencia |
| 10 | 📧 Email | Email HTML corporativo con código de referencia (solo si tiene email) |

### Todo interno en ARIZAR IA:
| Paso | Acción | Detalle |
|------|--------|---------|
| 1 | 🔄 Asignación ejecutivo | Round-robin entre 18 ejecutivos de 7 sucursales |
| 2 | 👤 Contacto | Crear o actualizar con todos los campos personalizados |
| 3 | 📊 Campos personalizados | Cédula, código solicitud, tipo servicio, detalle, fecha |
| 4 | 💰 Oportunidad | Crear en pipeline (si configurado) |
| 6 | 🏷️ Tags básicos | `Cooperativa Lambaré` + tipo de servicio + `sla_contacto_inicial` |
| 7 | 📝 Nota auditoría | Registro completo de la solicitud con timestamp |
| 8 | 📋 Tarea 24h | "Revisar Solicitud" con detalle completo de lo que pidió el socio |
| 9 | 🔔 Notificación interna | Mensaje interno con todos los datos para el ejecutivo |
| 11 | 🏷️ Clasificación | Tags de prioridad (`alta/media/normal`) + tipo socio + sucursal |
| 12 | 💬 Conversación no leída | Marca como no leída para que aparezca en bandeja del ejecutivo |
| 13 | ⚡ Workflow trigger | Tag `workflow_nueva_solicitud` como trigger para workflows de GHL |
| 14 | 📊 SLA registrado | Timestamp de ingreso para monitoreo automático |

---

## 📊 Sistema de SLA (Monitoreo Automático)

Se ejecuta **cada 2 minutos** (en cada ciclo de polling).

| Estado | Tiempo | Acciones automáticas |
|--------|--------|---------------------|
| 🟢 `en_revision` | 0 - 12h | Ejecutivo tiene tiempo para revisar |
| 🟡 `alerta_12h` | 12h | Tag `sla_alerta_12h` + tarea seguimiento + notificación |
| 🔴 `vencido_24h` | 24h | Tag `sla_vencido_24h` + tarea URGENTE (2h) + notificación + nota de escalamiento |

### Tags de SLA:
- `sla_contacto_inicial` — Solicitud recibida
- `sla_alerta_12h` — 12h sin atender
- `sla_vencido_24h` — 24h sin atender (escalamiento)

---

## 👥 Ejecutivos Configurados (Round-Robin)

### Casa Central (5):
| # | Nombre | Email |
|---|--------|-------|
| 1 | Silvia Fonseca | foncecasilvia010@gmail.com |
| 2 | Ariel Centurion | ariel140213@gmail.com |
| 3 | Yessica Bernal | yessicabernal89@gmail.com |
| 4 | Liz Cañete | lizcanhete8@gmail.com |
| 5 | Martin Molinas | martin.elias.mc@gmail.com |

### Sucursal 1 (3):
| # | Nombre | Email |
|---|--------|-------|
| 6 | Fatima Veron | monsetalavera206@gmail.com |
| 7 | Alejandra Encina | aencinaescauriza@gmail.com |
| 8 | Eugenia Ayala | ag48au@gmail.com |

### Sucursal 2 (2):
| # | Nombre | Email |
|---|--------|-------|
| 9 | Yeni Britez | yenibritez1998@gmail.com |
| 10 | Digna Jacquet | ejacquet15@gmail.com |

### Sucursal 3 (3):
| # | Nombre | Email |
|---|--------|-------|
| 11 | Derlis Ortega | derlisfedericoortegaflecha@gmail.com |
| 12 | Hugo Albrecht | albrechthugo85@gmail.com |
| 13 | Laura Gonzalez | launoemi1988@gmail.com |

### Sucursal 4 (1):
| # | Nombre | Email |
|---|--------|-------|
| 14 | Deisy Soto | sotodeisysoto24@gmail.com |

### Sucursal 6 (3):
| # | Nombre | Email |
|---|--------|-------|
| 15 | Digna Vera | reseda.89@gmail.com |
| 16 | Jessica Baez | baezjessica119@gmail.com |
| 17 | Pastor Franco | tosparfranco@gmail.com |

### Sucursal 7 (1):
| # | Nombre | Email |
|---|--------|-------|
| 18 | Celeste Del Puerto | mariceldelpuerto1994@gmail.com |

**Configuración:** Variable de entorno `EJECUTIVOS_EMAILS` en `docker-compose.yml`

---

## 🔐 Ámbitos (Scopes) Habilitados

Se habilitaron **TODOS los 113 ámbitos** disponibles en la integración privada de ARIZAR IA.

### Los que usamos activamente:
| Ámbito | Uso |
|--------|-----|
| `contacts.readonly / write` | Crear/actualizar contactos, tags, notas, tareas |
| `conversations.readonly / write` | WhatsApp, email, notificaciones internas |
| `conversations/message.readonly / write` | Mensajes de WhatsApp y email |
| `conversations/livechat.write` | Marcar conversaciones como no leídas |
| `opportunities.readonly / write` | Crear oportunidades en pipeline |
| `users.readonly` | Leer lista de ejecutivos |
| `locations.readonly` | Verificar conexión |
| `locations/customFields.readonly / write` | Campos personalizados |
| `locations/tags.readonly / write` | Gestión de tags |
| `locations/tasks.readonly / write` | Gestión de tareas |
| `workflows.readonly` | Disparar workflows via tags |

### Disponibles para futuras automatizaciones:
| Ámbito | Potencial |
|--------|-----------|
| `calendars.write / events.write` | Agendar citas automáticas |
| `conversation-ai.write` | Bot IA como primer respondedor |
| `documents_contracts/sendLink.write` | Enviar contratos para firma digital |
| `invoices.write` | Generar facturas automáticas |
| `recurring-tasks.write` | Tareas recurrentes de seguimiento |
| `objects/schema.write / record.write` | Objetos personalizados para reportes |

---

## ⚙️ Variables de Entorno

```yaml
# docker-compose.yml
WHATSAPP_ENABLED=true                    # WhatsApp ACTIVADO
EJECUTIVOS_EMAILS=email1,email2,...      # Lista de ejecutivos autorizados
POLL_INTERVAL_MIN=2                      # Consulta cada 2 minutos
GHL_API_KEY=xxx                          # Token API ARIZAR IA
GHL_LOCATION_ID=ACXzHLCJmYwFlpNIm1js    # Sub-cuenta cooperativa
```

---

## 📱 Template WhatsApp

**Nombre:** `confirmacion_solicitud_cooperativa`  
**Categoría:** UTILITY  
**Idioma:** Español (es)  
**Variables:** `{{1}}` = Nombre, `{{2}}` = Código solicitud

**Mensaje:**
```
Hola {{1}}, buenas tardes.

Le escribimos de la Cooperativa Multiactiva Lambaré Ltda.

Hemos recibido su solicitud. Su número de referencia es #{{2}}.

Nuestro equipo está evaluando su caso y un asesor se comunicará con usted 
a la brevedad para indicarle los pasos a seguir.

Si tiene alguna consulta, puede respondernos por este medio.

Cooperativa Multiactiva Lambaré Ltda.
```

---

## 🔜 Pendientes / Próximos Pasos

### Inmediatos:
1. **Configurar Pipeline en ARIZAR IA** — Crear pipeline "Solicitudes" con etapas: Nueva → En Revisión → Documentación → Aprobada → Rechazada → Cerrada
2. **Crear Workflow "Nueva Solicitud"** — En ARIZAR IA, crear workflow que se dispare con el tag `workflow_nueva_solicitud` para automatizar secuencias adicionales
3. **Conversation AI** — Configurar bot de IA para responder preguntas básicas del solicitante mientras espera

### Posibles mejoras:
4. **Agendar cita en calendario** — Auto-agendar bloque de 30min en calendario del ejecutivo
5. **Firma digital de contratos** — Enviar contrato automáticamente si la solicitud es aprobada
6. **Tareas recurrentes** — Seguimiento cada 48h hasta resolución
7. **Custom Objects** — Crear objeto "Solicitud" en ARIZAR IA para reportes estructurados
8. **Asignación por sucursal** — Asignar solicitudes al ejecutivo de la sucursal más cercana (si la API envía datos de ubicación)

---

## 📝 Historial de Cambios

### 19/02/2026 — Sesión de automatización completa
- ✅ Implementado round-robin con 18 ejecutivos de 7 sucursales
- ✅ Activado WhatsApp con template UTILITY
- ✅ Agregado envío de email corporativo HTML
- ✅ Sistema de tareas con detalle completo de solicitud
- ✅ Notificaciones internas al ejecutivo
- ✅ Sistema de SLA (alerta 12h amarilla, 24h roja)
- ✅ Clasificación por prioridad (alta/media/normal)
- ✅ Marcado de conversación como no leída
- ✅ Workflow trigger via tags
- ✅ Habilitados los 113 ámbitos de la API V2
- ✅ Filtro de ejecutivos por email (EJECUTIVOS_EMAILS)
