// Nombre original dentro de QSF2. Quien cifra puede ser un desconocido, por eso se limpia también al recuperar.
const utf8 = new TextEncoder();
export const campoNombre = 256;
const maximo = campoNombre - 1;

// Quita rutas, controles, marcas invisibles o de dirección y lo que Windows no admite en un nombre.
export function limpiarNombre(nombre) {
  let limpio = String(nombre).toWellFormed().normalize('NFC').split(/[\\/]/).at(-1)
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '')
    .replace(/[<>:"|?*]/g, '_')
    .replace(/^[\s.]+|[\s.]+$/gu, '');
  if (/^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])\s*(\.|$)/i.test(limpio)) limpio = '_' + limpio;
  return acortar(limpio);
}

// Recorta por caracteres completos y conserva la extensión si es corta.
function acortar(nombre) {
  if (utf8.encode(nombre).length <= maximo) return nombre;
  const punto = nombre.lastIndexOf('.');
  const extension = punto > 0 && utf8.encode(nombre.slice(punto)).length <= 32 ? nombre.slice(punto) : '';
  let libre = maximo - utf8.encode(extension).length, base = '';
  for (const c of nombre.slice(0, nombre.length - extension.length)) {
    libre -= utf8.encode(c).length;
    if (libre < 0) break;
    base += c;
  }
  return base.replace(/[\s.]+$/u, '') + extension;
}

// Un byte de longitud y 255 de nombre rellenos con ceros. El tamaño fijo no revela cuánto mide el nombre.
export function escribirNombre(nombre) {
  const bytes = utf8.encode(limpiarNombre(nombre)), campo = new Uint8Array(campoNombre);
  campo[0] = bytes.length;
  campo.set(bytes, 1);
  return campo;
}

export function leerNombre(campo) {
  const fin = 1 + campo[0];
  if (campo.length !== campoNombre || campo.subarray(fin).some(b => b !== 0)) {
    throw new Error('El nombre guardado en el archivo no es válido.');
  }
  let texto;
  try {
    texto = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(campo.subarray(1, fin));
  } catch {
    throw new Error('El nombre guardado en el archivo no es válido.');
  }
  return limpiarNombre(texto);
}
