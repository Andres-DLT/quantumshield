import {ml_dsa65 as dsa} from '@noble/post-quantum/ml-dsa.js';
import {randomBytes} from 'node:crypto';
import {strict as assert} from 'node:assert';
import {readFileSync as read,writeFileSync as write,renameSync,mkdirSync,readdirSync} from 'node:fs';
import {basename} from 'node:path';
import {generar,guardar,abrir,cifrar,descifrar} from '../motor.js';
import {nombres,firmar,verificar} from '../inventario-local/inventario.mjs';
import {muestras,sha} from '../recuperacion-local/casos.mjs';
import {liberarPar,rotar,descartar} from '../custodia-local/rotar.mjs';
assert.match(basename(process.cwd()),/^QS5-[a-zA-Z0-9]{6}$/);
const [fase]=process.argv.slice(2);
const input=read(0);
const phrase=i=>input.subarray(i*32,i*32+32).toString('hex');
const options={flag:'wx',flush:true};
const fixed=[...nombres,'firma.bin'];
function guardarLote(id,x,sig){
 mkdirSync(id);
 [x.respaldo,...x.archivos,sig].forEach((v,i)=>write(id+'/'+fixed[i],v,options));
}
function registrar(record){
 write('control/pendiente',JSON.stringify(record),options);
 renameSync('control/pendiente','control/activo');
}
function estado(){
 const r=JSON.parse(read('control/activo','utf8'));
 assert.ok((r.g===1&&r.id==='origen')||(r.g===2&&r.id==='elegido'));
 assert.match(r.sesion,/^[a-f0-9]{32}$/);
 assert.match(r.huella,/^[a-f0-9]{64}$/);
 return r;
}
async function recuperar(r){
 const {id,sesion,g,publica,huella}=r;
 assert.deepEqual(readdirSync(id).sort(),fixed.slice().sort());
 const [respaldo,...archivos]=fixed.map(n=>read(id+'/'+n));
 const firma=archivos.pop(),lote={respaldo,archivos};
 verificar(lote,sesion,g,firma,Buffer.from(publica,'base64'));
 if(sha(firma)!==huella)throw Error('INTENTO');
 const par=await abrir(respaldo,phrase(0));
 try{
  for(const [i,b] of archivos.entries()){
   const clear=await descifrar(par.secretKey,b);
   try{assert.ok(Buffer.from(clear).equals(muestras[i].crear()))}finally{clear.fill(0)}
  }
 }finally{liberarPar(par);descartar(lote)}
 return sha(firma);
}
async function crear(){
 const par=await generar(),sign=dsa.keygen(),sesion=randomBytes(16).toString('hex');
 const base={archivos:[]};
 try{
  const publica=Buffer.from(sign.publicKey).toString('base64');
  base.respaldo=await guardar(par,phrase(0));
  for(const m of muestras)base.archivos.push(await cifrar(par.publicKey,m.crear()));
  liberarPar(par);
  const sig=firmar(base,sesion,1,sign.secretKey);
  guardarLote('origen',base,sig);
  const r={id:'origen',g:1,publica,sesion,huella:sha(sig)};
  await recuperar(r);
  registrar(r);
  for(const id of ['alterno','elegido']){
   const next=await rotar(base,phrase(0),phrase(1));
   try{
    const f=firmar(next,sesion,2,sign.secretKey);
    guardarLote(id,next,f);
    if(id==='elegido')write('control/objetivo',sha(f),options);
   }finally{descartar(next)}
  }
 }finally{liberarPar(par);sign.secretKey.fill(0);descartar(base)}
}
async function run(){
 assert.equal(input.length,fase==='crear'?64:32);
 if(fase==='crear'){await crear();return 41}
 const r=estado();
 if(fase==='confirmar'){
  assert.equal(r.g,1);
  const nuevo={...r,g:2,id:'elegido',huella:read('control/objetivo','utf8')};
  await recuperar(nuevo);
  registrar(nuevo);
  return 42;
 }
 assert.equal(fase,'abrir');
 await recuperar(r);
 console.log(JSON.stringify({g:r.g,exactas:4}));
 return 0;
}
try{process.exitCode=await run()}catch(e){
 process.exitCode=({ENOENT:51})[e.code]??({'INTENTO':52,'Firma inválida':53,'Frase incorrecta o archivo de claves dañado.':54})[e.message]??70;
}finally{input.fill(0)}
