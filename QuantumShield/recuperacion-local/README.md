# QuantumShield · Recuperación local

El simulacro usa los contenedores de la versión 1 y el motor existente. Solo procesa cuatro muestras generadas por el propio ensayo. No admite archivos del usuario. Los requisitos y límites se encuentran en [SPEC.md](SPEC.md). La definición de los contenedores sigue en [FORMATO.md](../FORMATO.md).

## Cómo repetirlo

Con Node 24 actualizado y las dependencias de QuantumShield ya instaladas, desde la raíz de LABORATORIO se puede ejecutar la prueba de integración y consultar una nueva medición.

    node --test QuantumShield/recuperacion-local/pruebas.mjs
    node QuantumShield/recuperacion-local/simular.mjs

La primera orden verifica la reproducción completa, los seis rechazos, tamaños y estructura de las métricas y la retirada de archivos temporales. La segunda muestra otra medición en la consola. Ambas mantienen intacto [informe.json](informe.json), que contiene la ejecución guardada. Solo en una copia limpia de desarrollo sin informe existe la opción de generarlo por primera vez con «node simular.mjs --guardar» desde esta carpeta. Si ya existe, se rechaza la escritura.

## Qué verifica

Un primer proceso crea una clave de prueba, la protege bajo una frase aleatoria y cifra cuatro muestras de contenido fijo. Compara las copias con sus originales mediante SHA-256. Solo tras su salida y el retiro de los archivos de origen, otro proceso abre la copia protegida y recupera los QSF1. Compara los resultados con las muestras sintéticas reconstruidas y devuelve sus huellas al orquestador. Este comprueba que las huellas coincidan con las obtenidas antes del cifrado y las excluye del informe persistente.

La prueba de ausencia de copia comprueba que falla la lectura cuando el directorio de restauración aún está vacío. La prueba de clave ajena comprueba por separado que generar otro par no recupera los archivos anteriores. Los otros cuatro controles cubren una frase equivocada, una copia protegida alterada, una copia de longitud insuficiente y un archivo cifrado modificado.

## Ejecución guardada del 21 de diciembre de 2026

Con Node 24.22.1 en la X1 se recuperaron 4 de 4 muestras y se observaron los 6 rechazos previstos. El total de bytes originales fue 1 114 173. La prueba completa tomó 1 166,023 ms. Incluye los dos arranques de Node y los rechazos previstos. La apertura de la copia válida tomó 158,038 ms. La memoria residente máxima de los hijos se obtuvo de process.resourceUsage().maxRSS y se convirtió de KiB a MiB.

| Proceso | Tiempo de fase | Pico de memoria residente |
|---|---:|---:|
| Preparación | 228,516 ms | 53,50 MiB |
| Restauración con controles | 571,274 ms | 54,24 MiB |

El máximo de memoria por hijo excluye al orquestador. Los resultados corresponden a una ejecución, sin garantía de rendimiento sostenido. Queda pendiente repetir en otro equipo autorizado, evaluar la custodia de claves y probar una restauración desde otro medio. El resultado no habilita el uso con datos reales ni demuestra resistencia criptográfica.

## Informe local de resultados
Desde el directorio del laboratorio, ejecutar ambos comandos para presentar y comprobar la ejecución registrada. Las verificaciones de estructura no autentican el archivo de origen.
    Edicion\.venv\Scripts\python.exe QuantumShield/recuperacion-local/informe_local.py
    Edicion\.venv\Scripts\python.exe QuantumShield/recuperacion-local/probar_informe.py
El HTML interactivo de referencia está en Informes/QuantumShield-Recuperacion.html. El panel privado incorpora la versión Markdown. No contiene claves ni muestras.
