import {make,verify} from './unido.mjs';
const $=id=>document.getElementById(id);
let current,revision=0;
function reset(){
 revision++;current=null;$('state').textContent='';$('files').hidden=true;$('pinOut').textContent='';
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
 const r=++revision,local=$('mode').value==='mac',pass=$('pass').value;
 $('pass').value='';current=null;$('files').hidden=true;$('pinOut').textContent='';
 $('go').disabled=true;$('state').textContent='Comprobando…';
 try{
  const ref=await read('ref',2004);
  if(r!==revision)return;
  if(local){
   const inputs=await Promise.all([read('packet',1124414),read('small',2048),read('medium',2048),read('large',2048),read('latest',2048),read('f13',2048)]);
   if(r!==revision)return;
   const result=await make(inputs[0],ref,pass,inputs.slice(1));
   if(r!==revision)return;
   current=result;$('pinOut').textContent=result.pin;$('files').hidden=false;
   $('state').textContent='4 de 4 muestras recuperadas · 1 114 173 bytes. Cinco informes coincidentes. Guarda el retorno y confirma la huella por separado.';
  }else{
   const result=await verify(await read('receipt',16384),ref,$('pin').value,$('confirmed').checked);
   if(r!==revision)return;
   $('state').textContent='Dos firmas válidas para M1-01. Declaraciones coincidentes de 127, 500, 1.000, 2.000 y 5.000 resultados · Darwin arm64 · Python '+result.python+'. Identificador de retorno '+result.id;
  }
 }catch{if(r===revision)$('state').textContent='No se pudo verificar. Revisa el lote M1-01 y los informes originales de Darwin arm64, la frase o la huella de firma.'}
 finally{if(r===revision)$('go').disabled=false}
};
for(const [id,k,ext] of [['send','bundle','qs13'],['old','receipt','qsc']])$(id).onclick=()=>{
 if(!current)return;
 const a=document.createElement('a');a.download='M1-01.'+ext;a.href=URL.createObjectURL(new Blob([current[k]],{type:'application/octet-stream'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
};
reset();
