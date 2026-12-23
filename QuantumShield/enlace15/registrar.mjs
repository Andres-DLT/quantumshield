import {verify} from '../enlace14/unido.mjs';
import {readFileSync,lstatSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
export function record(dir,id,bytes,python){
 if(!/^[a-f0-9]{64}$/.test(id))throw Error('Identificador');
 mkdirSync(dir,{recursive:true});
 if(lstatSync(dir).isSymbolicLink())throw Error('Directorio inválido');
 const entry={id,sha256:createHash('sha256').update(bytes).digest('hex'),python,verificadoUTC:new Date().toISOString()};
 writeFileSync(join(dir,id+'.json'),JSON.stringify(entry),{flag:'wx'});
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [file,pin,flag]=process.argv.slice(2);
 if(flag!=='--huella-confirmada'||!file.endsWith('.qs14')||!lstatSync(file).isFile()||lstatSync(file).size>16384)throw Error('Revisar comprobante y confirmar huella de firma externa');
 const data=new Uint8Array(readFileSync(file));
 const ref=new Uint8Array(readFileSync(new URL('../../Experimentos/M1-01/M1-01.qsr',import.meta.url)));
 const result=await verify(data,ref,pin,true);
 record(fileURLToPath(new URL('../../Experimentos/Retornos15/',import.meta.url)),result.id,data,result.python);
 console.log('Comprobante verificado y registrado una vez',result.id)
}
