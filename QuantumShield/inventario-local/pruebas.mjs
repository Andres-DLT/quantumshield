import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {readFileSync,readdirSync} from 'node:fs';
import {simular} from './simular.mjs';
const dir=new URL('.',import.meta.url);
const reference=JSON.parse(readFileSync(new URL('informe.json',dir),'utf8'));
function verificar({utc,node,...r}){
 assert.equal(new Date(utc).toISOString(),utc);
 assert.match(node,/^v[0-9]+\.[0-9]+\.[0-9]+$/);
 assert.deepEqual(r,{version:'QS-INV-1',interrupciones:2,recuperadas:4,originales:4,
 rechazos:['sustitucion','orden','falta','extra','respaldo','generacion','sesion','firma','firmante']});
}
test('control del informe local',()=>{verificar(reference);assert.throws(()=>verificar({...reference,recuperadas:3}));assert.throws(()=>verificar({...reference,extra:1}))});
test('reiniciar escritor y verificar lotes firmados con material efímero nuevo',async()=>{
 const antes=readdirSync(dir);
 verificar(await simular());
 assert.deepEqual(readdirSync(dir),antes);
});
