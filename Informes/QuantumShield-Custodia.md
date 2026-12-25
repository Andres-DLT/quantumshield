# QuantumShield · Rotación y custodia
21 dic 2026 · X1 · Prototipo local QS-ROT-1 · Solo datos sintéticos

Se generó otro par ML-KEM-768, se protegió bajo una segunda frase y se volvieron a cifrar los cuatro contenidos con el motor QSF1. Tras descartar el par de trabajo, el programa reabrió la copia QSK1 y comparó los bytes antes de entregar el lote completo. La primera ejecución en Node 24.22.1 tardó 2,217 s, incluidos los controles.

| Comprobación | Resultado |
|---|---|
| Archivos verificados con el nuevo par | 4/4, 1 114 173 bytes |
| Originales intactos y recuperables | 4/4 |
| Rechazos por cruce de generaciones | 8 de archivo y 2 de frase |
| Último archivo alterado o sustituido por un duplicado válido | 2 fallos sin entrega parcial |

## Modelo de amenazas y decisiones de custodia

El ensayo confía en el equipo, el motor y las muestras de referencia. Protege la integridad del lote al cambiar de par en memoria. El límite de confianza termina en el proceso. La prueba no modifica la aplicación pública.

| Riesgo | Control probado o requisito pendiente |
|---|---|
| Confusión entre generaciones | Se verifica la nueva clave pública y se reabren ambas generaciones. Inventariar versión, responsable y estado fuera del lote antes de uso persistente. |
| Sustitución u omisión | Aquí se conoce cada muestra. Para datos variables se necesita inventario autenticado independiente con orden, versión y destinatario. QSF1 por sí solo no identifica al remitente. |
| Exposición de la generación anterior | La rotación conserva legibles las copias antiguas. Ante sospecha, suspender su uso, acotar copias afectadas y decidir su retirada autorizada. Cambiar la frase no revoca material ya copiado. |
| Pérdida del equipo o interrupción | Antes de cualquier migración real, separar respaldo y frase bajo custodia controlada, restaurar en otro soporte y equipo, verificar el lote y registrar conformidad. Conservar el origen hasta completar esta verificación. Falta probar persistencia ante interrupciones. |
| Equipo comprometido o material en memoria | El proceso accede a datos en claro. El borrado de búferes es parcial en JavaScript. Falta revisión independiente del entorno y del ciclo de vida de claves. |

Registro en QuantumShield/custodia-local/informe.json. El informe.json del repositorio se regeneró el 25 dic 2026 UTC con Node 26.12.1. El registro original de la X1 no se ha recuperado. Repetir con `node --test QuantumShield/custodia-local/pruebas.mjs`. Sin claves reales, garantías de revocación, certificación ni autorización de uso clínico.

Referencias de diseño · [Gestión de claves, NIST SP 800-57](https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final) · [ML-KEM, FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) · [GCM, SP 800-38D](https://csrc.nist.gov/pubs/sp/800/38/d/final)
