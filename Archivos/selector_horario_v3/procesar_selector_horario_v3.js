// Procesar Selector Horario — Run Once for All Items.
const cb = $('Telegram Trigger').first().json.callback_query;
const s = $input.first().json;
const chat_id = String(cb.message.chat.id), message_id = cb.message.message_id;
const ret = (accion, campos={}) => [{json:{chat_id,message_id,accion,...campos}}];
const now=$now.setZone('America/Guayaquil');
const date=String(s.parking_date??'');
const iso=/^\d{2}\/\d{2}\/\d{4}$/.test(date)?date.split('/').reverse().join('-'):'';
const stamp=Date.parse(s.updatedAt);
const [prefix,kind,token,j,startRaw,step,value,...extra]=String(cb.data??'').split(':');
const limits={am:[480,780],pm:[840,1320]};
if(prefix!=='parking'||kind!=='time'||extra.length||!limits[j]||!Number.isFinite(stamp)||token!==stamp.toString(36)||s.module!=='PARKING'||s.state!=='PARKING_WAITING_START'||String(s.chat_id)!==chat_id||!iso||iso<now.toFormat('yyyy-MM-dd')) return ret('expirado');
const [lo,hi]=limits[j];
const integer=v=>/^\d{1,4}$/.test(v??'')?Number(v):NaN;
const start=startRaw==='x'?null:integer(startRaw);
const fmt=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const future=m=>Date.parse(`${iso}T${fmt(m)}:00-05:00`)>now.toMillis();
const goodStart=m=>Number.isInteger(m)&&m>=lo&&m<hi&&future(m);
if(start!==null&&!goodStart(start))return ret('expirado');
const good=m=>start===null?goodStart(m):Number.isInteger(m)&&m>start&&m<=hi;
const next=(t,st=step,v='x',jj=j)=>`parking:time:${token}:${jj}:${t===null?'x':t}:${st}:${v}`;
const btn=(text,st,v='x',t=start,jj=j)=>({text,callback_data:next(t,st,v,jj)});
const noop=(text='·')=>({text,callback_data:'parking:noop'});
const show=(body,buttons)=>{
  if(buttons.length>12)throw new Error('Demasiados botones');
  while(buttons.length<12)buttons.push(noop());
  const filas=Array.from({length:4},(_,i)=>buttons.slice(i*3,i*3+3));
  const mensaje=['🕐 SELECTOR DE HORARIO',`📅 ${date}`,j==='am'?'🌅 Mañana: 08:00 - 13:00':'🌙 Tarde/noche: 14:00 - 22:00',start===null?'Seleccione hora de inicio.':`Inicio: ${fmt(start)}. Seleccione hora final.`,'',body,'','Para cancelar: /start.'].join('\n');
  return ret('mostrar',{mensaje,filas});
};
const has=(h,min=0,max=59)=>Number.isInteger(h)&&h>=lo/60&&h<=hi/60&&Number.isInteger(min)&&Number.isInteger(max)&&Array.from({length:max-min+1},(_,i)=>h*60+min+i).some(good);
const back=()=>btn('↩ Horas','hours');
if(step==='hours'){
  const b=[];
  for(let h=lo/60;h<=hi/60;h++) b.push(has(h)?btn(fmt(h*60),'quick',String(h)):noop(`× ${fmt(h*60)}`));
  if(start===null){b.push(btn('🌅 Mañana','hours','x',null,'am'),btn('🌙 Tarde','hours','x',null,'pm'));}
  else b.push(btn('↩ Cambiar inicio','hours','x',null));
  return show('Elija la hora.',b);
}
if(step==='quick'){
  const h=integer(value);
  if(!has(h)) return ret('expirado');
  const b=[0,15,30,45].map(m=>good(h*60+m)?btn(fmt(h*60+m),'review',String(h*60+m)):noop(`× ${fmt(h*60+m)}`));
  b.push(btn('Otros minutos','tens',String(h)),back());
  return show(`Hora: ${String(h).padStart(2,'0')}. Elija los minutos.`,b);
}
if(step==='tens'){
  const h=integer(value);
  if(!has(h))return ret('expirado');
  const b=Array.from({length:6},(_,d)=>has(h,d*10,d*10+9)?btn(`${d}0–${d}9`,'units',`${h}-${d}`):noop('×'));
  b.push(btn('↩ Minutos','quick',String(h)),back());
  return show('Elija la decena de minutos.',b);
}
if(step==='units'){
  const [hh,dd,...rest]=String(value).split('-');const h=integer(hh),d=integer(dd);
  if(rest.length||d<0||d>5||!has(h,d*10,d*10+9))return ret('expirado');
  const b=Array.from({length:10},(_,u)=>{const m=h*60+d*10+u;return good(m)?btn(fmt(m),'review',String(m)):noop('×');});
  b.push(btn('↩ Decenas','tens',String(h)),back());
  return show('Elija el minuto exacto.',b);
}
if(step==='review'){
  const m=integer(value);
  if(!good(m))return ret('expirado');
  return show(start===null?`Hora de inicio: ${fmt(m)}`:`Rango: ${fmt(start)} - ${fmt(m)}`,[btn(start===null?'✅ Confirmar inicio':'✅ Consultar rango',start===null?'hours':'commit',start===null?'x':String(m),start===null?m:start),btn('↩ Cambiar hora','hours')]);
}
if(step==='commit'){
  const end=integer(value);
  if(start===null||!good(end))return ret('expirado');
  return ret('consultar',{parking_date:date,parking_start:fmt(start),parking_end:fmt(end),jornada:j,token});
}
return ret('expirado');
