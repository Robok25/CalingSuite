# Módulo 02 · Selección y verificación de rodamientos

## Alcance

El módulo evalúa rodamientos radiales rígidos de bolas incluidos en el catálogo local. Implementa vida nominal básica L10/L10h, carga dinámica equivalente, carga estática equivalente, seguridad estática y límite de velocidad. Es una herramienta de predimensionamiento y verificación preliminar; no certifica una selección integral ni sustituye la revisión del fabricante.

## Niveles de uso

### Guiado (predeterminado)
- Solicita carga radial Fr, carga axial Fa, velocidad y vida requerida.
- Permite seleccionar fabricante y designación desde el catálogo disponible.
- Muestra dimensiones y procedencia de la referencia seleccionada.
- Oculta factores, capacidades y parámetros de catálogo que normalmente no necesita modificar el usuario.
- El criterio inicial de seguridad estática es s0 = 1.5. Es una hipótesis de partida editable en Avanzado, no un valor universal.
- Si existe carga axial y no hay factores dinámicos automáticos documentados para la referencia, la vida nominal se marca **NO EVALUABLE**. No se presenta una vida calculada con factores genéricos.

### Avanzado
- Expone familia, juego radial, f0, capacidades C/C0, velocidades, factores X/Y/X0/Y0 y modo automático/manual.
- Los factores manuales con carga axial requieren identificar fabricante, catálogo, tabla y página en el campo de fuente.
- El cambio de nivel conserva los valores de operación, referencia y factores.

Ambos niveles utilizan la misma implementación de cálculo. La diferencia es la exposición y captura de parámetros, no el modelo matemático.

## Modelo matemático implementado

Para rodamientos de bolas:
- Exponente de vida: p = 3.
- Carga dinámica equivalente: P = X Fr + Y Fa, cuando se requiere combinación de cargas.
- Vida nominal básica: L10 = (C/P)^p, en millones de revoluciones.
- Vida nominal en horas: L10h = 10^6 L10 / (60 n).
- Carga estática equivalente para rodamiento rígido de bolas individual: P0 = max(Fr, 0.6 Fr + 0.5 Fa).
- Seguridad estática: s0 = C0/P0.
- Capacidad dinámica requerida: Creq = P (60 n Lh / 10^6)^(1/p).
- Verificación de velocidad: n ≤ velocidad límite publicada por el fabricante.

Las capacidades C y C0 del catálogo se almacenan en kN y se convierten internamente a N. Las cargas se capturan en N o kN y se convierten a N antes de calcular.

## Factores dinámicos

El modo automático disponible corresponde a rodamientos rígidos de bolas SKF incluidos en el catálogo, usando f0, juego radial y la tabla de factores incorporada con interpolación lineal. No extrapolar esta disponibilidad a FAG, NTN u otras familias.

Cuando Fa > 0 y el modo automático no está disponible, el nivel Guiado no calcula ni muestra L10, L10h, P ni Creq como resultados válidos: indica **NO EVALUABLE**. En Avanzado, los factores manuales X/Y deben proceder de una tabla aplicable a la referencia; la fuente debe quedar registrada. No usar valores genéricos como sustituto de factores de fabricante.

Para rodamientos rígidos de bolas, la expresión estática implementada corresponde a la carga estática equivalente publicada para rodamientos individuales. No debe extrapolarse a pares de rodamientos montados en tándem, espalda con espalda o cara a cara, ni a otras familias.

## Hipótesis y limitaciones

- Carga y velocidad constantes, con dirección de carga constante.
- Vida básica L10 asociada a confiabilidad nominal del 90 %.
- No calcula vida modificada ISO 281 (aISO), confiabilidad distinta al 90 %, lubricación, contaminación, viscosidad, temperatura, desalineación, precarga, montaje, carga mínima, fatiga de jaula, vibración ni desgaste.
- No calcula cargas variables ni espectros de operación; se requiere carga equivalente ponderada.
- No verifica ajuste de eje/alojamiento, tolerancias, juego operativo, sellos, lubricante ni temperatura de referencia.
- El catálogo integrado es una selección limitada de referencias SKF, FAG y NTN; cada referencia debe comprobarse contra la ficha vigente.
- La velocidad límite no es intercambiable con la velocidad de referencia. Si un dato no está publicado, no debe suponerse.
- El valor inicial s0 = 1.5 no es una exigencia universal. Debe seleccionarse según condiciones de funcionamiento, choques, ruido y recomendaciones del fabricante.

