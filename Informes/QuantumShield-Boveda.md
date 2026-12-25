# QuantumShield · Recuperación después de cerrar el coordinador
21 dic 2026 · QS-REC-2 · X1 · Ensayo con archivos sintéticos

Se recuperaron cuatro contenidos antes de confirmar la rotación, cuatro después y cuatro tras los controles negativos. Son los mismos cuatro archivos en tres momentos. La verificación compara todos sus bytes.

| Control | Resultado |
|---|---|
| Otra copia firmada de la misma generación antes de confirmar | Rechazo y origen aún recuperable |
| Destino confirmado ausente | Rechazo sin recurrir a la versión anterior |
| Otra copia firmada de la misma generación tras confirmar | Rechazo |
| Versión anterior en lugar de la nueva | Rechazo |
| Registro de confianza ausente | Rechazo |
| Frase anterior con la copia nueva | Rechazo |

La bóveda integra el motor local ML-KEM-768 y AES-256-GCM, la rotación de par y el inventario con firma ML-DSA-65. Un archivo de control fuera del lote conserva la identidad de sesión, la clave pública de verificación, la generación y la huella de la firma concreta seleccionada. El nuevo coordinador verifica el inventario y la selección antes de abrir el respaldo. Tras verificar la recuperación completa, confirma mediante un cambio de nombre en la misma carpeta.

## Límites y custodia
El registro se conserva en disco entre procesos durante el ensayo. Se supone íntegro y separado lógicamente, bajo el mismo usuario y en el mismo disco. Sustituir conjuntamente el control y las copias queda fuera de esta garantía. No hay protección demostrada frente a una reversión conjunta. El lanzador conserva las frases ficticias en memoria y las entrega a cada proceso. El registro, las copias y las firmas de prueba se retiran al terminar. El informe solo conserva métricas.

Los cierres son deliberados en dos puntos definidos. Faltan reinicio del sistema, pérdida de energía, confianza en un medio independiente, custodia de frases fuera del lanzador y auditoría. No se usaron datos científicos privados ni se habilitó la bóveda para datos médicos.

Repetir con `node --test QuantumShield/boveda-local/pruebas.mjs`. Registro de referencia en QuantumShield/boveda-local/informe.json. El informe.json del repositorio se regeneró el 25 dic 2026 UTC con Node 26.12.1. El registro original de la X1 no se ha recuperado.
