import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCipheriv, createDecipheriv, decapsulate, encapsulate, generateKeyPairSync,
  hkdfSync, pbkdf2Sync
} from 'node:crypto';
import { ml_kem768 } from '@noble/post-quantum/ml-kem.js';
import { generar, guardar, abrir, cifrar, descifrar } from './motor.js';

const frase = ' Frase de demostración 🔑 ';
const datos = Uint8Array.of(0, 1, 28, 0, 128, 201, 254, 255);
const limite = 10 * 1024 * 1024;

function copiaDanada(original, indice) {
  const copia = new Uint8Array(original);
  copia[indice] ^= 1;
  return copia;
}

test('Se puede recuperar un archivo después de exportar, cerrar y restaurar la bóveda', async () => {
  const par = await generar();
  const llaves = await guardar(par, frase);
  assert.equal(llaves.length, 2448);
  assert.notDeepEqual(llaves, await guardar(par, frase));
  const cifrado = await cifrar(par.publicKey, datos);
  assert.equal(cifrado.length, datos.length + 1120);
  assert.notDeepEqual(cifrado, await cifrar(par.publicKey, datos));
  par.secretKey.fill(0);
  const otro = await abrir(llaves, frase);
  assert.deepEqual(otro.publicKey, par.publicKey);
  assert.deepEqual(await descifrar(otro.secretKey, cifrado), datos);
});

test('Las frases cortas y los pares mezclados se rechazan antes de exportar', async () => {
  const par = await generar();
  await assert.rejects(guardar(par, '  1234567890🔑  '), /12 caracteres/);
  await assert.rejects(guardar({ ...par, publicKey: (await generar()).publicKey }, frase), /mismo par/);
});

test('Una frase distinta o una copia de las claves dañada no abre la bóveda', async () => {
  const llaves = await guardar(await generar(), frase);
  await assert.rejects(abrir(llaves, frase.trim()), /Frase incorrecta/);
  await assert.rejects(abrir(copiaDanada(llaves, 4), frase), /Frase incorrecta/);
  await assert.rejects(abrir(copiaDanada(llaves, 170), frase), /Frase incorrecta/);
  await assert.rejects(abrir(llaves.subarray(1), frase), /formato/);
});

test('Se rechazan una clave ajena, daños accidentales en el archivo y truncamientos', async () => {
  const par = await generar();
  const bytes = await cifrar(par.publicKey, datos);
  await assert.rejects(descifrar((await generar()).secretKey, bytes), /Clave incorrecta/);
  for (const i of [0, 4, 1092, 1104, bytes.length - 1]) {
    await assert.rejects(descifrar(par.secretKey, copiaDanada(bytes, i)), /formato|Clave incorrecta/);
  }
  await assert.rejects(descifrar(par.secretKey, bytes.subarray(0, 1000)), /formato/);
  await assert.rejects(abrir(bytes, frase), /formato/);
});

test('Se admiten hasta 10 MiB inclusive y contenido vacío', async () => {
  const par = await generar();
  for (const largo of [0, limite]) {
    const entrada = new Uint8Array(largo).fill(120);
    const protegido = await cifrar(par.publicKey, entrada);
    assert.deepEqual(await descifrar(par.secretKey, protegido), entrada);
  }
  await assert.rejects(cifrar(par.publicKey, new Uint8Array(limite + 1)), /10 MiB/);
  const excesivo = new Uint8Array(limite + 1121);
  excesivo.set(Buffer.from('QSF1'));
  await assert.rejects(descifrar(par.secretKey, excesivo), /tamaño/);
});

// Comprobación independiente del formato con la API clásica de Node y OpenSSL.
function recuperarConNode(clave, contenedor, inicio) {
  const iv = contenedor.subarray(inicio - 12, inicio);
  const descifrador = createDecipheriv('aes-256-gcm', clave, iv);
  descifrador.setAAD(contenedor.subarray(0, inicio));
  descifrador.setAuthTag(contenedor.subarray(-16));
  const salida = descifrador.update(contenedor.subarray(inicio, -16));
  return Buffer.concat([salida, descifrador.final()]);
}

test('Node recupera una copia QSK1 creada por el motor', async () => {
  const par = await generar();
  const llaves = await guardar(par, frase);
  assert.equal(Buffer.from(llaves.subarray(0, 4)).toString(), 'QSK1');
  const clave = pbkdf2Sync(frase, llaves.subarray(4, 20), 600000, 32, 'sha256');
  assert.deepEqual(recuperarConNode(clave, llaves, 32), Buffer.from(par.secretKey));
});

test('Node y el motor intercambian archivos QSF1 en ambas direcciones', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('ml-kem-768');
  const publica = publicKey.export({ format: 'raw-public' });
  const par = ml_kem768.keygen(privateKey.export({ format: 'raw-seed' }));
  assert.deepEqual(Buffer.from(par.publicKey), publica);
  const info = 'QuantumShield QSF1 AES-256-GCM';
  const bytes = await cifrar(publica, datos);
  assert.equal(Buffer.from(bytes.subarray(0, 4)).toString(), 'QSF1');
  const secreto = decapsulate(privateKey, bytes.subarray(4, 1092));
  const clave = hkdfSync('sha256', secreto, bytes.subarray(1092, 1104), info, 32);
  assert.deepEqual(recuperarConNode(clave, bytes, 1104), Buffer.from(datos));

  const { ciphertext, sharedKey } = encapsulate(publicKey);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cabecera = Buffer.concat([Buffer.from('QSF1'), ciphertext, iv]);
  const cifrador = createCipheriv('aes-256-gcm', hkdfSync('sha256', sharedKey, iv, info, 32), iv);
  cifrador.setAAD(cabecera);
  const prueba = Buffer.concat([cabecera, cifrador.update(datos), cifrador.final(), cifrador.getAuthTag()]);
  assert.deepEqual(await descifrar(par.secretKey, prueba), datos);
});
