# N8N_BOT_Telegram

Demo funcional de administración residencial mediante Telegram y n8n. El objetivo es recibir reportes de pagos de alícuotas para su revisión manual y, en una etapa posterior, gestionar reservas de estacionamientos.

## Arquitectura y entorno

Telegram entrega mensajes por HTTPS a un Cloudflare Quick Tunnel. El túnel los reenvía a n8n en Docker Desktop mediante Docker Compose. n8n conserva las sesiones en una Data Table y usa SQLite con un volumen Docker persistente. El entorno de referencia es Windows, Visual Studio Code y PowerShell, con zona horaria `America/Guayaquil`.

## Instalación y ejecución local

1. Con Docker Desktop iniciado, copia `.env.example` a `.env` si el archivo privado todavía no existe.
2. Si necesitas recibir mensajes desde Telegram, instala Cloudflared y ejecuta `cloudflared tunnel --url http://127.0.0.1:5678` en una terminal aparte. En el `.env` privado, configura `N8N_WEBHOOK_URL` con la URL HTTPS vigente del túnel.
3. Ejecuta los siguientes comandos desde la raíz del repositorio.

```powershell
docker compose config --quiet
docker compose pull
docker compose up -d
docker compose ps
```

4. Abre [n8n en localhost](http://localhost:5678), configura la credencial del bot en n8n y consulta la arquitectura para reproducir manualmente el workflow cuando corresponda. Mantén Docker y Cloudflared en ejecución para recibir mensajes.

## Estado al 25 de noviembre de 2026

- Fase 0 completada. La Fase 1 tiene infraestructura y menú probados según los resultados del desarrollo, con revisión final y versionado pendientes.
- La Fase 2.1 tiene el flujo de sesiones y captura de cédula configurado visualmente. Las pruebas de integración están pendientes.
- El registro en Excel y el flujo completo de estacionamiento siguen pendientes. La rama de estacionamiento ofrece una respuesta provisional.

El workflow vive en la instancia local. Aún no existe un respaldo versionado del workflow en GitHub. La documentación Markdown sirve como referencia para reconstruirlo manualmente.

## Documentación

- [Arquitectura técnica](ARCHITECTURE.md)
- [Requisitos funcionales](REQUIREMENTS.md)
- [Hoja de ruta](ROADMAP.md)
- [Registro de avances y pruebas](PROGRESS.md)
- [Reglas del proyecto](AGENTS.md)
