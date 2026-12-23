// Prueba independiente, el lote real y su frase no se usan.
import {crear} from '../traslado-local/traslado.mjs';
import {huella} from '../referencia-local/pin.mjs';
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const password=randomBytes(23).toString('hex');
const {paquete,control}=await crear(password), ref=await huella(control);
const options={bundle:true,write:false,platform:'node',format:'esm',target:'es2022',plugins:[{name:'test-reference',setup(b){
 b.onLoad({filter:/retorno10[\\/]validar\.mjs$/},({path})=>({contents:readFileSync(path,'utf8').replace(/reference: '[a-f0-9]{64}'/,"reference: '"+ref+"'"),loader:'js'}))
}}]};
const bundle=(await build({...options,entryPoints:[fileURLToPath(new URL('unido.mjs',import.meta.url))]})).outputFiles[0].contents;
const test=await import('data:text/javascript;base64,'+Buffer.from(bundle).toString('base64'));
const met={sistema:'Darwin',arquitectura:'arm64',python:'3.15.2',segundos:0.25,coincide_X1:true};
const reports=[
 {...met,historicos:849,total:127,abstenciones:23,sha256:'baa827960e86c8ae1e75cffa733775886b416ce304460a21b0150d417d4b25c8'},
 {...met,total:500,corte:'EPIGENOME-TITULOS-F10',sin_marcas:25,sha256:'a470cf89e86b17486589d8de7907b04eb0c902a3cc33d9b253cae1eeffa377b4'},
 {...met,total:1000,corte:'EPIGENOME-TITULOS-F11',sin_marcas:35,sha256:'253c323e144935914999d4be2a29572a61c7cb8236a16022819de5899985ba7e'},
 {...met,total:2000,corte:'EPIGENOME-TITULOS-F12',sin_marcas:81,sha256:'e30495397c10a5b1c87fd46f1b452c1554ff4e80a6ffd865e573f4f5d5a0d8b5'},
 {...met,total:5000,corte:'EPIGENOME-TITULOS-F13',sin_marcas:418,sha256:'0136bc5609303f461d026271382e6d46f2859a2aaf59205eb7ede9193d34791d'}
];
const bytes=reports.map(v=>Buffer.from(JSON.stringify(v)));
const {prepare,verify}=test;
const make=async(...args)=>{
 const job=await prepare(...args);
 const copy=job.files.map(f=>f.slice());
 assert.equal(copy.reduce((s,b)=>s+b.length,0),1114173);
 await assert.rejects(job.finish(copy.slice(1)));
 const bad=copy.map(f=>f.slice());bad[2][0]^=1;
 await assert.rejects(job.finish(bad));
 await assert.rejects(job.finish([copy[1],copy[0],copy[2],copy[3]]));
 const result=await job.finish(copy);
 await assert.rejects(job.finish(copy));
 assert(job.files.every(f=>f.every(v=>v===0)));
 return result
};
const {bundle:file,receipt,pin}=await make(paquete,control,password,bytes);
const valid=await verify(file,control,pin,true);
assert.deepEqual(valid.receipt,receipt);
assert(!Buffer.from(file).includes(password));
assert.equal(valid.python,'3.15.2');
await assert.rejects(make(paquete,control,password,bytes.slice(0,4)));
await assert.rejects(make(paquete,control,password,[...bytes.slice(0,4),Buffer.from(JSON.stringify({...reports[4],sistema:'Windows'}))]));
await assert.rejects(verify(file,control,'0'.repeat(64),true));
await assert.rejects(verify(file,control,pin,false));
await assert.rejects(verify(file,control.slice(1),pin,true));
await assert.rejects(verify(file.slice(1),control,pin,true));
for(const pos of [0,500,3500,file.length-4,Buffer.from(file).indexOf('3.15.2')]){
 const bad=file.slice();bad[pos]^=1;
 await assert.rejects(verify(bad,control,pin,true));
}
for(let i=0;i<5;i++){
 const bad=bytes.slice();bad[i]=Buffer.from(JSON.stringify({...reports[i],sha256:'0'.repeat(64)}));
 await assert.rejects(make(paquete,control,password,bad));
}
await assert.rejects(make(paquete,control,'otro ensayo de prueba',bytes));
console.log('Lote efímero · recuperación, dos firmas, cinco informes sintéticos y 21 controles de rechazo OK');
