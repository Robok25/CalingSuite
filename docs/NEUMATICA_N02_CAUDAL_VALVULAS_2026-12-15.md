# CalingSuite · Ingeniería neumática N02 — Caudal y válvulas

Fecha: 15 de diciembre de 2026. Estado: predimensionamiento y comprobaciones parciales.

## Nuevo módulo y navegación
En la especialidad Ingeniería neumática se mantienen N01 «Cilindros de doble efecto» y se incorpora **N02 «Caudal, válvulas y velocidad»**, con la misma estructura Guiado/Avanzado, cálculo explícito, ayudas «?» y resultados interpretables. El usuario puede trabajar independientemente, o pulsar **Enviar datos a N02** en el resultado de N01 para publicar la geometría y presión calculadas; luego **Importar cilindro desde N01** en N02. El intercambio es una copia en memoria de la sesión, con origen visible, y requiere confirmar los tiempos objetivo.

## Modelo
Para el cilindro de doble efecto:
- Área en avance: A₊=πD²/4, en retroceso: A₋=π(D²−d²)/4 [mm²].
- Volumen de cámara: V=A·S/10⁶ [L].
- Volumen equivalente de aire libre, bajo hipótesis isotérmica y referencia común: VN = V × (pgauge + patm)/patm [NL].
- Para tiempo de carrera t [s], demanda **media durante el movimiento**: QN=VN×60/t [NL/min].
- El caudal preliminar con margen = max(QNavance, QNretroceso) × factor de reserva (≥1).
- Consumo promedio por minuto: (VN avance + VN retroceso) × ciclos/min.
- Velocidad objetivo: carrera mm / tiempo s. No es velocidad físicamente predicha en una válvula dada.
- Los tiempos de carrera deben sumar ≤ tiempo entre ciclos (60 / ciclos/min) si el ciclo tiene que completarse sin pausas.
- En Avanzado se puede comparar el caudal nominal introducido de fabricante, pero esta comparación **NO se convierte en verificación de válvula**; no hay catálogo de SKUs ni coeficientes de flujo documentados para ese circuito.

## Cribado Euler del vástago
Se agrega en Avanzado una prueba independiente para cilindros comprimidos:
I=πd⁴/64; Pcr=π²EI/(KL)²; factor frente a compresión = Pcr/F.
El usuario introduce E, longitud libre de vástago, factor K que representa apoyos reales y carga axial. Solo se informa «CUMPLE · SOLO PANDEO EULER» si esbeltez nominal KL/(d/4)≥100, carga positiva y factor solicitado satisfecho. Es una **verificación parcial elástica**, no incluye fluencia material, conexión de vástago, excentricidad, esfuerzos secundarios, guiado, desviación lateral, amortiguación o ficha del fabricante.

## Límites físicos y normativos
**No es posible garantizar la velocidad real o validar una válvula** con el QN requerido por carrera: se necesitan las condiciones de ensayo y curva bajo carga (conductancia sónica C, relación crítica b, eventualmente índice subsonico m y pérdidas por Δp, temperatura y tubería). ISO 6358-1 define métodos de medición de estas características, no certifica una válvula usando solo el caudal nominal.

Fuentes:
- [ISO 6358-1:2013 · determinación de características de flujo](https://www.iso.org/standard/56612.html).
- [ISO 6358-3:2014 · cálculo de flujo basado en características medidas](https://standards.iteh.ai/catalog/standards/iso/1a92ab25-7872-4be8-b2a4-16b0eeced640/iso-6358-3-2014).
- [ISO 15552 · dimensiones nominales de cilindros](https://www.iso.org/standard/66921.html).

## Validación
Pruebas `tests/pneumatic-valve.test.mjs`: áreas, demanda por carrera, caudales objetivo, ciclos físicamente imposibles, entrada inválida, copias defensivas N01→N02 y cribado de pandeo Euler. `tests/regression-browser-all.mjs`: navegación, envío e importación y cambios Guiado/Avanzado. `tests/layout-browser.mjs`: controles responsive en cuatro anchos. Caché PWA v166.

La siguiente ampliación exigirá fichas comerciales de válvulas con condiciones y curva de conductancia antes de poder clasificar una selección comercial como verificada. 
