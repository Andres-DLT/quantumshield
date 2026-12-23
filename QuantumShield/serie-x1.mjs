import { generar,guardar,abrir,cifrar,descifrar } from './motor.js'
import { strict as assert } from 'node:assert'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { hostname } from 'node:os'
const [modo,dir]=process.argv.slice(2)
assert(dir && ['crear','verificar'].includes(modo),'node serie-x1.mjs crear|verificar carpeta')
const datos=['','A','Prueba de acentos · áéíóú','{"ejemplo":true}','a,b\n1,2\n','<p>Prueba</p>',... [1024,65537,1048576,10485760].map(n=>Uint8Array.from({length:n},(_,i)=>i%251))].map(v=>Buffer.from(v))
const ruta=n=>join(dir,n)
const leer=async n=>new Uint8Array(await readFile(ruta(n)))
const escribir=(n,v)=>writeFile(ruta(n),v,{flag:'wx'})
// Material ficticio de uso público. Nunca introducir secretos o archivos propios.
const frase='Serie pública de diez ejemplos sin valor privado'
if(modo==='crear'){
  await mkdir(dir)
  const par=await generar()
  await escribir('serie.txt',randomUUID())
  await escribir('ejemplo.qsk',await guardar(par,frase))
  for(const [i,d] of datos.entries())await escribir(i+'.qsf',await cifrar(par.publicKey,d))
  par.secretKey.fill(0)
  console.log('Serie de prueba creada. No usar esta bóveda para datos reales.')
}else{
  const par=await abrir(await leer('ejemplo.qsk'),frase)
  const otra=await generar()
  let exactas=0,rechazos=0
  for(const [i,d] of datos.entries()){
    const f=await leer(i+'.qsf')
    assert(Buffer.from(await descifrar(par.secretKey,f)).equals(d),'Diferencia en caso '+i)
    exactas++
    await assert.rejects(descifrar(otra.secretKey,f),/Clave incorrecta/)
    const copia=f.slice()
    copia[copia.length-1]^=1
    await assert.rejects(descifrar(par.secretKey,copia),/Clave incorrecta/)
    rechazos+=2
  }
  par.secretKey.fill(0)
  otra.secretKey.fill(0)
  console.log(JSON.stringify({serie:await readFile(ruta('serie.txt'),'utf8'),fecha:new Date(),node:process.version,plataforma:process.platform,arquitectura:process.arch,exactas,rechazos}))
}
