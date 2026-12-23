import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {randomBytes} from 'node:crypto';
import {crear,recuperar,paqueteBytes,controlBytes} from './traslado.mjs';
import {verificar} from '../inventario-local/inventario.mjs';
test('lote portátil, inventario anterior y referencias separadas',async()=>{
 const pass=randomBytes(32).toString('hex');
 const {paquete:p,control:c}=await crear(pass);
 const other=await crear(pass);
 assert.equal(p.length,paqueteBytes);assert.equal(c.length,controlBytes);
 assert.deepEqual(await recuperar(p,c,pass),{archivos:4,bytes:1114173});
 let pos=4;
 const [respaldo,...archivos]=[2448,1120,1181,66656,1049696].map(n=>{const x=p.subarray(pos,pos+n);pos+=n;return x});
 verificar({respaldo,archivos},Buffer.from(c.subarray(4,20)).toString('hex'),1,p.subarray(pos),c.subarray(20,-32));
 for(const [x,y] of [[p.subarray(1),c],[p,c.subarray(1)],[p,other.control]])await assert.rejects(recuperar(x,y,pass),/no verificado/);
 for(const i of [0,4,2452,p.length-1]){const copy=p.slice();copy[i]^=1;await assert.rejects(recuperar(copy,c,pass),/no verificado/)}
 const bad=c.slice();bad[20]^=1;await assert.rejects(recuperar(p,bad,pass),/no verificado/);
 await assert.rejects(recuperar(p,c,pass+'X'),/Frase incorrecta/);
 console.log('Paquete',p.length,'Referencia',c.length,'9 rechazos');
});
