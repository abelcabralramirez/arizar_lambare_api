
                                                        Asunción, 20 de febrero de 2026


NOTA TÉCNICA N° 001/2026
ASUNTO: Informe de Implementación del Sistema ARIZAR IA — Estado Actual, Logros y Requerimientos Pendientes


Señor
Lic. Eduardo Valenzuela
Gerente General
Cooperativa Multiactiva Lambaré Ltda.
Presente.-

CC: Lic. Nestor Torrasca — Presidente del Consejo de Administración
CC: Lic. Nicolas Noguera — Miembro del Consejo de Administración
CC: Lic. Aldo Rojas — Miembro del Consejo de Administración

De nuestra mayor consideración:

Por medio de la presente, nos es grato informarle que se ha conectado con éxito el sistema de GDO de la cooperativa con el sistema ARIZAR IA. A continuación le informamos sobre los avances logrados, las funcionalidades que se encuentran operativas y los requerimientos pendientes para llevar el sistema al 100% de su capacidad.

────────────────────────────────────────────────────────────────────

1. ¿QUÉ ES ARIZAR IA?

ARIZAR IA es un motor de inteligencia artificial desarrollado a medida para la Cooperativa Lambaré que funciona las 24 horas del día, los 7 días de la semana, sin necesidad de intervención humana. Su función principal es automatizar completamente el ciclo de vida de las solicitudes de servicios financieros que ingresan a la institución, desde el momento en que un socio presenta una solicitud hasta que el ejecutivo asignado establece contacto con el solicitante.


────────────────────────────────────────────────────────────────────

2. FUNCIONALIDADES OPERATIVAS (IMPLEMENTADAS Y EN PRODUCCIÓN)

A continuación se detallan las capacidades que ARIZAR IA tiene operativas en este momento:

2.1. Captura Automática de Solicitudes en Tiempo Real

El sistema consulta la base de datos de la cooperativa cada 15 segundos, detectando nuevas solicitudes al instante. Cada solicitud es procesada automáticamente en 14 pasos sin intervención manual, en menos de 30 segundos desde su ingreso.

2.2. Gestión Completa de Expedientes Digitales

Para cada solicitud, el sistema crea un expediente digital completo en ARIZAR IA con todos los datos del solicitante: nombre, apellido, cédula de identidad, teléfono, correo electrónico, tipo de servicio solicitado, código de referencia y detalles específicos de la solicitud.

2.3. Asignación Inteligente de Ejecutivos (Round-Robin)

El sistema distribuye automáticamente las solicitudes entre los 18 ejecutivos de cuentas de las 7 sucursales de forma equitativa. La distribución se realiza por round-robin, garantizando que ningún ejecutivo se sobrecargue mientras otros permanecen sin asignaciones.

Sucursales y ejecutivos configurados:
  • Casa Central: 5 ejecutivos
  • Sucursal 1: 3 ejecutivos
  • Sucursal 2: 2 ejecutivos
  • Sucursal 3: 3 ejecutivos
  • Sucursal 4: 1 ejecutivo
  • Sucursal 6: 3 ejecutivos
  • Sucursal 7: 1 ejecutivo

2.4. Pipeline de Gestión de Solicitudes (7 Etapas)

Cada solicitud se convierte en una oportunidad que avanza automáticamente por el pipeline:

  1. Nueva Solicitud — Recién ingresada al sistema
  2. Contacto Inicial — El ejecutivo estableció primer contacto
  3. Documentación Pendiente — Se solicitó documentación al socio
  4. En Análisis — Solicitud en evaluación
  5. Aprobado — Solicitud aprobada
  6. Desembolsado — Fondos entregados
  7. Rechazado — Solicitud no aprobada

2.5. Notificaciones Automáticas al Ejecutivo (3 canales)

Cada vez que una solicitud nueva es asignada, el ejecutivo recibe la notificación de forma inmediata por tres canales simultáneos:

  a) Notificación push dentro de la plataforma ARIZAR IA (campana de alerta)
  b) Correo electrónico con todos los detalles de la solicitud
  c) Nota de auditoría registrada permanentemente en el expediente del socio

