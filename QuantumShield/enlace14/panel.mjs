import {prepare,verify} from './unido.mjs';
import {filenames} from './restaurar.mjs';
let job=null;
function purge(){job?.clear();job=null;$('readback').value='';$('disk').hidden=true;$('outputs').replaceChildren();$('go').disabled=false}
const $=id=>document.getElementById(id);
let current,revision=0;
function reset(){
 purge();revision++;current=null;$('state').textContent='';$('files').hidden=true;$('pinOut').textContent='';
 document.querySelectorAll('input').forEach(x=>{x.value='';x.checked=false});
 $('go').disabled=false;const mac=$('mode').value==='mac';
 $('mac').hidden=!mac;$('x1').hidden=mac;$('go').textContent=mac?'Recuperar y firmar':'Comprobar las dos firmas';
}
$('mode').onchange=$('clear').onclick=reset;
window.addEventListener('pagehide',reset);
async function read(id,max){
 const f=$(id).files[0];if(!f||f.size>max||!f.size)throw Error();
 return new Uint8Array(await f.arrayBuffer());
}
$('go').onclick=async()=>{
 if($('go').disabled)return;
 purge();const r=++revision,local=$('mode').value==='mac',pass=$('pass').value;
 $('pass').value='';current=null;$('files').hidden=true;$('pinOut').textContent='';
 $('go').disabled=true;$('state').textContent='Comprobando…';
 try{
  const ref=await read('ref',2004);
  if(r!==revision)return;
  if(local){
   const inputs=await Promise.all([read('packet',1124414),read('small',2048),read('medium',2048),read('large',2048),read('latest',2048),read('f13',2048)]);
   if(r!==revision)return;
   const next=await prepare(inputs[0],ref,pass,inputs.slice(1));
   if(r!==revision){next.clear();return}
   job=next;
   $('disk').hidden=false;
   filenames.forEach((name,i)=>{
    const button=document.createElement('button');
    button.textContent=name;button.type='button';button.dataset.sample=String(i);
    button.onclick=()=>{if(job===next)download(job.files[i],name)};
    $('outputs').append(button);
   });
   $('state').textContent='4 de 4 muestras recuperadas en memoria. Guarda las cuatro en una carpeta vacía y vuelve a seleccionarlas. El primer archivo debe pesar 0 bytes.';
  }else{
   const result=await verify(await read('receipt',16384),ref,$('pin').value,$('confirmed').checked);
   if(r!==revision)return;
   $('state').textContent='Dos firmas válidas para M1-01. Cuatro huellas coinciden tras la relectura declarada. Declaraciones coincidentes de 127, 500, 1.000, 2.000 y 5.000 resultados · Darwin arm64 · Python '+result.python+'. Identificador de retorno '+result.id;
  }
 }catch{if(r===revision)$('state').textContent='No se pudo verificar. Revisa el lote M1-01 y los informes originales de Darwin arm64, la frase o la huella de firma.'}
 finally{if(r===revision)$('go').disabled=!!job}
};
function download(data,name){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
$('finish').onclick=async()=>{
 const selected=Array.from($('readback').files),j=job,r=revision;
 if(!j||$('finish').disabled)return;
 $('finish').disabled=true;
 try{
  if(selected.length!==4)throw Error();
  const copy=await Promise.all(filenames.map(async(name,i)=>{
   const file=selected.find(f=>f.name===name);
   if(!file||file.size!==j.files[i].length)throw Error();
   return new Uint8Array(await file.arrayBuffer())
  }));
  if(r!==revision)return;
  try{current=await j.finish(copy)}finally{for(const b of copy)b.fill(0)}
  if(r!==revision){current=null;return}
  purge();$('files').hidden=false;$('pinOut').textContent=current.pin;
  $('state').textContent='Relectura correcta de 4 archivos, 1 114 173 bytes. Cinco informes coincidentes. Guarda el retorno y confirma la huella de firma por separado.';
 }catch{if(r===revision)$('state').textContent='No se generó un retorno. Selecciona las cuatro descargas originales con los nombres indicados y sin cambios.'}
 finally{$('finish').disabled=false}
};
$('send').onclick=()=>{if(current)download(current.bundle,'M1-01.qs14')};
reset();
