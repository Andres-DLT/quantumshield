// Banco de pruebas cerrado a las cuatro muestras sintéticas de la fase anterior.
import { generar, abrir, guardar, cifrar, descifrar } from '../motor.js';
import { muestras } from '../recuperacion-local/casos.mjs';

export const iguales = (a,b) => Buffer.compare(a,b) === 0;

export function liberarPar(par) {
  par?.secretKey.fill(0);
  par?.publicKey.fill(0);
}

export function descartar(lote) {
  lote?.respaldo?.fill(0);
  for (const archivo of lote?.archivos ?? []) archivo.fill(0);
}

export function copiar(lote) {
  if (!(lote?.respaldo instanceof Uint8Array) || lote.respaldo.length !== 2448 ||
      !Array.isArray(lote.archivos) || lote.archivos.length !== muestras.length ||
      !muestras.every((_,i) => lote.archivos[i] instanceof Uint8Array &&
        lote.archivos[i].length >= 1120 && lote.archivos[i].length <= 1120 + 10*1024*1024)) {
    throw new Error('Lote de prueba incompleto o de tamaño inválido.');
  }
  return { respaldo: new Uint8Array(lote.respaldo), archivos: lote.archivos.map(x => new Uint8Array(x)) };
}

export function sinCambios(a,b) {
  return iguales(a.respaldo,b.respaldo) && a.archivos.length === b.archivos.length &&
    a.archivos.every((x,i) => iguales(x,b.archivos[i]));
}

// El par candidato ya fue liberado. Solo se conserva su parte pública para el cotejo.
async function verificar(origen, anterior, candidato, frase, publica) {
  const nuevo = await abrir(candidato.respaldo,frase);
  try {
    if (!iguales(nuevo.publicKey,publica) || iguales(nuevo.publicKey,anterior.publicKey)) {
      throw new Error('El respaldo no corresponde al par nuevo.');
    }
    for (const [i,ejemplo] of muestras.entries()) {
      let original,recuperado,esperado;
      try {
        original = await descifrar(anterior.secretKey,origen.archivos[i]);
        recuperado = await descifrar(nuevo.secretKey,candidato.archivos[i]);
        esperado = ejemplo.crear();
        if (!iguales(original,recuperado) || !iguales(recuperado,esperado)) {
          throw new Error('El lote reabierto no coincide con las muestras de referencia.');
        }
      } finally {
        original?.fill(0);
        recuperado?.fill(0);
        esperado?.fill(0);
      }
    }
  } finally {
    liberarPar(nuevo);
  }
}

// El candidato queda en el ámbito privado hasta validar los cuatro archivos.
export async function rotar(lote, fraseAnterior, fraseNueva) {
  if (fraseAnterior === fraseNueva) throw new Error('Se requieren dos frases distintas.');
  const origen = copiar(lote);
  const candidato = { archivos: [] };
  let anterior,nuevo,publica,aprobado = false;
  try {
    anterior = await abrir(origen.respaldo,fraseAnterior);
    nuevo = await generar();
    if (iguales(anterior.publicKey,nuevo.publicKey)) throw new Error('Se requiere otro par.');
    publica = new Uint8Array(nuevo.publicKey);
    candidato.respaldo = await guardar(nuevo,fraseNueva);
    for (const archivo of origen.archivos) {
      const contenido = await descifrar(anterior.secretKey,archivo);
      try {
        candidato.archivos.push(await cifrar(publica,contenido));
      } finally {
        contenido.fill(0);
      }
    }
    liberarPar(nuevo);
    nuevo = undefined;
    await verificar(origen,anterior,candidato,fraseNueva,publica);
    if (!sinCambios(lote,origen)) throw new Error('El lote de origen cambió durante la rotación.');
    aprobado = true;
    return candidato;
  } finally {
    liberarPar(anterior);
    liberarPar(nuevo);
    publica?.fill(0);
    descartar(origen);
    if (!aprobado) descartar(candidato);
  }
}
