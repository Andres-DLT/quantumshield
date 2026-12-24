// Compila la bóveda pública en ../index.html. Uso: node construir.mjs [--comprobar]
// --comprobar no escribe. Termina con error si index.html no corresponde a este código.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

// Git puede entregar los textos con saltos CRLF en Windows. La página publicada usa LF.
const url = s => new URL(s, import.meta.url), leer = s => readFileSync(url(s), 'utf8').replaceAll('\r\n', '\n');
const fuente = (nombre, archivo, peso) => `@font-face{font-family:${nombre};src:url(data:font/woff2;base64,${readFileSync(url('pagina/fuentes/' + archivo)).toString('base64')});font-weight:${peso};font-display:swap}\n`;
const icono = nombre => leer(`node_modules/lucide-static/icons/${nombre}.svg`).replace('<svg\n', '<svg aria-hidden="true"\n').replace('stroke-width="2"', 'stroke-width="1.8"');
const huella = js => `'sha256-${createHash('sha256').update(js).digest('base64')}'`;

async function script(entrada) {
  const {outputFiles} = await build({entryPoints: [fileURLToPath(url(entrada))], bundle: true, platform: 'browser', format: 'iife', target: 'es2022', minify: true, write: false});
  return outputFiles[0].text.replaceAll('\r\n', '\n').replaceAll(/<\/script/gi, '<\\/script');
}

export async function construir() {
  const BOVEDA = "if(location.protocol==='file:' && document.querySelector('.back')) document.querySelector('.back').remove();\n" + await script('app.js');
  const TRASLADO_JS = await script('firma9/panel.js');
  const partes = {
    ESTILO: fuente('Manrope', 'manrope.woff2', '200 800') + fuente('Plex', 'ibm-plex-mono.woff2', '500') + leer('pagina/base.css') + leer('vista.css'),
    VISTA: leer('vista.html'), TRASLADO: leer('firma9/panel.html'), LICENCIAS: leer('pagina/licencias.txt'),
    BOVEDA, TRASLADO_JS, HUELLAS: huella(BOVEDA) + ' ' + huella(TRASLADO_JS)
  };
  // Los iconos se sustituyen antes que los scripts para no alterar su contenido ni su huella.
  const conIconos = s => s.replace(/\[icon ([\w-]+)\]/g, (_, n) => icono(n));
  partes.VISTA = conIconos(partes.VISTA);
  return conIconos(leer('pagina/plantilla.html')).replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!(k in partes)) throw new Error('Falta la parte ' + k);
    return partes[k];
  });
}

if (import.meta.main) {
  const pagina = await construir();
  if (!process.argv.includes('--comprobar')) {
    writeFileSync(url('../index.html'), pagina);
    console.log('Página compilada,', Buffer.byteLength(pagina), 'bytes.');
  } else if (leer('../index.html') === pagina) {
    console.log('index.html corresponde al código del repositorio.');
  } else {
    console.error('index.html no corresponde al código. Ejecuta node construir.mjs y revisa el cambio.');
    process.exitCode = 1;
  }
}
