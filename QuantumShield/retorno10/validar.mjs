import { comprobar, size } from '../firma9/acuse.mjs';
import { huella } from '../referencia-local/pin.mjs';
import { controlBytes } from '../traslado-local/traslado.mjs';

export const expected = Object.freeze({
  lot: 'M1-01',
  reference: 'a1b390190971ee64bf03e3c7e974c822999436b2bfcda4ecdc2e1e6c56635958',
  results: 'baa827960e86c8ae1e75cffa733775886b416ce304460a21b0150d417d4b25c8',
  jsonMax: 2048, receiptBytes: size, referenceBytes: controlBytes,
});

function requireField(value, reason) {
  if (!value) throw new Error(reason);
}
function copy(bytes, length, reason) {
  requireField(bytes instanceof Uint8Array && bytes.byteLength === length, reason);
  return new Uint8Array(bytes);
}

// The independent pin must come from the operator, never from the supplied .qsc.
export async function verifyReceipt(input, original, external, confirmed) {
  requireField(confirmed === true, 'Confirma primero la huella del destino de forma independiente.');
  requireField(typeof external === 'string' && external.length <= 128, 'Falta la huella de firma del destino.');
  const pin = external.replaceAll(' ', '').toLowerCase();
  requireField(/^[a-f0-9]{64}$/.test(pin), 'Escribe los 64 caracteres hexadecimales de la huella de firma.');
  const receipt = copy(input, size, 'Longitud del comprobante incorrecta.');
  const reference = copy(original, controlBytes, 'Longitud de referencia incorrecta.');
  requireField(await huella(reference) === expected.reference, 'La referencia no es la original del lote M1-01.');
  try {
    await comprobar(receipt, reference, pin);
  } catch {
    throw new Error('Comprobante rechazado. Revisa la firma, la huella de destino y el lote.');
  }
  // One logical receipt per pinned signer and reference, independent of signature serialization.
  return huella(new TextEncoder().encode('Retorno10/QSC9/' + expected.reference + '/' + pin));
}

// Strict flat format emitted by the original Python script. No duplicate, nested or escaped keys.
const fields = Object.freeze({
  sistema: /^"Darwin"$/, arquitectura: /^"arm64"$/,
  python: /^"3\.\d{1,2}\.\d{1,3}"$/, historicos: /^849$/, total: /^127$/,
  abstenciones: /^23$/, segundos: /^(0|[1-9]\d{0,8})(\.\d{1,3})?$/,
  sha256: /^"[a-f0-9]{64}"$/, coincide_X1: /^true$/
});

export function verifyMac(input) {
  requireField(input instanceof Uint8Array && input.length > 0 && input.length <= expected.jsonMax, 'Tamaño de JSON inesperado.');
  let raw;
  try { raw = new TextDecoder('utf-8', {fatal:true}).decode(input); }
  catch { throw new Error('El archivo debe usar UTF-8.'); }
  const fail = 'Se espera la salida JSON íntegra de verificar.py del kit F9.';
  requireField(/^[\r\n\t\x20-\x7e]*$/.test(raw), fail);
  const line = raw.trim();
  requireField(line.startsWith('{') && line.endsWith('}'), fail);
  const entries = new Map();
  for (const pair of line.slice(1,-1).split(',')) {
    const entry = /^\s*"([a-zA-Z0-9_]+)"\s*:\s*(\S+)\s*$/.exec(pair);
    requireField(entry && Object.hasOwn(fields, entry[1]) && !entries.has(entry[1]), fail);
    const [, k, value] = entry;
    requireField(fields[k].test(value), 'Campo incompatible con el ensayo Mac · ' + k);
    entries.set(k, value);
  }
  requireField(entries.size === Object.keys(fields).length, fail);
  const result = JSON.parse(line);
  requireField(result.sha256 === expected.results, 'La huella de las clasificaciones difiere de la X1.');
  return expected.results;
}
