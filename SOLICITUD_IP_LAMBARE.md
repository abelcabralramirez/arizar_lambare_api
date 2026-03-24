# AVANZATEC LLC

**Soluciones Tecnológicas Avanzadas**

---

**Asunción, 24 de febrero de 2026**

---

**A:**
**Lic. Aldo Rojas**
Gerente de Sistemas
Cooperativa Multiactiva Lambaré Ltda.

**CC:**
**Lic. Nestor Torrasca**
Gerente de Proyectos
Cooperativa Multiactiva Lambaré Ltda.

---

**Ref.: Comunicación de Dirección IP del Servidor de Producción para Habilitación de Acceso a la API — Proyecto ARIZAR IA**

---

Estimado Lic. Rojas,

De mi mayor consideración, me dirijo a usted en relación al proyecto de integración **ARIZAR IA** que venimos desarrollando con la Cooperativa Multiactiva Lambaré Ltda., con el propósito de informarle los datos técnicos de nuestro servidor de producción para la correspondiente habilitación del acceso a la API de la cooperativa.

---

## 1. Datos del Servidor de Producción

| Parámetro              | Valor                              |
|------------------------|------------------------------------|
| **Dirección IPv4**     | `212.85.22.134`                    |
| **Dirección IPv6**     | `2a02:4780:14:b584::1`             |
| **Tipo de Servidor**   | Servidor Cloud dedicado            |
| **Ambiente**           | Producción                         |

## 2. Solicitud de Habilitación

Solicitamos gentilmente se proceda a:

1. **Habilitar la dirección IPv4 `212.85.22.134`** en la lista blanca (whitelist) del firewall o sistema de control de acceso que protege los endpoints de la API.
2. **Habilitar la dirección IPv6 `2a02:4780:14:b584::1`** en caso de que su infraestructura soporte conectividad IPv6.
3. **Confirmar** la habilitación una vez realizada, para que podamos verificar la conectividad desde nuestro lado.

> **Nota:** En caso de que en el futuro sea necesario un cambio de IP por migración o mantenimiento del servidor, les será comunicado con la debida anticipación para evitar interrupciones en el servicio.

---

## 3. Endpoint Consumido Actualmente

El servidor indicado realiza consultas exclusivamente al siguiente endpoint de la cooperativa:

```
POST https://secure.lambare.coop.py/arizar/apigdo/request
```

**Tipo de operación:** Solo lectura (GET/POST de consulta). No se realizan operaciones de escritura, modificación ni eliminación de datos en los sistemas de la cooperativa.

**Frecuencia de consulta:** Cada **15 segundos**, operación continua 24/7.

---

## 4. Datos que la API Actualmente Nos Provee

Con el endpoint actual, la API de GDO nos entrega los siguientes campos por cada solicitud nueva:

| Campo              | Tipo    | Ejemplo                       | Estado       |
|--------------------|---------|-------------------------------|--------------|
| `Codigo`           | Integer | `12345`                       | ✅ Funciona  |
| `Nombre`           | String  | `Juan Carlos`                 | ✅ Funciona  |
| `Apellido`         | String  | `Pérez López`                 | ✅ Funciona  |
| `NroDoc`           | String  | `4.567.890`                   | ✅ Funciona  |
| `Telefono`         | String  | `0981123456`                  | ✅ Funciona  |
| `Email`            | String  | `juan@email.com`              | ✅ Funciona (a veces vacío) |
| `TipoServicio`     | String  | `Préstamo Personal`           | ✅ Funciona  |
| `FechaSolicitud`   | String  | `19/02/2026`                  | ✅ Funciona  |
| `Comentarios`      | String  | `Solicito préstamo de 5.000.000` | ✅ Funciona |

Con estos datos, ARIZAR IA ejecuta automáticamente **14 acciones** por cada solicitud: creación de expediente digital, asignación de ejecutivo por round-robin entre 18 ejecutivos de 7 sucursales, notificación por WhatsApp y email al solicitante, tareas y alertas al ejecutivo, y monitoreo de SLA.

**Sin embargo, la API actual solo informa solicitudes nuevas — no informa qué sucede después.** Esto significa que estamos utilizando aproximadamente el **20% del potencial** de ARIZAR IA.

