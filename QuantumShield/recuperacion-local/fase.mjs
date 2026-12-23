import {strict as assert} from 'node:assert';
import {constants,copyFileSync,mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {basename} from 'node:path';
import {generar,guardar,abrir,cifrar,descifrar} from '../motor.js';
import {muestras,archivos,rechazos,sha,milis,picoRSS} from './casos.mjs';

function copiar(desde,hasta) {
  copyFileSync(desde,hasta,constants.COPYFILE_EXCL);
  assert.equal(sha(readFileSync(desde)),sha(readFileSync(hasta)));
}
function distinto(datos) {
  const copia=Uint8Array.from(datos);
  copia[copia.length-1]^=1;
  return copia;
}
async function preparar(frase) {
  const inicio=performance.now();
  for(const ruta of ['origen','respaldo','custodia']) mkdirSync(ruta);
  const par=await generar(), filas=[];
  try {
    const protegido=await guardar(par,frase);
    assert.equal(protegido.length,2448);
    assert.equal(Buffer.from(protegido.subarray(0,4)).toString(),'QSK1');
    writeFileSync('origen/copia.qsk',protegido,{flag:'wx'});
    copiar('origen/copia.qsk','custodia/copia.qsk');
    for(const [i,muestra] of muestras.entries()) {
      const claro=muestra.crear();
      assert(claro.length<=1024*1024);
      const t=performance.now();
      const archivo=await cifrar(par.publicKey,claro);
      const cifrarMs=milis(t);
      assert.equal(archivo.length,claro.length+1120);
      assert.equal(Buffer.from(archivo.subarray(0,4)).toString(),'QSF1');
      writeFileSync('origen/'+archivos[i],archivo,{flag:'wx'});
      copiar('origen/'+archivos[i],'respaldo/'+archivos[i]);
      filas.push({nombre:muestra.nombre,bytes:claro.length,bytesQSF:archivo.length,cifrarMs,huella:sha(claro)});
    }
  } finally {par.secretKey.fill(0)}
  return {filas,ms:milis(inicio),rss:picoRSS()};
}

async function restaurar(frase) {
  const inicio=performance.now(), filas=[], controles=[];
  assert(!existsSync('origen'));
  mkdirSync('destino');
  const abrirDestino=async clave=>abrir(readFileSync('destino/copia.qsk'),clave);
  async function esperado(i,promesa,mensaje) {
    await assert.rejects(promesa,mensaje);
    controles.push({caso:rechazos[i],superado:true});
  }
  await esperado(0,abrirDestino(frase),{code:'ENOENT'});
  copiar('custodia/copia.qsk','destino/copia.qsk');
  for(const f of archivos) copiar('respaldo/'+f,'destino/'+f);
  const qsk=readFileSync('destino/copia.qsk');
  await esperado(1,abrirDestino(frase+'-distinta'),/Frase incorrecta/);
  await esperado(2,abrir(distinto(qsk),frase),/Frase incorrecta/);
  await esperado(3,abrir(qsk.subarray(0,30),frase),/formato/);

  const t=performance.now();
  const par=await abrir(qsk,frase);
  const abrirCopia=milis(t);
  try {
    const fichero=readFileSync('destino/'+archivos[1]);
    const otro=await generar();
    try {
      await esperado(4,descifrar(otro.secretKey,fichero),/Clave incorrecta/);
    } finally {otro.secretKey.fill(0)}
    await esperado(5,descifrar(par.secretKey,distinto(fichero)),/Clave incorrecta/);
    for(const [i,muestra] of muestras.entries()) {
      const archivo=readFileSync('destino/'+archivos[i]);
      const inicioFila=performance.now();
      const claro=await descifrar(par.secretKey,archivo);
      const descifrarMs=milis(inicioFila);
      assert(muestra.crear().equals(claro));
      filas.push({huella:sha(claro),descifrarMs});
      claro.fill(0);
    }
  } finally {par.secretKey.fill(0)}
  return {filas,controles,abrirCopia,ms:milis(inicio),rss:picoRSS()};
}

// El orquestador crea un espacio de trabajo nuevo por ensayo. No se aceptan rutas.
let semilla;
try {
  assert(/^QS-local-[a-zA-Z0-9]{6}$/.test(basename(process.cwd())));
  const fase=process.argv[2];
  assert(['preparar','restaurar'].includes(fase));
  semilla=readFileSync(0);
  assert.equal(semilla.length,32);
  const tarea=fase==='preparar'?preparar:restaurar;
  const resultado=await tarea(semilla.toString('base64url'));
  process.stdout.write(JSON.stringify(resultado));
} catch {
  // No transferir mensajes de error que pudieran contener cadenas o búferes.
  process.stderr.write('Fallo en los controles de la fase de ensayo.\n');
  process.exitCode=1;
} finally {semilla?.fill(0)}
