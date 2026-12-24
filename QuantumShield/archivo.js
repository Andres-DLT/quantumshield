// Contenedor QSF2 de la bóveda web. Se describe en FORMATO.md.
import { ml_kem768 as kem } from '@noble/post-quantum/ml-kem.js';
import { concatBytes, equalBytes, randomBytes } from '@noble/post-quantum/utils.js';
import {
  descifrar, comprobarFormato, proteger, recuperar, derivar, ivBytes, cabeceraArchivo, extraArchivo, maximo
} from './motor.js';
import { campoNombre, escribirNombre, leerNombre } from './nombre.js';

const utf8 = new TextEncoder();
const QSF2 = utf8.encode('QSF2');
const contexto = utf8.encode('QuantumShield QSF2 AES-256-GCM');
export const extraConNombre = extraArchivo + campoNombre;

function claveDeArchivo(secreto, cabecera, uso) {
  return derivar(secreto, {
    name: 'HKDF', hash: 'SHA-256', info: contexto, salt: cabecera.subarray(-ivBytes)
  }, uso);
}

// QSF2 cifra el nombre junto al contenido. QSF1 se mantiene para los archivos y las fases anteriores.
export async function cifrarConNombre(publicKey, nombre, bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length > maximo) {
    throw new Error('Usa un archivo de hasta 10 MiB.');
  }
  const { cipherText, sharedSecret } = kem.encapsulate(publicKey);
  const cabecera = concatBytes(QSF2, cipherText, randomBytes(ivBytes));
  const claro = concatBytes(escribirNombre(nombre), bytes);
  try {
    const clave = await claveDeArchivo(sharedSecret, cabecera, 'encrypt');
    return await proteger(clave, cabecera, claro);
  } finally {
    claro.fill(0);
  }
}

// Abre los dos formatos. El nombre queda vacío en QSF1, que no lo guarda.
export async function abrirArchivo(secretKey, bytes) {
  if (!(bytes instanceof Uint8Array) || !equalBytes(bytes.subarray(0, QSF2.length), QSF2)) {
    return { nombre: '', datos: await descifrar(secretKey, bytes) };
  }
  comprobarFormato(bytes, QSF2, extraConNombre, extraConNombre + maximo);
  const cabecera = bytes.subarray(0, cabeceraArchivo);
  const secreto = kem.decapsulate(cabecera.subarray(QSF2.length, -ivBytes), secretKey);
  const clave = await claveDeArchivo(secreto, cabecera, 'decrypt');
  const claro = await recuperar(clave, cabecera, bytes.subarray(cabeceraArchivo))
    .catch(() => { throw new Error('Clave incorrecta o archivo cifrado dañado.'); });
  try {
    return { nombre: leerNombre(claro.subarray(0, campoNombre)), datos: claro.slice(campoNombre) };
  } finally {
    claro.fill(0);
  }
}
