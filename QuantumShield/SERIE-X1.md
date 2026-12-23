# Ensayo de compatibilidad · serie QS01
Solo material sintético, con frase pública y claves desechables dentro del kit. No guardar documentos propios en esta bóveda. La serie contiene diez casos de 0 a 10 MiB. Cada caso requiere igualdad byte a byte, rechazo de una clave ajena y rechazo de una copia alterada.
En un segundo dispositivo con Node 24.7 o superior de la rama 24, extraer en carpeta nueva y ejecutar desde la raíz del kit.

    npm ci --prefix QuantumShield --ignore-scripts --omit=dev --no-audit --no-fund
    node QuantumShield/serie-x1.mjs verificar Experimentos/Serie-QS01

No regenerar los archivos para esta comparación. Registrar el identificador de serie, plataforma, versión y resultados por separado. Detener ante cualquier diferencia. Meta conjunta de dos equipos físicos, 20 recuperaciones y 40 rechazos. Repetir en la X1 no equivale a otro dispositivo. Esta prueba no es una auditoría.
Para una nueva serie independiente usar node QuantumShield/serie-x1.mjs crear Experimentos/Serie-QS02 y verificar esa nueva ruta.
