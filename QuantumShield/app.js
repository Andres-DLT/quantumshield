import { generar, guardar, maximo as tope } from './motor.js';
import { cifrarConNombre, abrirArchivo, extraConNombre } from './archivo.js';
import { abrirCopia, comprobarRespaldo, fraseFacil, sugerirFrase } from './respaldo.js';
const $=id=>document.getElementById(id);
const muestra=new TextEncoder().encode('QuantumShield · Archivo de prueba\nEl contenido se ha recuperado.\n');
let par,copia,archivo,comprobado=false,restaurar=false,inversa=false,ocupado=false,turno=0;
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
function sugerida(frase=''){
 $('phrase').textContent=frase;
 $('phraseBox').hidden=!frase;
}
// Solo se puede cifrar después de abrir la copia guardada con la frase.
function respaldo(ok){
 comprobado=ok;
 $('proof').reset();$('proof').hidden=ok;
 $('work').hidden=!ok;
 document.querySelector('#opened h2').textContent=ok?'Bóveda abierta':'Comprueba tu respaldo';
}
function modo(rest){
 restaurar=rest;
 $('keys').reset();
 $('create').setAttribute('aria-pressed',!rest);
 $('restore').setAttribute('aria-pressed',rest);
 $('keyField').hidden=!rest;
 $('keyFile').required=rest;
 $('repeat').hidden=rest;
 $('suggest').hidden=rest;sugerida();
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
 if(f.size>tope+(inversa?extraConNombre:0))return aviso('El archivo supera el tamaño admitido.',true);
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
 $('file').value='';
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
 respaldo(false);operacion(false);modo(true);
 $('opened').hidden=true;$('start').hidden=false;
 bloquear(false);
}
$('create').onclick=()=>modo(false);
$('restore').onclick=()=>modo(true);
$('suggest').onclick=()=>{
 const frase=sugerirFrase();
 $('pass').value=$('pass2').value=frase;
 aviso();sugerida(frase);
};
$('pass').oninput=()=>{
 if($('phraseBox').hidden)return;
 sugerida();$('pass2').value='';
};
$('keys').onsubmit=async ev=>{
 ev.preventDefault();
 if(ocupado)return;
 let frase=$('pass').value;
 if(!restaurar){
    frase=frase.normalize('NFC');
    if(Array.from(frase.trim()).length<12)return aviso('La frase debe tener al menos 12 caracteres sin contar los espacios al principio o al final.',true);
    if(frase!==$('pass2').value.normalize('NFC'))return aviso('Las frases no coinciden.',true);
    const motivo=fraseFacil(frase);
    if(motivo)return aviso(motivo,true);
 }
 const id=++turno;
 let claves,bytes;
 bloquear(true);aviso('Procesando claves…');
 try{
    if(restaurar){
       const f=$('keyFile').files[0];
       if(f?.size!==2448)throw new Error('Selecciona una copia de claves .qsk válida.');
       bytes=new Uint8Array(await f.arrayBuffer());
       claves=await abrirCopia(bytes,frase);
    }else{
       claves=await generar();
       bytes=await guardar(claves,frase);
    }
    if(turno!==id){claves.secretKey.fill(0);return}
    if(!restaurar)descargar(bytes,'claves.qsk');
    par=claves;copia=bytes;
    $('keys').reset();sugerida();
    $('start').hidden=true;$('opened').hidden=false;
    respaldo(restaurar);
    $('keyHint').textContent=restaurar?'Claves restauradas. Puedes recuperar tus archivos .qsf.':'Se ha descargado claves.qsk. Selecciónalo y escribe tu frase para confirmar que podrás recuperar tus archivos. Después podrás cifrar.';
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
$('proof').onsubmit=async ev=>{
 ev.preventDefault();
 if(ocupado||!par)return;
 const f=$('proofFile').files[0],frase=$('proofPass').value,publica=par.publicKey,id=++turno;
 bloquear(true);aviso('Comprobando el respaldo…');
 try{
    if(f?.size!==2448)throw new Error('Selecciona el archivo claves.qsk que has guardado.');
    await comprobarRespaldo(new Uint8Array(await f.arrayBuffer()),frase,publica);
    if(turno!==id)return;
    respaldo(true);operacion(false);
    $('keyHint').textContent='Respaldo comprobado. Guarda otra copia de claves.qsk fuera de este equipo y la frase en un lugar distinto.';
 }catch(e){
    if(turno===id)aviso(e.message+(e.message.startsWith('Frase incorrecta')?' Si no recuerdas la frase, cierra y crea otra bóveda. Aún no has cifrado nada.':''),true);
 }finally{
    if(turno===id){
       bloquear(false);
       if(comprobado)document.querySelector('#opened h2').focus();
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
 if(!archivo||ocupado||!par||!comprobado)return;
 const id=++turno;
 bloquear(true);aviso('Procesando archivo…');
 let datos,salida,nombre='archivo.qsf';
 try{
   datos=new Uint8Array(await archivo.arrayBuffer());
   if(turno!==id)return;
   if(inversa){
      const abierto=await abrirArchivo(par.secretKey,datos);
      salida=abierto.datos;nombre=abierto.nombre;
   }else salida=await cifrarConNombre(par.publicKey,archivo.name,datos);
   if(turno!==id)return;
   descargar(salida,nombre||'recuperado.bin');
   aviso(inversa?(nombre?'Copia recuperada como «'+nombre+'». El nombre lo eligió quien cifró el archivo.':'Copia recuperada. Este archivo no guarda su nombre. Cambia la extensión .bin por la original.'):'Archivo cifrado. Para recuperarlo elige «Descifrar» y selecciona el .qsf descargado.');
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
   const contenedor=await cifrarConNombre(temp.publicKey,'ejemplo.txt',muestra);
   const {nombre,datos:vuelta}=await abrirArchivo(temp.secretKey,contenedor);
   if(nombre!=='ejemplo.txt'||vuelta.length!==muestra.length||!vuelta.every((b,i)=>b===muestra[i]))throw new Error();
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
