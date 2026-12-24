# Qué protege QuantumShield

Este prototipo sirve para ensayar la recuperación de un archivo de prueba local. Guarda una copia del par de claves bajo una frase de paso. Cada archivo se cifra con una clave simétrica nueva. El motor trabaja en memoria, sin solicitudes de red, almacenamiento persistente ni acceso directo al sistema de archivos.

**Usa únicamente material de prueba.** Es un formato experimental de esta aplicación, sin auditoría independiente ni certificación. La incorporación de ML-KEM por sí sola no certifica el conjunto como resistente a ataques cuánticos. La protección de una copia de las claves depende también de la frase de paso y del dispositivo.

## Consejos para la demostración

1. Usa un navegador actualizado, un equipo de confianza y una frase larga, única y aleatoria. La longitud mínima de 12 caracteres no garantiza la calidad de la frase. La bóveda rechaza las más previsibles al crear las claves y puede sugerir siete palabras al azar, unos 76 bits.
2. Conserva por separado la copia de claves protegida y la frase. La bóveda exige abrir la copia guardada antes de cifrar. Después cierra la sesión de prueba, vuelve a abrirla, recupera el archivo y compara los bytes con el original.
3. Conserva siempre el original de prueba. Si pierdes la frase o el archivo de claves y cierras la sesión, la aplicación carece de un mecanismo de recuperación. Crear otro par no permite abrir los archivos anteriores.

El programa no firma los archivos ni verifica la identidad del remitente. Quien posea la clave pública puede crear un archivo válido. El formato revela la versión y la longitud exacta del contenido. Una copia comprometida del par permite descifrar todos los archivos creados para ese par. Volver a guardar el mismo par con otra frase no invalida copias anteriores. JavaScript permite sobrescribir algunos búferes, pero no garantiza el borrado de todas las copias en memoria. El motor no protege frente a software local malicioso, una página modificada o la exposición del material ya descifrado.

## Formatos

Cada archivo consta de una cabecera binaria seguida de contenido cifrado con AES-256-GCM y su etiqueta de autenticación de 128 bits. La cabecera completa se autentica como datos asociados. En todos los formatos el vector de inicialización (IV) tiene 12 bytes aleatorios. La versión fija los algoritmos y los tamaños. QSF2 guarda cifrado el nombre del archivo original. QSF1 no lo incluye.

### QSK1 · Copia de claves protegida

| Desplazamiento en bytes | Longitud | Contenido |
|---:|---:|---|
| 0 | 4 | Texto ASCII `QSK1` |
| 4 | 16 | Sal aleatoria de PBKDF2 |
| 20 | 12 | IV |
| 32 | 2400 | Clave expandida ML-KEM-768 cifrada, que incluye la clave pública |
| 2432 | 16 | Etiqueta GCM |

La copia mide 2448 bytes. PBKDF2 con HMAC-SHA-256, 600 000 iteraciones y la sal indicada deriva la clave AES de 32 bytes. La frase se codifica en UTF-8 sin normalización, incluidos los espacios extremos. Solo para comprobar la longitud mínima se omiten esos espacios y se cuentan puntos de código Unicode. El motor requiere la misma secuencia exacta de bytes para restaurar la copia.

La bóveda web añade dos reglas en `respaldo.js` sin cambiar el formato. Crea las copias con la frase en forma Unicode NFC. Al abrir prueba la frase tal como se escribe y después sus formas NFC y NFD. Así una copia anterior, o creada en otro sistema, se abre aunque las tildes se codifiquen de otra manera.

### QSF1 · Archivo cifrado

| Desplazamiento en bytes | Longitud | Contenido |
|---:|---:|---|
| 0 | 4 | Texto ASCII `QSF1` |
| 4 | 1088 | Encapsulado ML-KEM-768 |
| 1092 | 12 | IV |
| 1104 | N | Contenido cifrado |
| 1104 + N | 16 | Etiqueta GCM |

Se admiten entre 0 y 10 485 760 bytes de entrada, con una sobrecarga de 1120 bytes. Se genera un encapsulado nuevo por archivo y se deriva la clave AES de 32 bytes mediante HKDF-SHA-256 a partir del secreto compartido. La sal es el IV, y el campo de contexto es el texto UTF-8 exacto `QuantumShield QSF1 AES-256-GCM`. La recuperación solo devuelve datos tras validar la etiqueta.

