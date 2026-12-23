import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {readFileSync,readdirSync} from 'node:fs';
import {simular} from './simular.mjs';
const root=new URL('.',import.meta.url);
function validar({node,utc,...x}){
 assert.match(node,/^v\d+\.\d+\.\d+$/);assert.equal(new Date(utc).toISOString(),utc);
 assert.deepEqual(x,{version:'QS-REC-2',antes:4,despues:4,trasControles:4,
   rechazos:['alternoAntes','faltaDestino','alternoDespues','versionPrevia','faltaControl','frasePrevia']});
}
test('referencia sin secretos ni resultados parciales',()=>{
 const x=JSON.parse(readFileSync(new URL('informe.json',root)));
 validar(x);assert.throws(()=>validar({...x,extra:1}));assert.throws(()=>validar({...x,despues:3}));
});
test('reinicio antes y después de confirmar, sin reutilizar claves',()=>{
 const files=readdirSync(root);validar(simular());assert.deepEqual(readdirSync(root),files);
});
