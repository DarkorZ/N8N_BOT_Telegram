# Requisitos funcionales

## Menú del bot

El bot de Telegram presentará dos opciones principales, **Pago de alícuotas** y **Reserva de estacionamientos**. n8n coordinará los flujos conversacionales.

## Pago de alícuotas

El bot solicitará número de cédula, nombre del inquilino, número de departamento y valor del pago.

Cada reporte se registrará en Excel con estas columnas:

| Columna | Contenido |
| --- | --- |
| Fecha del pago | Fecha del pago reportado |
| Nombre del inquilino | Nombre indicado en la conversación |
| Número de departamento | Departamento indicado en la conversación |
| Valor del pago | Importe reportado |
| Estado de verificación | Estado del reporte |

El estado inicial será **Pendiente de verificación**. El administrador gestionará manualmente las transiciones a **Confirmado** o **No confirmado**.

La cédula se solicita durante la conversación. Las columnas de Excel se limitan a las cinco especificadas. Queda por definir cómo se determina la fecha del pago, dado que no figura entre los datos solicitados.

La demo registra reportes y excluye cobros bancarios reales y consultas de saldos pendientes.

## Reserva de estacionamientos

Se implementará un flujo conversacional de reserva después de que se definan y aprueben sus requisitos específicos.

## Integración, sesiones y navegación

| Requisito | Estado al 25/11/2026 |
| --- | --- |
| Recibir mensajes de Telegram en n8n mediante un webhook HTTPS | Recepción de `/start` comprobada. Respuestas automáticas con el workflow publicado pendientes de confirmar |
| Mostrar el menú con Pago de alícuotas y Reserva de estacionamientos | Comprobado desde Telegram mediante Reply Keyboard |
| Mantener módulo, estado y datos temporales por `chat_id` entre mensajes | Configurado visualmente en `user_sessions`. Persistencia y aislamiento pendientes de prueba |
| Reiniciar la sesión y limpiar datos temporales con `/start`; limpiar el borrador al cambiar a estacionamiento | Configurado visualmente. Pendiente de prueba |
| Retirar el teclado al solicitar cédula, validar diez dígitos y solicitar el nombre al aceptar el dato | Configurado visualmente. Aceptación, rechazo y avance de estado pendientes de prueba |
| Validar y guardar el nombre, capturar departamento y monto, y mostrar y confirmar el resumen | Pendiente |
| Registrar el reporte en Excel con verificación manual | Pendiente. El origen de la fecha sigue por definir |
| Completar la conversación de reservas | Pendiente de requisitos. La respuesta inicial es provisional |

La demo carece de integración bancaria. El estado administrativo de Excel refleja la revisión manual del reporte.