---

## 5. Campos Adicionales Solicitados para el Endpoint Existente

Para desbloquear el potencial completo de ARIZAR IA, solicitamos que se considere agregar los siguientes campos a la respuesta del endpoint actual `/arizar/apigdo/request`:

| Campo               | Tipo     | Ejemplo                    | Prioridad    | Para qué lo usa ARIZAR IA                         |
|----------------------|----------|----------------------------|--------------|----------------------------------------------------|
| `Estado`             | String   | `PENDIENTE`, `APROBADO`, `DESEMBOLSADO` | 🔴 Crítico | Mover el pipeline automáticamente + notificar al socio en cada etapa |
| `FechaEstado`        | DateTime | `2026-02-20T10:30:00`      | 🔴 Crítico   | Registrar cuándo cambió el estado                  |
| `MontoSolicitado`    | Integer  | `5000000`                  | 🔴 Alta      | Valor de la oportunidad en el pipeline             |
| `EsSocio`            | Boolean  | `true` / `false`           | 🔴 Alta      | Clasificar como Socio Activo o Prospecto           |
| `NroSocio`           | String   | `L-12345`                  | 🔴 Alta      | Identificar al socio en el sistema                 |
| `Categoria`          | String   | `A`, `B`, `C`              | 🟡 Media     | Priorizar atención (categoría A = VIP)             |
| `Sucursal`           | String   | `Casa Central`             | 🟡 Media     | Asignar al ejecutivo de esa sucursal               |
| `Antiguedad`         | String   | `7 años`                   | 🟡 Media     | Trato preferencial a socios antiguos               |
| `EstadoPagoGeneral`  | String   | `AL_DIA`, `EN_MORA`        | 🟡 Media     | Alertar al ejecutivo si tiene mora                 |
| `CalificacionInterna`| String   | `EXCELENTE`, `BUENA`       | 🟢 Deseable  | Pre-evaluación de la solicitud                     |
| `MotivoRechazo`      | String   | `Informconf negativo`      | 🟡 Media     | Informar al socio el motivo del rechazo            |
| `MontoAprobado`      | Integer  | `4500000`                  | 🟡 Media     | Actualizar valor en pipeline                       |
| `Observaciones`      | String   | `Requiere aval`            | 🟢 Deseable  | Información adicional para el ejecutivo            |

---

## 6. Endpoints Nuevos Propuestos

Además de enriquecer el endpoint existente, proponemos la creación de los siguientes endpoints nuevos para alcanzar la automatización integral:

| #  | Endpoint                           | Método | Prioridad    | Descripción                                                      |
|----|------------------------------------|--------|--------------|------------------------------------------------------------------|
| 1  | `/arizar/apigdo/estados`           | POST   | 🔴 Crítico   | Solicitudes que cambiaron de estado en un rango de fechas        |
| 2  | `/arizar/apigdo/socio/{nroDoc}`    | GET    | 🔴 Alta      | Datos operativos del socio (sin montos ni saldos)                |
| 3  | `/arizar/apigdo/documentos/{codigo}` | GET  | 🟡 Media     | Lista de documentos presentados y pendientes por solicitud       |
| 4  | `/arizar/apigdo/prestamos/{nroDoc}` | GET   | 🟡 Media     | Préstamos activos y estado de pagos para gestión de mora         |
| 5  | `/arizar/apigdo/cuotas-proximas`   | GET    | 🟡 Media     | Cuotas próximas a vencer para recordatorios preventivos          |
| 6  | `/arizar/apigdo/servicios`         | GET    | 🟡 Media     | Catálogo completo de servicios con requisitos                    |
| 7  | `/arizar/apigdo/sucursales`        | GET    | 🟢 Deseable  | Sucursales, direcciones y horarios de atención                   |
| 8  | `/arizar/apigdo/certificados-vencer` | GET  | 🟢 Deseable  | Certificados de ahorro próximos a vencer                         |
| 9  | `/arizar/apigdo/aportes/{nroDoc}`  | GET    | 🟢 Deseable  | Estado de aportes de capital del socio                           |
| 10 | Webhook (coop → nosotros)          | POST   | 🟢 Deseable  | Notificación en tiempo real cuando cambia un estado              |

