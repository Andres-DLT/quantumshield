# Simulacro local de respaldo y recuperación

## Alcance y aceptación

El ejercicio parte de una bóveda de ensayo. Debe recuperar cuatro archivos sintéticos desde una copia QSK1 protegida y copias QSF1 de la versión 1. El proceso que creó la bóveda debe haber terminado antes de abrir la copia. El directorio de origen debe haber desaparecido. Los archivos restaurados se validan mediante comparación byte a byte y SHA-256 sobre los originales sintéticos. El motor de referencia sigue siendo ../motor.js.

El simulacro solo se aprueba si las cuatro recuperaciones son exactas y se cumplen los siguientes seis controles.

1. Si falta QSK1 en el destino de restauración, la apertura falla por archivo ausente.
2. Una frase de ensayo diferente impide abrir QSK1.
3. Una copia QSK1 alterada impide la apertura.
4. Una copia QSK1 incompleta produce error de formato.
5. Una clave generada por separado no abre el QSF1 de la copia.
6. El motor rechaza un QSF1 alterado.

Una vez superado el ensayo se comprueba que hayan desaparecido los directorios de trabajo. El informe incluye tiempos de pared en milisegundos y máximos de memoria residente de cada proceso. El tiempo total incluye la creación de procesos y la limpieza. El tiempo de preparación incluye la creación de claves y la verificación de la copia. La restauración incluye todos los controles de rechazo. Abrir QSK1 y descifrar cada archivo son mediciones separadas. Las cifras individuales no representan una estimación de rendimiento sostenido.

## Restricciones

La única frase de ensayo proviene de 32 bytes aleatorios entregados a cada hijo por su entrada estándar. No se escribe en el disco ni en argumentos o registros del simulacro. Cada hijo construye la frase en memoria. QSK1 contiene la clave protegida y reside aparte de las copias QSF1 dentro de un directorio temporal del ensayo. No se permiten rutas de entrada del usuario ni red. La limpieza se limita a nombres fijos del directorio recién creado. El informe JSON no conserva firmas, material de clave, frases, nombres personales ni las muestras originales.

La copia y el origen residen en el mismo equipo. Es una prueba funcional en la X1. Quedan pendientes la reproducción en otro medio físico, una política de custodia, la revisión independiente y la auditoría. Los procesos comparten el mismo perfil de Windows. La separación por directorio no constituye aislamiento de acceso. Se limpian búferes cuando es posible, pero JavaScript no garantiza borrado de cadenas ni de todas las copias en memoria. Un corte abrupto puede dejar un directorio temporal de datos ficticios.
