# Fase 16 · quantumshield

Para Codex y Claude Code. Revisar este archivo y README.md al retomar desde main. Registrar pruebas y pendientes en cada cambio. Mantener las respuestas de IA como borradores locales hasta revisión. Nunca subir secretos, claves, archivos de custodia ni datos personales.

En QuantumShield con Node 24.22 ejecutar npm ci --ignore-scripts y node fase16.mjs. Pasaron recuperación sintética, firmas, 21 controles de rechazo, duplicado e identificador inválido. Pendiente repetir en Mac física y verificar la huella por vía independiente. No usar material real en pruebas.

GitHub conserva el punto de partida. La X1 compara la revisión con main antes de ejecutar pruebas locales. Una nueva revisión requiere revisión local. El relevo por cuota se limita al redactor local de informes y no transfiere sesiones de escritorio.

## Respaldo comprobado · 24 dic 2026

La bóveda permite cifrar solo después de abrir el `claves.qsk` guardado con su frase. `respaldo.js` reúne esa comprobación, el rechazo de frases previsibles, la frase sugerida y la apertura con tildes en NFC o NFD. `motor.js` y los formatos QSK1 y QSF1 no cambian. Cuatro bóvedas creadas con la página anterior se abrieron y recuperaron sus archivos con la nueva.

`node construir.mjs` compila `index.html`. Antes de cambiar la bóveda reprodujo byte a byte la página publicada, con huella SHA-256 411ef592fba4a4f858ae8ddfbf08305a0bc093bdaed3776722ac8e635079c330.

Pruebas. En QuantumShield con Node 24: `npm ci --ignore-scripts`, `npm test` (11), `npm run comprobar`, `npm run navegador` (5) y `node fase16.mjs`. El flujo de GitHub las ejecuta con Chrome, Firefox y WebKit.

Pendiente.

- Revisión de seguridad independiente antes de admitir archivos reales.
- Probar descarga y selección de `claves.qsk` en un iPhone y en la Mac física. WebKit en Linux no sustituye a Safari.
- No actualizar `@noble/post-quantum` sin contrastar antes los vectores oficiales de ML-KEM y ML-DSA.
- Ejecutar `node retorno10/pruebas.mjs` en la X1 con el lote M1-01. Fuera de ella se omite la comprobación de las dos huellas originales.

## Dirección propia · 24 dic 2026

La bóveda se publica en https://quantumshield-mu.vercel.app/, separada de EpiGenome. Solo comparte origen con `firmas.html` y `mac.html`. Las tres páginas ejecutan únicamente sus propios scripts, identificados por huella. El proyecto `quantumshield` de Vercel despliega `main` en cada cambio y crea una vista previa privada de las demás ramas.

Pruebas en la dirección publicada. `index.html` coincide byte a byte con el repositorio. Las cabeceras de `vercel.json` están activas. La prueba rápida recuperó una copia idéntica. Cargan `firmas.html` y `mac.html`. El resto del repositorio responde 404. En Chrome, Firefox y WebKit otra página no puede incrustar la bóveda.

## Nombre original · 24 dic 2026

La bóveda cifra en QSF2, que guarda el nombre original dentro del contenido cifrado, y recupera el archivo con ese nombre. Los QSF1 anteriores se abren y se descargan como `recuperado.bin`. El formato nuevo está en `archivo.js`. `motor.js` solo exporta piezas que ya tenía, porque `mac.html` lo incluye y debe seguir idéntica. `nombre.js` limpia el nombre al cifrar y al recuperar. [Detalle](QuantumShield/FORMATO.md#qsf2--archivo-cifrado-con-su-nombre).

Un `.qsf` nuevo no se abre con una copia anterior de la página. `NAVEGADOR=msedge` permite el recorrido en Windows sin Chrome.

Pruebas en Windows con Node 26: `npm test` (18, con intercambio QSF2 en ambas direcciones con Node y OpenSSL), `npm run comprobar`, `npm run navegador` con Edge (5), `node fase16.mjs`, fases anteriores y páginas de firmas y Mac idénticas. GitHub las repitió con Node 24, Chrome, Firefox y WebKit.

## Redirección de github.io · 24 dic 2026

`paginas-github/` contiene las únicas páginas que publica https://andres-dlt.github.io/quantumshield/. Llevan a la dirección propia sin scripts ni campos. `historico.html` y las rutas desconocidas llevan a la portada. El histórico sigue en el repositorio. `pagina/redireccion.test.mjs` prueba cada ruta con y sin JavaScript.

Activada el 24 dic 2026. El origen de Pages es «GitHub Actions» y `redireccion.yml` publica la carpeta al cambiar en `main`. Si el flujo falla, lanzarlo a mano en Actions sobre `main`. No volver a publicar desde la rama, porque la bóveda se serviría de nuevo en ese origen.

Pruebas en la dirección pública con Edge. La portada, `firmas.html`, `mac.html`, `historico.html`, el kit y una ruta desconocida redirigen. `RELEVO.md` y el código responden 404. El repositorio muestra la dirección propia.

## Pruebas históricas · 24 dic 2026

Las cinco suites históricas vuelven a funcionar desde una copia limpia del repositorio.

- `custodia-local`, `inventario-local` y `boveda-local`. Sus `informe.json` son nuevos, generados con `--guardar`. Solo contienen métricas. Los registros originales de la X1 no se han recuperado.
- `retorno10`. Sin el lote privado M1-01 usa un lote efímero, como las fases 11 a 14. Con él comprueba el original.
- `firmas-web/interop-slh.mjs`. Solo necesitaba OpenSSL 3.5 o superior. La variable `OPENSSL` indica otra ruta.

En local pasan con Windows, Node 26 y OpenSSL 4.1. El flujo de GitHub las ejecuta en Windows, y las cuatro primeras también en Linux.
