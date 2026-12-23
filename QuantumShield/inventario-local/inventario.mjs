import {ml_dsa65 as dsa} from '@noble/post-quantum/ml-dsa.js';
import {archivos,sha} from '../recuperacion-local/casos.mjs';
export const nombres=['copia.qsk',...archivos];
function mensaje(lote,sesion,g){
 if(!/^[0-9a-f]{32}$/.test(sesion)||![1,2].includes(g)||lote.archivos.length!==4)throw Error('Inventario inválido');
 const entradas=[lote.respaldo,...lote.archivos].map((x,i)=>{
   if(!(x instanceof Uint8Array)||(i===0?x.length!==2448:x.length<1120||x.length>10486880))throw Error('Inventario inválido');
   return [nombres[i],x.length,sha(x)];
 });
 return Buffer.from(JSON.stringify(['QS-INV-1',sesion,g,entradas]));
}
export function firmar(lote,sesion,g,privada){return dsa.sign(mensaje(lote,sesion,g),privada)}
export function verificar(lote,sesion,g,firma,publica){
 if(!dsa.verify(firma,mensaje(lote,sesion,g),publica))throw Error('Firma inválida');
}

