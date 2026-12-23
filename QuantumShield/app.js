import { generar, guardar, abrir, cifrar, descifrar } from './motor.js';
const $=id=>document.getElementById(id);
const muestra=new TextEncoder().encode('QuantumShield · Archivo de prueba\nEl contenido se ha recuperado.\n');
const tope=10*1024*1024;
let par,copia,archivo,restaurar=false,inversa=false,ocupado=false,turno=0;
function aviso(texto='',error=false){
 $('feedback').textContent=texto;$('feedback').hidden=!texto;
 $('feedback').classList.toggle('error',error);
}
function descargar(bytes,nombre){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
 a.download=nombre;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function modo(rest){
 restaurar=rest;
 $('keys').reset();
 $('create').setAttribute('aria-pressed',!rest);
 $('restore').setAttribute('aria-pressed',rest);
 $('keyField').hidden=!rest;
 $('keyFile').required=rest;
 $('repeat').hidden=rest;
 $('pass2').required=!rest;
 $('hint').textContent=rest?'Selecciona tu archivo de claves y escribe la frase exacta, incluidos los espacios.':'Crea una frase para proteger el archivo de claves que vas a descargar. Necesitarás ambos para volver a abrir la bóveda.';
 $('enter').querySelector('span').textContent=rest?'Abrir con mis claves':'Crear y descargar claves';
 aviso();
}
function elegir(f){
 aviso();
 archivo=null;
 $('go').disabled=true;
 $('dropTitle').textContent=inversa?'Elegir archivo cifrado (.qsf)':'Elegir archivo de prueba';
 $('dropInfo').textContent=inversa?'O arrástralo aquí':'O arrástralo aquí · Hasta 10 MiB';
 if(!f)return;
 if(f.size>tope+(inversa?1120:0))return aviso('El archivo supera el tamaño admitido.',true);
 if(inversa&&f.size<1120)return aviso('Selecciona un archivo .qsf válido.',true);
 archivo=f;
 $('dropTitle').textContent=f.name;
 $('dropInfo').textContent=f.size.toLocaleString('es-ES')+' bytes · Pulsa para cambiar';
 $('go').disabled=false;
}
function operacion(dec){
 inversa=dec;
 $('seal').setAttribute('aria-pressed',!dec);
 $('unseal').setAttribute('aria-pressed',dec);
 $('file').value='';$('file').accept=dec?'.qsf':'';
 $('file').setAttribute('aria-label',dec?'Seleccionar archivo cifrado':'Seleccionar archivo de prueba');
 $('sample').hidden=dec;
 $('go').querySelector('span').textContent=dec?'Descifrar y descargar':'Cifrar y descargar';
 elegir(null);
}
function bloquear(activo){
 ocupado=activo;
 document.querySelector('section').inert=activo;
 $('demo').disabled=activo;
}
function limpiar(){
 turno++;par?.secretKey.fill(0);par=null;
 copia?.fill(0);copia=null;
 operacion(false);modo(true);
 $('opened').hidden=true;$('start').hidden=false;
 bloquear(false);
}
$('create').onclick=()=>modo(false);
$('restore').onclick=()=>modo(true);
$('keys').onsubmit=async ev=>{
 ev.preventDefault();
 if(ocupado)return;
 const frase=$('pass').value;
 if(Array.from(frase.trim()).length<12)return aviso('La frase debe tener al menos 12 caracteres sin contar los espacios al principio o al final.',true);
 if(!restaurar&&frase!==$('pass2').value)return aviso('Las frases no coinciden.',true);
 const id=++turno;
 let claves,bytes;
 bloquear(true);aviso('Procesando claves…');
 try{
    if(restaurar){
       const f=$('keyFile').files[0];
       if(f?.size!==2448)throw new Error('Selecciona una copia de claves .qsk válida.');
       bytes=new Uint8Array(await f.arrayBuffer());
       claves=await abrir(bytes,frase);
    }else{
       claves=await generar();
       bytes=await guardar(claves,frase);
    }
    if(turno!==id){claves.secretKey.fill(0);return}
    if(!restaurar)descargar(bytes,'claves.qsk');
    par=claves;copia=bytes;
    $('keys').reset();
    $('start').hidden=true;$('opened').hidden=false;
    $('keyHint').textContent=restaurar?'Claves restauradas. Puedes recuperar tus archivos .qsf.':'Comprueba que has guardado claves.qsk. Sin ese archivo y tu frase no podrás volver a abrir la bóveda.';
    operacion(restaurar);
 }catch(e){
    claves?.secretKey.fill(0);
    if(turno===id)aviso(e.message,true);
 }finally{
    if(turno===id){
       bloquear(false);
       if(par)document.querySelector('#opened h2').focus();
    }
 }
};
$('exit').onclick=()=>{limpiar();$('restore').focus()};
window.addEventListener('pagehide',limpiar);
$('copy').onclick=()=>descargar(copia,'claves.qsk');
$('seal').onclick=()=>operacion(false);
$('unseal').onclick=()=>operacion(true);
$('sample').onclick=()=>elegir(new File([muestra],'ejemplo.txt'));
$('file').onchange=()=>elegir($('file').files[0]);
$('area').ondragover=e=>{e.preventDefault();$('area').classList.add('hover')};
$('area').ondragleave=()=>$('area').classList.remove('hover');
$('area').ondrop=e=>{
 e.preventDefault();$('area').classList.remove('hover');
 if(!ocupado){$('file').value='';elegir(e.dataTransfer.files[0])}
};
$('go').onclick=async()=>{
 if(!archivo||ocupado||!par)return;
 const id=++turno;
 bloquear(true);aviso('Procesando archivo…');
 let datos,salida;
 try{
   datos=new Uint8Array(await archivo.arrayBuffer());
   if(turno!==id)return;
   salida=inversa?await descifrar(par.secretKey,datos):await cifrar(par.publicKey,datos);
   if(turno!==id)return;
   descargar(salida,inversa?'recuperado.bin':'archivo.qsf');
   aviso(inversa?'Copia recuperada. Cambia la extensión .bin por la original (.txt para el ejemplo).':'Archivo cifrado. Para recuperarlo elige «Descifrar» y selecciona el .qsf descargado.');
 }catch(e){if(turno===id)aviso(e.message,true)}
 finally{datos?.fill(0);salida?.fill(0);if(turno===id)bloquear(false)}
};
$('demo').onclick=async()=>{
 if(ocupado)return;
 $('demo').disabled=true;
 $('result').hidden=false;$('result').textContent='Verificando…';
 let temp;
 try{
   temp=await generar();
   const contenedor=await cifrar(temp.publicKey,muestra);
   const vuelta=await descifrar(temp.secretKey,contenedor);
   if(vuelta.length!==muestra.length||!vuelta.every((b,i)=>b===muestra[i]))throw new Error();
   $('result').innerHTML='<strong>Copia idéntica al original</strong>'+muestra.length+' bytes originales → '+contenedor.length+' cifrados → '+vuelta.length+' recuperados.';
 }catch{
   $('result').textContent='La demostración no se completó. Usa un navegador actualizado con Web Crypto.';
 }finally{temp?.secretKey.fill(0);$('demo').disabled=ocupado}
};
$('guide').onclick=()=>$('help').showModal();
document.querySelector('.close').onclick=()=>$('help').close();
if(!window.crypto?.subtle){
 $('keys').inert=true;$('demo').disabled=true;
 $('create').disabled=true;$('restore').disabled=true;
 aviso('Web Crypto no está disponible. Abre el HTML descargado en un navegador actualizado o utiliza HTTPS.',true);
}
