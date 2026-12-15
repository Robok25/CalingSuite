# Auditoría de bibliotecas y referencias repetidas · 15 diciembre 2026

## Propósito
Eliminar entradas comerciales repetidas dentro de un selector sin perder variantes auténticas de espesor, calibre, marca, tipo de rodamiento, material o tratamiento. Se preserva el diseño de la PWA y sus modos Guiado / Avanzado.

## Hallazgos y correcciones

### Vigas y perfiles (M08) y Biblioteca central (M13)
El catálogo inicial de siete PTR y la ampliación posterior registraban varias veces **la misma sección física** bajo denominaciones invertidas (p. ej. 2 × 3 contra 3 × 2 pulgadas), además de diferencias de redondeo en el espesor del mismo calibre (3.04 frente a 3.05 mm).

- Se agregó una clave de geometría que ordena los lados B y H y conserva **calibre**. La clave no confunde perfiles de una medida con espesores distintos.
- Se exponen `allPTRProfiles`, `rectangularPTRProfiles`, `squarePTRProfiles` desde `beams-catalog.mjs`; los antiguos perfiles mantienen sus identificadores cuando son la primera referencia.
- Los selectores de M08 y M13 usan la **misma lista de PTR sin duplicados**. Un registro descartado no significa que se borró un calibre distinto o una segunda norma/certificación verificada.
- Se añadió «**Orientación del PTR**», permitiendo girar 90° el PTR rectangular seleccionado. Cambiar la orientación intercambia B y H, por lo que cambian correctamente Ix, Sx y flecha; no modifica el peso lineal del mismo perfil.
- Otras familias (perfiles W, ángulos L, canales U/CPS, tubo NPS, soleras) se auditan por dimensiones, espesor y/o sección; conservan variantes genuinas.
- No se descartan productos de distinto fabricante solo por compartir medidas.

### Tornillería (M03)
- Se consolidó la tabla de **17 roscas métricas y áreas resistentes** para tornillo individual y unión atornillada en `bolt-sizes.mjs`. Antes ambas calculadoras contenían una copia idéntica.
- Clases ISO 898-1 y sus propiedades siguen centralizadas en `specialized-materials.mjs`.

### Rodamientos (M02)
- Se revisa la unicidad por **marca + designación completa**. Un SKF 6205 y NTN 6205 pueden tener las mismas cotas, pero **no** son el mismo producto ni necesariamente sus capacidades de carga y velocidad.

### Cadenas y bandas (M05 y M06)
- Cadenas: unicidad por fabricante + serie + modelo; por ejemplo, cadena ANSI paso 12.7 mm y BS/DIN paso 12.7 mm siguen siendo referencias diferentes.
- Bandas: unicidad por designación exacta de producto dentro de fabricante/serie; dos tamaños próximos o diferentes secciones no se fusionan.

### Resortes, engranes y materiales (M07, M04, M13)
- Alambre de resorte: grado, tratamiento y rango de diámetro, no solo módulo elástico.
- Engranes: grado y tratamiento térmico, por ejemplo 1045 normalizado vs 1045 templado/revenido.
- Materiales generales y polímeros: identificador y condición; no se fusionan materiales que comparten E, Fy o densidad.

### Otros módulos
Columnas (M11), Placas (M12), Soldaduras (M09), Mecanismos (M10) y Ejes (M01) no incorporan tablas de dimensiones comerciales independientes duplicadas en este alcance. Mantienen sus propios criterios y, cuando corresponde, reutilizan la biblioteca central de materiales o componentes. No se cambió su física ni sus parámetros.

## Validación
- `tests/catalog-integrity.test.mjs`: controla IDs repetidos y duplicados físicos según familia de producto; verifica que marcas, normas y espesores diferentes sigan presentes.
- `tests/regression-browser-all.mjs`: recorre ambos selectores PTR (M08 y M13), comprueba que se conserve una sola medida por referencia física y prueba el giro de 90°.
- `tests/beams.test.mjs`, `tests/beams-profiles-extra.test.mjs` y validación integral permanecen vigentes.
- Nueva revisión de caché PWA: v163.

**Límite:** la auditoría detecta duplicados y conserva la integridad interna del catálogo. No constituye certificación dimensional ni comprobación de existencia en inventario del proveedor. La equivalencia entre fabricantes requiere especificaciones y fichas propias.
