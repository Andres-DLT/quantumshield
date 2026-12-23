import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {huella} from '../referencia-local/pin.mjs';
import {emitir} from '../firma9/acuse.mjs';
import {expected,verifyMac,verifyReceipt} from './validar.mjs';
import {original,remember,bounded} from './cli.mjs';
const control=bounded(original,expected.referenceBytes);
const bytes=t=>new TextEncoder().encode(t);
const json={
  sistema:'Darwin',arquitectura:'arm64',python:'3.15.2',historicos:849,total:127,abstenciones:23,segundos:0.321,
  sha256:'baa827960e86c8ae1e75cffa733775886b416ce304460a21b0150d417d4b25c8',coincide_X1:true
};
const sample=JSON.stringify(json);
test('JSON de ensayo sintético · tipo, tamaño, plataforma, versión y unicidad',()=>{
 assert.equal(verifyMac(bytes(' \r\n'+sample+'\n')),expected.results);
 assert.equal(verifyMac(bytes(JSON.stringify(json,null,2))),expected.results);
 for(const delta of [
   {sistema:'Windows'},{arquitectura:'x86_64'},{python:'3.15.x'},{total:126},{abstenciones:0},{historicos:850},
   {coincide_X1:false},{coincide_X1:'true'},{sha256:'0'.repeat(64)},{segundos:-1},{otro:1},{python:undefined},{total:'127'}]){
   assert.throws(()=>verifyMac(bytes(JSON.stringify({...json,...delta}))));
 }
 for(const t of [sample+sample,sample.replace('{','{"total":127,'),sample.replace('127','1.27e2'),sample.replace('true','{}'),sample.replace('Darwin','Dar\\u0077in'),'null',' '.repeat(expected.jsonMax+1),'[]','{}']){
   assert.throws(()=>verifyMac(bytes(t)));
 }
 assert.throws(()=>verifyMac(Uint8Array.of(255,255)));
});
test('Firma sintética local · huella aparte, referencia fijada y registro efímero',async()=>{
 assert.equal(await huella(control),expected.reference);
 assert.equal(await huella(readFileSync(new URL('../../Experimentos/M1-01/M1-01.qst',import.meta.url))),'ab5ce709739c154c136643cd12885e53deb508ddfef3aafdeeff82b205d4dc38');
 const payload={archivos:4,bytes:1114173};
 const a=await emitir(expected.reference,payload);
 const b=await emitir(expected.reference,payload);
 const c=await emitir('0'.repeat(64),payload);
 const id=await verifyReceipt(a.data,control,a.pin.toUpperCase(),true);
 const idB=await verifyReceipt(b.data,control,b.pin,true);
 assert.notEqual(id,idB);
 const tampered=new Uint8Array(a.data),wrong=new Uint8Array(control);
 tampered[tampered.length-1]^=1;wrong[77]^=1;
 for(const [r,ref,pin,yes] of [
  [a.data,control,a.pin,false],[a.data,control,a.pin,'true'],[a.data,wrong,a.pin,true],[a.data,control,b.pin,true],
  [a.data,control,'',true],[a.data,control,a.pin.slice(1),true],[tampered,control,a.pin,true],
  [a.data.subarray(0,-1),control,a.pin,true],[b.data,control,a.pin,true],[c.data,control,c.pin,true],
  [bytes(sample),control,a.pin,true],[a.data,control,expected.reference,true]
 ])await assert.rejects(verifyReceipt(r,ref,pin,yes));
 const db=new DatabaseSync(':memory:');
 try{
  assert.ok(remember(db,'QSC9',id));
  assert.equal(remember(db,'QSC9',id),false);
  assert.ok(remember(db,'QSC9',idB));
  assert.ok(remember(db,'EPI9',verifyMac(bytes(sample))));
  assert.equal(remember(db,'EPI9',verifyMac(bytes(JSON.stringify({...json,segundos:1.5})))),false);
  assert.throws(()=>remember(db,'EPI9',''));
  assert.equal(db.prepare('SELECT count(*) AS n FROM verificaciones').get().n,3);
 }finally{db.close()}
});
