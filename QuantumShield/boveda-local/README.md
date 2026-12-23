# QS-REC-2
Desde LABORATORIO, con Node 24 y las dependencias ya instaladas en QuantumShield, ejecutar `node --test QuantumShield/boveda-local/pruebas.mjs`. Para emitir un registro nuevo por consola usar `node QuantumShield/boveda-local/simular.mjs`. La opción --guardar crea informe.json solo si no existe.

El lanzador entrega frases aleatorias por entrada estándar y emula su custodia. Cada fase del coordinador se ejecuta en un proceso nuevo, en una carpeta efímera bajo boveda-local. La preparación termina con código 41, la confirmación con 42. Son salidas programadas sin apagado real. No se exportan claves de firma. Solo se procesan las cuatro muestras fijas. Ver SPEC.md y el modelo de confianza en Informes/QuantumShield-Boveda.md.
