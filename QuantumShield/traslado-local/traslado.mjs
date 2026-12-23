import {ml_dsa65 as dsa} from '@noble/post-quantum/ml-dsa.js';
import {generar,guardar,cifrar,abrir,descifrar} from '../motor.js';
const utf=new TextEncoder(),magic=utf.encode('QST1'),ref=utf.encode('QSR1');
const sizes=[2448,1120,1181,66656,1049696];
const total=sizes.reduce((a,b)=>a+b,0);
export const paqueteBytes=4+total+dsa.lengths.signature;
export const controlBytes=4+16+dsa.lengths.publicKey+32;
const muestras=[()=>new Uint8Array(),()=>utf.encode('Informe ficticio de ensayo · X1\nÁrbol, piñón y café ☕\n'),()=>Uint8Array.from({length:65536},(_,i)=>i%256),()=>Uint8Array.from({length:1048576},(_,i)=>[161,0,255,229,32,215,75][i%7])];
function validar(x){if(!x)throw Error('Traslado no verificado')}
function igual(x,y){return x.length===y.length&&x.every((v,i)=>y[i]===v)}
const hash=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',x));
const hex=x=>Array.from(x,b=>b.toString(16).padStart(2,'0')).join('');
function unir(...arr){
 const u=new Uint8Array(arr.reduce((n,b)=>n+b.length,0));let p=0;
 for(const b of arr){u.set(b,p);p+=b.length}return u;
}
async function inventario(id,lote){
 const entradas=[];
 for(const [i,x] of lote.entries()){
  validar(x.length===sizes[i]);
  entradas.push([i?'muestra-'+(i-1)+'.qsf':'copia.qsk',x.length,hex(await hash(x))]);
 }
 return utf.encode(JSON.stringify(['QS-INV-1',hex(id),1,entradas]));
}
export async function crear(frase){
 const par=await generar(),sign=dsa.keygen();
 try{
  const id=crypto.getRandomValues(new Uint8Array(16));
  const lote=[await guardar(par,frase)];
  for(const fn of muestras)lote.push(await cifrar(par.publicKey,fn()));
  const sig=dsa.sign(await inventario(id,lote),sign.secretKey);
  const paquete=unir(magic,...lote,sig),control=unir(ref,id,sign.publicKey,await hash(sig));
  await recuperar(paquete,control,frase);
  return {paquete,control};
 }finally{par.secretKey.fill(0);sign.secretKey.fill(0)}
}
export async function recuperar(p,c,frase){
 validar(p instanceof Uint8Array&&c instanceof Uint8Array&&p.length===paqueteBytes&&c.length===controlBytes);
 const b=new Uint8Array(p),r=new Uint8Array(c);
 validar(igual(b.subarray(0,4),magic)&&igual(r.subarray(0,4),ref));
 let pos=4;
 const lote=sizes.map(n=>{const a=b.subarray(pos,pos+n);pos+=n;return a});
 const sig=b.subarray(pos);
 validar(igual(await hash(sig),r.subarray(-32)));
 validar(dsa.verify(sig,await inventario(r.subarray(4,20),lote),r.subarray(20,-32)));
 const par=await abrir(lote[0],frase);
 try{
  for(const [i,fn] of muestras.entries()){
   const claro=await descifrar(par.secretKey,lote[i+1]);
   try{validar(igual(claro,fn()))}finally{claro.fill(0)}
  }
  return {archivos:4,bytes:1114173};
 }finally{par.secretKey.fill(0)}
}