### ¿Qué se logra con estos endpoints?

- **Endpoints 1-2 (Críticos):** Automatización completa del pipeline — el socio recibe WhatsApp en cada etapa (aprobación, rechazo, documentación pendiente, desembolso) sin intervención manual. El ejecutivo recibe información completa del socio (categoría, antigüedad, estado de pago) para atenderlo con contexto.

- **Endpoints 3-6 (Media):** El socio sabe exactamente qué documentos le faltan. ARIZAR IA previene la mora enviando recordatorios 3 días antes del vencimiento de cada cuota. El bot de IA responde 24/7 sobre los 27+ servicios de la cooperativa.

- **Endpoints 7-10 (Deseables):** Notificaciones de vencimiento de certificados de ahorro, recordatorios de aportes de capital, información de sucursales, y notificaciones en tiempo real.

---

## 7. Resumen Visual del Ecosistema API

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
│  ├─ 🔴 /estados           → Cambios de estado por fecha     │
│  ├─ 🔴 /socio/{nroDoc}    → Info operativa del socio        │
│  ├─ 🟡 /documentos/{cod}  → Docs presentados y pendientes   │
│  ├─ 🟡 /prestamos/{nroDoc}→ Estado de pagos + gestión mora  │
│  ├─ 🟡 /cuotas-proximas   → Recordatorios preventivos       │
│  ├─ 🟡 /servicios         → Catálogo completo de servicios  │
│  ├─ 🟢 /sucursales        → Direcciones y horarios          │
│  ├─ 🟢 /certificados      → CDA próximos a vencer          │
│  ├─ 🟢 /aportes           → Capital social del socio        │
│  └─ 🟢 webhook            → Notificación en tiempo real     │
│                                                              │
│  🔒 SEGURIDAD: No se solicitan saldos, montos de ahorro,    │
│     números de cuenta ni datos financieros confidenciales.   │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 8. Arquitectura de Seguridad de ARIZAR IA

ARIZAR IA implementa múltiples capas de seguridad de nivel empresarial que garantizan la protección integral de los datos de la cooperativa. A continuación se detallan todas las medidas activas.

### 8.1 — Seguridad de la Plataforma ARIZAR IA

| Capa de Seguridad | Detalle |
|-------------------|---------|
| **Encriptación en tránsito** | Todas las comunicaciones están protegidas con **TLS v1.2 o superior** con claves de **2.048 bits o más**. Ningún dato viaja sin cifrar. |
| **Encriptación en reposo** | Los datos almacenados en ARIZAR IA están cifrados con **AES-256 CBC**, el estándar de encriptación utilizado por instituciones financieras y gubernamentales a nivel mundial. |
| **Contraseñas** | Todas las contraseñas de usuarios están **hasheadas** con algoritmos de última generación siguiendo las mejores prácticas de la industria, y adicionalmente **encriptadas en reposo**. |
| **Gestión de claves** | Las claves de encriptación son administradas por un **Key Management System (KMS) endurecido** con rotación periódica de claves según la sensibilidad de los datos. |
| **Infraestructura Cloud** | La plataforma opera sobre infraestructura de proveedores cloud de clase mundial con certificaciones **SOC 2 Type II** e **ISO 27001**, garantizando los más altos estándares de seguridad física y lógica. |
| **Disponibilidad** | Infraestructura de grado empresarial con mecanismos de **failover automático** y garantía de **99.99% de uptime**. |

### 8.2 — Autenticación y Control de Acceso

| Mecanismo | Detalle |
|-----------|---------|
| **OAuth 2.0** | Toda integración con ARIZAR IA utiliza el protocolo **OAuth 2.0** con el flujo de autorización "Authorization Code", el estándar de la industria para autenticación segura entre sistemas. |
| **PKCE (Proof Key for Code Exchange)** | Protección adicional habilitada en el flujo OAuth para prevenir ataques de interceptación de código de autorización. |
| **Tokens de acceso firmados** | Se utilizan **tokens firmados y encriptados** con expiración temporal. Los tokens se revocan automáticamente al detectar actividad sospechosa. |
| **Control de permisos (Scopes)** | Se configuraron **113 ámbitos (scopes)** específicos que limitan exactamente qué operaciones puede realizar cada componente del sistema. Ningún módulo tiene acceso más allá de lo estrictamente necesario. |
| **RBAC (Control de Acceso Basado en Roles)** | Los 18 ejecutivos de cuentas tienen roles y permisos diferenciados. Cada ejecutivo solo accede a las solicitudes que le fueron asignadas. |
| **Autenticación de dos factores (2FA)** | Disponible para todos los usuarios de la plataforma, agregando una capa adicional de verificación de identidad. |

