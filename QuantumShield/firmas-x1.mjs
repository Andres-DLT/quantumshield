// Solo datos sintéticos y claves efímeras. No exporta claves ni firmas.
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_128f } from '@noble/post-quantum/slh-dsa.js';
import { strict as assert } from 'node:assert';
import { generateKeyPairSync, sign, verify } from 'node:crypto';
const msg = Buffer.from('Documento ficticio X1 · prueba de integridad');
const otro = Buffer.from('Documento ficticio X1 · contenido distinto');
const resultados = [];
for (const [nombre,alg] of [['ML-DSA-65',ml_dsa65],['SLH-DSA-SHA2-128f',slh_dsa_sha2_128f]]) {
  const par=alg.keygen(), ajeno=alg.keygen();
  try {
    const t=performance.now();
    const firma=alg.sign(msg,par.secretKey);
    const ms=performance.now()-t;
    assert(alg.verify(firma,msg,par.publicKey));
    assert(!alg.verify(firma,otro,par.publicKey));
    assert(!alg.verify(firma,msg,ajeno.publicKey));
    const alterada=firma.slice(); alterada[0]^=1;
    assert(!alg.verify(alterada,msg,par.publicKey));
    resultados.push({nombre,bytes:firma.length,ms:+ms.toFixed(2),validas:1,rechazos:3});
  } finally {
    par.secretKey.fill(0); ajeno.secretKey.fill(0);
  }
}
// Intercambio de firmas ML-DSA con la API nativa de Node.
const par=generateKeyPairSync('ml-dsa-65');
const raw=par.publicKey.export({format:'raw-public'});
assert(ml_dsa65.verify(sign(null,msg,par.privateKey),msg,raw));
const seed=par.privateKey.export({format:'raw-seed'});
const noble=ml_dsa65.keygen(seed);
try {
  assert(verify(null,msg,par.publicKey,ml_dsa65.sign(msg,noble.secretKey)));
} finally {seed.fill(0);noble.secretKey.fill(0)}
console.log(JSON.stringify({node:process.version,resultados,intercambios:2}));
