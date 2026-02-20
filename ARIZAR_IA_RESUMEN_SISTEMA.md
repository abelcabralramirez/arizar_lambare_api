# ARIZAR IA — Análisis del Sistema de Gestión Inteligente
## Cooperativa Multiactiva Lambaré Ltda.

**Preparado por:** AVANZATEC LLC  
**Fecha:** 20 de Febrero de 2026  
**Versión del sistema:** 4.0  

---

## Introducción

La Cooperativa Multiactiva Lambaré Ltda. cuenta hoy con un sistema de inteligencia artificial propio denominado **ARIZAR IA**, diseñado para automatizar completamente el ciclo de vida de las solicitudes de servicios financieros que ingresan a la institución.

Este documento presenta un análisis de las capacidades actuales del sistema, las actualizaciones implementadas y el valor que aporta a la operación diaria de la cooperativa.

---

## ¿Qué hace ARIZAR IA hoy?

ARIZAR IA es un motor inteligente que trabaja las 24 horas del día, los 7 días de la semana, sin necesidad de intervención humana. Desde el momento en que un socio realiza una solicitud de servicio financiero, el sistema se encarga de todo el proceso de gestión hasta que el ejecutivo asignado establece contacto con el solicitante.

### El proceso completo toma menos de 30 segundos:

1. **Captura automática**: El sistema consulta la base de datos de la cooperativa cada 30 segundos, detectando nuevas solicitudes al instante.

2. **Creación del expediente digital**: Para cada solicitud, ARIZAR IA crea automáticamente un expediente completo en ARIZAR IA con todos los datos del solicitante: nombre, apellido, cédula de identidad, teléfono, correo electrónico y los detalles del servicio solicitado.

3. **Clasificación inteligente**: El sistema analiza el tipo de servicio solicitado y le asigna una prioridad. Por ejemplo, un Crédito Hipotecario o una Refinanciación reciben prioridad alta, mientras que un Ahorro Programado recibe prioridad normal.

4. **Asignación de ejecutivo**: De forma automática y equitativa, el sistema asigna la solicitud a uno de los ejecutivos de cuentas disponibles, distribuyendo la carga de trabajo de manera justa entre todo el equipo.

5. **Notificación al ejecutivo**: El ejecutivo asignado recibe la notificación por tres canales simultáneos:
   - Una alerta dentro de la plataforma ARIZAR IA (notificación push)
   - Un correo electrónico con todos los detalles de la solicitud
   - Una nota registrada permanentemente en el expediente del socio

6. **Confirmación al solicitante**: El socio recibe automáticamente un mensaje de WhatsApp confirmando que su solicitud fue recibida, informándole su número de seguimiento y el tipo de servicio solicitado.

7. **Seguimiento del pipeline**: La solicitud se registra como una oportunidad dentro del pipeline de gestión, permitiendo visualizar en qué estado se encuentra cada caso. Las etapas del pipeline son:

   - **Nueva Solicitud** → Recién ingresada al sistema
   - **Contacto Inicial** → El ejecutivo estableció primer contacto
   - **Documentación Pendiente** → Se solicitó documentación al socio
   - **En Análisis** → Solicitud en evaluación
   - **Aprobado** → Solicitud aprobada
   - **Desembolsado** → Fondos entregados
   - **Rechazado** → Solicitud no aprobada

---

## Monitoreo de Tiempos de Respuesta (SLA)

Uno de los componentes más importantes del sistema es el monitoreo automático de los tiempos de atención. ARIZAR IA verifica constantemente si los ejecutivos están contactando a los solicitantes dentro de los plazos establecidos:

- **Hasta 3 horas**: Estado normal. El ejecutivo tiene tiempo para realizar el primer contacto.
- **A las 3 horas sin contacto**: Se activa una alerta amarilla. El sistema mueve la oportunidad a la etapa de advertencia.
- **A las 6 horas sin contacto**: Se activa una alerta roja. La situación se marca como urgente.
- **A las 12 horas sin contacto**: Se activa el protocolo de escalamiento. El ejecutivo recibe un recordatorio por email y la solicitud se eleva a supervisión.

Lo importante es que el sistema es inteligente: antes de generar una alerta, consulta las conversaciones reales en la plataforma para verificar si el ejecutivo ya estableció contacto. Esto evita falsos positivos y alertas innecesarias.

---

## Reporte Diario de Gestión (Actualización Febrero 2026)

La actualización más reciente incorpora un **reporte diario automatizado** que se envía por correo electrónico a los directivos de la cooperativa todos los días a las 22:00 horas.

### ¿Qué contiene el reporte?

**Análisis narrativo de la IA**: El sistema genera un párrafo en lenguaje natural explicando qué ocurrió durante la jornada. No es un listado frío de números, sino una interpretación inteligente de los datos.

