import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {rotar,copiar,sinCambios,descartar} from './rotar.mjs';
import {simular} from './simular.mjs';
const lote=()=>({respaldo:Buffer.alloc(2448,1),archivos:Array.from({length:4},()=>Buffer.alloc(1120,2))});
test('rechaza frases iguales antes de abrir',async()=>{await assert.rejects(rotar(lote(),'misma','misma'),/distintas/)});
test('rechaza lotes incompletos',()=>{
 for(const x of [null,{}, {...lote(),archivos:[]},{...lote(),respaldo:new Uint8Array(1)}]) assert.throws(()=>copiar(x),/incompleto/);
});
test('las copias no comparten memoria y se pueden descartar',()=>{
 const a=lote(),b=copiar(a);
 assert.ok(sinCambios(a,b));descartar(b);
 assert.ok(sinCambios(a,lote()));assert.ok(!b.respaldo.some(Boolean)&&b.archivos.every(x=>!x.some(Boolean)));
});
const esperado={esquema:'QS-ROT-1',estado:'aprobado',archivos:4,bytes:1114173,exactas:4,originalesVigentes:4,rechazosCruzados:8,rechazosFrase:2,fallosSinEntrega:2,parDistinto:true,originalesIntactos:true};
function comprobar({fechaUTC,node,totalMs,...datos}){
 assert.deepEqual(datos,esperado);assert.equal(new Date(fechaUTC).toISOString(),fechaUTC);
 assert.match(node,/^v\d+\.\d+\.\d+$/);assert.ok(Number.isFinite(totalMs)&&totalMs>0);
}
test('el informe conserva solo las métricas permitidas',async()=>{
 const ref=JSON.parse(await readFile(new URL('informe.json',import.meta.url),'utf8'));
 comprobar(ref);assert.throws(()=>comprobar({...ref,extra:1}));assert.throws(()=>comprobar({...ref,exactas:3}));
});
test('repetición completa con pares nuevos y fallos al final',async()=>comprobar(await simular()));
