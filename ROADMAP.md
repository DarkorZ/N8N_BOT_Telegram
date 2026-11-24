# Hoja de ruta

Cada fase requiere pruebas antes del cierre y autorización antes de iniciar la siguiente.

| Fase | Alcance propuesto | Verificación |
| --- | --- | --- |
| 0. Preparación | Documentación, repositorio local y exclusiones de Git | Revisar la raíz, la rama, los archivos visibles y las reglas de exclusión |
| 1. Entorno y menú | Preparar n8n local con Docker Compose y conectar Telegram. Separar el menú de los módulos funcionales | Abrir el menú desde Telegram y comprobar que se muestran ambas opciones |
| 2. Reporte de alícuotas | Confirmar la regla para la fecha, implementar la conversación y registrar los reportes en Excel | Registrar un reporte ficticio y comprobar las columnas, el estado inicial y la edición manual del estado |
| 3. Reserva de estacionamientos | Definir y aprobar requisitos, e implementar el flujo de reservas | Ejecutar los escenarios acordados al aprobar los requisitos |
| 4. Validación de la demo | Probar los módulos en conjunto y documentar la operación local | Recorrer de extremo a extremo las funciones aprobadas con datos ficticios |
