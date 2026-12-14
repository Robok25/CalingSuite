# Módulo 07 · Resortes helicoidales de compresión

## Alcance implementado
La interfaz permite introducir y presentar longitudes en milímetros o pulgadas; el motor convierte internamente a milímetros para mantener una base única de cálculo. Los valores iniciales de la pantalla son un ejemplo didáctico editable, no una especificación de compra.
Primera etapa para resortes cilíndricos helicoidales de compresión, sección circular y alambre redondo. El motor calcula rigidez lineal, fuerza en longitud instalada, deflexión, esfuerzo cortante corregido con Wahl, altura sólida, fuerza/esfuerzo a altura sólida, resistencia estimada, factor de seguridad estático, energía elástica y cribado de pandeo. Se consideran extremos simples, simples rectificados, cerrados/escuadrados y cerrados/escuadrados rectificados.

No se incluyen resortes de extensión, torsión, sección rectangular, cónicos, variables, progresivos, arandelas Belleville ni resortes de gas.

## Modelo matemático
- Diámetro medio: D = Do − d; diámetro interior: Di = Do − 2d.
- Índice: C = D/d.
- Espiras totales según extremos: plain Na; plain-ground Na+1; squared Na+2; squared-ground Na+2.
- Rigidez: k = G d⁴/(8 D³ Na).
- Compresión: δ = L0 − L1; fuerza: F = kδ.
- Factor Wahl: Kw = (4C−1)/(4C−4) + 0.615/C.
- Esfuerzo cortante máximo: τ = Kw·8FD/(πd³).
- Altura sólida: para extremos cuadrados y rectificados Ls=dNt; cuadrados sin rectificar Ls=d(Nt+1); extremos simples rectificados Ls=dNt; extremos simples Ls=d(Nt+1).
- Resistencia última estimada: Sut=A/dᵐ. Límite cortante estimado: Ssy=ratio·Sut; ratio 0.45 para ASTM A227/A228/A229 y 0.50 para ASTM A232/A401, siguiendo los valores de referencia FE.
- Factor de seguridad estático a altura sólida: ns=Ssy/τs.
- Energía elástica lineal: U=½kδ².
- Cribado de pandeo: λ=L0/D y λcr=(π/α)·sqrt[2(E−G)/(2G+E)], con α según condición de apoyo. Es una estimación de estabilidad, no la curva normativa completa.

## Materiales
La correlación Sut=A/dᵐ usa d en mm y constantes tabuladas del NCEES FE Reference Handbook 9.0. Los valores de G=79 300 MPa y E=206 000 MPa son valores típicos editables de acero, no certificados por grado/lote. La resistencia calculada es estimativa; el módulo impide declarar cumplimiento global cuando el diámetro queda fuera del rango de la correlación del material seleccionado. Verificar especificación, condición de suministro, tratamiento térmico, acabado, diámetro real y certificado del fabricante.

| Material | Norma de alambre | A | m | Ssy/Sut | Rango de referencia |
|---|---|---:|---:|---:|---:|
| Alambre musical | ASTM A228 | 2060 | 0.163 | 0.45 | 0.10–6.5 mm |
| Templado en aceite | ASTM A229 | 1610 | 0.193 | 0.45 | 0.5–12.7 mm |
| Duro estirado | ASTM A227 | 1510 | 0.201 | 0.45 | 0.7–12.7 mm |
| Cromo-vanadio | ASTM A232 | 1790 | 0.155 | 0.50 | 0.8–11.1 mm |
| Cromo-silicio | ASTM A401 | 1960 | 0.091 | 0.50 | 1.6–9.5 mm |

Los rangos se presentan como referencia de la tabla consultada y no sustituyen la disponibilidad del fabricante. El motor impide emitir un CUMPLE global si el diámetro elegido queda fuera del intervalo de la correlación de resistencia del material.

## Criterios y estados
- CUMPLE · VERIFICACIÓN PARCIAL: el FS estático a altura sólida alcanza el objetivo ingresado, no se detecta riesgo en el cribado de pandeo y no hay contacto de espiras a la longitud instalada.
- NO CUMPLE · VERIFICACIÓN PARCIAL: falla al menos una de esas verificaciones.\n- NO EVALUABLE · FUERA DE RANGO: la geometría queda fuera del intervalo de referencia o el diámetro no corresponde al rango del material.
- El índice C de 4 a 12 y los límites geométricos de EN 13906-1 se informan como rango de aplicación/referencia, no como certificación de conformidad.
- Reserva hasta altura sólida inferior al 15% de la compresión de trabajo genera advertencia, no un rechazo normativo.
- El FS objetivo predeterminado 1.2 es una propuesta de predimensionamiento editable, no un mínimo universal de norma.

## Hipótesis y limitaciones
- Característica fuerza-deflexión lineal antes del contacto entre espiras.
- Resortes cilíndricos, paso constante y alambre redondo.
- Propiedades elásticas uniformes y temperatura ambiente de referencia.
- La resistencia del alambre se estima por correlación de diámetro; no se dispone de certificado de lote.
- El pandeo es solo un cribado con apoyo idealizado.
- No se evalúan fatiga, vida en ciclos, relajación, asentamiento, temperatura, corrosión, recubrimientos, tensiones residuales, dinámica, frecuencia natural, resonancia/surge, tolerancias dimensionales ni cargas laterales.
- No sustituye cálculo completo según EN 13906-1 ni pruebas de carga/medición conforme a ISO 22705-1.

## Fuentes
1. DIN EN 13906-1:2013-11, *Cylindrical helical springs made from round wire and bar — Calculation and design — Part 1: Compression springs*. DIN Media: https://www.dinmedia.de/en/standard/din-en-13906-1/189797622. Alcance: resortes cilíndricos de compresión con característica lineal; el catálogo indica para resortes conformados en frío d≤20 mm, Na≥2 e índice 4≤C≤12.
2. NCEES, *FE Reference Handbook*, versión 9.0, sección Mechanical Design and Analysis / Springs. https://ncees.org/wp-content/uploads/2012/11/FE-Ref-9.0_Web.v2.pdf. Fuente de las ecuaciones de rigidez, resistencia Sut=A/dᵐ, constantes A/m, límites cortantes aproximados y geometría de extremos.
3. Shigley, *Mechanical Engineering Design*, 3.ª edición, ecuación de Wahl para factor de corrección y esfuerzo cortante en resortes helicoidales. Copia consultable en GovInfo: https://www.govinfo.gov/content/pkg/GOVPUB-D101-PURL-gpo3113/pdf/GOVPUB-D101-PURL-gpo3113.pdf#page=10.
4. ISO 22705-1:2021, *Springs — Measurement and test parameters — Part 1: Cold formed cylindrical helical compression springs*. https://www.iso.org/standard/73723.html. Métodos de medición/ensayo de características generales; excluye ensayos dinámicos.
5. AmesWeb, *Compression Spring Formulas*. https://amesweb.info/MechanicalSprings/compression-spring-formulas.aspx. Relación de cribado de estabilidad/pandeo según condiciones de apoyo.

## Validación automatizada
Pruebas automatizadas: geometría y altura sólida, rigidez/fuerza, esfuerzo Wahl, proporcionalidad fuerza-deflexión, tratamiento de extremos, respuesta del cribado de pandeo, rechazo de contacto sólido, límites geométricos y límites de diámetro de alambre por material (8 pruebas).
