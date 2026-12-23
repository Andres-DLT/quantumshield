# QS-ROT-1 · Rotación de un par en memoria

## Objetivo

Comprobar que el laboratorio puede pasar su lote sintético de QSF1 de un par ML-KEM-768 a otro y recuperar todo desde sus respectivas copias QSK1, conservando intacto el material anterior durante la prueba. Se usa el motor de la versión 1 sin modificar sus algoritmos ni sus formatos. Las frases y los pares se generan de nuevo para cada ejecución.

## Criterios fijados antes del ensayo

- Trabajar con las cuatro muestras ya definidas en recuperacion-local/casos.mjs, en el orden registrado. No aceptar archivos, rutas, claves ni parámetros externos en la interfaz de ejecución.
- Generar otro par, verificar la diferencia de claves públicas, protegerlo con una segunda frase y volver a cifrar los cuatro contenidos. Desechar el nuevo par de trabajo antes de abrir su copia. Comprobar la clave pública recuperada.
- Volver a descifrar ambas generaciones en orden y comparar todos los bytes con los contenidos sintéticos esperados. Entregar el lote candidato completo únicamente al final. Si hay error, limpiar los búferes de trabajo y descartar el candidato entero.
- Simular dos fallos al final del lote. El primero altera la última entrada de origen. El segundo duplica una entrada válida en la última posición y solo debe detectarse al cotejar el lote tras la reapertura. Exigir que no se devuelva ningún resultado parcial.
- Reabrir ambas copias tras la rotación y comprobar recuperación exacta de cuatro archivos por generación. Exigir ocho rechazos de QSF1 con el par de la otra generación y dos rechazos de QSK1 con la otra frase. Aceptar únicamente los errores previstos por el motor.
- Comprobar que las entradas conservan sus bytes, tanto en los dos fallos como tras la rotación correcta. Descartar todo al terminar. Generar únicamente métricas de prueba sin claves, frases, identificadores, contenido, huellas o rutas.

## Límites

La entrega completa se comprueba dentro de un proceso. No se ensaya un corte de alimentación, persistencia transaccional, custodia distribuida ni destrucción certificada de memoria. La rotación no revoca las copias anteriores. Este ensayo no habilita el uso de datos sensibles.
