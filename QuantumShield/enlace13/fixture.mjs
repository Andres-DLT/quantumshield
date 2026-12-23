// Prueba independiente, el lote real y su frase no se usan.
import {crear} from '../traslado-local/traslado.mjs';
import {huella} from '../referencia-local/pin.mjs';
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const password=randomBytes(23).toString('hex');
const {paquete,control}=await crear(password), ref=await huella(control);
const options={bundle:true,write:false,platform:'node',format:'esm',target:'es2022',plugins:[{name:'test-reference',setup(b){
 b.onLoad({filter:/retorno10[\\/]validar\.mjs$/},({path})=>({contents:readFileSync(path,'utf8').replace(/reference: '[a-f0-9]{64}'/,"reference: '"+ref+"'"),loader:'js'}))
}}]};
const met={sistema:'Darwin',arquitectura:'arm64',python:'3.15.2',segundos:0.25,coincide_X1:true};
const reports=[
 {...met,historicos:849,total:127,abstenciones:23,sha256:'baa827960e86c8ae1e75cffa733775886b416ce304460a21b0150d417d4b25c8'},
 {...met,total:500,corte:'EPIGENOME-TITULOS-F10',sin_marcas:25,sha256:'a470cf89e86b17486589d8de7907b04eb0c902a3cc33d9b253cae1eeffa377b4'},
 {...met,total:1000,corte:'EPIGENOME-TITULOS-F11',sin_marcas:35,sha256:'253c323e144935914999d4be2a29572a61c7cb8236a16022819de5899985ba7e'},
 {...met,total:2000,corte:'EPIGENOME-TITULOS-F12',sin_marcas:81,sha256:'e30495397c10a5b1c87fd46f1b452c1554ff4e80a6ffd865e573f4f5d5a0d8b5'},
 {...met,total:5000,corte:'EPIGENOME-TITULOS-F13',sin_marcas:418,sha256:'0136bc5609303f461d026271382e6d46f2859a2aaf59205eb7ede9193d34791d'}
];
import {createHash} from 'node:crypto';
const code=(await build({...options,platform:'browser',format:'iife',minify:true,entryPoints:[fileURLToPath(new URL('panel.mjs',import.meta.url))]})).outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script').replaceAll('\r\n','\n');
const html=readFileSync(new URL('panel.html',import.meta.url),'utf8').replace('__HASH__',createHash('sha256').update(code).digest('base64')).replace('__BUNDLE__',()=>code).replace('Retorno científico firmado','SIMULACIÓN LOCAL · Sin valor de retorno');
const to64=x=>Buffer.from(x).toString('base64');
process.stdout.write(JSON.stringify({password,html,packet:to64(paquete),ref:to64(control),reports}));
