# CalingSuite · Normalización de catálogos y arranque de Ingeniería Neumática

**Fecha:** 15 de diciembre de 2026

## I · Orden y formato único en bibliotecas existentes

Se incorporó el módulo `assets/js/catalog-presentation.mjs` para mostrar referencias bajo un formato uniforme sin alterar dimensiones SI internas, propiedades, norma, fabricante ni fórmulas.

### Convenciones
- **PTR cuadrado / rectangular:** `PTR rectangular · 1 × 2 in · 25.4 × 50.8 mm · cal 14 · t 1.9 mm`. Los lados externos se muestran de menor a mayor; la **orientación de flexión** del PTR se selecciona aparte en M08 con giro 90°.
- **Ángulo:** `Ángulo L igual/desigual · b × h in · b × h × t mm`, ordenado por altura/lado y luego espesor.
- **Canal:** `Canal CPS / U · medida nominal · h × b mm · peso kg/m`.
- **Tubo por cédula:** `Tubo NPS · cédula · ØD × t mm`.
- **Solera:** `Solera · ancho × espesor in · ancho × espesor mm · de canto`.
- **Perfil W:** `Perfil W · W12X26 · h 310 mm · peso 38.7 kg/m`.
- **Rodamientos:** fabricante como filtro; catálogo con designación, d×D×B, juego y construcción; orden por diámetro interior y luego designación.
- **Cadenas:** paso creciente (mm), código y estándar ANSI / BS-DIN.
- **Bandas:** designación creciente de referencia y longitud datum.
- **Materiales y polímeros:** grupos acero al carbono, inoxidable, aluminio, polímeros; orden natural por nombre. Grados de engranes y alambres para resortes se ordenan alfabética/naturalmente sin fusionar tratamientos.
- **Tornillería:** tabla común de diámetro nominal ya ordenada por M3, M4… y clases ISO.
- Biblioteca M13 central usa las **mismas etiquetas** que el selector M08. Se normaliza búsqueda `2x3` / `2 × 3`, fracciones, tildes y designaciones.
- Donde no existen catálogos comerciales específicos (cinemática, placas, etc.) se mantienen los controles de parámetros sin modificar, para no inventar tamaños comerciales.

Importante: **ordenar no equivale a certificar**. Un PTR con distinto calibre/espesor y un rodamiento de distinta marca/serie permanecen como variantes distintas.

## II · Nueva etapa: ingeniería neumática

Se activó la especialidad `Ingeniería neumática` en el panel y menú lateral, y se creó N01: **Cilindros neumáticos de doble efecto**.

### Datos y alcance
- Guiado (predeterminado): pistón D, vástago d, carrera S, presión manométrica, carga externa, ciclos/minuto, FS y eficiencia mecánica propuesta.
- Avanzado: presión atmosférica de referencia y caudal disponible de aire libre NL/min.
- Diámetros nominales de pistón derivados de [ISO 15552:2018](https://www.iso.org/standard/66921.html), estándar de 10 bar y diámetros 32–320 mm. Consulta técnica de cilindros [Festo DNC](https://www.festo.com/media/catalog/204256_documentation.pdf).
- Diámetro de vástago es sugerido y **editable**, no una selección certificada ni verificación de pandeo.
- Avance: A+=πD²/4; retroceso: A−=π(D²−d²)/4.
- Fuerza ideal: F=A·p (con p en N/mm²); efectiva: Feff=Fideal·eficiencia definida.
- Volumen desplazado: V=A·S; volumen de aire libre por ciclo completo: (V+ + V−)·(patm+pgauge)/patm, condición isotérmica, a la misma temperatura de referencia.
- Caudal teórico promedio: consumo por ciclo × ciclos/minuto.
- Comparaciones de FS en ambos sentidos y de caudal promedio disponible (si se informa), con CUMPLE/NO CUMPLE **solo de modelo preliminar**, nunca certificación de montaje.
- NO EVALUABLE sin carga o sin datos necesarios. No contempla dimensionamiento de válvulas ISO 6358, velocidad efectiva, transitorios, fugas, amortiguación, pandeo del vástago, presión de escape, ni temperatura cambiante.

### Validación
- `tests/catalog-presentation.test.mjs`: orden, geometrías, búsquedas, etiquetas.
- `tests/catalog-integrity.test.mjs`: dimensiones físicas sin duplicados, conservando variantes.
- `tests/pneumatic-cylinder.test.mjs`: geometría, fuerza, consumo isotérmico, factores, caudal y errores.
- `tests/regression-browser-all.mjs`: biblioteca normalizada y recorrido N01 con cambios Guiado/Avanzado, estados válidos e inválidos.
- PWA caché v164.

**Próxima ampliación neumática:** fuerza real con contrapresión y temperatura, dimensionamiento preliminar de caudal/válvulas, velocidad y verificación de vástago/soportes con datos del fabricante antes de permitir una validación completa de actuador.
