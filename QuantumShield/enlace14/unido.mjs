import {ml_dsa65 as dsa} from '@noble/post-quantum/ml-dsa.js';
import {verifyMac,verifyReceipt,expected} from '../retorno10/validar.mjs';
import {restaurar,controlBytes,paqueteBytes,expectedFiles} from './restaurar.mjs';
import {huella,validar} from '../referencia-local/pin.mjs';
import {size as qsize} from '../firma9/acuse.mjs';
const encoder=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const enc=s=>encoder.encode(s);
const prefix=enc('EpiGenome/QuantumShield/M1-01/v14-relectura\n');
const siglen=dsa.lengths.signature;
const keylen=dsa.lengths.publicKey;
const chk=x=>{if(!x)throw Error('Ensayo no verificado')};
const hashes=['a470cf89e86b17486589d8de7907b04eb0c902a3cc33d9b253cae1eeffa377b4','253c323e144935914999d4be2a29572a61c7cb8236a16022819de5899985ba7e','e30495397c10a5b1c87fd46f1b452c1554ff4e80a6ffd865e573f4f5d5a0d8b5','0136bc5609303f461d026271382e6d46f2859a2aaf59205eb7ede9193d34791d'];
function merge(...args){
 const data=new Uint8Array(args.reduce((n,a)=>n+a.length,0));
 let n=0;for(const arr of args){data.set(arr,n);n+=arr.length}return data;
}
function parse(items){
 chk(items.length===5&&items.every(t=>typeof t==='string'&&t.length<=2048&&/^[\x20-\x7e\r\n\t]+$/.test(t)));
 verifyMac(enc(items[0]));
 const first=JSON.parse(items[0]);
 for(const [k,text] of items.slice(1).entries()){
  const d=JSON.parse(text);
  chk((text.match(/:/g)||[]).length===9&&!text.includes('\\')&&Object.keys(d).length===9);
  chk(d.corte==='EPIGENOME-TITULOS-F'+(10+k)&&d.sistema==='Darwin'&&d.arquitectura==='arm64'&&d.python===first.python);
  chk(d.total===[500,1000,2000,5000][k]&&d.sin_marcas===[25,35,81,418][k]&&d.coincide_X1===true&&d.sha256===hashes[k]);
  chk(typeof d.segundos==='number'&&Number.isFinite(d.segundos)&&d.segundos>=0&&d.segundos<=86400);
 }
 return first.python;
}
export async function prepare(packet,source,pass,reports){
 const items=reports.map(b=>decoder.decode(b));parse(items);
 const p=new Uint8Array(packet),ref=new Uint8Array(source);
 chk(p.length===paqueteBytes&&ref.length===controlBytes&&await huella(ref)===expected.reference);
 const files=await restaurar(p,ref,pass);
 let active=true;
 const clear=()=>{active=false;for(const b of files)b.fill(0)};
 return {files,clear,async finish(readback){
 chk(active&&Array.isArray(readback)&&readback.length===4);
 const manifest=await expectedFiles();
 for(let i=0;i<4;i++){
  const b=readback[i];chk(b instanceof Uint8Array&&b.length===files[i].length&&b.every((v,j)=>v===files[i][j]));
  chk(await huella(new Uint8Array(b))===manifest[i][2]);
 }
 chk(active);clear();
 const pair=dsa.keygen();
 try{
  const old=enc(JSON.stringify(['QuantumShield/ensayo/9/acuse',expected.reference,4,1114173]));
  const receipt=merge(enc('QSC9'),pair.publicKey,dsa.sign(old,pair.secretKey));
  const msg=merge(prefix,receipt,enc(JSON.stringify([items,manifest])));
  const bundle=merge(msg,dsa.sign(msg,pair.secretKey));
  const pin=await huella(pair.publicKey);
  await verify(bundle,ref,pin,true);
  return {bundle,receipt,pin};
 }finally{pair.secretKey.fill(0)}
 }};
}
export async function verify(input,ref,pin,confirmed){
 chk(confirmed===true&&input.length<=16384&&input.length>prefix.length+qsize+siglen);
 const bytes=new Uint8Array(input),source=new Uint8Array(ref);
 chk(prefix.every((x,i)=>x===bytes[i]));
 const receipt=bytes.slice(prefix.length,prefix.length+qsize);
 const id=await verifyReceipt(receipt,source,pin,confirmed);
 const key=await validar(receipt.slice(4,4+keylen),pin);
 chk(dsa.verify(bytes.slice(-siglen),bytes.slice(0,-siglen),key));
 const container=JSON.parse(decoder.decode(bytes.slice(prefix.length+qsize,-siglen)));
 chk(Array.isArray(container)&&container.length===2&&JSON.stringify(container[1])===JSON.stringify(await expectedFiles()));
 const items=container[0];chk(Array.isArray(items));
 return {id,python:parse(items),receipt,manifest:container[1]};
}
