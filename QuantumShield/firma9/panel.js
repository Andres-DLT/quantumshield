import {emitir,comprobar,size} from './acuse.mjs';
import {huella,validar} from '../referencia-local/pin.mjs';
import {crear,recuperar,paqueteBytes,controlBytes} from '../traslado-local/traslado.mjs';
const $=s=>document.querySelector('#tr-'+s);
let current,version=0;
function reset(){
 version++;current=null;$('pin9').textContent='';$('emisor').hidden=true;$('recibo').hidden=true;$('recibo').style.display='none';$('recibo').onclick=null;$('huella').textContent='';
 for(const x of $('datos').querySelectorAll('input'))x.value='';$('descargas').hidden=true;
 $('datos').disabled=false;$('estado').textContent='';$('estado').hidden=true;
}
function info(s){$('estado').textContent=s;$('estado').hidden=false}
async function run(send){
 if($('datos').disabled)return;
 const pass=$('clave').value,copy=$('repite').value;
 $('clave').value='';$('repite').value='';
 current=null;$('pin9').textContent='';$('emisor').hidden=true;$('recibo').hidden=true;$('recibo').style.display='none';$('recibo').onclick=null;$('huella').textContent='';$('descargas').hidden=true;
 if(Array.from(pass.trim()).length<16||send&&copy!==pass)return info('Usa al menos 16 caracteres y repite la frase al preparar el envío.');
 const turn=++version;
 $('datos').disabled=true;info('Verificando el lote…');
 try{
  if(send){
   const result=await crear(pass),pin=await huella(result.control);
   if(turn!==version)return;
   $('huella').textContent=pin;current=result;$('descargas').hidden=false;
   info('Cuatro muestras verificadas. Descarga los dos componentes y sepáralos antes de trasladarlos.');
  }else{
   const p=$('paquete').files[0],c=$('control').files[0];
   if(p?.size!==paqueteBytes||c?.size!==controlBytes)throw Error();
   const pin=$('esperada').value;$('esperada').value='';
   const control=await validar(new Uint8Array(await c.arrayBuffer()),pin);
   if(turn!==version)return;
   const result=await recuperar(new Uint8Array(await p.arrayBuffer()),control,pass);
   if(turn!==version)return;
   const {data:report,pin:firma}=await emitir(pin.replace(/ /g,'').toLowerCase(),result);
   if(turn!==version)return;
   $('pin9').textContent=firma;$('emisor').hidden=false;
   $('recibo').hidden=false;$('recibo').style.display='inline-block';
   $('recibo').onclick=()=>{
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([report],{type:'application/octet-stream'}));
    link.download='comprobante-ensayo.qsc';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
   };
   if(turn===version)info('Firma y copia verificadas. Recuperados 4 de 4 archivos · 1 114 173 bytes idénticos.');
  }
 }catch{if(turn===version)info('No se pudo verificar el traslado. Revisa la huella, los dos archivos y la frase de prueba.')}
 finally{if(turn===version){$('datos').disabled=false;$('paquete').value='';$('control').value=''}}
}
for(const [id,k,ext] of [['p','paquete','qst'],['c','control','qsr']])$(id).onclick=()=>{
 if(!current)return;
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([current[k]],{type:'application/octet-stream'}));a.download='ensayo.'+ext;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
$('crear').onclick=()=>run(true);$('abrir').onclick=()=>run(false);$('cerrar').onclick=reset;
window.addEventListener('pagehide',reset);
$('modo').onchange=()=>{const mode=$('modo').value;reset();$('muestra').hidden=mode!=='origen';$('destino').hidden=mode!=='destino';$('revisar').hidden=mode!=='verificar';$('frase').hidden=mode==='verificar'};
$('validar').onclick=async()=>{
 if($('datos').disabled)return;
 const turn=++version,ref=$('original').files[0],file=$('firmado').files[0],pin=$('destinatario').value;
 $('datos').disabled=true;
 info('Comprobando firma…');
 try{
  if(ref?.size!==controlBytes||file?.size!==size)throw Error();
  await comprobar(await file.arrayBuffer(),await ref.arrayBuffer(),pin);
  if(turn===version)info('Firma válida para el lote original y la huella confirmada. Declaración de 4 archivos y 1 114 173 bytes.');
 }catch{if(turn===version)info('No se pudo verificar la firma. Revisa lote, comprobante y huella del destino.')}
 finally{if(turn===version){$('datos').disabled=false;for(const id of ['original','firmado','destinatario'])$(id).value=''}}
};
