// Generar Tabla de Ocupacion — reemplaza el código anterior.
const sesion = $('Consultar Sesion Horarios').first().json;
const evento = $('Telegram Trigger').first().json.callback_query;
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

const inventario = filasReales($('Consultar Inventario Diario').all())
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


// Tramos exactos con cambios de ocupación, sin cuadrícula artificial.
const puntos = [...new Set(reservasDia.flatMap(r => [r.inicio, r.fin]))].sort((a,b)=>a-b);
const tramos = [];
for (let k=0;k<puntos.length-1;k++) {
  const inicio=puntos[k], fin=puntos[k+1];
  const ocupados=activos.filter(e=>reservasDia.some(r=>r.id===e.id && inicio<r.fin && fin>r.inicio)).map(e=>e.id).sort();
  if (!ocupados.length) continue;
  const prev=tramos.at(-1);
  if (prev && prev.fin===inicio && prev.ids.join()===ocupados.join()) prev.fin=fin;
  else tramos.push({inicio,fin,ids:ocupados});
}
const lineas=tramos.map(t=>`${horaTexto(t.inicio)} - ${horaTexto(t.fin)} | ${t.ids.length}/${activos.length} ocupados | ${activos.length-t.ids.length} libres`);
let detalle=lineas.join('\n') || 'No hay reservas confirmadas en espacios activos.';
if (detalle.length>3000) detalle=detalle.slice(0,3000).replace(/\n[^\n]*$/,'')+'\n… Más rangos; consulte su horario.';
const mensaje=['📊 OCUPACIÓN DIARIA',`📅 ${fecha}`,`Espacios activos: ${activos.length}/${inventario.length}`,'','Rangos ocupados:',detalle,'','Seleccione una jornada:','🌅 Mañana: 08:00 - 13:00','🌙 Tarde/noche: 14:00 - 22:00','Para cancelar o cambiar fecha: /start.'].join('\n');
const filas=[[{text:'🌅 Mañana',callback_data:`parking:time:${token}:am:x:hours:x`},{text:'🌙 Tarde/noche',callback_data:`parking:time:${token}:pm:x:hours:x`}]];
return [{json:{chat_id:chatId,message_id:evento.message.message_id,mensaje,filas,tramos}}];