## Validación numérica de referencia

Caso radial de referencia:
- Rodamiento: SKF 6205 rígido de bolas, CN.
- Fr = 2 500 N; Fa = 0 N; n = 1 450 rpm; vida requerida = 2 000 h.
- C = 14.8 kN; C0 = 7.8 kN; velocidad límite = 18 000 rpm.
- X = 1; Y = 0; X0 = 1; Y0 = 0; s0 requerido = 1.5.

Resultados de referencia:
- P = 2.500 kN; P0 = 2.500 kN.
- L10 = 207.47 millones de revoluciones.
- L10h ≈ 2 385 h.
- Creq ≈ 13.957 kN.
- s0 = 3.12.
- Vida, seguridad estática y velocidad: CUMPLE para los criterios introducidos.

Este caso valida el cálculo radial básico; no valida automáticamente otros fabricantes, familias, factores, condiciones de lubricación o montajes.

Caso axial SKF automático, validado funcionalmente en la PWA publicada:
- Rodamiento: SKF 6205 rígido de bolas, CN; Fr = 2 500 N; Fa = 500 N y 3 000 N.
- n = 1 450 rpm; vida requerida = 2 000 h; C = 14.8 kN; C0 = 7.8 kN; f0 = 14.
- La relación se calcula con unidades coherentes: f0 Fa/C0, usando Fa y C0 ambos en N (o ambos en kN). No debe aplicarse una conversión adicional a C0.
- Para Fa = 500 N: f0 Fa/C0 = 0.8974; e = 0.2722; X = 0.5600; Y = 1.6122; Fa/Fr = 0.20 ≤ e; P = Fr = 2.500 kN; L10 = 207.47 Mrev; L10h ≈ 2 385 h; s0 = 3.12. Resultado: CUMPLE.
- Para Fa = 3 000 N: f0 Fa/C0 = 5.3846; e = 0.4225; X = 0.5600; Y = 1.0350; Fa/Fr = 1.20 > e; P = X Fr + Y Fa = 4.505 kN; L10 = 35.46 Mrev; L10h ≈ 408 h; s0 = 2.60. Resultado: NO CUMPLE vida; CUMPLE estática y velocidad.
- Ambos resultados fueron introducidos y comprobados por el usuario en la aplicación publicada. Las pruebas automatizadas de referencia axial también pasan en GitHub Actions.

La prueba confirma la selección de rama de la tabla SKF y la coherencia dimensional para estos dos casos; no sustituye la validación de otras holguras, referencias, familias o condiciones de aplicación.


## Fuentes técnicas

1. SKF, *Deep groove ball bearings – Loads*: carga dinámica equivalente, carga estática equivalente, factores f0/X/Y y restricciones de carga axial. https://www.skf.com/lt/products/rolling-bearings/ball-bearings/deep-groove-ball-bearings/loads
2. Schaeffler, *Load carrying capacity and life*: vida nominal, exponente de vida, carga equivalente y valores guía de seguridad estática según condiciones de operación. https://medias.schaeffler.es/en/knowledge-center/rolling-bearings/load-carrying-capacity-and-life
3. Schaeffler, *Rolling bearings – Technical principles*: ecuaciones de carga equivalente dinámica y estática, factores de producto y limitaciones de aplicación. https://www.schaeffler.com/

La ficha/catálogo del fabricante enlazado para cada producto es la fuente primaria de sus dimensiones, C, C0, velocidades y factores propios. La presencia de una referencia en el catálogo local no reemplaza confirmar que el código exacto y su ejecución coinciden con la aplicación.

## Estado

La adaptación Guiado/Avanzado y los casos de referencia radial y axial descritos cuentan con pruebas automatizadas y aceptación funcional conjunta en la PWA publicada. El módulo permanece como herramienta de predimensionamiento con los alcances y limitaciones documentados; no equivale a una selección integral certificada.
