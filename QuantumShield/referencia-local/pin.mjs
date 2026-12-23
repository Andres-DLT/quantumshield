export async function huella(bytes){
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function validar(bytes,texto){
 const copia=new Uint8Array(bytes);
 const ref=texto.replace(/ /g,'').toLowerCase();
 if(!/^[0-9a-f]{64}$/.test(ref)||await huella(copia)!==ref)throw Error('Referencia no verificada');
 return copia;
}