2.6. Comunicación Automática con el Solicitante

  • WhatsApp: El socio recibe automáticamente un mensaje de WhatsApp confirmando que su solicitud fue recibida, con su número de seguimiento y tipo de servicio solicitado. Se utiliza un template aprobado por Meta.
  • Correo electrónico: Confirmación formal con diseño corporativo de la Cooperativa Lambaré.

2.7. Gestión Multicanal de Atención al Socio

ARIZAR IA centraliza y gestiona las comunicaciones que llegan por todos los canales digitales de la cooperativa:

  • WhatsApp / Teléfono
  • Facebook Messenger
  • Instagram DM (mensajes directos)
  • Correo electrónico
  • SMS

La inteligencia artificial responde consultas de los socios de forma autónoma a través de estos canales, reduciendo significativamente la carga del equipo humano de atención al socio.

2.8. Monitoreo Automático de Tiempos de Respuesta (SLA)

El sistema monitorea de forma continua si los ejecutivos están contactando a los solicitantes dentro de los plazos establecidos:

  • Hasta 3 horas: Estado normal
  • A las 3 horas sin contacto: Alerta amarilla (advertencia)
  • A las 6 horas sin contacto: Alerta roja (urgente)
  • A las 12 horas sin contacto: Escalamiento automático con notificación por email al ejecutivo

Antes de generar una alerta, el sistema consulta las conversaciones reales para verificar si el ejecutivo ya estableció contacto, evitando falsos positivos.

2.9. Clasificación y Priorización Automática

Cada solicitud recibe una prioridad automática según el tipo de servicio. Los tipos que actualmente maneja la API de GDO son:

  • Prioridad Alta: Prestamos
  • Prioridad Media: TarjetaCredito, AumentoLineaTarjeta, AdicionalTarjetaCredito, Ahorro, AhorroPlazoFijo, AhorroProgramado, AhorroCirculo
  • Prioridad Normal: Seguros, TarjetaDebito, NuevoSocio, OtroProducto

2.10. Detección de Cambios de Estado (Preparado — Pendiente de API)

El sistema tiene desarrollada la capacidad de detectar automáticamente cuando una solicitud cambia de estado (aprobada, rechazada, documentación pendiente, desembolsada) y actualizar el expediente en ARIZAR IA en tiempo real. Sin embargo, esta funcionalidad **no se encuentra operativa** debido a que la API actual proporcionada por GDO no incluye los campos de estado de las solicitudes. Una vez que la cooperativa nos provea la API completa con los campos de estado, esta funcionalidad se activará de forma inmediata sin necesidad de desarrollo adicional.

2.11. Reporte Diario de Gestión Automatizado

A partir de la fecha, el sistema genera y envía automáticamente un reporte ejecutivo por correo electrónico a los Gerentes de la cooperativa todos los días a las 22:00 horas.

El reporte incluye:

  a) Análisis narrativo generado por IA que explica lo ocurrido durante la jornada
  b) Indicadores principales: solicitudes del día, SLA vencidos, acumulado total
  c) Distribución por tipo de servicio con porcentajes
  d) Rendimiento individual de cada ejecutivo: asignadas, contactados, pendientes, eficiencia
  e) Detalle de SLA vencidos con nombre del ejecutivo, horas de demora y nivel de alerta
  f) Atención al socio por canal: WhatsApp, Facebook, Instagram, Email, SMS
  g) Desglose de consultas atendidas por la IA vs. equipo humano
  h) Glosario explicativo de indicadores

Cada Gerente recibe el correo con saludo personalizado que incluye su título profesional.


────────────────────────────────────────────────────────────────────

