// Recorrido completo de la página publicada en un navegador real. Solo usa datos sintéticos.
// NAVEGADOR=chrome (predeterminado), msedge, firefox o webkit. Los dos últimos se instalan con npx playwright-core install.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import playwright from 'playwright-core';
import {abrir, cifrar} from '../motor.js';

const nombre = process.env.NAVEGADOR ?? 'chrome', html = readFileSync(new URL('../../index.html', import.meta.url)), firmas = readFileSync(new URL('../../firmas.html', import.meta.url));
const frase = 'Un camión verde cruza la montaña';
const archivo = (name, buffer) => ({name, mimeType: 'application/octet-stream', buffer});

// Se sirve con las mismas cabeceras que la dirección pública. /sin-cabeceras es el control de la prueba de marcos.
const cabeceras = Object.fromEntries(JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8')).headers[0].headers.map(h => [h.key, h.value]));
const servidor = createServer((q, r) => r.writeHead(200, {'Content-Type': 'text/html; charset=utf-8', ...(q.url === '/sin-cabeceras' ? {} : cabeceras)}).end(q.url === '/firmas.html' ? firmas : html));
// Otro puerto es otro origen. Incrusta la dirección indicada tras la interrogación.
const ajeno = createServer((q, r) => r.writeHead(200, {'Content-Type': 'text/html'}).end(`<iframe src="${origen}${q.url.split('?')[1] ?? ''}"></iframe>`));
for (const s of [servidor, ajeno]) await new Promise(r => s.listen(0, '127.0.0.1', r));
const origen = `http://127.0.0.1:${servidor.address().port}/`;
const navegador = ['chrome', 'msedge'].includes(nombre) ? await playwright.chromium.launch({channel: nombre}) : await playwright[nombre].launch();
test.after(async () => { await navegador.close(); servidor.close(); ajeno.close(); });

async function abrirPagina(t, opciones, ruta = '') {
  const contexto = await navegador.newContext({acceptDownloads: true, ...opciones}), pagina = await contexto.newPage(), errores = [], externas = [];
  pagina.on('pageerror', e => errores.push(String(e)));
  pagina.on('console', m => m.type() === 'error' && errores.push(m.text()));
  contexto.on('request', r => { if (!/^(blob|data|edge):/.test(r.url()) && r.url() !== origen + ruta) externas.push(r.url()); });
  t.after(() => contexto.close());
  await pagina.goto(origen + ruta);
  return {pagina, errores, externas};
}
const ejecutaAjeno = pagina => pagina.evaluate(() => {
  const s = document.createElement('script');
  s.textContent = 'window.inyectado = true';
  document.body.append(s);
  return window.inyectado === true;
});
async function descarga(pagina, accion) {
  const [d] = await Promise.all([pagina.waitForEvent('download'), accion()]);
  return {nombre: d.suggestedFilename(), bytes: await readFile(await d.path())};
}
const aviso = (pagina, texto) => pagina.locator('#feedback', {hasText: texto}).waitFor();
async function crear(pagina, f = frase) {
  await pagina.fill('#pass', f);
  await pagina.fill('#pass2', f);
  return descarga(pagina, () => pagina.click('#enter'));
}
async function comprobar(pagina, bytes, f = frase) {
  await pagina.setInputFiles('#proofFile', archivo('claves.qsk', bytes));
  await pagina.fill('#proofPass', f);
  await pagina.click('#proof button');
}

test('Solo se cifra después de comprobar el respaldo y el archivo se recupera', async t => {
  const {pagina, errores, externas} = await abrirPagina(t);
  const {bytes: ajena} = await crear(pagina);
  await pagina.click('#exit');
  await pagina.click('#create');

  const claves = await crear(pagina);
  assert.equal(claves.nombre, 'claves.qsk');
  assert.equal(claves.bytes.length, 2448);
  assert.equal(await pagina.isVisible('#go'), false);
  assert.equal(await pagina.innerText('#opened h2'), 'Comprueba tu respaldo');

  await comprobar(pagina, claves.bytes, 'Otra frase cualquiera');
  await aviso(pagina, 'Frase incorrecta');
  await comprobar(pagina, ajena);
  await aviso(pagina, 'otra bóveda');
  await comprobar(pagina, claves.bytes.subarray(1));
  await aviso(pagina, 'Selecciona el archivo claves.qsk');
  // Forzar los controles ocultos tampoco permite cifrar.
  await pagina.evaluate(() => { document.querySelector('#work').hidden = false; });
  await pagina.click('#sample');
  await pagina.click('#go');
  assert.equal(await pagina.isHidden('#feedback'), true);

  await comprobar(pagina, claves.bytes, frase.normalize('NFD'));
  await pagina.locator('#keyHint', {hasText: 'Respaldo comprobado'}).waitFor();
  assert.equal(await pagina.isVisible('#proof'), false);
  await pagina.click('#sample');
  const cifrado = await descarga(pagina, () => pagina.click('#go'));
  assert.equal(cifrado.nombre, 'archivo.qsf');

  await pagina.click('#exit');
  assert.equal(await pagina.inputValue('#pass'), '');
  await pagina.setInputFiles('#keyFile', archivo('claves.qsk', claves.bytes));
  await pagina.fill('#pass', frase.normalize('NFD'));
  await pagina.click('#enter');
  await pagina.locator('#keyHint', {hasText: 'Claves restauradas'}).waitFor();
  await pagina.setInputFiles('#file', archivo('archivo.qsf', cifrado.bytes));
  const vuelta = await descarga(pagina, () => pagina.click('#go'));
  assert.equal(vuelta.nombre, 'ejemplo.txt');
  assert.equal(vuelta.bytes.toString(), 'QuantumShield · Archivo de prueba\nEl contenido se ha recuperado.\n');
  // Una bóveda abierta con su copia ya está comprobada.
  await pagina.click('#seal');
  await pagina.setInputFiles('#file', archivo('nota.txt', Buffer.from('sintético')));
  assert.equal((await descarga(pagina, () => pagina.click('#go'))).bytes.length, Buffer.byteLength('sintético') + 1376);
  // Los archivos QSF1 anteriores se abren sin nombre.
  const {publicKey, secretKey} = await abrir(new Uint8Array(claves.bytes), frase);
  secretKey.fill(0);
  await pagina.click('#unseal');
  await pagina.setInputFiles('#file', archivo('antiguo.qsf', Buffer.from(await cifrar(publicKey, new TextEncoder().encode('anterior')))));
  const anterior = await descarga(pagina, () => pagina.click('#go'));
  assert.deepEqual([anterior.nombre, anterior.bytes.toString()], ['recuperado.bin', 'anterior']);
  await aviso(pagina, 'no guarda su nombre');

  assert.deepEqual(errores, []);
  assert.deepEqual(externas, []);
});

test('Se rechazan frases previsibles y la frase sugerida funciona', async t => {
  const {pagina, errores} = await abrirPagina(t, {viewport: {width: 360, height: 740}});
  for (const [f, motivo] of [['corta', '12 caracteres'], ['123456789012', 'solo números'], ['mi contraseña 1234', 'muy comunes']]) {
    await pagina.fill('#pass', f);
    await pagina.fill('#pass2', f);
    await pagina.click('#enter');
    await aviso(pagina, motivo);
  }
  await pagina.fill('#pass', frase);
  await pagina.fill('#pass2', frase + '.');
  await pagina.click('#enter');
  await aviso(pagina, 'no coinciden');

  await pagina.click('#suggest');
  const sugerida = await pagina.innerText('#phrase');
  assert.match(sugerida, /^[a-z]+( [a-z]+){6}$/);
  const claves = await descarga(pagina, () => pagina.click('#enter'));
  assert.equal(await pagina.textContent('#phrase'), '');
  await comprobar(pagina, claves.bytes, sugerida);
  await pagina.locator('#keyHint', {hasText: 'Respaldo comprobado'}).waitFor();
  assert.equal(await pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

  // Escribir una frase propia descarta la sugerida.
  await pagina.click('#exit');
  await pagina.click('#create');
  await pagina.click('#suggest');
  await pagina.locator('#pass').pressSequentially('x');
  assert.equal(await pagina.isVisible('#phraseBox'), false);
  assert.equal(await pagina.inputValue('#pass2'), '');
  assert.deepEqual(errores, []);
});

test('La política de la página bloquea scripts añadidos', async t => {
  const {pagina} = await abrirPagina(t);
  assert.equal(await ejecutaAjeno(pagina), false);
  // Los dos bloques propios sí funcionan.
  await pagina.click('#demo');
  await pagina.locator('#result', {hasText: 'Copia idéntica'}).waitFor();
  await pagina.selectOption('#tr-modo', 'destino');
  assert.equal(await pagina.isVisible('#tr-destino'), true);
});

test('La página de firmas funciona solo con su propio script', async t => {
  const {pagina, errores, externas} = await abrirPagina(t, {}, 'firmas.html');
  await pagina.click('#go');
  await pagina.locator('#status', {hasText: '8 de 8 comprobaciones correctas'}).waitFor();
  assert.deepEqual([errores, externas], [[], []]);
  assert.equal(await ejecutaAjeno(pagina), false);
});

test('Otra página no puede incrustar la bóveda', async t => {
  const {pagina} = await abrirPagina(t);
  // Con límite de espera. Firefox no responde a consultas dentro de un marco bloqueado.
  const visible = async ruta => {
    await pagina.goto(`http://127.0.0.1:${ajeno.address().port}/?${ruta}`, {waitUntil: 'commit'});
    return pagina.frameLocator('iframe').locator('#pass').waitFor({state: 'attached', timeout: 4000}).then(() => true, () => false);
  };
  assert.equal(await visible('sin-cabeceras'), true);
  assert.equal(await visible(''), false);
});
