# QuantumShield

[Open the live site](https://quantumshield-mu.vercel.app/) · [Documentación en español](README.md) · [Portfolio](https://andres-dlt.github.io/?lang=en)

Explore file recovery and interoperability using disposable test files.

## Try it

Create a small dummy text file, keep the original and use the browser demo to produce a package. Follow the recovery rehearsal and compare the recovered copy with your original. Never use sensitive files.

## How it works

The browser processes files locally. Testing the recovery step separately checks whether another session can read a package after its creation. This experimental software has not been audited for production use.

## Verify locally

Run `npm ci --ignore-scripts` and `npm test` in a local checkout. Compare the automated workflow with the manual recovery rehearsal. A successful round trip only confirms the behavior of the tested example.

## Read the source

- [`index.html`](index.html)
- [`firmas.html`](firmas.html)
- [`mac.html`](mac.html)
- [`.github/workflows/pruebas.yml`](.github/workflows/pruebas.yml)
