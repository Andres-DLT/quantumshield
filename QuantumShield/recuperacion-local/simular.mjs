import {strict as assert} from 'node:assert';
import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {existsSync,mkdtempSync,readdirSync,rmdirSync,unlinkSync,writeFileSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {archivos,muestras,rechazos,milis} from './casos.mjs';

const base=dirname(fileURLToPath(import.meta.url));
const subcarpetas={
  origen:['copia.qsk',...archivos],respaldo:archivos,
  custodia:['copia.qsk'],destino:['copia.qsk',...archivos]
};

function quitar(root,sub) {
  assert.equal(dirname(root),base);
  assert(Object.hasOwn(subcarpetas,sub));
  const dir=join(root,sub);
  if(!existsSync(dir))return;
  for(const nombre of subcarpetas[sub]){
    const fichero=join(dir,nombre);
    if(existsSync(fichero))unlinkSync(fichero);
  }
  rmdirSync(dir);
}

export function simular(){
  const inicio=performance.now();
  const semilla=randomBytes(32);
  const espacio=mkdtempSync(join(base,'QS-local-'));
  function lanzar(nombre){
    const hijo=spawnSync(process.execPath,[join(base,'fase.mjs'),nombre],{
      cwd:espacio,windowsHide:true,input:semilla,timeout:60000,
      stdio:['pipe','pipe','pipe'],maxBuffer:64*1024
    });
    if(hijo.error||hijo.status!==0)throw Error('Fallo en la fase '+nombre+'. No se ha guardado el informe.');
    return JSON.parse(hijo.stdout.toString('utf8'));
  }
  let a,b;
  try {
    a=lanzar('preparar');
    assert.equal(a.filas.length,muestras.length);
    assert.deepEqual(readdirSync(join(espacio,'custodia')),['copia.qsk']);
    assert.deepEqual(readdirSync(join(espacio,'respaldo')).sort(),[...archivos].sort());
    quitar(espacio,'origen');
    assert(!existsSync(join(espacio,'origen')));
    b=lanzar('restaurar');
    assert.equal(b.filas.length,muestras.length);
    assert.deepEqual(b.controles,rechazos.map(caso=>({caso,superado:true})));
  } finally {
    semilla.fill(0);
    for(const sub of Object.keys(subcarpetas))quitar(espacio,sub);
    rmdirSync(espacio);
  }
  assert(!existsSync(espacio));
  const filas=a.filas.map(({nombre,bytes,bytesQSF,cifrarMs,huella},i)=>{
    const exacta=huella===b.filas[i].huella;
    assert(exacta);
    return {nombre,bytes,bytesQSF,cifrarMs,descifrarMs:b.filas[i].descifrarMs,exacta};
  });
  return {
    esquema:'QS-REC-1',fechaUTC:new Date().toISOString(),node:process.version,
    plataforma:process.platform+' '+process.arch,estado:'aprobado',
    archivos:filas.length,bytes:filas.reduce((n,r)=>n+r.bytes,0),
    exactas:filas.filter(x=>x.exacta).length,rechazos:b.controles.length,
    origenEliminado:true,procesosSeparados:true,limpieza:true,
    tiemposMs:{total:milis(inicio),preparacion:a.ms,restauracion:b.ms,abrirCopia:b.abrirCopia},
    picoMiB:{preparacion:a.rss,restauracion:b.rss},muestras:filas,controles:b.controles
  };
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2);
  if(args.length>1||args.length===1&&args[0]!=='--guardar')throw Error('Uso: node simular.mjs [--guardar]');
  const ruta=join(base,'informe.json');
  if(args.length&&existsSync(ruta))throw Error('Ya existe informe.json. Para repetir sin sustituirlo ejecuta node simular.mjs');
  const texto=JSON.stringify(simular(),null,2)+'\n';
  if(args.length)writeFileSync(ruta,texto,{flag:'wx'});
  process.stdout.write(texto);
}
