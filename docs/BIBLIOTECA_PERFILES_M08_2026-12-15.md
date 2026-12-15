# Biblioteca ampliada de geometrías y perfiles · Módulo 08

**CalingSuite · 15 diciembre 2026**

## Objetivo y estado
Se amplió la lista de selección de perfiles en **Vigas y perfiles estructurales** sin sustituir el modelo existente Euler–Bernoulli ni modificar el formato visual. El selector Guiado dispone de medidas y espesores; Avanzado permite modificar geometría. La biblioteca central M13 también consulta y entrega la referencia seleccionada al módulo 08.

## Tipos de sección
- **PTR cuadrado:** múltiples lados de 3/4 a 6 pulgadas, con calibres 16/14/11/7 según disponibilidad de la tabla de referencia.
- **PTR rectangular:** medidas anteriores más opciones hasta 4×8 pulgadas, según tabla de referencia; se conservan los 7 PTR iniciales.
- **Tubo redondo de acero:** NPS 1/2 a 6 pulgadas, cédulas 40 y 80, dimensiones **nominales** conforme a ASME B36.10M.
- **Ángulo L de lados iguales y desiguales:** longitudes nominales/espesores según tablas, con sección L calculada mediante área compuesta e inercia respecto al eje horizontal centroidal.
- **Canal U / CPS:** varias alturas y masas de tabla; geometría simplificada alma+alas.
- **Solera / barra plana:** medidas de referencia, modeladas de canto en el tipo Rectangular (la orientación puede editarse).
- **Perfiles AISC W:** se conservan W8X18, W10X22, W12X26 y se añaden referencias W6, W8, W10, W12, W14, W16, W18 y W21 con búsqueda por designación. **No equivale a la base AISC completa**.
- Permanecen Rectangular maciza, Barra redonda maciza, I idealizada y perfil manual.

## Propiedades y criterio
- Para PTR y tubo anular se calculan A, Ix y Sx de geometría idealizada (pared de espesor uniforme, radios no considerados).
- Para ángulo L se usa el centroide vertical del área compuesta; Sx=Ix/máx(c superior,c inferior), no Ix/(h/2).
- Para canal U se usa el modelo de alma y dos patines rectangulares sin radios.
- Los perfiles W seleccionados usan Ix y Sx de tablas de consulta, y los adicionales estiman el área desde peso lineal mediante densidad 7850 kg/m³. **Área estimada no debe confundirse con área oficial AISC**.
- Se muestra peso publicado o teórico (según la referencia), y el usuario puede modificarlo o introducir cero para excluirlo.
- La flexión estática elástica y deflexión son **predimensionamiento**, no certificación del perfil.
- Cortante de secciones abiertas L/U y tubo redondo: **NO EVALUABLE** en este modelo; no declarar CUMPLE integral.
- Especialmente para L/U, **no** se modelan centro de cortante, torsión por cargas excéntricas, pandeo lateral-torsional ni acoplamiento; confirmar orientación y soporte lateral.
- No se calcula pandeo local ni criterios normativos del capítulo F de AISC, uniones, cargas de montaje ni condiciones específicas de ASTM A500/A1085.
- Catálogos de referencia NO aseguran inventario local ni certificado de producto. Confirmar forma, esquinas redondeadas, tolerancia de espesor, norma, Fy y fabricante.

## Fuentes
- [SQ Tech · PTR comerciales](https://sqtech.com.mx/materiales/ptr)
- [Metric · perfiles, canales, ángulos y soleras](https://www.metric.com.mx/catalogo)
- [Aceromex · ángulos de lados desiguales](https://aceromex.com/productos/angulo/angulos-lados-desiguales/)
- [ASME B36.10M · dimensiones NPS por cédula](https://www.skfitting.com/en/standard-hub/asme-b36-10-pipe-dimensions/)
- [AISC · Shapes Database v16](https://www.aisc.org/aisc/publications/steel-construction-manual/shapes-database-v160/)
- [Tabla suplementaria de consulta W](https://beamchart.com/wide-flange-beam-sizes-metric/); verificar con AISC oficial antes de fabricación y cálculo normativo.

## Pruebas
- `tests/beams.test.mjs`: regresión del motor previo.
- `tests/beams-profiles-extra.test.mjs`: cantidades, fuentes, geometría centroidal, inercia anular, advertencias y catálogo W.
- `tests/regression-browser-all.mjs`: selección y búsqueda en modo Guiado, W, solera, PTR, L, U y tubos.
- `tests/layout-browser.mjs`: anchos 320, 390, 900 y 1440 px. Confirmar ejecución final en GitHub Actions.
