import test from 'node:test';
import {strict as assert} from 'node:assert';
import {readdirSync} from 'node:fs';
import {simular} from './simular.mjs';
import {muestras,rechazos} from './casos.mjs';
const temporales=()=>readdirSync(import.meta.dirname).filter(x=>x.startsWith('QS-local-')).sort();
const exactas=(obj,nombres)=>assert.deepEqual(Object.keys(obj).sort(),nombres.split(' ').sort());
test('Copia, cierre y reapertura de QSK1 y QSF1 en procesos separados',()=>{
  const inicial=temporales();
  const r=simular();
  assert.deepEqual(temporales(),inicial);
  exactas(r,'esquema fechaUTC node plataforma estado archivos bytes exactas rechazos origenEliminado procesosSeparados limpieza tiemposMs picoMiB muestras controles');
  assert.equal(r.esquema,'QS-REC-1');
  assert.equal(r.estado,'aprobado');
  assert.equal(r.archivos,4);
  assert.equal(r.exactas,4);
  assert.equal(r.rechazos,6);
  assert(r.origenEliminado&&r.procesosSeparados&&r.limpieza);
  assert.deepEqual(r.controles,rechazos.map(caso=>({caso,superado:true})));
  exactas(r.tiemposMs,'total preparacion restauracion abrirCopia');
  exactas(r.picoMiB,'preparacion restauracion');
  for(const n of [...Object.values(r.picoMiB),...Object.values(r.tiemposMs)])assert(Number.isFinite(n)&&n>0);
  assert(r.tiemposMs.total>=r.tiemposMs.preparacion+r.tiemposMs.restauracion-0.002);
  assert(r.tiemposMs.restauracion>=r.tiemposMs.abrirCopia);
  assert.equal(r.bytes,muestras.reduce((n,r)=>n+r.crear().length,0));
  for(const [i,x] of r.muestras.entries()){
    exactas(x,'nombre bytes bytesQSF cifrarMs descifrarMs exacta');
    assert.equal(x.nombre,muestras[i].nombre);
    assert.equal(x.bytes,muestras[i].crear().length);
    assert.equal(x.bytesQSF,x.bytes+1120);
    assert(x.exacta&&x.cifrarMs>=0&&x.descifrarMs>=0);
  }
});
