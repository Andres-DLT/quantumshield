import {strict as assert} from 'node:assert';
import {randomBytes} from 'node:crypto';
import {ml_dsa65 as dsa} from '@noble/post-quantum/ml-dsa.js';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,existsSync,readFileSync,readdirSync,unlinkSync,rmdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {generar,guardar,abrir,cifrar,descifrar} from '../motor.js';
import {rotar,copiar,descartar,liberarPar} from '../custodia-local/rotar.mjs';
import {muestras} from '../recuperacion-local/casos.mjs';
import {firmar,verificar,nombres} from './inventario.mjs';
const base=fileURLToPath(new URL('.',import.meta.url)),files=[...nombres,'firma.bin'];
export async function simular(){
 const id=randomBytes(16).toString('hex'),a=randomBytes(32).toString('hex'),b=randomBytes(32).toString('hex');
 const signer=dsa.keygen(),old=await generar(),v1={archivos:[]};
 const root=mkdtempSync(join(base,'QS4-'));
 let v2;
 function escribir(modo,x,sig,code){
  const input=JSON.stringify([x.respaldo,...x.archivos,sig].map(d=>Buffer.from(d).toString('base64')));
  const p=spawnSync(process.execPath,[join(base,'escritor.mjs'),modo],{input,cwd:root,windowsHide:true,timeout:15000});
  assert.equal(p.status,code);
 }
 async function abrirLote(dir,g,frase){
  const path=join(root,dir);
  assert.deepEqual(readdirSync(path).sort(),files.slice().sort());
  const [respaldo,...archivos]=files.map(n=>readFileSync(join(path,n)));
  const sig=archivos.pop(),lote={respaldo,archivos};
  verificar(lote,id,g,sig,signer.publicKey);
  const par=await abrir(respaldo,frase);
  try{
   for(const [i,x] of archivos.entries()){
    const claro=await descifrar(par.secretKey,x);
    try{assert.ok(Buffer.from(claro).equals(muestras[i].crear()))}finally{claro.fill(0)}
   }
  }finally{liberarPar(par)}
  return lote;
 }
 try{
  v1.respaldo=await guardar(old,a);
  for(const m of muestras)v1.archivos.push(await cifrar(old.publicKey,m.crear()));
  liberarPar(old);
  const sig1=firmar(v1,id,1,signer.secretKey);
  escribir('base',v1,sig1,0);
  for(const [modo,code,n] of [['corteA',41,3],['corteB',42,6],['final',0,6]]){
   const fuente=await abrirLote('v1',1,a);
   v2=await rotar(fuente,a,b);
   const sig=firmar(v2,id,2,signer.secretKey);
   escribir(modo,v2,sig,code);
   descartar(v2);
   if(code){
    assert.equal(readdirSync(join(root,modo)).length,n);
    assert.ok(!existsSync(join(root,'v2')));
    await abrirLote('v1',1,a);
   }
  }
  const fin=await abrirLote('v2',2,b),sig=readFileSync(join(root,'v2','firma.bin'));
  const rechazos=[];
  function negar(caso,x=fin,s=sig,g=2,i=id,p=signer.publicKey){
    assert.throws(()=>verificar(x,i,g,s,p),/Firma inválida|Inventario inválido/);
    rechazos.push(caso);
  }
  for(const [caso,f] of Object.entries({
   sustitucion:x=>x.archivos[0]=v1.archivos[0],orden:x=>x.archivos.reverse(),
   falta:x=>x.archivos.pop(),extra:x=>x.archivos.push(v1.archivos[0]),respaldo:x=>x.respaldo=v1.respaldo
  })){const x=copiar(fin);f(x);negar(caso,x)}
  negar('generacion',v1,sig1);
  negar('sesion',fin,sig,2,randomBytes(16).toString('hex'));
  const mod=sig.slice();mod[0]^=1;negar('firma',fin,mod);
  const otro=dsa.keygen();otro.secretKey.fill(0);negar('firmante',fin,sig,2,id,otro.publicKey);
  await abrirLote('v1',1,a);
  return {version:'QS-INV-1',utc:new Date().toISOString(),node:process.version,interrupciones:2,recuperadas:4,originales:4,rechazos};
 }finally{
  signer.secretKey.fill(0);liberarPar(old);descartar(v1);if(v2)descartar(v2);
  for(const sub of ['base','corteA','corteB','final','v1','v2']){
   const d=join(root,sub);if(!existsSync(d))continue;
   for(const f of files){const path=join(d,f);if(existsSync(path))unlinkSync(path)}
   rmdirSync(d);
  }
  rmdirSync(root);
 }
}
if(import.meta.main){
 const out=JSON.stringify(await simular(),null,2);
 if(process.argv[2]==='--guardar')writeFileSync(join(base,'informe.json'),out,{flag:'wx'});
 console.log(out);
}
