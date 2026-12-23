import { createHash } from 'node:crypto';

export const muestras = [
  {nombre: 'Vacío', crear: () => Buffer.alloc(0)},
  {nombre: 'Texto UTF-8', crear: () => Buffer.from('Informe ficticio de ensayo · X1\nÁrbol, piñón y café ☕\n')},
  {nombre: 'Binario de 64 KiB', crear: () => Buffer.from(Uint8Array.from({length:65536}, (_,i)=>i%256))},
  {nombre: 'Binario de 1 MiB', crear: () => Buffer.alloc(1024*1024,Buffer.from([0xA1,0,255,0xE5,32,0xD7,0x4B]))}
];
export const archivos = muestras.map((_,i) => 'muestra-'+i+'.qsf');
export const rechazos = [
  'Falta la copia protegida',
  'Frase distinta',
  'Copia QSK1 alterada',
  'Copia QSK1 incompleta',
  'Clave ajena',
  'Archivo QSF1 alterado'
];
export const sha = x => createHash('sha256').update(x).digest('hex');
export const milis = t => Number((performance.now()-t).toFixed(3));
export const picoRSS = () => Number((process.resourceUsage().maxRSS/1024).toFixed(2));

