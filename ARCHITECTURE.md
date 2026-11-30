# Arquitectura técnica

Estado documentado al 25 de noviembre de 2026. N8N_BOT_Telegram es una demo de administración residencial para Windows y Docker Desktop. El diseño mantiene n8n como único motor de automatización y usa las Data Tables nativas para persistir las sesiones.

## 1. Arquitectura general actual

~~~mermaid
flowchart LR
    U["Residente"] --> T["Telegram · @ResidencialAdm_bot"]
    T --> C["Cloudflare Quick Tunnel"]
    C --> N["n8n local · menú y sesiones"]
    N --> S[("SQLite · user_sessions")]
    N -->|Respuesta por Bot API| T
~~~

## 2. Infraestructura Docker

La configuración se verificó en [docker-compose.yml](docker-compose.yml). Compose fija la imagen en n8n 2.49.6 y la plantilla muestra una URL ficticia. Los valores operativos se suministran en el `.env` local.

| Elemento | Configuración |
| --- | --- |
| Servicio e imagen | `n8n`, imagen oficial `n8nio/n8n:2.49.6` |
| Contenedor y reinicio | `n8n_telegram`, `unless-stopped` |
| Puerto | `127.0.0.1:5678:5678`, interfaz local en `http://localhost:5678` |
| Zona horaria | `TZ=America/Guayaquil` y `GENERIC_TIMEZONE=America/Guayaquil` |
| Servicio HTTP | `N8N_HOST=localhost`, `N8N_PORT=5678`, `N8N_PROTOCOL=http` |
| Webhook y proxy | `N8N_WEBHOOK_URL=${N8N_WEBHOOK_URL}` y `N8N_PROXY_HOPS=1` |
| Permisos de archivos | `N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS=true` y `N8N_RESTRICT_FILE_ACCESS_TO=/files` |
| Base y volumen | `DB_TYPE=sqlite`, `n8n_data:/home/node/.n8n` |
| Carpeta compartida | `./data:/files` |

