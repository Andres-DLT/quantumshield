// Ejecutar con Node 24 desde una copia con npm ci. Solo datos sintéticos.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
for (const suite of ['enlace14/pruebas.mjs','enlace15/test.mjs']) {
  execFileSync(process.execPath,[fileURLToPath(new URL(suite,import.meta.url))],
    {timeout:90000,stdio:'inherit'});
}
console.log('F16 OK · Solo simulación local, pendiente validación física');

