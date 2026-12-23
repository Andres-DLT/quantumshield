import {ml_dsa65 as sign} from '@noble/post-quantum/ml-dsa.js';
import {huella,validar} from '../referencia-local/pin.mjs';
import {controlBytes} from '../traslado-local/traslado.mjs';
const header=new TextEncoder().encode('QSC9');
const keyEnd=4+sign.lengths.publicKey;
export const size=keyEnd+sign.lengths.signature;
function check(b){if(!b)throw Error('Comprobante no verificado')}
function message(hex){
 check(/^[0-9a-f]{64}$/.test(hex));
 return new TextEncoder().encode(JSON.stringify(['QuantumShield/ensayo/9/acuse',hex,4,1114173]));
}
export async function emitir(hex,result){
 check(result.archivos===4&&result.bytes===1114173);
 const pair=sign.keygen();
 try{
  const sig=sign.sign(message(hex),pair.secretKey);
  const data=new Uint8Array(size);
  data.set(header);data.set(pair.publicKey,4);data.set(sig,keyEnd);
  return {data,pin:await huella(pair.publicKey)};
 }finally{pair.secretKey.fill(0)}
}
export async function comprobar(input,original,pin){
 const bytes=new Uint8Array(input),ref=new Uint8Array(original);
 check(bytes.length===size && header.every((b,i)=>b===bytes[i]));
 check(ref.length===controlBytes && new TextDecoder().decode(ref.subarray(0,4))==='QSR1');
 const key=await validar(bytes.slice(4,keyEnd),pin);
 check(sign.verify(bytes.slice(keyEnd),message(await huella(ref)),key));
 return true;
}