La URL base pública usa HTTPS, por ejemplo `https://example-demo.trycloudflare.com/`. Compose interpola la variable del mismo nombre desde el entorno local. El proxy recibe HTTPS y el origen escucha por HTTP. [Configuración oficial de webhooks detrás de un proxy](https://docs.n8n.io/hosting/configuration/configuration-examples/webhook-url/).

Se evaluó una clave manual y se eligió el cifrado automático de n8n para simplificar la demo. Compose omite `N8N_ENCRYPTION_KEY`. n8n genera una clave al iniciar por primera vez, la conserva en su directorio de usuario y cifra las credenciales antes de guardarlas en SQLite. [Gestión de la clave de cifrado de n8n](https://docs.n8n.io/hosting/configuration/configuration-examples/encryption-key/).

~~~mermaid
flowchart LR
    L["Host Windows · 127.0.0.1:5678"]
    subgraph D["Docker Compose"]
        N["n8n_telegram · puerto 5678"]
        V[("n8n_data · /home/node/.n8n")]
    end
    L --> N
    N --> V
    F["./data en el host"] -->|Montaje en /files| N
~~~

Comandos de referencia utilizados en la operación de la infraestructura.

| Comando | Propósito |
| --- | --- |
| `docker compose config --quiet` | Validar la configuración sin imprimirla |
| `docker compose pull` | Descargar la imagen configurada |
| `docker compose up -d` | Crear o actualizar el servicio en segundo plano |
| `docker compose ps` | Consultar el estado del contenedor |
| `docker compose logs -f n8n` | Seguir los registros del servicio |
| `docker compose stop` | Detener el servicio |
| `docker compose start` | Arrancar el servicio detenido |
| `docker compose down` | Retirar el contenedor y la red de Compose conservando el volumen nombrado |

**Advertencia.** `docker compose down -v` elimina el volumen persistente de Compose y puede provocar la pérdida de workflows, sesiones, credenciales y otros datos de n8n.

## 3. Comunicación entre Telegram, Cloudflare y n8n

El bot **Administración Residencial Demo** (`@ResidencialAdm_bot`) se creó en BotFather con `/newbot`. El procedimiento general consiste en indicar el nombre y el username, guardar el token en el gestor de credenciales de n8n como `Telegram account` y seleccionar esa credencial en Telegram Trigger y los nodos de envío. El token debe permanecer fuera de GitHub, Markdown, Docker Compose y archivos públicos.

~~~powershell
winget install --id Cloudflare.cloudflared --exact
cloudflared --version
cloudflared tunnel --url http://127.0.0.1:5678
~~~

Tras la instalación, PowerShell inicialmente no reconocía `cloudflared` porque la sesión conservaba el `PATH` anterior. El diagnóstico contempla actualizar las variables de la sesión o abrir una nueva terminal, reiniciar Visual Studio Code si hace falta y comprobar `cloudflared --version`. El procedimiento exacto que resolvió el incidente quedó sin registrar.

Quick Tunnel asigna una URL HTTPS temporal que puede cambiar al reiniciar. Docker y Cloudflared deben permanecer en ejecución, y la disponibilidad permanente queda fuera del alcance de la demo. El túnel se estableció sin abrir puertos en el router ni contratar un dominio. La interfaz de n8n también queda accesible a través del túnel y debe mantener habilitada la autenticación. Durante el desarrollo se reportaron resultados satisfactorios de DNS, UDP con QUIC, TCP con HTTP/2, acceso a la API de Cloudflare, registro de conexión y acceso a la pantalla de inicio de sesión.

~~~mermaid
sequenceDiagram
    actor R as Residente
    participant T as Telegram
    participant C as Cloudflare Quick Tunnel
    participant N as n8n local
    R->>T: Envía un mensaje al bot
    T->>C: POST HTTPS al webhook registrado
    C->>N: Reenvía al origen HTTP local
    N->>N: Telegram Trigger inicia una ejecución
    N->>T: Envía la respuesta mediante Bot API
    T->>R: Muestra la respuesta
~~~

Telegram Trigger usa el evento `Message`. El evento contiene campos como `update_id`, `message.message_id`, `message.from.id`, `message.chat.id`, `message.text` y `message.date`. La recepción de `/start` fue comprobada durante el desarrollo. Cada mensaje inicia una ejecución independiente.

La ejecución manual desde el editor escucha temporalmente en el webhook de prueba. Un workflow publicado recibe automáticamente en su webhook de producción mientras esté disponible. Telegram admite un único webhook por bot, por lo que registrar una de estas URL sustituye a la otra. La recepción automática con el workflow publicado sigue pendiente de confirmar. [Comportamiento del Telegram Trigger en pruebas y producción](https://docs.n8n.io/integrations/builtin/trigger-nodes/n8n-nodes-base.telegramtrigger/common-issues/).

## 4. Workflow de referencia «01 - Telegram Main Menu»

La estructura de 15 nodos se reconstruyó a partir del contexto proporcionado y las revisiones visuales del desarrollo. Los nombres y las expresiones son referencias del diseño. La configuración interna y sus parámetros carecen de verificación automatizada mediante una exportación.

~~~mermaid
flowchart TD
    T["Telegram Trigger · Message"] --> P["Switch principal"]
    P -->|"/start"| A["Reiniciar Sesion · Upsert"]
    A --> B["Enviar Menu Principal · Telegram"]
    P -->|"💳 Pago de alícuotas"| C["Crear Sesion de Pago · Upsert"]
    C --> D["Solicitar Cedula · Telegram"]
    P -->|"🚗 Reserva de estacionamiento"| E["Crear Sesion de Reserva · Upsert"]
    E --> F["Iniciar Reserva de Estacionamiento · Telegram"]
    P -->|Fallback| G["Consultar Sesion · Get"]
    G --> H["Switch Estado Usuario"]
    H -->|Capturar Cedula| I["Validar Cedula · IF"]
    I -->|True| J["Guardar Cedula · Update"]
    J --> K["Solicitar Nombre · Telegram"]
    I -->|False| L["Cedula Incorrecta · Telegram"]
    H -->|Fallback| M["Mensaje No Reconocido · Telegram"]
~~~

El Switch principal evalúa el texto de entrada y enruta `/start`, `💳 Pago de alícuotas`, `🚗 Reserva de estacionamiento` y el fallback. Los nodos Telegram de salida usan **Send Message**. La bienvenida de referencia es:

> Bienvenido a ResidencialAdm.
>
> Sistema de administración residencial.
>
> Seleccione el servicio que desea utilizar.

Reply Keyboard presenta las opciones Pago de alícuotas y Reserva de estacionamiento. Los botones emiten texto, lo que permite usar el mismo Telegram Trigger de tipo `Message`. Ambos servicios partieron de respuestas provisionales. Pago ya inicia la captura de cédula y estacionamiento conserva una respuesta provisional. El segundo Switch tiene configuradas las salidas Capturar Nombre, Capturar Departamento, Capturar Monto y Confirmar Pago. Sus nodos posteriores están pendientes.

## 5. Máquina de estados del módulo de pagos

Los módulos definidos son `MENU`, `PAYMENT` y `PARKING`. `/start` cambia a módulo y estado `MENU` desde cualquier estado, limpia el borrador y muestra el menú. Estacionamiento limpia los datos temporales y cambia a módulo `PARKING`, estado `PARKING_MENU`, con respuesta provisional.

~~~mermaid
stateDiagram-v2
    [*] --> MENU
    MENU --> WAITING_CEDULA: Seleccionar pago
    WAITING_CEDULA --> WAITING_CEDULA: Formato incorrecto
    WAITING_CEDULA --> WAITING_NAME: Guardar cédula y pedir nombre
    WAITING_NAME --> WAITING_APARTMENT: Pendiente 2.2 · validar y guardar nombre
    WAITING_APARTMENT --> WAITING_AMOUNT: Pendiente · capturar departamento
    WAITING_AMOUNT --> WAITING_CONFIRMATION: Pendiente · capturar monto y mostrar resumen
    WAITING_CONFIRMATION --> [*]: Pendiente · confirmar y registrar
~~~

La implementación visual llega a `WAITING_NAME`. Las transiciones marcadas como pendientes describen el desarrollo posterior. Las pruebas de integración de las transiciones actuales siguen pendientes.

## 6. Secuencia de solicitud y validación de cédula

~~~mermaid
sequenceDiagram
    actor R as Residente
    participant N as Workflow de n8n
    participant S as user_sessions
    R->>N: Selecciona Pago de alícuotas
    N->>S: Upsert · PAYMENT / WAITING_CEDULA
    N-->>R: Solicita diez dígitos y retira el teclado
    Note over R,N: Termina la ejecución inicial
    R->>N: Responde en una nueva ejecución
    N->>S: Get por chat_id tras el fallback principal
    S-->>N: Sesión en WAITING_CEDULA
    N->>N: Switch de estado e IF de formato
    alt Diez dígitos tras recortar espacios
        N->>S: Update · cedula y WAITING_NAME
        N-->>R: Solicita el nombre completo
    else Formato incorrecto
        N-->>R: Informa del error y vuelve a pedir la cédula
        Note over N,S: La sesión conserva WAITING_CEDULA
    end
~~~

Crear Sesion de Pago guarda el `chat_id` dinámico, `module=PAYMENT`, `state=WAITING_CEDULA`, `cedula`, `full_name` y `apartment` vacíos, y `amount=0`. Solicitar Cedula usa **Reply Keyboard Remove**. El IF comprueba únicamente el formato de diez dígitos tras recortar los espacios externos. Quedan fuera del alcance el dígito verificador, la autenticidad legal y la consulta de identidad ante organismos gubernamentales. La columna String conserva ceros iniciales.

## 7. Persistencia mediante user_sessions

La máquina de estados usa una Data Table nativa sin servidor de base de datos externo ni backend adicional. Los nodos usan el `chat_id` convertido a String como criterio de sesión.

~~~mermaid
flowchart LR
    E["Mensaje y chat_id"] --> U["Upsert · menú, pago o reserva"]
    E --> G["Get · mensajes de captura"]
    U --> S[("user_sessions")]
    G --> S
    S --> W["Switch Estado Usuario"]
    W -->|Cédula válida| D["Update · dato y estado"]
    D --> S
    S --- V[("SQLite en n8n_data")]
~~~

| Operación | Uso |
| --- | --- |
| Upsert | Crear la sesión si no existe o actualizarla para el mismo `chat_id` |
| Get | Recuperar la sesión para decidir la ruta según `state` |
| Update | Guardar campos en la sesión existente y avanzar su estado |

| Columna personalizada | Tipo | Contenido |
| --- | --- | --- |
| `chat_id` | String | Identificador de la conversación |
| `module` | String | Módulo activo |
| `state` | String | Estado de la conversación |
| `cedula` | String | Número de cédula |
| `full_name` | String | Nombres y apellidos |
| `apartment` | String | Número de departamento |
| `amount` | Number | Valor del pago reportado |

| Columna interna | Tipo | Gestión automática |
| --- | --- | --- |
| `id` | Number | Identificador interno de fila asignado al insertar |
| `createdAt` | Date | Momento de creación |
| `updatedAt` | Date | Momento de la última actualización |

[Definición de las columnas de sistema en n8n](https://github.com/n8n-io/n8n/blob/master/packages/workflow/src/data-table.types.ts).

### Expresiones de referencia

| Expresión | Finalidad |
| --- | --- |
| `{{ $json.message.text ?? "" }}` | Leer el texto para el Switch principal y usar una cadena vacía si falta |
| `{{ String($json.message.chat.id) }}` | Obtener la clave de sesión desde el mensaje de entrada |
| `{{ $('Telegram Trigger').first().json.message.chat.id }}` | Recuperar el destino de la respuesta tras un nodo que cambia el JSON de entrada |
| `{{ $json.state ?? "MENU" }}` | Leer el estado del ítem recibido y usar `MENU` si falta el campo |
| `{{ /^\d{10}$/.test(($('Telegram Trigger').first().json.message.text ?? '').trim()) }}` | Comprobar diez dígitos tras recortar espacios, incluso si falta el texto |
| `{{ $('Telegram Trigger').first().json.message.text.trim() }}` | Capturar la cédula como texto tras aceptar su formato |
| `{{ String($('Telegram Trigger').first().json.message.chat.id) }}` | Recuperar la clave String desde el trigger para filtrar la sesión tras nodos intermedios |

Estas expresiones proceden del diseño proporcionado durante el desarrollo y quedan pendientes de contraste con una exportación autorizada del workflow.

### Alcance del almacenamiento local

Los workflows, las Data Tables, las credenciales cifradas y otros datos internos se almacenan en la instancia local mediante SQLite y el volumen persistente `n8n_data`. El volumen conserva también la configuración local, incluida la clave que usa n8n. El repositorio de GitHub se destina a la infraestructura y la documentación. Aún no existe un respaldo versionado del workflow en GitHub ni archivos JSON exportados del workflow en el repositorio. Markdown permite consultar el diseño y reconstruirlo manualmente. Un respaldo ejecutable requiere una exportación y un versionado posteriores, sujetos a autorización.

## 8. Arquitectura futura con Excel

El diagrama presenta el alcance previsto para reportes de alícuotas. El registro en Excel está pendiente de implementación y el origen de la fecha del pago sigue por definir. La reserva de estacionamientos requiere una definición propia antes de implementarse.

~~~mermaid
flowchart LR
    T["Telegram y n8n · sesión actual"] --> C["Captura restante y resumen · pendientes"]
    C --> P["Confirmación del residente · pendiente"]
    P --> E[("Excel local · registro pendiente")]
    A["Administrador · revisión manual prevista"] --> E
~~~

El archivo previsto se ubicará en el directorio compartido y seguirá las cinco columnas de [requisitos funcionales](REQUIREMENTS.md). El reporte comenzará como **Pendiente de verificación**. El administrador podrá cambiarlo manualmente a **Confirmado** o **No confirmado**.
