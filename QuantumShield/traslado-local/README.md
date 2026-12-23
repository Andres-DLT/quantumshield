# QS-TR-1 · Integración local
Desde LABORATORIO ejecutar node QuantumShield/traslado-local/compilar.mjs y node --test QuantumShield/traslado-local/pruebas.mjs. Después, Edicion/.venv/Scripts/python.exe Edicion/probar-traslado.py usa una copia aislada del panel, sesiones desechables y un proceso sin red para el visor de destino. El puente en Node solo se usa con entradas internas del ensayo y recibe el material por entrada estándar.

La compilación se basa en la página local original, respaldada como Respaldos/QuantumShield-previo-F6.html. Se conserva la función clásica para archivos de prueba individuales, sin firma. La nueva sección usa cuatro muestras fijas y una sesión distinta por traslado. Las firmas cubren el mensaje QS-INV-1 de la fase 4 con generación 1 de una sesión nueva. Los intentos de rotación anteriores no se importan automáticamente.

QST1 contiene prefijo de cuatro bytes, copia QSK1, cuatro QSF1 en orden fijo y firma ML-DSA-65. QSR1 contiene prefijo de cuatro bytes, sesión de 16 bytes, clave pública de firma y SHA-256 de la firma. Se valida el inventario antes de abrir la copia, se cotejan los bytes y no se entrega texto claro. JavaScript no garantiza la eliminación de toda memoria temporal.

Edicion/integrar6.ps1 ya se aplicó a la X1. No repetir. Conserva las versiones anteriores y comprueba las huellas. La segunda copia es Respaldos/centro-previo-F6.js. Una reconstrucción con Edicion/build-x1.mjs puede regenerar la página clásica. En ese caso reintegrar la nueva sección tras revisar diferencias y conservar el respaldo. La página pública no se modificó.
