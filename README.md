# ResidencialAdm Bot

Demo funcional de administración residencial en Telegram. Permite reportar pagos de alícuotas a Google Sheets y reservar estacionamientos mediante un calendario interactivo y un selector de horarios.

## Instalación y migración en Windows

La demo usa Docker Desktop, Docker Compose, Cloudflared y n8n 2.49.6. Clona el repositorio, copia `.env.example` a `.env` y sigue la [guía de migración](docs/MIGRACION.md) para restaurar los archivos privados antes de iniciar n8n. Accede a la interfaz en [localhost:5678](http://localhost:5678).

La etiqueta `v1.0.0` identifica el cierre funcional en `bf83bd7`. Los scripts de portabilidad se encuentran en `main`. El respaldo del volumen contiene la instancia completa y debe transferirse por un canal privado.

## Documentación

- [Migración y presentación](docs/MIGRACION.md)
- [Arquitectura técnica](ARCHITECTURE.md)
- [Requisitos funcionales](REQUIREMENTS.md)
- [Hoja de ruta](ROADMAP.md)
- [Registro de avances y pruebas](PROGRESS.md)
- [Reglas del proyecto](AGENTS.md)
