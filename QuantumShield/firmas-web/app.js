import {ml_dsa65} from '@noble/post-quantum/ml-dsa.js';
import {slh_dsa_sha2_128f} from '@noble/post-quantum/slh-dsa.js';
const $=id=>document.getElementById(id), algorithms={'ML-DSA-65':ml_dsa65,'SLH-DSA-SHA2-128f':slh_dsa_sha2_128f};
const b64=a=>btoa(String.fromCharCode(...a));
let result;
$('go').onclick=async()=>{
 $('go').disabled=true;$('save').disabled=true;$('out').replaceChildren();$('status').textContent='Verificando firmas…';
 await new Promise(r=>setTimeout(r,30));
 try{
 const msg=new TextEncoder().encode($('sample').value);
 const items=[];
 for(const [name,alg] of Object.entries(algorithms)){
  const own=alg.keygen(),other=alg.keygen();
  try{
   const t=performance.now(),sig=alg.sign(msg,own.secretKey),time=performance.now()-t;
   const changed=msg.slice();changed[0]^=1;
   const bad=sig.slice();bad[0]^=1;
   const checks=[alg.verify(sig,msg,own.publicKey),!alg.verify(sig,changed,own.publicKey),!alg.verify(sig,msg,other.publicKey),!alg.verify(bad,msg,own.publicKey)];
   if(!checks.every(Boolean))throw Error('Fallo de verificación');
   const el=document.createElement('article');
   const h=document.createElement('h2');h.textContent=name;el.append(h);
   for(const s of [sig.length+' bytes de firma · '+time.toFixed(1)+' ms para firmar','✓ Original válido','✓ Documento modificado rechazado','✓ Clave ajena rechazada','✓ Firma alterada rechazada']){
    const p=document.createElement('p');p.textContent=s;el.append(p);
   }
   $('out').append(el);
   items.push({name,publicKey:b64(own.publicKey),signature:b64(sig)});
  }finally{own.secretKey.fill(0);other.secretKey.fill(0)}
 }
 result={format:'QS-demo-1',message:b64(msg),items};
 $('save').disabled=false;$('status').textContent='8 de 8 comprobaciones correctas.';
 }catch{$('status').textContent='No se completó la prueba. No se generará un informe.'}
 finally{$('go').disabled=false}
};
$('sample').onchange=()=>{$('out').replaceChildren();$('save').disabled=true;$('status').textContent='Muestra cambiada. Repite la prueba.'};
$('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(result)],{type:'application/json'}));a.download='firmas-ficticias.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
