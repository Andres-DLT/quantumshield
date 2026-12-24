// La copia de github.io solo contiene redirecciones. Las dos direcciones se simulan sin salir a la red.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import playwright from 'playwright-core';

const nombre = process.env.NAVEGADOR ?? 'chrome', carpeta = new URL('../../paginas-github/', import.meta.url);
const antigua = 'https://andres-dlt.github.io/quantumshield/', nueva = 'https://quantumshield-mu.vercel.app/';
const destinos = {'': '', 'index.html': '', 'firmas.html': 'firmas.html', 'mac.html': 'mac.html', 'historico.html': '', 'Nodo-Mac-F14.zip': '', 'no-existe': ''};

test('La copia de github.io no contiene la bóveda ni scripts', () => {
  assert.deepEqual(readdirSync(carpeta).sort(), ['404.html', 'firmas.html', 'historico.html', 'index.html', 'mac.html']);
  for (const f of readdirSync(carpeta)) {
    const html = readFileSync(new URL(f, carpeta), 'utf8'), destino = nueva + (destinos[f] ?? '');
    assert.doesNotMatch(html, /<script|<input|<form/i, f);
    // La redirección, la dirección canónica y el enlace visible coinciden.
    for (const parte of [`content="0; url=${destino}"`, `rel="canonical" href="${destino}"`, `<a href="${destino}">${destino}</a>`]) assert.ok(html.includes(parte), f + ' · ' + parte);
  }
});

test('Cada dirección antigua lleva a la nueva, también sin JavaScript', async t => {
  const navegador = ['chrome', 'msedge'].includes(nombre) ? await playwright.chromium.launch({channel: nombre}) : await playwright[nombre].launch();
  t.after(() => navegador.close());
  for (const javaScriptEnabled of [true, false]) {
    const contexto = await navegador.newContext({javaScriptEnabled}), pagina = await contexto.newPage(), referencias = [];
    await contexto.route('**/*', async ruta => {
      const u = ruta.request().url();
      if (u.startsWith(nueva)) {
        referencias.push((await ruta.request().allHeaders()).referer);
        return ruta.fulfill({contentType: 'text/html', body: '<title>destino</title>'});
      }
      if (!u.startsWith(antigua)) return ruta.abort();
      // GitHub Pages responde con 404.html a lo que no existe.
      const f = u.slice(antigua.length) || 'index.html', hay = existsSync(new URL(f, carpeta));
      return ruta.fulfill({status: hay ? 200 : 404, contentType: 'text/html; charset=utf-8', body: readFileSync(new URL(hay ? f : '404.html', carpeta))});
    });
    for (const [origen, destino] of Object.entries(destinos)) {
      await pagina.goto(antigua + origen, {waitUntil: 'commit'}).catch(() => {});
      await pagina.waitForURL(nueva + destino, {timeout: 10000});
    }
    assert.deepEqual(referencias.filter(Boolean), []);
    await contexto.close();
  }
});