3. LO QUE SE LOGRA CON ESTA IMPLEMENTACIÓN

  • Tiempo de procesamiento: De horas o días a menos de 30 segundos.
  • Transparencia: Los directivos reciben métricas reales y verificables cada noche.
  • Responsabilidad: Cada ejecutivo tiene indicadores claros de rendimiento y eficiencia.
  • Experiencia del socio: El solicitante recibe confirmación inmediata por WhatsApp y email.
  • Prevención: El monitoreo de SLA detecta demoras antes de que se conviertan en quejas.
  • Reducción de carga operativa: La IA atiende consultas de forma autónoma en todos los canales.
  • Trazabilidad completa: Cada acción queda registrada con timestamp y auditoría permanente.
  • Disponibilidad 24/7: El sistema opera sin interrupciones, incluyendo fines de semana y feriados.


────────────────────────────────────────────────────────────────────

4. LO QUE EL DEPARTAMENTO DE INFORMÁTICA DEBE PREPARAR (API DE GDO)

Para que ARIZAR IA alcance el 100% de su capacidad, necesitamos que el Departamento de Informática amplíe la API de GDO con los siguientes endpoints o campos adicionales. Actualmente la API solo informa solicitudes nuevas; no informa qué sucede después. Esto significa que estamos utilizando aproximadamente el 20% del potencial de ARIZAR IA.

  a) Endpoint de Estados de Solicitudes (Automatización Total del Pipeline)
     Este es el endpoint más importante. Necesitamos que la API informe en tiempo real el estado de cada solicitud a lo largo de todo su ciclo de vida. Con esta información, ARIZAR IA mueve el pipeline de forma 100% automática — el ejecutivo NO necesita mover nada manualmente — y notifica al socio en cada etapa:

     • PENDIENTE → Ya lo hacemos. La solicitud ingresa y se asigna automáticamente.
     • EN REVISIÓN → ARIZAR IA mueve el pipeline a "Contacto Inicial" automáticamente.
     • DOCUMENTACIÓN PENDIENTE → Mueve el pipeline + envía WhatsApp y email al socio con la lista exacta de documentos faltantes + crea tarea para el ejecutivo.
     • EN ANÁLISIS → Mueve el pipeline + envía WhatsApp al socio: "Su solicitud se encuentra en proceso de evaluación. Le informaremos apenas tengamos una resolución."
     • APROBADO → Mueve el pipeline + envía WhatsApp al socio: "¡Felicitaciones! Su crédito por Gs. X fue aprobado. Un asesor coordinará el desembolso." + Crea tarea "Coordinar desembolso" + email formal de aprobación.
     • DESEMBOLSADO → Mueve el pipeline a etapa final + envía WhatsApp: "Su crédito fue acreditado exitosamente. Su primera cuota vence el [fecha]. Gracias por confiar en la Cooperativa Lambaré." + Cierra el ciclo completo.
     • RECHAZADO → Mueve el pipeline + envía WhatsApp con el motivo del rechazo + cierra la oportunidad.
     • CANCELADO → Cierra la oportunidad como cancelada.

     Resultado: El socio está informado en TIEMPO REAL de cada paso de su solicitud, sin que ningún ejecutivo tenga que hacer nada manualmente. El pipeline se actualiza solo. La gerencia ve el estado real de todas las solicitudes en cualquier momento.

     Formato sugerido:
     POST /arizar/apigdo/estados
     Request: { "DataRequest": { "FechaDesde": "20-02-2026", "FechaHasta": "20-02-2026" } }
     Response: [{ "Codigo": "12345", "Estado": "DESEMBOLSADO", "FechaEstado": "2026-02-20T10:30:00", "MontoAprobado": 5000000, "PlazoMeses": 12, "FechaPrimeraCuota": "2026-03-20", "Observaciones": "Acreditado en cuenta del socio" }]

  b) Endpoint de Datos Operativos del Socio
     Para clasificar y priorizar la atención de forma inteligente, necesitamos datos operativos básicos del socio (NO datos financieros sensibles como saldos o montos):

     • Si es socio activo o inactivo
     • Categoría del socio (A / B / C)
     • Antigüedad
     • Sucursal de origen
     • Tipos de servicios que tiene activos (solo el tipo, sin montos)
     • Estado de pago general (al día / en mora)

     Con esta información, ARIZAR IA puede:
     • Priorizar la atención a socios de categoría A (atención preferencial)
     • Alertar al ejecutivo si el socio tiene mora antes de procesar su solicitud
     • Asignar la solicitud al ejecutivo de la sucursal del socio
     • Identificar prospectos (no socios) y activar flujos de captación

     Formato sugerido:
     GET /arizar/apigdo/socio/{nroDocumento}
     Response: { "EsSocio": true, "NroSocio": "L-12345", "Categoria": "A", "Estado": "ACTIVO", "Sucursal": "Casa Central", "EstadoPagoGeneral": "AL_DIA" }

     NOTA: ARIZAR IA NO necesita saldos, montos de ahorro, números de cuenta ni datos financieros confidenciales.

  c) Endpoint de Documentos Pendientes
     Si la API informa qué documentos faltan para cada solicitud, ARIZAR IA automáticamente:

     • Envía WhatsApp al socio con la lista exacta de documentos faltantes
     • Envía recordatorio a las 48 horas si no los presentó
     • Mueve el pipeline a "Documentación Pendiente"
     • Cuando están todos, mueve automáticamente a "En Análisis"

     Formato sugerido:
     GET /arizar/apigdo/documentos/{codigoSolicitud}
     Response: { "Codigo": "12345", "Documentos": [{ "Nombre": "Cédula", "Estado": "PRESENTADO" }, { "Nombre": "Comprobante de ingresos", "Estado": "PENDIENTE" }] }

  d) Información de Productos y Servicios
     Para entrenar al bot de inteligencia artificial (Conversation AI) y que responda correctamente las consultas de los socios, necesitamos la información detallada de los productos financieros: requisitos, tasas vigentes, plazos, documentación necesaria, montos mínimos y máximos, y preguntas frecuentes.

  e) Endpoint de Préstamos y Estado de Pagos (Gestión de Mora)
     Para implementar el sistema de notificación automática de mora, necesitamos que la API informe los datos de los préstamos activos de cada socio y su estado de pagos. Con esta información, ARIZAR IA automáticamente:

     • Detecta en tiempo real cuando un socio se atrasa en el pago de su cuota
     • Envía WhatsApp al socio el mismo día que se genera el atraso, recordándole su obligación
     • Envía email formal con el detalle de la cuota vencida
     • Si continúa en mora a los 3 días, envía segundo recordatorio por WhatsApp
     • Si continúa en mora a los 7 días, envía tercer aviso con tono de urgencia
     • Notifica al ejecutivo asignado para gestión de cobranza personalizada
     • Registra cada notificación enviada para trazabilidad y auditoría
     • Genera métricas de mora en el reporte diario a la gerencia

     Datos necesarios:
     • Número de préstamo
     • Tipo de préstamo (personal, hipotecario, vehicular, etc.)
     • Monto de la cuota
     • Fecha de vencimiento de la cuota
     • Estado del pago (al día, vencido, en mora)
     • Días de atraso
     • Monto adeudado (cuota + interés moratorio si aplica)
     • Historial de pagos recientes

     Formato sugerido:
     GET /arizar/apigdo/prestamos/{nroDocumento}
     Response: { "NroSocio": "L-12345", "Prestamos": [{ "NroPrestamo": "P-5678", "Tipo": "Préstamo Personal", "MontoOriginal": 10000000, "CuotaMensual": 468000, "CuotasRestantes": 8, "ProximoVencimiento": "2026-03-05", "EstadoPago": "VENCIDO", "DiasAtraso": 5, "MontoAdeudado": 475000 }] }

     Esta funcionalidad tiene un impacto directo en la reducción de la cartera morosa de la cooperativa, ya que el socio recibe la notificación de forma inmediata y automática, sin depender de la gestión manual de cobranza.

  f) Endpoint de Calendario de Pagos (Recordatorio Preventivo)
     Si la API informa las próximas cuotas a vencer, ARIZAR IA puede enviar recordatorios ANTES del vencimiento:

     • 3 días antes del vencimiento → WhatsApp: "Estimado socio, le recordamos que su cuota de Gs. X vence el [fecha]. Puede abonar en cualquier sucursal."
     • El día del vencimiento → WhatsApp de último aviso
     • Esto PREVIENE la mora antes de que ocurra

     Formato sugerido:
     GET /arizar/apigdo/cuotas-proximas
     Response: [{ "NroSocio": "L-12345", "Nombre": "Juan Pérez", "Telefono": "0981...", "TipoPrestamo": "Personal", "MontoCuota": 468000, "FechaVencimiento": "2026-03-05" }]

  g) Endpoint de Vencimiento de Certificados de Ahorro
     Si la API informa los certificados de ahorro próximos a vencer, ARIZAR IA puede:

     • Notificar al socio 15 días antes del vencimiento
     • Ofrecer opciones de renovación automática
     • Informar las tasas vigentes para la renovación
     • Asignar al ejecutivo para gestionar la renovación y evitar la fuga de fondos

     Formato sugerido:
     GET /arizar/apigdo/certificados-vencer?dias=30
     Response: [{ "NroSocio": "L-12345", "NroCertificado": "CA-789", "MontoCapital": 15000000, "Tasa": 12.5, "FechaVencimiento": "2026-03-15" }]

  h) Endpoint de Datos Personales del Socio (Cumpleaños y Fechas Especiales)
     Con la fecha de nacimiento del socio, ARIZAR IA puede:

     • Enviar saludo de cumpleaños personalizado por WhatsApp con imagen corporativa
     • Ofrecer promociones especiales por cumpleaños (si la cooperativa lo desea)
     • Enviar saludos en fechas especiales (aniversario de asociación, Día de la Madre/Padre, etc.)

     Esto genera fidelización y mejora la relación con el socio.

     Formato sugerido: Incluir en el endpoint de socio: "FechaNacimiento": "1985-03-15", "FechaIngreso": "2018-06-01"

  i) Endpoint de Aportes de Capital
     Si la API informa el estado de los aportes de capital de cada socio, ARIZAR IA puede:

     • Recordar al socio cuando tiene aportes pendientes
     • Notificar montos mínimos requeridos según su categoría
     • Enviar recordatorio antes de la Asamblea General

     Formato sugerido:
     GET /arizar/apigdo/aportes/{nroDocumento}
     Response: { "AporteMinimo": 500000, "AporteActual": 350000, "Diferencia": 150000, "Estado": "PENDIENTE" }



  k) Información de Campañas y Promociones Vigentes
     Si la cooperativa nos informa las promociones vigentes (tasas preferenciales, campañas de temporada, nuevos productos), ARIZAR IA puede:

     • Enviar campañas segmentadas por WhatsApp a los socios que califiquen
     • El bot de IA puede informar sobre las promociones cuando el socio consulte
     • Medir la efectividad de cada campaña (cuántos socios consultaron, cuántos solicitaron)

Sin estos datos, ARIZAR IA únicamente puede automatizar el ingreso de la solicitud. Con ellos, la cooperativa obtiene trazabilidad completa, gestión de mora automatizada, fidelización del socio, prevención de atrasos y visibilidad total sobre la experiencia del socio.


────────────────────────────────────────────────────────────────────

5. INFRAESTRUCTURA TÉCNICA

El sistema opera dentro de un contenedor Docker en los servidores de la cooperativa, garantizando:

  • Disponibilidad continua con reinicio automático ante fallos
  • Seguridad: los datos no salen de la infraestructura de la cooperativa
  • Escalabilidad modular para agregar funcionalidades sin interrumpir el servicio
  • Persistencia de datos que sobrevive reinicios del sistema

Se habilitaron los 113 ámbitos (scopes) disponibles de la API V2 de ARIZAR IA para garantizar que todas las automatizaciones presentes y futuras cuenten con los permisos necesarios.


────────────────────────────────────────────────────────────────────

Sin otro particular, quedamos a su entera disposición para cualquier consulta o aclaración respecto a los puntos mencionados.

Atentamente,


Ing. Abel Cabral R.
Director de Tecnología
AVANZATEC LLC
abelcabral@gmail.com