### 8.3 — Protección contra Ataques

| Amenaza | Protección Implementada |
|---------|------------------------|
| **Fuerza bruta** | Sistema de bloqueo automático de IP: después de **5 intentos fallidos** en 5 minutos, la IP se bloquea por **15 minutos**. Incluye **slow-down progresivo** (delay incremental después del 3er intento). |
| **Rate limiting** | Límite de **120 solicitudes por minuto por IP** en el servidor bridge. En la API de ARIZAR IA: **100 solicitudes cada 10 segundos** y **200.000 solicitudes diarias** por recurso. |
| **Clickjacking** | Header `X-Frame-Options: DENY` — impide que la aplicación sea embebida en iframes maliciosos. |
| **MIME Sniffing** | Header `X-Content-Type-Options: nosniff` — previene la interpretación incorrecta de tipos de contenido. |
| **Cross-Site Scripting (XSS)** | Header `X-XSS-Protection: 1; mode=block` + **Content Security Policy (CSP)** estricta que limita los orígenes permitidos para scripts, estilos, fuentes e imágenes. |
| **Inyección de contenido** | CSP configurada: solo se permiten recursos de orígenes autorizados (`arizar-ia.cloud`, Google Fonts). Se bloquea la ejecución de scripts de orígenes no autorizados. |
| **Rastreo de referencia** | Header `Referrer-Policy: strict-origin-when-cross-origin` — controla qué información se envía en las cabeceras de referencia HTTP. |
| **Acceso no autorizado a hardware** | `Permissions-Policy: camera=(), microphone=(), geolocation=()` — desactiva el acceso a cámara, micrófono y geolocalización desde el navegador. |
| **HSTS (HTTP Strict Transport Security)** | Header `Strict-Transport-Security` con vigencia de **1 año** — obliga al navegador a usar siempre HTTPS, previniendo ataques de downgrade. |

### 8.4 — Seguridad del Servidor Bridge (Conexión con la API de la Cooperativa)

| Medida | Detalle |
|--------|---------|
| **Contenedor Docker aislado** | La aplicación se ejecuta dentro de un contenedor Docker independiente con aislamiento de red y recursos. No comparte procesos ni sistema de archivos con otros servicios. |
| **Reinicio automático** | Política `restart: always` — ante cualquier fallo, el servicio se reinicia automáticamente en segundos, garantizando disponibilidad continua. |
| **Variables de entorno** | Todas las credenciales (API key, tokens, contraseñas) están almacenadas exclusivamente como **variables de entorno**, nunca en código fuente ni en archivos de configuración accesibles. |
| **Red aislada (Docker Network)** | El servicio opera dentro de una red Docker privada, accesible únicamente a través del reverse proxy con TLS. |
| **Proxy reverso con TLS (Traefik)** | Todo el tráfico pasa por un proxy reverso con **certificados SSL/TLS de Let's Encrypt** renovados automáticamente. El servicio interno nunca se expone directamente a Internet. |
| **Certificado SSL automático** | Certificado digital emitido por **Let's Encrypt** para el dominio `lambare.arizar-ia.cloud`, con renovación automática antes de su expiración. |
| **Logs limitados** | Logs de aplicación con rotación automática (máx. 10 MB por archivo, 3 archivos), previniendo la acumulación excesiva de datos y posibles fugas de información en logs. |
| **Firewall del servidor** | Firewall configurado con reglas restrictivas; solo los puertos necesarios están habilitados. |
| **Acceso SSH restringido** | Autenticación exclusivamente por **clave pública RSA**. Acceso por contraseña deshabilitado. |
| **Monitoreo Antimalware** | Sistema de monitoreo activo que escanea continuamente el servidor en busca de malware, rootkits y código malicioso. |

### 8.5 — Protección de Datos y Cumplimiento Normativo

