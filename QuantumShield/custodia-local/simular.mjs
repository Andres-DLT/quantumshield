import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { abrir, generar, guardar, cifrar, descifrar } from '../motor.js';
import { muestras, milis } from '../recuperacion-local/casos.mjs';
import { rotar, copiar, descartar, iguales, sinCambios, liberarPar } from './rotar.mjs';

function frase() {
  const bytes = randomBytes(32);
  try { return bytes.toString('base64url'); }
  finally { bytes.fill(0); }
}

function exigir(correcto) {
  if (!correcto) throw new Error('Control del simulacro incumplido.');
}

async function preparar(clave) {
  const par = await generar();
  const lote = { archivos: [] };
  try {
    lote.respaldo = await guardar(par,clave);
    for (const ejemplo of muestras) {
      const datos = ejemplo.crear();
      try { lote.archivos.push(await cifrar(par.publicKey,datos)); }
      finally { datos.fill(0); }
    }
    return lote;
  } catch (error) {
    descartar(lote);
    throw error;
  } finally {
    liberarPar(par);
  }
}

const errorQSF = 'Clave incorrecta o archivo cifrado dañado.';
const errorQSK = 'Frase incorrecta o archivo de claves dañado.';
const errorLote = 'El lote reabierto no coincide con las muestras de referencia.';

async function exigirRechazo(operacion,mensaje,liberar) {
  let salida;
  try { salida = await operacion(); }
  catch (error) {
    exigir(error instanceof Error && error.message === mensaje && salida === undefined);
    return 1;
  }
  liberar(salida);
  throw new Error('Una prueba negativa produjo una salida.');
}

async function falloTardio(lote,a,b,duplicado) {
  const prueba = copiar(lote);
  let testigo;
  try {
    const ultimo = prueba.archivos.at(-1);
    if (duplicado) {
      ultimo.fill(0);
      prueba.archivos[prueba.archivos.length-1] = new Uint8Array(prueba.archivos[0]);
    } else {
      ultimo[ultimo.length-1] ^= 1;
    }
    testigo = copiar(prueba);
    const rechazo = await exigirRechazo(() => rotar(prueba,a,b),duplicado ? errorLote : errorQSF,descartar);
    exigir(sinCambios(prueba,testigo));
    return rechazo;
  } finally {
    descartar(prueba);
    descartar(testigo);
  }
}

async function verificarContenido(par,archivo,esperado) {
  const claro = await descifrar(par.secretKey,archivo);
  try {
    exigir(iguales(claro,esperado));
    return 1;
  } finally {
    claro.fill(0);
  }
}

export async function simular() {
  const inicio = performance.now();
  const a = frase(), b = frase();
  let origen,testigo,destino,anterior,nuevo;
  try {
    origen = await preparar(a);
    testigo = copiar(origen);
    let fallosSinEntrega = await falloTardio(origen,a,b,false);
    fallosSinEntrega += await falloTardio(origen,a,b,true);
    destino = await rotar(origen,a,b);
    anterior = await abrir(origen.respaldo,a);
    nuevo = await abrir(destino.respaldo,b);
    const parDistinto = !iguales(anterior.publicKey,nuevo.publicKey);
    exigir(parDistinto);
    let bytes = 0, exactas = 0, originalesVigentes = 0, rechazosCruzados = 0;
    for (const [i,ejemplo] of muestras.entries()) {
      const esperado = ejemplo.crear();
      try {
        bytes += esperado.length;
        originalesVigentes += await verificarContenido(anterior,origen.archivos[i],esperado);
        exactas += await verificarContenido(nuevo,destino.archivos[i],esperado);
      } finally {
        esperado.fill(0);
      }
      rechazosCruzados += await exigirRechazo(() => descifrar(anterior.secretKey,destino.archivos[i]),errorQSF,x=>x.fill(0));
      rechazosCruzados += await exigirRechazo(() => descifrar(nuevo.secretKey,origen.archivos[i]),errorQSF,x=>x.fill(0));
    }
    let rechazosFrase = await exigirRechazo(() => abrir(origen.respaldo,b),errorQSK,liberarPar);
    rechazosFrase += await exigirRechazo(() => abrir(destino.respaldo,a),errorQSK,liberarPar);
    const originalesIntactos = sinCambios(origen,testigo);
    exigir(originalesIntactos && muestras.length === 4 && bytes === 1114173 && exactas === 4 &&
      originalesVigentes === 4 && rechazosCruzados === 8 && rechazosFrase === 2 && fallosSinEntrega === 2);
    return {
      esquema:'QS-ROT-1', fechaUTC:new Date().toISOString(), node:process.version, estado:'aprobado',
      archivos:muestras.length, bytes, exactas, originalesVigentes, rechazosCruzados, rechazosFrase,
      fallosSinEntrega, parDistinto, originalesIntactos, totalMs:milis(inicio)
    };
  } finally {
    liberarPar(anterior);
    liberarPar(nuevo);
    descartar(origen);
    descartar(testigo);
    descartar(destino);
  }
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    exigir(args.length === 0 || (args.length === 1 && args[0] === '--guardar'));
    const datos = JSON.stringify(await simular(),null,2)+'\n';
    if (args.length) await writeFile(new URL('informe.json',import.meta.url),datos,{flag:'wx'});
    process.stdout.write(datos);
  } catch (error) {
    process.exitCode = 1;
    console.error(error.code === 'EEXIST' ? 'Se conservó el informe existente.' :
      'Simulacro interrumpido. Comprueba las pruebas, opciones y permisos locales.');
  }
}
