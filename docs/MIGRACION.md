# Migración de ResidencialAdm Bot v1.0

La demo usa n8n 2.49.6, SQLite y Docker Compose en Windows. El proyecto se identifica como `n8n_telegram` y monta `n8n_telegram_n8n_data` en `/home/node/.n8n` y `./data` en `/files`. El nombre del volumen se conserva aunque cambie la carpeta del clon.

## Preparar Windows

1. Instala [Docker Desktop para Windows](https://docs.docker.com/desktop/setup/install/windows-install/) y habilita WSL 2 según sus requisitos. Inicia Docker Desktop con contenedores Linux.
2. Instala [Git para Windows](https://git-scm.com/install/windows) y [Cloudflared](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/). Puedes instalarlos con Winget desde PowerShell.

~~~powershell
winget install --id Git.Git --exact
winget install --id Cloudflare.cloudflared --exact
~~~

3. Abre una terminal nueva y verifica los comandos. Clona `main`, que contiene los scripts. La etiqueta `v1.0.0` identifica el código de la demo original.

~~~powershell
docker version
docker compose version
cloudflared --version
git clone --branch main https://github.com/DarkorZ/N8N_BOT_Telegram.git N8N_Telegram
Set-Location N8N_Telegram
Copy-Item .env.example .env
docker compose config --quiet
docker compose config --images
~~~

Compose debe indicar `n8nio/n8n:2.49.6`. El editor se abre en `http://localhost:5678`. Para el webhook público, n8n introdujo `N8N_WEBHOOK_URL` en 2.30.0 y deprecó `WEBHOOK_URL` desde 2.35.0. La demo 2.49.6 utiliza `N8N_WEBHOOK_URL` y `N8N_PROXY_HOPS=1`. [Configuración oficial de n8n detrás de un proxy](https://docs.n8n.io/hosting/configuration/configuration-examples/webhook-url/)

## Transferir y restaurar

1. Para crear un respaldo nuevo en el equipo de origen, ejecuta el script durante una pausa autorizada. El script pide confirmación y vuelve a arrancar n8n si estaba en ejecución. Si ya existe un respaldo, elige otra carpeta privada con `-BackupDirectory`.

~~~powershell
.\scripts\backup-n8n.ps1
~~~

2. Transfiere la carpeta privada completa por un medio cifrado y con acceso restringido. Debe incluir `n8n_backup.tar.gz`, su archivo `.sha256`, `n8n-version.txt` y, si se generaron, `data_backup.tar.gz` y su checksum. En la otra computadora cópiala a `$env:USERPROFILE\Documents\ResidencialAdm_Backup`. Conserva la copia de origen. El respaldo incluye datos personales, usuarios y la configuración que permite descifrar las credenciales de n8n. Mantén los archivos fuera del repositorio.
3. Antes de ejecutar `docker compose up`, restaura en el Docker de destino. El script valida ambas sumas, verifica la versión exacta de n8n y exige que el contenedor y el volumen de destino todavía no existan. Si detecta una instancia existente, detente y usa un Docker de destino limpio. Si la extracción falla después de crear el volumen, conserva ese volumen para diagnóstico y solicita autorización antes de cualquier limpieza.

~~~powershell
.\scripts\restore-n8n.ps1
~~~

La base restaurada incluye workflows, Data Tables, usuarios y credenciales cifradas. Inicia sesión con la cuenta original. Si la instancia de origen usa una clave externa, transfiérela por un canal privado y configura `N8N_ENCRYPTION_KEY` con el valor original antes del primer arranque, por ejemplo mediante un `docker-compose.override.yml` privado que la inyecte desde el entorno de la sesión. Los scripts incluyen ese archivo privado si existe. Declara el valor desde la sesión con `N8N_ENCRYPTION_KEY: ${N8N_ENCRYPTION_KEY:?missing encryption key}` bajo `services.n8n.environment`. La instancia auditada usa la configuración de cifrado del volumen. [Clave de cifrado de n8n](https://docs.n8n.io/hosting/configuration/configuration-examples/encryption-key/)

## Arrancar y presentar

1. Antes de iniciar el destino, detén la demo de origen con `.\scripts\stop-demo.ps1` y cierra su túnel. Telegram admite un webhook por bot. Una instancia activa en otro equipo o la escucha de pruebas del editor puede sustituir el webhook de producción. [Telegram Trigger en n8n](https://docs.n8n.io/integrations/builtin/trigger-nodes/n8n-nodes-base.telegramtrigger/common-issues/)
2. En una terminal del destino, inicia Cloudflare Quick Tunnel y conserva abierta esa terminal. Copia la URL HTTPS temporal que aparezca. [Cloudflare Quick Tunnels](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/)

~~~powershell
cloudflared tunnel --url http://127.0.0.1:5678
~~~

3. En otra terminal del destino, desde el clon, ejecuta el script e introduce la URL del túnel cuando se solicite. El script reemplaza `N8N_WEBHOOK_URL` en `.env` y ejecuta Compose. También admite `-TunnelUrl`.

~~~powershell
.\scripts\start-demo.ps1
docker compose ps
~~~

4. Abre [n8n en localhost](http://localhost:5678). Comprueba que están presentes los workflows y las Data Tables. Publica el workflow de Telegram. Si ya está publicado y el webhook sigue apuntando al túnel anterior, despublica y vuelve a publicar para registrarlo. Envía `/start` desde Telegram para verificar el menú.
5. En la credencial de Google Sheets, verifica el acceso con la cuenta original. Si Google exige volver a autorizar, registra exactamente la **OAuth Redirect URL** que muestra n8n en el cliente OAuth de Google y conecta la misma cuenta. Confirma que la cuenta tiene acceso a la hoja prevista. Durante la validación de migración, comprueba acceso de lectura y evita confirmar un pago en la hoja administrativa. [Configuración de OAuth para Google Sheets en n8n](https://docs.n8n.io/integrations/builtin/credentials/google/oauth-single-service/)

### Checklist de presentación

- [ ] Respaldo y archivos SHA-256 transferidos y verificados por el script.
- [ ] Contenedor del origen detenido, túnel de origen cerrado y una sola instancia del bot activa.
- [ ] n8n 2.49.6 accesible en localhost y Quick Tunnel vigente.
- [ ] Workflow publicado y menú visible tras enviar `/start`.
- [ ] Credencial de Google autorizada y hoja accesible en lectura.
- [ ] Una entrada ficticia recorre las pantallas de pago hasta el resumen. La confirmación con escritura requiere una hoja de prueba autorizada.
- [ ] Una entrada ficticia recorre calendario, ocupación por rango, jornada, hora y minutos, disponibilidad, selección por texto y confirmación en el entorno de presentación.

### Problemas frecuentes

| Síntoma | Comprobación |
| --- | --- |
| Docker no responde | Inicia Docker Desktop, comprueba el motor Linux con `docker version` y usa una sesión Windows con acceso a Docker. |
| Cloudflared no aparece | Abre una terminal nueva y ejecuta `cloudflared --version`. |
| El túnel devuelve 502 | Comprueba que el servicio responde en `http://127.0.0.1:5678/healthz` y que Cloudflared usa ese puerto. |
| El bot dejó de responder tras reiniciar el túnel | Ejecuta `start-demo.ps1` con la nueva URL y vuelve a registrar el webhook publicando el workflow. |
| n8n muestra el asistente inicial | Detén el servicio y comprueba el volumen restaurado en `/home/node/.n8n` y el nombre del proyecto. |
| n8n no puede descifrar credenciales | Comprueba que la restauración incluyó el archivo interno `config` y, si corresponde, que se inyectó la clave externa original. Conserva el origen para recuperar la configuración. |
| Google muestra `redirect_uri_mismatch` | Compara la URL de redirección que muestra n8n con la URI autorizada en el cliente OAuth. |

## Detener y volver al origen

En el destino, ejecuta `.\scripts\stop-demo.ps1`, confirma la detención y pulsa **Ctrl+C** en la terminal de Cloudflared. El volumen se conserva. Si las reservas generadas durante la demo deben sobrevivir al regreso, conserva primero un respaldo privado del destino y acuerda una reconciliación de datos. Las reservas en SQLite pertenecen a la copia en la que se realizaron.

En el origen, abre un Quick Tunnel nuevo, ejecuta `.\scripts\start-demo.ps1` con esa URL y publica de nuevo el workflow si hace falta registrar el webhook. Comprueba `/start` con el destino detenido.
