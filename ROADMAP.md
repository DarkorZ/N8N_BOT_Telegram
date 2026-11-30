# Hoja de ruta

Cada fase requiere pruebas antes del cierre y autorización antes de iniciar la siguiente. Estado al 25 de noviembre de 2026.

| Fase | Estado y alcance | Verificación |
| --- | --- | --- |
| 0. Preparación | Completada. Requisitos, alcance de la demo, reglas, exclusiones y publicación inicial del repositorio | Referencia local `b4c1677`, rama `main` |
| 1. Entorno y menú | Docker Compose, n8n local, bot, túnel y menú de dos opciones operativos según las pruebas reportadas. Ramas provisionales incorporadas. Revisión final y versionado pendientes | Revisar la configuración local y el historial de pruebas del túnel, `/start` y ambos botones |
| 2. Reporte de alícuotas | En desarrollo. Falta definir el origen de la fecha, completar la conversación y registrar reportes en Excel | Registrar un reporte ficticio y verificar las cinco columnas, el estado inicial y su edición manual |
| 2.1. Sesiones y captura de cédula | Data Table, reinicio, enrutamiento, captura de cédula y solicitud del nombre configurados visualmente. Integración pendiente de confirmar | Ejecutar los casos pendientes del [registro de avances](PROGRESS.md) |
| 2.2. Captura de nombre | Siguiente objetivo, sujeto a la verificación de 2.1 y autorización. Validar y guardar el nombre, y solicitar el departamento | Probar un nombre ficticio y comprobar la transición a `WAITING_APARTMENT` |
| 3. Reserva de estacionamientos | Pendiente de definir y aprobar requisitos. Existe una rama provisional en el menú | Ejecutar los escenarios aprobados para reservas |
| 4. Validación de la demo | Pendiente de pruebas integrales y preparación de la entrega | Recorrer de extremo a extremo las funciones aprobadas con datos ficticios |

Después de la Fase 2.2 quedan por desarrollar la captura del departamento y el monto, el resumen, la confirmación del reporte y su registro en Excel. La exportación y el versionado del workflow quedan para una etapa posterior con autorización explícita.
