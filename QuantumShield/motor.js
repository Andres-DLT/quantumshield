// Motor local de demostración. Los contenedores QSK1 y QSF1 se describen en FORMATO.md.
import { ml_kem768 as kem } from '@noble/post-quantum/ml-kem.js';
import { concatBytes, equalBytes, randomBytes } from '@noble/post-quantum/utils.js';

const utf8 = new TextEncoder();
const QSK = utf8.encode('QSK1');
const QSF = utf8.encode('QSF1');
const contexto = utf8.encode('QuantumShield QSF1 AES-256-GCM');
const AES = { name: 'AES-GCM', length: 256 };
const salBytes = 16;
const ivBytes = 12;
const etiquetaBytes = 16;
const cabeceraClaves = QSK.length + salBytes + ivBytes;
const cabeceraArchivo = QSF.length + kem.lengths.cipherText + ivBytes;
const largoClaves = cabeceraClaves + kem.lengths.secretKey + etiquetaBytes;
const extraArchivo = cabeceraArchivo + etiquetaBytes;
const maximo = 10 * 1024 * 1024;

function comprobarFormato(datos, tipo, min, max) {
  if (!(datos instanceof Uint8Array) || datos.length < min || datos.length > max ||
      !equalBytes(datos.subarray(0, tipo.length), tipo)) {
    throw new Error('El formato o el tamaño del archivo no es válido.');
  }
}

// El encabezado completo se autentica como datos asociados. El IV ocupa sus últimos 12 bytes.
function parametros(cabecera) {
  return {
    name: AES.name,
    iv: cabecera.subarray(-ivBytes),
    additionalData: cabecera,
    tagLength: etiquetaBytes * 8
  };
}

async function proteger(clave, cabecera, datos) {
  const cifrado = await crypto.subtle.encrypt(parametros(cabecera), clave, datos);
  return concatBytes(cabecera, new Uint8Array(cifrado));
}

async function recuperar(clave, cabecera, datos) {
  const claro = await crypto.subtle.decrypt(parametros(cabecera), clave, datos);
  return new Uint8Array(claro);
}

async function derivar(material, algoritmo, uso) {
  try {
    const base = await crypto.subtle.importKey('raw', material, algoritmo.name, false, ['deriveKey']);
    return await crypto.subtle.deriveKey(algoritmo, base, AES, false, [uso]);
  } finally {
    material.fill(0);
  }
}

function claveDeFrase(frase, cabecera, uso) {
  if (typeof frase !== 'string' || Array.from(frase.trim()).length < 12) {
    throw new Error('Usa una frase de al menos 12 caracteres.');
  }
  return derivar(utf8.encode(frase), {
    name: 'PBKDF2', hash: 'SHA-256', iterations: 600000,
    salt: cabecera.subarray(QSK.length, QSK.length + salBytes)
  }, uso);
}

function claveDeArchivo(secreto, cabecera, uso) {
  return derivar(secreto, {
    name: 'HKDF', hash: 'SHA-256', info: contexto, salt: cabecera.subarray(-ivBytes)
  }, uso);
}

export async function generar() {
  return kem.keygen();
}

export async function guardar({ publicKey, secretKey }, frase) {
  if (!equalBytes(kem.getPublicKey(secretKey), publicKey)) {
    throw new Error('Las claves no pertenecen al mismo par.');
  }
  const cabecera = concatBytes(QSK, randomBytes(salBytes), randomBytes(ivBytes));
  // Inmovilizar el par antes de la derivación asíncrona. La interfaz puede cerrar la sesión.
  const copia = new Uint8Array(secretKey);
  try {
    const clave = await claveDeFrase(frase, cabecera, 'encrypt');
    return await proteger(clave, cabecera, copia);
  } finally {
    copia.fill(0);
  }
}

export async function abrir(bytes, frase) {
  comprobarFormato(bytes, QSK, largoClaves, largoClaves);
  const cabecera = bytes.subarray(0, cabeceraClaves);
  const clave = await claveDeFrase(frase, cabecera, 'decrypt');
  const secretKey = await recuperar(clave, cabecera, bytes.subarray(cabeceraClaves))
    .catch(() => { throw new Error('Frase incorrecta o archivo de claves dañado.'); });
  // La representación expandida de ML-KEM-768 ya incluye la clave pública.
  return { publicKey: kem.getPublicKey(secretKey), secretKey };
}

export async function cifrar(publicKey, bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length > maximo) {
    throw new Error('Usa un archivo de hasta 10 MiB.');
  }
  const { cipherText, sharedSecret } = kem.encapsulate(publicKey);
  const cabecera = concatBytes(QSF, cipherText, randomBytes(ivBytes));
  const clave = await claveDeArchivo(sharedSecret, cabecera, 'encrypt');
  return proteger(clave, cabecera, bytes);
}

export async function descifrar(secretKey, bytes) {
  comprobarFormato(bytes, QSF, extraArchivo, extraArchivo + maximo);
  const cabecera = bytes.subarray(0, cabeceraArchivo);
  const encapsulado = cabecera.subarray(QSF.length, -ivBytes);
  const secreto = kem.decapsulate(encapsulado, secretKey);
  const clave = await claveDeArchivo(secreto, cabecera, 'decrypt');
  return recuperar(clave, cabecera, bytes.subarray(cabeceraArchivo))
    .catch(() => { throw new Error('Clave incorrecta o archivo cifrado dañado.'); });
}

// Piezas para archivo.js. mac.html incluye este motor. Cambiar su código cambia también esa página.
export {
  comprobarFormato, proteger, recuperar, derivar, ivBytes, cabeceraArchivo, extraArchivo, maximo
};
