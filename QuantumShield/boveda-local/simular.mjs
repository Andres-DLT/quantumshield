import {spawnSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,mkdirSync,renameSync,readFileSync,writeFileSync,unlinkSync,rmdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {nombres} from '../inventario-local/inventario.mjs';
const base=fileURLToPath(new URL('.',import.meta.url));
export function simular(){
 const secret=randomBytes(64),a=secret.subarray(0,32),b=secret.subarray(32);
 const dir=mkdtempSync(join(base,'QS5-'));
 const path=(...x)=>join(dir,...x);
 const move=(x,y)=>renameSync(path(x),path(y));
 function exec(fase,input,code,g){
  const p=spawnSync(process.execPath,[join(base,'coordinador.mjs'),fase],{cwd:dir,input,windowsHide:true,timeout:45000});
  assert.equal(p.status,code,fase+' estado '+p.status+' esperado '+code);
  if(g)assert.deepEqual(JSON.parse(p.stdout),{g,exactas:4});
  else assert.equal(p.stdout.length,0);
 }
 try{
  mkdirSync(path('control'));
  exec('crear',secret,41);
  exec('abrir',a,0,1);
  move('elegido','ausente');move('alterno','elegido');
  exec('confirmar',b,52);
  exec('abrir',a,0,1);
  move('elegido','alterno');move('ausente','elegido');
  exec('confirmar',b,42);
  exec('abrir',b,0,2);
  move('elegido','ausente');
  exec('abrir',b,51);
  move('alterno','elegido');exec('abrir',b,52);move('elegido','alterno');
  move('origen','elegido');exec('abrir',b,53);move('elegido','origen');
  move('ausente','elegido');
  move('control/activo','control/reservado');exec('abrir',b,51);move('control/reservado','control/activo');
  exec('abrir',a,54);
  exec('abrir',b,0,2);
  return {version:'QS-REC-2',utc:new Date().toISOString(),node:process.version,antes:4,despues:4,trasControles:4,
   rechazos:['alternoAntes','faltaDestino','alternoDespues','versionPrevia','faltaControl','frasePrevia']};
 }finally{
  secret.fill(0);
  for(const folder of ['origen','alterno','elegido','ausente','control']){
   if(!existsSync(path(folder)))continue;
   const list=folder==='control'?['activo','pendiente','objetivo','reservado']:[...nombres,'firma.bin'];
   for(const n of list)if(existsSync(path(folder,n)))unlinkSync(path(folder,n));
   rmdirSync(path(folder));
  }
  rmdirSync(dir);
 }
}
if(import.meta.main){
 const s=JSON.stringify(simular(),null,2);
 if(process.argv[2]==='--guardar')writeFileSync(join(base,'informe.json'),s,{flag:'wx'});
 console.log(s);
}
