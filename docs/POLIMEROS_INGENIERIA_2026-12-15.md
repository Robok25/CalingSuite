# Catálogo de polímeros de ingeniería · 15 diciembre 2026

## Objetivo
Ampliación de M13 «Propiedades de materiales» sin alterar el diseño de interfaz ni las calculadoras existentes. Se incorporan seis referencias de polímeros con los campos necesarios para el comparador elástico **preliminar**; cuatro referencias adicionales con propiedades incompletas aparecen únicamente en la consulta especializada.

## Comparación preliminar (M13)
| ID | Nombre | E MPa | Fy* MPa | Fu** MPa | ρ kg/m³ | α µm/(m·°C) |
|---|---|---:|---:|---:|---:|---:|
| pa6 | Nylon PA6 extruido · TECAMID 6 | 3300 | 78 | 79 | 1140 | 120 |
| pa6cast | PA6 colado tipo Nylamid M, **analogía no homologada** TECAST T | 3500 | 80 | 83 | 1150 | 120 |
| pa6mos2 | PA6 colado MoS₂ tipo Nylamid SL, **analogía no homologada** TECAST T MO | 3200 | 80 | 82 | 1150 | 120 |
| pomc | POM-C TECAFORM AH | 2800 | 67 | 67 | 1410 | 110 |
| pet | PET TECAPET | 3100 | 79 | 79 | 1370 | 80 |
| peek | PEEK TECAPEEK | 4200 | 116 | 116 | 1310 | 50 |
| pc | Policarbonato PC TECANAT | 2200 | 69 | 69 | 1190 | 80 |
| abs | ABS TECARAN | 1700 | 32 | 32 | 1040 | 90 (estimación) |

*Fy = tensión de fluencia en ensayo de tracción a corto plazo; no tensión admisible de diseño. **Fu = tensión a tracción publicada (no necesariamente rotura máxima). Se preserva el nombre de columna existente como compatibilidad de consulta; los valores proceden de ensayos de fabricante. ν se captura como estimación isotrópica comparativa y no procede de fichas de los fabricantes listados; requerirá confirmación antes de cálculo avanzado. Los valores de α pueden cambiar según orientación, temperatura y acabado.

Fuentes por ficha y URLs se guardan en `assets/js/polymer-catalog.mjs`. Ensinger: TECAMID 6, TECAST T, TECAST T MO, TECAFORM AH, TECAPET, TECAPEEK, TECANAT, TECARAN ABS. El término «tipo Nylamid» identifica aplicación comparativa; los productos Nylamid M/SL no deben recibir automáticamente los números de TECAST T/MO. Mitsubishi Chemical Group identifica Nylamid M como Nylatron MC 907 y Nylamid SL como Nylatron GSM (https://www.mcam.com/en/products/nylamid).

## Fichas adicionales solo consulta
- **UHMW-PE / PE1000**: E 700 MPa, tensión de fluencia 19 MPa, ρ 930 kg/m³; falta resistencia última/ν en la ficha utilizada, por eso se muestra **NO DOCUMENTADO** y no se incorpora al comparador numérico completo.
- **PP-H / polipropileno**: E 1400 MPa, tensión de fluencia 32 MPa, ρ 900 kg/m³; sin Fu y ν de ficha.
- **HDPE / PE300**: E 1100 MPa, tensión de fluencia 23 MPa, ρ 960 kg/m³; sin Fu y ν de ficha.
- **PTFE**: resistencia a tracción 22 MPa, densidad de referencia 2160 kg/m³; falta módulo E y fluencia de esa ficha. La resistencia a tracción no se usa como Fy.
Las cuatro fichas aparecen en la selección «Plásticos de ingeniería · fichas» de la sección 06.

## Límites técnicos
Los termoplásticos son dependientes de tiempo, temperatura, velocidad de ensayo, humedad (especialmente PA6), ambiente, exposición química y orientación. La comparación del módulo 13 es **orientativa** para masa y propiedades de ensayo. No significa diseño aprobado de eje, viga, columna o placa. Los módulos estructurales con formulaciones actuales de metal no reciben polímeros automáticamente. Todo análisis que involucre carga sostenida, flecha a largo plazo, desgaste/PV o fatiga requiere datos de fabricante y un modelo viscoelástico validado. La tabla NO asegura equivalencia entre Nylamid, Nylatron y familias comparables.

## Pruebas
`tests/polymer-materials.test.mjs` valida catálogo, datos SI, masa a volumen fijo y bloqueo de transferencias a M01/M08/M11/M12, incluidos valores ausentes PTFE/UHMW. `tests/materials.test.mjs` actualiza el tamaño del catálogo.
