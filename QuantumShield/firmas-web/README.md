# Prueba local de firmas
Objetivo y aceptación. Dos documentos sintéticos, dos algoritmos, tres rechazos y una verificación por combinación. No importar documentos ni guardar claves privadas. No hay certificados ni identidad verificada. La demostración es independiente de la bóveda.
Ejecutar en QuantumShield/firmas-web con las dependencias de la versión 0.1 instaladas en el directorio superior.
    node build.mjs
    ../../Edicion/.venv/Scripts/python.exe probar.py
La prueba abre Edge sin solicitudes externas y verifica el JSON en Node 24.22.1. ML-DSA usa Node nativo y SLH-DSA usa la misma biblioteca noble que el navegador. No confundir con una auditoría ni con una prueba en dos equipos.

21 dic 2026 · QuantumShield. SLH-DSA-SHA2-128f interoperó entre noble 0.8.0 y OpenSSL 3.5.7 en la X1. Dos mensajes sintéticos en ambas direcciones, cuatro verificaciones válidas y cuatro rechazos de cambios. Reproducir con node QuantumShield/firmas-web/interop-slh.mjs. Quedan pendientes un segundo dispositivo y auditoría. Rutinas locales 5 y 6 completadas y ejecución de informe a las 09:00 correcta.
Para esta prueba adicional se usa OpenSSL de Git para Windows. Se corrigieron longitudes DER y se sustituyó la entrada estándar para el archivo de clave por una clave temporal cifrada con contraseña aleatoria entregada por tubería. La limpieza se ejecuta en finally. No emplear datos reales. La prueba cubre mensajes UTF-8 y binarios sin contexto adicional.
