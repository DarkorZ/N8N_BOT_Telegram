// Calcular Disponibilidad Selector — Run Once for All Items.
const sesion = $('Consultar Sesion Callback').first().json;
const evento = $('Telegram Trigger').first().json.callback_query;
const seleccion = $('Procesar Selector Horario').first().json;
const limpiar = v => String(v ?? '').trim();
const fecha = limpiar(sesion.parking_date);
const ahora = $now.setZone('America/Guayaquil');
const formatoHora = /^([01]\d|2[0-3]):[0-5]\d$/;

function fechaISO(v) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(v)) return null;
  const [d, m, a] = v.split('/');
  const iso = `${a}-${m}-${d}`;
  const ms = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === iso
    ? iso : null;
}

const iso = fechaISO(fecha);
const marca = Date.parse(sesion.updatedAt);
if (!evento?.message?.chat?.id || !evento?.message?.message_id) {
  throw new Error('No se recibió un Callback Query de un mensaje de Telegram');
}
const chatId = String(evento.message.chat.id);

if (
  sesion.module !== 'PARKING' ||
  sesion.state !== 'PARKING_WAITING_START' ||
  String(sesion.chat_id) !== chatId ||
  !iso || iso < ahora.toFormat('yyyy-MM-dd') ||
  !Number.isFinite(marca)
) {
  throw new Error('Sesion o fecha no valida para consultar horarios');
}

const token = marca.toString(36);

// 2. Leer inventario y reservas, ignorando filas vacias
function filasReales(items) {
  return items.map(i => i.json ?? {}).filter(fila =>
    Object.entries(fila).some(([k, v]) => k !== 'row_number' && limpiar(v) !== '')
  );
}

const inventario = filasReales($('Consultar Inventario Selector').all())
  .map(fila => ({
    id: limpiar(fila.ID).toUpperCase(),
    estado: limpiar(fila.Estado).toLowerCase()
  }));

if (!inventario.length || inventario.some(e => !e.id || !['activo','inactivo'].includes(e.estado)) ||
    new Set(inventario.map(e => e.id)).size !== inventario.length) {
  throw new Error('Inventario vacio, incompleto o con IDs repetidos');
}

const activos = inventario.filter(e => e.estado === 'activo');
const reservasDia = [];

function minutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

function horaTexto(m) {
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

for (const r of filasReales($input.all())) {
  const status = limpiar(r.Status).toLowerCase();
  if (status === 'cancelada') continue;
  const id = limpiar(r.ID_Reserva);
  const dia = limpiar(r.Fecha_Reserva);
  const espacio = limpiar(r.Estacionamiento).toUpperCase();
  const i = limpiar(r.Hora_Inicio);
  const f = limpiar(r.Hora_Fin);
  if (status !== 'confirmada' || !id || !espacio || !fechaISO(dia) ||
      !formatoHora.test(i) || !formatoHora.test(f) || i >= f) {
    throw new Error(`Reserva invalida en Sheets: ${id || 'Sin ID'}`);
  }
  if (!inventario.some(e => e.id === espacio)) throw new Error(`Reserva con estacionamiento desconocido: ${id}`);
  if (dia === fecha) reservasDia.push({ id: espacio, inicio: minutos(i), fin: minutos(f) });
}


const i=seleccion.parking_start,f=seleccion.parking_end;
const limites={am:[480,780],pm:[840,1320]};
const rango=limites[seleccion.jornada];
if(seleccion.token!==token||seleccion.parking_date!==fecha||!rango||!formatoHora.test(i)||!formatoHora.test(f)||i>=f||minutos(i)<rango[0]||minutos(f)>rango[1]||Date.parse(`${iso}T${i}:00-05:00`)<=ahora.toMillis())throw new Error('Rango o sesion ya no valida');
const libres=activos.filter(e=>!reservasDia.some(r=>r.id===e.id&&minutos(i)<r.fin&&minutos(f)>r.inicio)).map(e=>e.id).sort();
const mensaje=['🚗 DISPONIBILIDAD',`📅 ${fecha}`,`🕐 ${i} - ${f}`,'',libres.length?'Espacios libres durante todo el rango:':'No hay un espacio libre durante todo el rango.',...libres.map(id=>`🟢 ${id}`),'',libres.length?'Escriba el código del estacionamiento que desea (ejemplo: '+libres[0]+').':'Seleccione otro horario.', 'Para cancelar: /start.'].join('\n');
const filas=Array.from({length:4},()=>Array.from({length:3},()=>({text:'·',callback_data:'parking:noop'})));
filas[0][0]={text:'🌅 Mañana',callback_data:`parking:time:${token}:am:x:hours:x`};filas[0][1]={text:'🌙 Tarde/noche',callback_data:`parking:time:${token}:pm:x:hours:x`};
return [{json:{chat_id:chatId,message_id:evento.message.message_id,parking_date:fecha,parking_start:i,parking_end:f,hay_disponibilidad:libres.length>0,libres,mensaje,filas}}];
