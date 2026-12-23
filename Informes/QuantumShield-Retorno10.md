# QuantumShield · Retorno M1-01 y contraste de EpiGenome

21 de diciembre de 2026 · Fase 10 · Ensayo sin conexión en la X1

**Alcance.** El verificador comprueba dos entregas independientes del ensayo fijado en la fase 9. La incorporación de nuevos artículos a EpiGenome no modifica este corte histórico. Las pruebas realizadas en la X1 usaron datos simulados de destino. Falta comprobar los archivos de una ejecución real en la Mac.

## Verificar sin instalar componentes

1. En la X1, abrir Informes/QuantumShield-Retorno10.html en el navegador. El archivo incluye los componentes necesarios para la verificación. La aplicación no requiere el paquete .qst, la frase ni llaves privadas.
2. Para QuantumShield, seleccionar Experimentos/M1-01/M1-01.qsr de la propia X1 y el comprobante .qsc recibido. Comparar la huella de **firma de destino** directamente en la pantalla de la Mac o por un canal independiente autenticado. Es exclusiva de cada recuperación. No usar la huella de la referencia ni un valor incluido junto al comprobante. Introducirla, confirmar la comprobación independiente y pulsar «Comprobar firma y lote».
3. Para EpiGenome, seleccionar retorno-m1-01.json. Se espera la salida íntegra del verificador de Nodo-Mac-F9.zip, en UTF-8 y sin texto adicional. Desde la carpeta extraída en la Mac se puede ejecutar la siguiente orden en una carpeta de trabajo que no contenga otra salida del mismo nombre.

       (set -C && python3 -I -B EpiGenome/verificar.py > retorno-m1-01.json)

4. Guardar por separado el resultado observado de cada prueba. Si falta una entrega, la otra conserva su validez. No declarar que ambos resultados proceden del mismo dispositivo solo por tener el mismo nombre o por pasar los controles.

Las comprobaciones en el navegador conservan avisos de repetición en memoria hasta cerrar o recargar la página. «Limpiar campos» borra la selección y la huella escrita. No hay registro persistente en esta interfaz.

## Registro persistente opcional

Desde LABORATORIO en una terminal interactiva de la X1, ajustar las rutas a las entregas reales y ejecutar cada orden por separado. El proceso para .qsc lee la referencia original en la X1 y pide la huella de destino de forma interactiva. No introducir la frase de recuperación.

    node QuantumShield/retorno10/cli.mjs "ruta/al/comprobante.qsc" --registrar
    node QuantumShield/retorno10/cli.mjs "ruta/al/retorno-m1-01.json" --registrar

Omitir --registrar para comprobar sin guardar. El código de salida 0 indica aceptación, 1 error y 2 uso incorrecto. La opción de registro utiliza node:sqlite con el Node 24 instalado. Solo las verificaciones aceptadas se registran en QuantumShield/retorno10/registro.sqlite. Se conserva el tipo, el día UTC y un identificador derivado. Nunca se almacenan allí archivos, nombres de personas ni frases. No se creó este registro durante las simulaciones.

Para QSC9 se deduplica por lote y huella de clave de firma. Un nuevo intento de recuperación genera otra clave, por lo que su comprobante es distinto. En EpiGenome la deduplicación usa la huella de las salidas, sin contar un cambio del tiempo declarado como otro resultado. Los avisos detectan duplicados y no impiden reenvíos ni constituyen prueba de vigencia o de identidad.

## Evidencia y límites

- El control de QuantumShield exige el SHA-256 de la referencia original, cabecera y extensión binaria del formato QSC9, huella de la clave pública confirmada por el operador y firma ML-DSA-65 para la declaración de cuatro muestras sintéticas con 1 114 173 bytes. Se reutiliza el verificador de la fase 9. Una firma válida verifica la declaración de esa clave. Por sí sola no acredita presencia física, identidad del destinatario, momento de la prueba o que el programa receptor haya recuperado los archivos.
- El control de EpiGenome exige nueve campos, tipos correctos, plataforma Darwin arm64, versión Python 3, 849 títulos históricos, 127 salidas incluidas 23 abstenciones, coincidencia declarada y la huella esperada de la X1. El JSON está sin firmar y solo permite comparar la declaración. La firma QSC9 no cubre ese JSON. La concordancia informática no es validación científica o clínica.
- No se debe comunicar la huella de firma por el mismo mensaje que contiene el comprobante como única fuente de confianza. El emisor puede revisar la huella de cada aplicación comparándola con una copia independiente y de confianza. El archivo .sha256 adyacente solo ayuda a detectar cambios si su propia integridad se conserva.

## Reproducción de pruebas

Desde LABORATORIO ejecutar las siguientes instrucciones. No inician servidores ni requieren acceso a la red.

    node QuantumShield/retorno10/compilar.mjs
    node --test QuantumShield/retorno10/pruebas.mjs
    Edicion/.venv/Scripts/python.exe Edicion/retorno10.py

Las dos series de Node cubren formato de JSON, duplicados de campos, diferencias de plataforma, conteos y huellas, firma alterada, referencia cambiada, huella incorrecta, ausencia de confirmación y deduplicación SQLite en memoria. Edge sin red confirmó el flujo de ambas entregas y los errores a 1280, 390 y 360 píxeles. Las simulaciones no escribieron acuses de destino.

SHA-256 del verificador HTML de la X1

    45fe3502114bead47138a0e5888adffa3ccea756450bc3a3f3717b072f37af99

