# QuantumShield · Simulacro de recuperación

X1 · 21/12/2026 · 10:10:24 -0600 · Node v24.22.1 · win32 x64

Se recuperaron 4 de 4 archivos sintéticos (1 114 173 bytes). Un proceso nuevo abrió la copia protegida después del cierre del proceso de creación y de retirar los originales de ensayo.

La ejecución completa duró 1,166 s. La apertura de la copia QSK1 tomó 158,038 ms de la fase de restauración. Los tiempos incluyen verificaciones y arranques de procesos. Los picos de memoria residente se miden por proceso y excluyen al coordinador.

| Muestra | Bytes originales | Bytes QSF1 | Cifrar (ms) | Descifrar (ms) |
|---|---:|---:|---:|---:|
| Vacío | 0 | 1 120 | 4,050 | 1,939 |
| Texto UTF-8 | 61 | 1 181 | 2,486 | 2,575 |
| Binario de 64 KiB | 65 536 | 66 656 | 2,034 | 1,511 |
| Binario de 1 MiB | 1 048 576 | 1 049 696 | 2,936 | 3,452 |

## Rechazos previstos y observados

- Falta la copia protegida
- Frase distinta
- Copia QSK1 alterada
- Copia QSK1 incompleta
- Clave ajena
- Archivo QSF1 alterado

Creación y respaldo en 228,5 ms con 53,50 MiB de memoria residente máxima.

Restauración y controles en 571,3 ms con 54,24 MiB de memoria residente máxima.

El origen y la copia usaron el mismo disco y el mismo perfil de Windows. Esta medición aislada no acredita rendimiento sostenido, recuperación tras pérdida del equipo ni seguridad para datos reales.

Reproducir el ensayo desde la raíz con node --test QuantumShield/recuperacion-local/pruebas.mjs. El informe de referencia se conserva en QuantumShield/recuperacion-local/informe.json.
