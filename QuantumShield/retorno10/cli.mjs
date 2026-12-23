import {createHash} from 'node:crypto';
import {openSync, readSync, closeSync, fstatSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {expected,verifyReceipt,verifyMac} from './validar.mjs';

export const original=new URL('../../Experimentos/M1-01/M1-01.qsr',import.meta.url);

export function bounded(path,max){
  if(path instanceof URL===false && !['.json','.qsc'].some(s=>path.toLowerCase().endsWith(s)))throw Error('Extensión incorrecta');
  const fd=openSync(path,'r');
  try{
    const st=fstatSync(fd);
    if(!st.isFile() || !st.size || st.size>max)throw Error('Tamaño fuera de rango');
    const out=Buffer.alloc(st.size);
    if(readSync(fd,out,0,out.length,0)!==out.length)throw Error('Lectura incompleta');
    return out;
  }finally{closeSync(fd)}
}

export function remember(db,kind,id){
  if(!['QSC9','EPI9'].includes(kind)||!/^[0-9a-f]{64}$/.test(id))throw Error('Entrada inválida');
  const key=createHash('sha256').update(expected.lot+'/'+kind+'/'+id).digest('hex');
  db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS verificaciones(tipo TEXT NOT NULL, clave TEXT NOT NULL PRIMARY KEY, dia_utc TEXT NOT NULL)');
  const row=db.prepare('INSERT INTO verificaciones VALUES (?,?,?) ON CONFLICT(clave) DO NOTHING').run(kind,key,new Date().toISOString().slice(0,10));
  return row.changes===1;
}

async function main(args){
  const save=args.at(-1)==='--registrar';
  if(save)args.pop();
  if(args.length!==1||!/\.(qsc|json)$/i.test(args[0])){
    console.error('Uso · node QuantumShield/retorno10/cli.mjs <archivo.qsc o archivo.json> [--registrar]');
    process.exitCode=2;
    return;
  }
  const qsc=/\.qsc$/i.test(args[0]);
  let id;
  if(qsc){
    if(!process.stdin.isTTY)throw Error('Usa una terminal interactiva para confirmar la huella.');
    const r=createInterface({input:process.stdin,output:process.stdout});
    try{
      const pin=await r.question('Huella de firma confirmada en destino, 64 dígitos hexadecimales > ');
      const answer=await r.question('¿La confirmaste por una vía independiente? Escribe SI > ');
      id=await verifyReceipt(bounded(args[0],expected.receiptBytes),bounded(original,expected.referenceBytes),pin,answer.trim().toUpperCase()==='SI');
    }finally{r.close()}
    console.log('Firma verificada para M1-01. Declaración de 4 archivos y 1 114 173 bytes. Sin prueba de identidad ni equipo físico.');
  }else{
    id=verifyMac(bounded(args[0],expected.jsonMax));
    console.log('JSON Darwin arm64 concordante con 127 salidas y 23 abstenciones de la X1. Declaración sin firma.');
  }
  if(save){
    const {DatabaseSync}=await import('node:sqlite');
    const db=new DatabaseSync(fileURLToPath(new URL('registro.sqlite',import.meta.url)));
    try {
      console.log(remember(db,qsc?'QSC9':'EPI9',id)?'Registro nuevo.':'Resultado repetido. Se conserva el registro previo.');
    }finally{db.close()}
  }else console.log('Comprobación sin registro.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  main(process.argv.slice(2)).catch(err=>{
    console.error(err.constructor===Error&&!err.code ? err.message : 'Error de lectura, comprobación o registro.');
    process.exitCode=1;
  });
}
