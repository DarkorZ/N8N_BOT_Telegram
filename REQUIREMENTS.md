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
