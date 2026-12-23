import {readFileSync,writeFileSync,mkdirSync,renameSync,readdirSync} from 'node:fs';
import {basename} from 'node:path';
import {nombres} from './inventario.mjs';
import {strict as assert} from 'node:assert';
const [modo]=process.argv.slice(2);
assert.match(basename(process.cwd()),/^QS4-[a-zA-Z0-9]{6}$/);
assert.ok(['base','corteA','corteB','final'].includes(modo));
const datos=JSON.parse(readFileSync(0,'utf8'));
assert.equal(datos.length,6);
mkdirSync(modo);
for(const [i,n] of [...nombres,'firma.bin'].entries()){
 writeFileSync(modo+'/'+n,Buffer.from(datos[i],'base64'),{flag:'wx',flush:true});
 if(modo==='corteA'&&i===2)process.exit(41);
}
assert.equal(readdirSync(modo).length,6);
if(modo==='corteB')process.exit(42);
renameSync(modo,modo==='base'?'v1':'v2');