La bóveda web ya no crea archivos QSF1, pero los abre. Las fases anteriores siguen usando este formato.

### QSF2 · Archivo cifrado con su nombre

| Desplazamiento en bytes | Longitud | Contenido |
|---:|---:|---|
| 0 | 4 | Texto ASCII `QSF2` |
| 4 | 1088 | Encapsulado ML-KEM-768 |
| 1092 | 12 | IV |
| 1104 | 256 | Campo de nombre cifrado |
| 1360 | N | Contenido cifrado |
| 1360 + N | 16 | Etiqueta GCM |

El campo de nombre contiene, antes de cifrar, un byte con la longitud y hasta 255 bytes de nombre en UTF-8, rellenos con ceros. Se cifra junto al contenido como un solo mensaje. Su tamaño fijo evita revelar la longitud del nombre. La sobrecarga es de 1376 bytes y el límite de entrada no cambia. La derivación es la de QSF1 con el contexto `QuantumShield QSF2 AES-256-GCM`. Una versión anterior de la bóveda rechaza estos archivos.

`nombre.js` limpia el nombre al cifrar y otra vez al recuperar, porque cualquiera con la clave pública puede crear un archivo. Quita rutas, caracteres de control, marcas invisibles o de dirección y puntos o espacios en los extremos. Sustituye los caracteres que Windows no admite, antepone un guion bajo a sus nombres reservados y aplica la forma NFC. Los nombres largos se recortan y conservan una extensión corta. Un campo con UTF-8 inválido o relleno distinto de cero se rechaza. La extensión no se filtra: un remitente puede elegir la de un programa.

## Comprobación del respaldo

Tras crear las claves, la bóveda descarga `claves.qsk` y mantiene desactivado el cifrado. Para activarlo hay que seleccionar el archivo guardado y escribir la frase. La comprobación acepta el respaldo si cumple estas condiciones:

1. El archivo tiene formato QSK1 y se abre con la frase.
2. Su clave pública coincide con la de la bóveda abierta.
3. La clave recuperada del archivo descifra 64 bytes aleatorios cifrados para esa bóveda.

Abrir una bóveda desde su archivo cumple el mismo fin. La comprobación demuestra que esa copia servía en ese momento. No detecta su pérdida posterior ni confirma que exista otra copia en un lugar distinto.

## Página publicada

`node construir.mjs` genera `index.html` a partir de `pagina/`, `vista.html`, `vista.css`, `app.js` y `firma9/`. `node construir.mjs --comprobar` confirma que la página publicada corresponde al código. La política de contenido solo permite los dos scripts incluidos, identificados por su huella SHA-256, y ninguna conexión de red.

La página se publica en una dirección propia, https://quantumshield-mu.vercel.app. Solo comparte origen con `firmas.html` y `mac.html`, de este repositorio, que también limitan sus scripts por huella. Las páginas de otros sitios no pueden leer sus campos. Las cabeceras de `vercel.json` también impiden incrustarla en otro sitio. `.vercelignore` publica solo las tres páginas y el kit. La dirección anterior en `github.io` solo debe publicar las redirecciones de `paginas-github/`.

## Pruebas y referencias

Con Node.js 24 actualizado, ejecutar `npm ci` y luego `npm test` en esta carpeta. Las pruebas verifican recuperación, límites de tamaño, rechazos de datos dañados o credenciales incorrectas y compatibilidad de los tres formatos con las API criptográficas nativas de Node, además de la comprobación del respaldo. `npm run navegador` recorre la página publicada en Chrome. La variable `NAVEGADOR` admite también `msedge`, `firefox` y `webkit`. La compatibilidad funcional no constituye una evaluación de seguridad.

- [ML-KEM en FIPS 203, NIST](https://doi.org/10.6028/NIST.FIPS.203) y [biblioteca noble-post-quantum](https://www.npmjs.com/package/@noble/post-quantum).
- [GCM en SP 800-38D, NIST](https://doi.org/10.6028/NIST.SP.800-38D).
- [HKDF en RFC 5869](https://www.rfc-editor.org/rfc/rfc5869) y [PBKDF2 en RFC 8018](https://www.rfc-editor.org/rfc/rfc8018).
- [Web Crypto API](https://www.w3.org/TR/WebCryptoAPI/) y [API de criptografía de Node](https://nodejs.org/api/crypto.html).
