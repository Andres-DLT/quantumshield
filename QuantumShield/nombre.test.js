import test from 'node:test';
import assert from 'node:assert/strict';
import { createCipheriv, createDecipheriv, decapsulate, encapsulate, generateKeyPairSync, hkdfSync } from 'node:crypto';
import { ml_kem768 } from '@noble/post-quantum/ml-kem.js';
import { generar, cifrar, descifrar } from './motor.js';
import { cifrarConNombre, abrirArchivo } from './archivo.js';
import { escribirNombre, leerNombre, limpiarNombre } from './nombre.js';

const datos = Uint8Array.of(0, 1, 28, 0, 128, 201, 254, 255);
const limite = 10 * 1024 * 1024;
const info = 'QuantumShield QSF2 AES-256-GCM';
const largo = s => Buffer.byteLength(s);

test('QSF2 recupera el nombre y el contenido sin revelar la longitud del nombre', async () => {
  const par = await generar();
  for (const nombre of ['a.txt', 'Informe médico (versión 2) 🔑.tar.gz', 'n'.repeat(251) + '.txt']) {
    const cifrado = await cifrarConNombre(par.publicKey, nombre, datos);
    assert.equal(cifrado.length, datos.length + 1376);
    assert.deepEqual(await abrirArchivo(par.secretKey, cifrado), { nombre, datos });
  }
});

test('QSF1 se sigue abriendo y los dos formatos no se confunden', async () => {
  const par = await generar();
  const uno = await cifrar(par.publicKey, datos), dos = await cifrarConNombre(par.publicKey, 'a.txt', datos);
  assert.deepEqual(await abrirArchivo(par.secretKey, uno), { nombre: '', datos });
  await assert.rejects(descifrar(par.secretKey, dos), /formato/);
  // Cambiar la versión de la cabecera invalida la etiqueta en ambos sentidos.
  const grande = await cifrar(par.publicKey, new Uint8Array(300));
  for (const [bytes, version] of [[grande, '2'], [dos, '1']]) {
    const otra = new Uint8Array(bytes);
    otra[3] = version.charCodeAt(0);
    await assert.rejects(abrirArchivo(par.secretKey, otra), /Clave incorrecta/);
  }
});

test('QSF2 rechaza claves ajenas, daños, truncamientos y tamaños excesivos', async () => {
  const par = await generar();
  const bytes = await cifrarConNombre(par.publicKey, 'a.txt', datos);
  await assert.rejects(abrirArchivo((await generar()).secretKey, bytes), /Clave incorrecta/);
  for (const i of [0, 4, 1092, 1104, 1360, bytes.length - 1]) {
    const copia = new Uint8Array(bytes);
    copia[i] ^= 1;
    await assert.rejects(abrirArchivo(par.secretKey, copia), /formato|Clave incorrecta/);
  }
  await assert.rejects(abrirArchivo(par.secretKey, bytes.subarray(0, 1375)), /formato/);
  await assert.rejects(abrirArchivo(par.secretKey, new Uint8Array(0)), /formato/);
  for (const n of [0, limite]) {
    const vuelta = await abrirArchivo(par.secretKey, await cifrarConNombre(par.publicKey, 'a', new Uint8Array(n).fill(120)));
    assert.equal(vuelta.datos.length, n);
    assert.equal(vuelta.datos.every(b => b === 120), true);
  }
  await assert.rejects(cifrarConNombre(par.publicKey, 'a', new Uint8Array(limite + 1)), /10 MiB/);
  const excesivo = new Uint8Array(limite + 1377);
  excesivo.set(Buffer.from('QSF2'));
  await assert.rejects(abrirArchivo(par.secretKey, excesivo), /tamaño/);
});

test('Los nombres se limpian de rutas, marcas ocultas y formas reservadas', () => {
  for (const [entrada, salida] of [
    ['../../etc/passwd', 'passwd'], ['C:\\Users\\x\\nota.txt', 'nota.txt'], ['.bashrc', 'bashrc'],
    ['factura\u202Efdp.exe', 'facturafdp.exe'], ['a\u200Bb\u0000c\n.txt', 'abc.txt'], ['a<b>:"|?*.txt', 'a_b______.txt'],
    ['CON', '_CON'], ['nul.txt', '_nul.txt'], ['consola.txt', 'consola.txt'], ['nota.txt. . ', 'nota.txt'],
    ['man\u0303ana.txt', 'ma\u00f1ana.txt'], ['..', ''], ['carpeta/', ''], ['', ''], ['a\uD800b', 'a\uFFFDb']
  ]) assert.equal(limpiarNombre(entrada), salida, JSON.stringify(entrada));
});

test('Los nombres largos se recortan por caracteres completos y conservan la extensión', () => {
  for (const c of ['n', 'ñ', '🔑']) {
    const corto = limpiarNombre(c.repeat(300) + '.txt');
    assert.match(corto, new RegExp(`^(${c})+\\.txt$`, 'u'));
    assert.ok(largo(corto) <= 255 && largo(corto) > 251 - largo(c));
  }
  assert.equal(largo(limpiarNombre('a.' + 'x'.repeat(400))), 255);
});

test('Se rechazan campos de nombre mal formados y se limpian los hostiles', () => {
  const campo = (bytes, n = bytes.length) => { const c = new Uint8Array(256); c[0] = n; c.set(bytes, 1); return c; };
  assert.equal(leerNombre(escribirNombre('nota.txt')), 'nota.txt');
  assert.equal(leerNombre(campo(Buffer.from('../../x.txt'))), 'x.txt');
  assert.throws(() => leerNombre(campo(Buffer.from('abc'), 2)), /no es válido/);
  assert.throws(() => leerNombre(campo([0xff, 0xfe])), /no es válido/);
  assert.throws(() => leerNombre(new Uint8Array(255)), /no es válido/);
});

// Comprobación independiente del formato con la API de Node y OpenSSL.
test('Node y el motor intercambian archivos QSF2 en ambas direcciones', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('ml-kem-768');
  const par = ml_kem768.keygen(privateKey.export({ format: 'raw-seed' }));
  const bytes = await cifrarConNombre(par.publicKey, 'nota.txt', datos);
  const iv = bytes.subarray(1092, 1104);
  const lector = createDecipheriv('aes-256-gcm', hkdfSync('sha256', decapsulate(privateKey, bytes.subarray(4, 1092)), iv, info, 32), iv);
  lector.setAAD(bytes.subarray(0, 1104));
  lector.setAuthTag(bytes.subarray(-16));
  const claro = Buffer.concat([lector.update(bytes.subarray(1104, -16)), lector.final()]);
  const campo = Buffer.concat([Buffer.from([8]), Buffer.from('nota.txt'), Buffer.alloc(247)]);
  assert.deepEqual(claro, Buffer.concat([campo, datos]));

  const { ciphertext, sharedKey } = encapsulate(publicKey);
  const otroIv = crypto.getRandomValues(new Uint8Array(12));
  const cabecera = Buffer.concat([Buffer.from('QSF2'), ciphertext, otroIv]);
  const cifrador = createCipheriv('aes-256-gcm', hkdfSync('sha256', sharedKey, otroIv, info, 32), otroIv);
  cifrador.setAAD(cabecera);
  const prueba = Buffer.concat([cabecera, cifrador.update(campo), cifrador.update(datos), cifrador.final(), cifrador.getAuthTag()]);
  assert.deepEqual(await abrirArchivo(par.secretKey, prueba), { nombre: 'nota.txt', datos });
});