**Indicadores principales**: Total de solicitudes del día, cantidad de SLA vencidos y total acumulado de solicitudes procesadas por el sistema.

**Distribución por tipo de servicio**: Cuántas solicitudes se recibieron de cada producto financiero, con porcentajes y barras visuales de proporción.

**Rendimiento individual de ejecutivos**: Para cada ejecutivo se muestra cuántas solicitudes le fueron asignadas, cuántas ya contactó, cuántas tiene pendientes, cuántas tienen el SLA vencido, y un porcentaje de eficiencia general.

**Detalle de SLA vencidos**: Si algún ejecutivo no contactó a su solicitante a tiempo, el reporte incluye el detalle exacto: nombre del ejecutivo, datos de la solicitud, nivel de alerta y horas transcurridas sin contacto.

**Atención al socio por canales**: El sistema consulta en tiempo real la plataforma de comunicaciones y reporta cuántas consultas entraron por WhatsApp, Facebook, Instagram, SMS y correo electrónico. También informa cuántas de esas consultas fueron atendidas automáticamente por la inteligencia artificial y cuántas fueron gestionadas por el equipo humano.

**Glosario de indicadores**: Al final del reporte se incluye una guía explicativa para que cualquier persona pueda comprender los datos presentados.

### Personalización

Cada directivo recibe el correo con un saludo personalizado que incluye su título profesional. El reporte se envía actualmente a:

- Lic. Nestor Torrasca
- Lic. Eduardo Irepa
- Ing. Abel Cabral
- Lic. Eduardo Valenzuela
- Lic. Carlos Fernandez
- Lic. Nicolas Noguera
- Lic. Aldo Rojas

---

## Comunicación con el Socio y Redes Sociales

ARIZAR IA gestiona la comunicación con los socios a través de múltiples canales:

**WhatsApp**: Envío automático de plantillas aprobadas por Meta con confirmación de la solicitud.

**Correo electrónico**: Confirmación formal con diseño corporativo de la cooperativa.

**Facebook e Instagram**: ARIZAR IA recibe y gestiona los mensajes que llegan a las páginas oficiales de la cooperativa en Facebook e Instagram. Los socios pueden escribir por Messenger o por DM de Instagram y el sistema centraliza todas las conversaciones en un solo lugar.

**SMS**: Gestión de mensajes de texto entrantes y salientes.

**Chatbot IA**: La plataforma cuenta con un asistente de inteligencia artificial que responde consultas de los socios de forma autónoma a través de todos estos canales, reduciendo la carga del equipo humano de atención al socio.

Todos estos canales se reflejan en el reporte diario, mostrando cuántas consultas entraron por cada uno y cuántas fueron atendidas por la IA versus el equipo humano.

---

## Infraestructura

El sistema opera dentro de un contenedor Docker en los servidores de la cooperativa, lo que garantiza:

- **Disponibilidad continua**: El sistema se reinicia automáticamente ante cualquier fallo.
- **Seguridad**: Los datos no salen de la infraestructura de la cooperativa.
- **Escalabilidad**: La arquitectura modular permite agregar nuevas funcionalidades sin interrumpir el servicio.
- **Persistencia**: Los datos se almacenan en disco, sobreviviendo reinicios del sistema.

---

## Impacto en la Operación

Antes de ARIZAR IA, el proceso de gestión de solicitudes dependía enteramente de la intervención manual. Las solicitudes podían demorar horas o incluso días en ser atendidas, sin visibilidad clara del estado de cada caso.

Con ARIZAR IA:

- **Tiempo de procesamiento**: De horas a menos de 30 segundos.
- **Visibilidad**: Los directivos reciben reportes diarios con métricas reales.
- **Accountability**: Cada ejecutivo tiene métricas claras de rendimiento y eficiencia.
- **Comunicación**: El socio recibe confirmación inmediata por WhatsApp y email.
- **Prevención**: El monitoreo de SLA detecta demoras antes de que se conviertan en quejas.
- **Inteligencia**: La IA atiende consultas de forma autónoma, liberando al equipo humano.

---

## Próximos Pasos

- **Reasignación inteligente**: Redistribuir automáticamente solicitudes de ejecutivos sobrecargados o con SLA vencidos hacia ejecutivos con capacidad disponible.
- **Notificaciones de estado al socio**: Enviar WhatsApp al solicitante cuando su solicitud cambie de estado (aprobada, rechazada, en proceso).
- **Métricas históricas**: Incorporar tendencias semanales y mensuales al reporte diario.

---

*AVANZATEC LLC — Soluciones de Inteligencia Artificial*  
*Asunción, Paraguay · Febrero 2026*
