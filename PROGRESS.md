# Registro de avances

## 24 de noviembre de 2026 · Fase 0

- Inspeccionado el directorio y documentados el alcance, las reglas y la hoja de ruta. Actualizado el README.
- Conservado el `.gitignore` existente. Cubre credenciales, archivos de entorno, dependencias, Excel y datos locales de n8n. Permite versionar un futuro `.env.example` con valores ficticios.
- Verificado que Git usa el repositorio independiente de `N8N_Telegram`, en la rama `main`, con un índice vacío y sin commits. La sesión automatizada requirió `safe.directory` por comando debido a la diferencia de propietario.
- Verificados el nombre y correo de autor configurados y la disponibilidad de Git Credential Manager. El repositorio carece de remoto de GitHub y la autenticación de la cuenta queda por verificar cuando se elija el remoto.
- Pendiente de autorización para iniciar la Fase 1. Antes de implementar los módulos correspondientes, queda por definir el origen de la fecha del pago y los requisitos de las reservas.
- Configurado origin para DarkorZ/N8N_BOT_Telegram. Preparados los seis archivos de la Fase 0 para la publicación inicial autorizada.

## 25 de noviembre de 2026 · Infraestructura, menú y Fase 2.1

### Fase 0 · Cierre histórico

Se completaron la definición de requisitos funcionales y del alcance de la demo, la hoja de ruta, las reglas de `AGENTS.md`, la configuración del repositorio y de `.gitignore`, y la publicación inicial en GitHub. La referencia local es `b4c1677` en la rama `main` del [repositorio del proyecto](https://github.com/DarkorZ/N8N_BOT_Telegram). El registro del 24 de noviembre conserva el estado previo a esa publicación.

### Fase 1 · Infraestructura e integración

- Se configuró y ejecutó n8n con Docker Compose, acceso local en `127.0.0.1:5678`, SQLite, volumen persistente y montaje de `./data`. Se eligió la clave automática de n8n para mantener cifradas las credenciales y simplificar la configuración.
- Se creó **Administración Residencial Demo** (`@ResidencialAdm_bot`) mediante BotFather. El token quedó en el gestor de credenciales de n8n.
- Tras instalar Cloudflared, la sesión de PowerShell conservaba el `PATH` anterior y no reconocía el comando. Se documentaron como pasos de diagnóstico refrescar el entorno, reiniciar VS Code si hace falta y verificar `cloudflared --version`. El paso exacto que resolvió el incidente quedó sin registrar.
- Se estableció un Quick Tunnel y se configuró su URL HTTPS mediante `N8N_WEBHOOK_URL`. Se reportaron comprobaciones de conectividad y acceso público al inicio de sesión. El túnel es temporal y requiere que Docker y Cloudflared permanezcan ejecutándose.
- Se construyó el workflow «01 - Telegram Main Menu». El Trigger recibió `/start` y el menú mostró ambos botones. Se eligió Reply Keyboard para que las opciones llegaran como mensajes de texto. Las ramas de servicios empezaron con respuestas provisionales. Revisión final y versionado de la infraestructura pendientes.

### Fase 2.1 · Sesiones y captura de cédula

- Se creó `user_sessions` y se implementó visualmente la persistencia por `chat_id` para enlazar ejecuciones independientes. Se incorporaron el reinicio con `/start`, el cambio a estacionamiento y el segundo Switch para enrutar según el estado.
- Pago inicia en `WAITING_CEDULA`, limpia el borrador y retira el teclado. El IF rechaza un formato incorrecto conservando el estado. La rama válida guarda la cédula como texto, avanza a `WAITING_NAME` y solicita el nombre.
- Se documentaron 15 nodos y las expresiones de referencia en [Arquitectura](ARCHITECTURE.md). Los resultados de integración de esta fase siguen pendientes. El flujo de estacionamiento permanece provisional y Excel sigue pendiente. Los datos internos permanecen en la instancia local y el workflow carece de respaldo versionado en GitHub.

### Casos de prueba

Las confirmaciones se basan en resultados reportados y capturas del desarrollo. Las entradas de prueba pendientes son ficticias. La revisión documental se realiza sobre los archivos del repositorio.

| Caso | Entrada o acción | Resultado esperado | Estado |
| --- | --- | --- | --- |
| n8n local | Arrancar el servicio Docker Compose | n8n se ejecuta y la interfaz abre localmente | Confirmado según lo reportado |
| Quick Tunnel | Iniciar Cloudflared y realizar los diagnósticos de red | Resolución DNS, conectividad UDP/QUIC y TCP/HTTP/2, acceso a la API y registro del túnel | Confirmado según lo reportado |
| Acceso público | Abrir la URL HTTPS temporal | Pantalla de inicio de sesión de n8n disponible | Confirmado según lo reportado |
| Telegram Trigger | Enviar `/start` | El trigger recibe el mensaje | Confirmado según lo reportado |
| Menú | Abrir el menú desde Telegram | Se muestran los botones de pago y estacionamiento | Confirmado según lo reportado |
| Crear y recuperar sesión | Seleccionar Pago de alícuotas y enviar un segundo mensaje | Se crea la sesión y la siguiente ejecución recupera `PAYMENT/WAITING_CEDULA` | Pendiente |
| Cédula corta | Enviar `12345` en `WAITING_CEDULA` | Informa del error, vuelve a pedir el dato y mantiene el estado | Pendiente |
| Cédula de diez dígitos | Enviar el texto ficticio ` 0000000000 ` | Acepta el formato y guarda el texto sin espacios y con los ceros | Pendiente |
| Avance de estado | Consultar la sesión después de una cédula ficticia aceptada | El estado pasa a `WAITING_NAME` y se solicita el nombre completo | Pendiente |
| Reiniciar | Enviar `/start` desde una sesión con borrador | Limpia los datos temporales, vuelve a `MENU` y muestra ambos botones | Pendiente |
| Cambiar de módulo | Seleccionar estacionamiento desde pago | Borra el borrador de pago, cambia a `PARKING/PARKING_MENU` y muestra la respuesta provisional | Pendiente |
| Aislar sesiones | Alternar mensajes de dos chats de prueba | Cada conversación conserva sus propios datos y estado | Pendiente |
| Ejecución publicada | Enviar `/start` con el workflow publicado y sin escucha manual | El bot responde mediante el webhook de producción | Pendiente |

### Siguiente paso

Verificar los casos pendientes de la Fase 2.1 con datos ficticios y registrar los resultados. Después de la verificación y con autorización, iniciar la Fase 2.2 para validar y guardar el nombre y solicitar el departamento. Siguen por definir el origen de la fecha del pago y los requisitos específicos de reservas.

## 30 de noviembre de 2026 · Documentación y portabilidad de la demo v1.0

- Cerrado el desarrollo funcional según el alcance entregado. La demo reporta pagos en Google Sheets y reserva estacionamientos. La etiqueta `v1.0.0` apunta a `bf83bd7`.
- Confirmados n8n e imagen Docker 2.49.6, SQLite, montajes persistente y de recursos, zona horaria `America/Guayaquil` y `N8N_WEBHOOK_URL`. Docker carece de una clave externa configurada. Compose fija la imagen y el nombre de proyecto para conservar el nombre del volumen en otro equipo.
- Con autorización se detuvo temporalmente n8n y se copiaron en solo lectura el volumen y `./data` mediante Alpine. Los archivos privados quedaron fuera del repositorio. El respaldo de n8n mide 12.523.650 bytes y el de recursos 10.440 bytes. La lectura de ambos archivos y sus SHA-256 fue satisfactoria. El archivo de n8n incluye SQLite y `config`. Tras reiniciar, Docker reportó `running` y `/healthz` devolvió HTTP 200.
- Preparados los scripts de respaldo, restauración, arranque y parada y la guía de migración. Verificados el análisis sintáctico de PowerShell, la configuración de Compose, la imagen efectiva y el rechazo de un destino o respaldo existente. La extracción se probó en Alpine aislado con archivos ficticios. Inicio y parada se revisaron con `-WhatIf`.
- Pendientes en el equipo de destino la restauración completa, el registro del webhook, `/start`, el acceso OAuth y el recorrido de presentación con datos ficticios.
