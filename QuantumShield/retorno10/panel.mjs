import {expected, verifyReceipt, verifyMac} from './validar.mjs';
const $ = id => document.getElementById(id);
const seen = new Set();
const steps = {
  receipt:{button:'verify',controls:['ref','signed','pin','confirm'],message:'Pendiente de comprobante.'},
  epi:{button:'compare',controls:['json'],message:'Pendiente del resultado.'}
};
function status(id, t, kind='') {
  $(id).textContent=t;
  $(id).dataset.kind=kind;
}
function invalidate(id) {
  const step = steps[id];
  step.ver=Symbol();
  $(step.button).disabled=false;
  status(id,step.message);
}
function clear() {
  for(const [id,step] of Object.entries(steps)) {
    invalidate(id);
    for (const k of step.controls) $(k).value='';
  }
  $('confirm').checked=false;
}
async function bytes(f, size, exact=true) {
  if(!f)throw Error('Selecciona los archivos requeridos.');
  if(f.size===0 || (exact?f.size!==size:f.size>size))throw Error('Tamaño de archivo incorrecto.');
  return new Uint8Array(await f.arrayBuffer());
}
async function run(id) {
  const step=steps[id];
  if($(step.button).disabled)return;
  const turn=step.ver=Symbol();
  $(step.button).disabled=true;
  status(id,'Comprobando en memoria…');
  try{
    let key,msg;
    if(id==='receipt'){
      const pin=$('pin').value,confirm=$('confirm').checked;
      const [sig,ref]=await Promise.all([bytes($('signed').files[0],expected.receiptBytes),bytes($('ref').files[0],expected.referenceBytes)]);
      key=await verifyReceipt(sig,ref,pin,confirm);
      msg='Firma válida para M1-01. La clave declara 4 archivos y 1 114 173 bytes.';
    }else{
      key=verifyMac(await bytes($('json').files[0],expected.jsonMax,false));
      msg='El JSON declara Darwin arm64 y coincide con la X1 en 127 salidas, incluidas 23 abstenciones.';
    }
    if(turn!==step.ver)return;
    const repeated=seen.has(id+key);
    seen.add(id+key);
    status(id,(repeated?'Resultado ya cotejado en esta sesión. ':'')+msg,repeated?'repeat':'ok');
  }catch(e){
    if(turn===step.ver)status(id,e.constructor===Error?e.message:'No se pudo verificar. Revisa la entrega y el navegador.', 'error');
  }finally{ if(turn===step.ver)$(step.button).disabled=false; }
}
for(const [id,step] of Object.entries(steps)){
  $(step.button).onclick=()=>run(id);
  for(const k of step.controls){
    const reset=()=>{if(k==='pin'||k==='signed'||k==='ref')$('confirm').checked=false;invalidate(id)};
    $(k).addEventListener('input',reset);
    $(k).addEventListener('change',reset);
  }
}
$('clear').onclick=clear;
window.addEventListener('pagehide',clear);
clear();
