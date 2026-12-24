import test from 'node:test';
import assert from 'node:assert/strict';
import { generar, guardar } from './motor.js';
import { abrirCopia, comprobarRespaldo, fraseFacil, palabras, sugerirFrase } from './respaldo.js';

const frase = 'Un camión verde cruza la montaña';

test('La misma frase abre la copia aunque cambie la codificación de las tildes', async () => {
  const par = await generar();
  for (const [guardada, escrita] of [['NFC', 'NFD'], ['NFD', 'NFC']]) {
    const copia = await guardar(par, frase.normalize(guardada));
    const abierta = await abrirCopia(copia, frase.normalize(escrita));
    assert.deepEqual(abierta.publicKey, par.publicKey);
  }
  // Copia antigua creada con 12 caracteres descompuestos que hoy se teclean como 11.
  const corta = 'camión azul'.normalize('NFC');
  assert.equal(corta.length, 11);
  assert.deepEqual((await abrirCopia(await guardar(par, corta.normalize('NFD')), corta)).publicKey, par.publicKey);
  await assert.rejects(abrirCopia(await guardar(par, frase), frase + '.'), /Frase incorrecta/);
  await assert.rejects(abrirCopia(new Uint8Array(10), frase), /formato/);
});

test('El respaldo se acepta solo si abre esta bóveda', async () => {
  const par = await generar(), copia = await guardar(par, frase);
  await comprobarRespaldo(copia, frase, par.publicKey);
  await comprobarRespaldo(copia, frase.normalize('NFD'), par.publicKey);
  await assert.rejects(comprobarRespaldo(copia, 'Otra frase cualquiera', par.publicKey), /Frase incorrecta/);
  await assert.rejects(comprobarRespaldo(await guardar(await generar(), frase), frase, par.publicKey), /otra bóveda/);
  const danada = copia.slice();
  danada[900] ^= 1;
  await assert.rejects(comprobarRespaldo(danada, frase, par.publicKey), /Frase incorrecta/);
  await assert.rejects(comprobarRespaldo(copia.subarray(0, 2000), frase, par.publicKey), /formato/);
});

test('Se rechazan frases fáciles y se aceptan frases largas normales', () => {
  for (const f of ['123456789012', '000000000000', 'aaaaaaaaaaaa', 'abcabcabcabc', 'abcdefghijkl', 'qwertyuiopas', 'contraseña123', 'Password12345', 'mi contraseña 1234', 'QuantumShield2026', '1q1q1q1q1q1q', '19901224 5512345678', 'lkjhgfdsapoiu'])
    assert.notEqual(fraseFacil(f), '', f);
  for (const f of [frase, 'correcto caballo bateria grapa', 'Ñandú 7 azul, río y tren', 'mi perro come 3 mangos', 'x7#Kq!29vLw@pZ'])
    assert.equal(fraseFacil(f), '', f);
});

test('La frase sugerida es aleatoria, fácil de teclear y suficiente', () => {
  assert.ok(palabras.length > 1900 && new Set(palabras).size === palabras.length);
  assert.ok(7 * Math.log2(palabras.length) > 75);
  const vistas = new Set();
  for (let i = 0; i < 300; i++) {
    const f = sugerirFrase();
    assert.match(f, /^[a-z]+( [a-z]+){6}$/);
    assert.equal(fraseFacil(f), '', f);
    vistas.add(f);
  }
  assert.equal(vistas.size, 300);
});