| Aspecto | Detalle |
|---------|---------|
| **Privacidad de datos** | ARIZAR IA está certificada bajo el **EU Data Privacy Framework**, cumpliendo con los estándares internacionales de protección de datos. |
| **GDPR (Reglamento General de Protección de Datos)** | La plataforma provee herramientas de cumplimiento GDPR: Acuerdo de Procesamiento de Datos (DPA), políticas de privacidad en todos los puntos de recolección, banners de cookies con consentimiento, y mecanismos de eliminación de datos a solicitud del titular (DSAR). |
| **Consentimiento para comunicaciones** | Los templates de WhatsApp utilizados están **aprobados por Meta** bajo categoría UTILITY. Se implementa doble opt-in y opción de desuscripción universal. |
| **Datos financieros** | ARIZAR IA **no solicita ni almacena** saldos bancarios, montos de ahorro, números de cuenta ni datos financieros confidenciales. Solo procesa datos operativos necesarios para la gestión de solicitudes. |
| **Auditoría** | Cada acción del sistema queda registrada con **timestamp**, identificación del ejecutivo responsable y traza completa del flujo, disponible para auditoría interna. |
| **Sesiones seguras** | Las cookies de sesión del dashboard son **HttpOnly** (inaccesibles por JavaScript), **SameSite: Strict** (previene CSRF), con expiración automática de **24 horas**. |
| **No caché en páginas sensibles** | Las páginas de autenticación incluyen headers `Cache-Control: no-store, no-cache, must-revalidate` para evitar que credenciales queden almacenadas en caché del navegador. |

### 8.6 — Resumen de Seguridad

```
┌────────────────────────────────────────────────────────────────┐
│              CAPAS DE SEGURIDAD DE ARIZAR IA                   │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  🔐 CAPA 1 — Encriptación                                     │
│  ├─ TLS 1.2+ con claves de 2.048 bits (en tránsito)          │
│  ├─ AES-256 CBC (en reposo)                                   │
│  └─ KMS endurecido con rotación periódica de claves          │
│                                                                │
│  🛡️ CAPA 2 — Autenticación                                    │
│  ├─ OAuth 2.0 con PKCE                                        │
│  ├─ Tokens firmados y encriptados con expiración temporal     │
│  ├─ 2FA (Autenticación de dos factores)                       │
│  └─ RBAC (Control de acceso basado en roles)                  │
│                                                                │
│  🚫 CAPA 3 — Protección contra ataques                        │
│  ├─ Anti fuerza bruta (bloqueo automático de IP)              │
│  ├─ Rate limiting (120 req/min bridge + 100/10s plataforma)   │
│  ├─ Headers de seguridad (CSP, HSTS, X-Frame, etc.)          │
│  └─ Slow-down progresivo en intentos fallidos                 │
│                                                                │
│  🏗️ CAPA 4 — Infraestructura                                  │
│  ├─ Contenedor Docker aislado                                 │
│  ├─ Proxy reverso con TLS (Let's Encrypt)                     │
│  ├─ Firewall + SSH con clave pública                          │
│  ├─ Antimalware activo                                        │
│  └─ Infraestructura cloud SOC 2 Type II + ISO 27001          │
│                                                                │
│  📋 CAPA 5 — Cumplimiento                                     │
│  ├─ EU Data Privacy Framework                                 │
│  ├─ GDPR compliance tools                                     │
│  ├─ Templates WhatsApp aprobados por Meta                     │
│  └─ Auditoría completa con trazabilidad                       │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## 9. Datos de Contacto Técnico

Para cualquier consulta o coordinación técnica relacionada con esta integración:

| Dato                    | Información                         |
|-------------------------|--------------------------------------|
| **Responsable Técnico** | Ing. Abel Cabral R.                 |
| **Empresa**             | AVANZATEC LLC                        |
| **Proyecto**            | ARIZAR IA — Motor de Integración     |

---

Sin otro particular, y quedando a su entera disposición para cualquier consulta adicional o reunión técnica de coordinación, le saludo con mi mayor estima.

Atentamente,

---

**Ing. Abel Cabral R.**
Director de Tecnología
AVANZATEC LLC

---

*Documento generado el 24 de febrero de 2026*
