# QuantumShield · Demostración de interoperabilidad

**[Abrir la bóveda de demostración](https://quantumshield-mu.vercel.app/)** · [Ficha en el portafolio](https://andres-dlt.github.io/?lang=es&q=quantumshield) · [English guide](README.en.md)

Usa únicamente archivos ficticios y conserva los originales. El navegador procesa el archivo localmente. El ensayo de recuperación permite comprobar por separado que el paquete generado pueda volver a abrirse. La demo no está auditada para proteger información real.

[Código](#guía-del-código) · [Pruebas](#pruebas-de-código) · [Mac M1](#mac-m1) · [Desarrollo acumulado](#desarrollo-acumulado)

[Firmas](https://quantumshield-mu.vercel.app/firmas.html) · [Cliente de ensayo](https://quantumshield-mu.vercel.app/mac.html)

Software experimental para pruebas de interoperabilidad. Usar solo archivos ficticios y conservar los originales. No ha sido auditado para proteger información médica o de producción. El procesamiento de archivos se realiza en el navegador. Para el ensayo de recuperación, verificar el paquete y ejecutar la copia local sin conexión.

## Guía del código

La bóveda se abre desde [`index.html`](index.html), las firmas desde [`firmas.html`](firmas.html) y el ensayo de recuperación desde [`mac.html`](mac.html). Para comprobar la correspondencia con el código de [`QuantumShield/`](QuantumShield/), entra en esa carpeta y ejecuta `npm ci --ignore-scripts`, `npm test` y `npm run comprobar` con Node.js 24.7 o posterior. Usa solo archivos ficticios.

### Comprobación práctica

Para distinguir un fallo de la demo de una página desactualizada, ejecuta `npm run comprobar` desde la carpeta `QuantumShield`. Si falla, compara el artefacto publicado con el generado antes de repetir el ensayo. Utiliza únicamente material ficticio.

## Desarrollo acumulado

- Fases 1–5. Motor ML-KEM-768 y AES-256-GCM, inventario, custodia y recuperación. [Primera versión](historico.html).
- Fases 6–9. Bóveda, traslado, referencia independiente y comprobantes firmados.
- Fases 10–14. Clientes de retorno, validación de informes y relectura de cuatro archivos en disco.
- Fase 15. Registro local de comprobantes con rechazo de identificadores repetidos.
- Diciembre de 2026. La bóveda exige comprobar la copia de claves antes de cifrar y su página se compila desde este repositorio. [Detalle](QuantumShield/FORMATO.md#comprobación-del-respaldo).

## Pruebas de código

Desde la raíz, usa Node.js 24.7 o posterior. El recorrido web usa Google Chrome instalado en el equipo de forma predeterminada. Para usar Firefox o WebKit, ejecuta `npx playwright-core install firefox webkit` después de instalar las dependencias y define `NAVEGADOR` como `firefox` o `webkit` antes de la última prueba.

```sh
cd QuantumShield
npm ci --ignore-scripts
npm test
npm run comprobar
node fase16.mjs
npm run navegador
```

[GitHub Actions](.github/workflows/pruebas.yml) repite estas pruebas en cada cambio, con la página en Chrome, Firefox y WebKit. Los ensayos utilizan datos desechables. El código histórico conserva componentes de la estación Windows. `index.html`, `firmas.html` y `mac.html` funcionan directamente por HTTPS en la dirección propia. `historico.html` se conserva solo como archivo del repositorio.

## Mac M1

[Kit de ensayo F14](Nodo-Mac-F14.zip) · [Instrucciones](Edicion/INICIO14.md). El registro F15 conserva el formato .qs14. Antes de extraer, contrastar la suma de `shasum -a 256 Nodo-Mac-F14.zip` con la enviada por el operador de la X1 por otra vía. Ejecutar `python3 -I -B comprobar.py` en el directorio extraído. El ensayo histórico compara 127 decisiones y cuatro cortes hasta 5.000 títulos. El catálogo público de EpiGenome es posterior.

El lote cifrado M1-01.qst y su referencia M1-01.qsr se entregan al dispositivo autorizado por separado. No publicar frases, claves, archivos ni comprobantes privados. En la estación de origen, tras contrastar la huella de firma por otra vía, ejecutar `node QuantumShield/enlace15/registrar.mjs archivo.qs14 HUELLA --huella-confirmada` con la referencia original en Experimentos/M1-01. La firma vincula los resultados y la clave. No acredita identidad física del equipo.

## Licencia y autoría

Creado por **Andres De La Torre F.** ([Andres-DLT](https://github.com/Andres-DLT)). Código publicado bajo [licencia MIT](LICENSE). Toda copia o trabajo derivado debe conservar el aviso de copyright con el nombre del autor.

Los componentes de terceros incluidos en los HTML conservan sus licencias: noble y la lista de palabras de scure-bip39 (MIT), Lucide (ISC) y las tipografías Manrope e IBM Plex Mono (SIL OFL 1.1).
