import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const url=s=>new URL(s,import.meta.url);
function sameOrNew(filename,data){
  if(!existsSync(filename))writeFileSync(filename,data,{flag:'wx'});
  if(readFileSync(filename,'utf8')!==data)throw Error('Archivo diferente. Se conserva el existente.');
}
const bundle=(await build({entryPoints:[fileURLToPath(url('panel.mjs'))],bundle:true,write:false,target:'es2022',minify:true,platform:'browser',format:'iife'})).outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script').replaceAll('\r\n','\n');
const hash=createHash('sha256').update(bundle).digest('base64');
const html=readFileSync(url('panel.html'),'utf8').replace('__HASH__',hash).replace('__BUNDLE__',()=>bundle);
const name='QuantumShield-Retorno10.html';
const dest=url('../../Informes/'+name);
sameOrNew(dest,html);
const digest=createHash('sha256').update(html).digest('hex');
sameOrNew(url('../../Informes/'+name+'.sha256'),digest+'  '+name+'\n');
console.log(name,digest);
