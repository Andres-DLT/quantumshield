import {slh_dsa_sha2_128f as alg} from '@noble/post-quantum/slh-dsa.js';
import {spawnSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
// Necesita OpenSSL 3.5 o superior. La variable OPENSSL indica otra ruta.
const exe=process.env.OPENSSL??(process.platform==='win32'?'C:/Program Files/Git/usr/bin/openssl.exe':'openssl');
const dir=mkdtempSync(join(tmpdir(),'QS-SLH-'));
const files=new Set();
function put(name,data){writeFileSync(join(dir,name),data,{flag:'wx'});files.add(name)}
function run(args,input,negative=false){
 const r=spawnSync(exe,args,{input,cwd:dir,timeout:20000,windowsHide:true});
 if(r.error)throw r.error;
 if(negative){assert.equal(r.status,1);assert.match(r.stdout.toString(),/verification failure/i)}
 else assert.equal(r.status,0,r.stderr.toString());
 return r.stdout;
}
const pair=alg.keygen();
const pass=Buffer.from(crypto.randomUUID()+'\n');
try{
 console.log(run(['version']).toString().trim());
 put('tmp.enc',run(['genpkey','-algorithm','SLH-DSA-SHA2-128f','-aes-256-cbc','-pass','stdin'],pass));
 const der=run(['pkey','-in','tmp.enc','-passin','stdin','-pubout','-outform','DER'],pass);
 const prefix=Buffer.from('3030300b0609608648016503040315032100','hex');
 assert.deepEqual(der.subarray(0,-32),prefix);
 const pub=der.subarray(-32);
 put('public.der',Buffer.concat([prefix,pair.publicKey]));
 const check=['pkeyutl','-verify','-rawin','-pubin','-keyform','DER','-inkey','public.der','-sigfile','sig.bin','-in'];
 for(const [i,m] of [Buffer.from('Documento ficticio · X1'),Buffer.from(Array.from({length:256},(_,j)=>j))].entries()){
  const alt=Buffer.from(m);alt[0]^=1;
  put('msg'+i,m);put('alt'+i,alt);
  const sig=alg.sign(m,pair.secretKey);
  assert.equal(sig.length,17088);
  put('sig.bin',sig);
  run([...check,'msg'+i]);
  run([...check,'alt'+i],undefined,true);
  unlinkSync(join(dir,'sig.bin'));files.delete('sig.bin');
  const other=run(['pkeyutl','-sign','-rawin','-inkey','tmp.enc','-passin','stdin','-in','msg'+i],pass);
  assert.equal(other.length,17088);
  assert(alg.verify(other,m,pub));assert(!alg.verify(other,alt,pub));
  console.log('Muestra',i+1,'ambos sentidos correctos, dos cambios rechazados');
 }
}finally{
 pair.secretKey.fill(0);pass.fill(0);
 for(const file of files)unlinkSync(join(dir,file));
 rmdirSync(dir);
}


