import {readFileSync} from 'node:fs';
import {comprobar} from './acuse.mjs';
const [receipt,pin]=process.argv.slice(2);
if(!receipt||!pin)throw Error('Se requieren el comprobante .qsc y la huella de firma confirmada por separado');
const control=readFileSync(new URL('../../Experimentos/M1-01/M1-01.qsr',import.meta.url));
await comprobar(readFileSync(receipt),control,pin);
console.log('Firma correcta para M1-01 y la huella indicada. Verificar procedencia en persona.');
