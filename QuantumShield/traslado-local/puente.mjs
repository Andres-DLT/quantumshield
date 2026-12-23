import {crear,recuperar} from './traslado.mjs';
import {readFileSync} from 'node:fs';
const {p,c,clave}=JSON.parse(readFileSync(0,'utf8'));
const dato=await recuperar(Buffer.from(p,'base64'),Buffer.from(c,'base64'),clave);
const {paquete,control}=await crear(clave);
process.stdout.write(JSON.stringify({dato,p:Buffer.from(paquete).toString('base64'),c:Buffer.from(control).toString('base64')}));
