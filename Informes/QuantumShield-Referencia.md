# QuantumShield · Traslado privado con verificación independiente

21 dic 2026. El cliente en /apps/QuantumShield.html exige la huella SHA-256 completa de la referencia antes de recuperar. El origen la muestra y el destinatario debe confirmarla por un canal autenticado independiente. Las descargas conservan los formatos anteriores. Los clientes antiguos no exigen esta comprobación. No protege si el receptor confía en una huella sustituida junto con los archivos.

Prueba aislada en X1 con Edicion/probar-referencia.py. Edge y Node recuperaron cuatro muestras sintéticas, 1 114 173 bytes. Se rechazaron la referencia cruzada, el par completo sustituido con huella original y tres entradas inválidas. El servidor activo devolvió HTTP 401 sin autenticación. Se conservó Respaldos/QuantumShield-previo-F7.html. El ensayo de fase 6 corresponde a su versión histórica.

Recompilar con node QuantumShield/referencia-local/compilar.mjs. Verificar con Edicion/.venv/Scripts/python.exe Edicion/verificar-fase7.py y Edicion/probar-referencia.py. Kit QuantumShield-Referencia-X1.zip con instrucciones. Sigue pendiente la comprobación entre dispositivos físicos. Solo para pruebas sintéticas.
