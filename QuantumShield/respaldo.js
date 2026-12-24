// Comprobaciones previas al uso de la bóveda. No cambia el motor ni los formatos QSK1 y QSF1.
import { equalBytes, randomBytes } from '@noble/post-quantum/utils.js';
import { wordlist } from '@scure/bip39/wordlists/spanish.js';
import { abrir, cifrar, descifrar } from './motor.js';

const sinTildes = s => s.normalize('NFD').replace(/\u0301/g, '').normalize('NFC');

// Lista BIP-39 en español, sin tildes, eñes ni palabras hirientes. Se puede teclear en cualquier equipo.
const EXCLUIDAS = new Set(('aborto abuso asalto ataque bomba cadaver cancer carcel crimen droga fusil guerra matar morir ' +
  'muerte negro obeso odiar odio orgia raza rehen sangre sexo terror trauma tumba tumor veneno victima').split(' '));
export const palabras = wordlist.map(sinTildes).filter(p => /^[a-z]+$/.test(p) && !EXCLUIDAS.has(p));

function alAzar(lista) {
  const tope = Math.floor(65536 / lista.length) * lista.length, n = new Uint16Array(1);
  do crypto.getRandomValues(n); while (n[0] >= tope);
  return lista[n[0] % lista.length];
}

/** Siete palabras al azar, unos 76 bits. */
export const sugerirFrase = () => Array.from({ length: 7 }, () => alAzar(palabras)).join(' ');

const FILAS = ['abcdefghijklmnopqrstuvwxyz', '01234567890123456789', 'qwertyuiopasdfghjklzxcvbnm', 'qazwsxedcrfvtgbyhnujmikolp'];
const SECUENCIAS = FILAS.flatMap(f => [f, [...f].reverse().join('')]);
const COMUNES = /contrasena|password|passphrase|quantumshield|quantum|shield|boveda|secreto|clave|frase|admin|usuario|bienvenido|teamo/g;

/** Devuelve el motivo si la frase es muy previsible o una cadena vacía. No mide la entropía. */
export function fraseFacil(frase) {
  const s = sinTildes(frase.toLowerCase()).replace(/ñ/g, 'n').replace(/\s+/g, '');
  const consejo = ' Usa varias palabras sin relación entre sí o elige «Sugerir una frase».';
  if (/^\d+$/.test(s)) return 'Una frase con solo números suele ser fácil de adivinar.' + consejo;
  if (new Set(s).size < 6 || /^(.{1,6}?)\1+$/.test(s)) return 'La frase repite los mismos caracteres.' + consejo;
  let resto = s.replace(COMUNES, '');
  for (const f of SECUENCIAS) for (let n = 8; n >= 4; n--) for (let i = 0; i + n <= f.length; i++) resto = resto.replaceAll(f.slice(i, i + n), '');
  return new Set(resto).size < 5 ? 'La frase usa palabras o secuencias muy comunes.' + consejo : '';
}

/** Abre una copia QSK1 aunque el equipo codifique las tildes de otra forma. */
export async function abrirCopia(bytes, frase) {
  let error;
  for (const forma of new Set([frase, frase.normalize('NFC'), frase.normalize('NFD')])) {
    try { return await abrir(bytes, forma); } catch (e) {
      if (!/^(Frase incorrecta|Usa una frase)/.test(e.message)) throw e;
      error = e;
    }
  }
  throw error;
}

/** Confirma que la copia guardada abre esta bóveda y recupera un archivo de prueba. */
export async function comprobarRespaldo(bytes, frase, publicKey) {
  const copia = await abrirCopia(bytes, frase);
  try {
    if (!equalBytes(copia.publicKey, publicKey)) throw new Error('Ese archivo pertenece a otra bóveda. Selecciona el claves.qsk que acabas de guardar.');
    const muestra = randomBytes(64);
    if (!equalBytes(await descifrar(copia.secretKey, await cifrar(publicKey, muestra)), muestra)) throw new Error('El respaldo no recuperó la prueba. Descarga otra copia de claves.');
  } finally {
    copia.secretKey.fill(0);
  }
}
