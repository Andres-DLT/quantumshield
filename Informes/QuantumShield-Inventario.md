# QuantumShield · Inventario firmado y recuperación
21 dic 2026 · X1 · QS-INV-1 · Solo material ficticio

La prueba firmó con ML-DSA-65 un inventario que vincula la sesión, la generación, los nombres, el orden, las longitudes y las huellas SHA-256 de cuatro archivos QSF1 y su copia protegida QSK1. El coordinador proporciona la clave pública esperada. Se verifica el inventario antes de abrir el respaldo. La firma cubre el lote y no acredita la identidad de una persona.

| Situación | Resultado verificado |
|---|---|
| El escritor terminó tras guardar el respaldo y dos archivos | Se pudo reabrir la generación original sin aceptar la parcial |
| El escritor terminó tras guardar los cinco archivos y la firma, antes de renombrar | Se mantuvo la generación anterior y no apareció la nueva como confirmada |
| Nuevo intento desde la copia anterior | 4 de 4 contenidos exactos tras volver a cifrar y abrir desde disco |
| Conservación del origen | 4 de 4 contenidos originales aún recuperables |
| Controles sobre el inventario | 9 rechazos esperados |

Se rechazaron sustitución, cambio de orden, omisión, adición, respaldo distinto, generación anterior, sesión ajena, firma alterada y clave de verificación ajena. Los dos ensayos de interrupción detuvieron deliberadamente solo al escritor. Se repitió la migración entera en cada intento.

## Qué falta
El coordinador mantuvo la confianza y las frases en memoria. Aún falta un registro externo y persistente de la clave de confianza y de la versión aceptada que distinga también intentos de la misma generación. Los controles por generación no garantizan por sí solos protección frente a restauraciones antiguas. El ensayo no cubre apagados, pérdida del disco, reinicio del coordinador, modificaciones concurrentes ni un segundo equipo. No hay revocación de copias anteriores ni auditoría externa.

Los resultados de referencia están en QuantumShield/inventario-local/informe.json. El informe.json del repositorio se regeneró el 25 dic 2026 UTC con Node 26.12.1. El registro original de la X1 no se ha recuperado. Ejecutar `node --test QuantumShield/inventario-local/pruebas.mjs` desde LABORATORIO. No introducir datos sensibles. El motor de la bóveda y la versión pública permanecen sin cambios. [Especificación de ML-DSA, NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final).
