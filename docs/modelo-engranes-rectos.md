# Módulo 04 · Engranes cilíndricos rectos

## Alcance
Primera implementación para un par de engranes externos cilíndricos rectos, de evolvente estándar, módulo métrico común, ángulo de presión de 20°, dentado estándar de altura completa y sin corrección de perfil. La interfaz ofrece modos Guiado y Avanzado sobre el mismo motor puro `calculateSpurGearPair`.

## Entradas
- Potencia transmitida y velocidad de entrada.
- Número entero de dientes del piñón y de la rueda.
- Módulo métrico y ancho de cara.
- Ángulo de presión (la verificación Lewis de esta versión sólo admite 20°).
- Esfuerzo admisible de flexión introducido por separado para cada engrane.
- Factor de servicio, dinámico y de distribución; en Guiado se usan valores iniciales propuestos y en Avanzado son editables.
- Factor de seguridad requerido.

Los valores iniciales de la interfaz son un ejemplo editable, no una selección de diseño. No se infieren esfuerzos admisibles a partir de nombres comerciales de materiales.

## Ecuaciones
- Relación: (i=z_2/z_1); (n_2=n_1/i).
- Par: (T=9550P/n), con P en kW, n en rpm y T en N·m.
- Diámetros: (d=mz), (d_a=m(z+2)), (d_f=m(z-2.5)), (d_b=dcosalpha).
- Distancia entre centros: (a=m(z_1+z_2)/2).
- Fuerzas en engranes rectos: (F_t=2T_1/d_1), (F_r=F_t\tan\alpha), (F_a=0).
- Relación de contacto transversal: longitud de trayectoria de contacto dividida entre paso base.
- Lewis preliminar para dentado estándar de 20°: (Y=0.484-2.87/z); (sigma_F=F_tK_oK_vK_m/(bmY)). Se evalúa cada rueda con su propio factor Y y esfuerzo admisible.

## Validación numérica independiente

Se añadió `tests/gears-reference.test.mjs`, que compara el motor con resultados numéricos calculados independientemente a partir de las ecuaciones anteriores. Caso patrón:

- Potencia: 1.5 kW; velocidad de entrada: 1450 rpm.
- Piñón: 20 dientes; rueda: 60 dientes.
- Módulo: 3 mm; ancho de cara: 30 mm; ángulo de presión: 20°.
- Factores de carga unitarios para aislar el modelo nominal.

Resultados de referencia (tolerancias explícitas en la prueba):

| Magnitud | Resultado esperado |
|---|---:|
| Relación | 3 |
| Distancia entre centros | 120 mm |
| Diámetro primitivo piñón / rueda | 60 / 180 mm |
| Diámetro exterior piñón / rueda | 66 / 186 mm |
| Diámetro de raíz piñón / rueda | 52.5 / 172.5 mm |
| Diámetro base piñón / rueda | 56.381557 / 169.144672 mm |
| RPM de salida | 483.333333 rpm |
| Par de entrada / salida ideal | 9.879310 / 29.637931 N·m |
| Fuerza tangencial | 329.310345 N |
| Fuerza radial | 119.859163 N |
| Fuerza axial | 0 N |
| Relación de contacto transversal | 1.670776 |
| Factor Lewis piñón / rueda | 0.340500 / 0.436167 |
| Esfuerzo Lewis piñón / rueda | 10.745973 / 8.389004 MPa |

La prueba también comprueba conservación de potencia ideal (T₁n₁ = T₂n₂), efecto proporcional de los factores de carga, umbral aproximado de socavado y que la resistencia no se declare aprobada si faltan esfuerzos admisibles.

Estos benchmarks verifican la implementación de las ecuaciones del modelo preliminar. No constituyen una validación experimental ni sustituyen la comparación contra un software comercial o una norma completa de capacidad de carga.

## Pruebas automatizadas
- `tests/gears.test.mjs`: regresión de funciones, entradas inválidas, geometría, Lewis y estado no evaluable.
- `tests/gears-reference.test.mjs`: valores numéricos de referencia independientes y pruebas de invariantes.
- GitHub Actions ejecuta ambos grupos de pruebas además de las comprobaciones de sintaxis.

## Limitaciones importantes
No es una verificación AGMA ni ISO 6336. No incluye esfuerzo de contacto/picadura, fatiga detallada, desgaste, scuffing, lubricación, calidad de precisión, errores de transmisión, modificación de perfil, backlash, interferencia de herramienta específica, dinámica torsional, ejes, rodamientos, carcasa ni análisis térmico. La regla de dientes mínimos es una alerta aproximada de socavado para cremallera estándar, no sustituye el análisis de herramienta y corrección de perfil. El factor Lewis es una estimación de flexión de raíz, no una resistencia admisible de material; el usuario debe introducir valores admisibles respaldados por material, tratamiento y criterio de vida.

## Criterio de estado
La geometría y cinemática pueden calcularse sin propiedades del material. La verificación a flexión permanece **NO EVALUABLE** hasta que se introduzcan ambos esfuerzos admisibles. Las alertas geométricas no deben interpretarse como certificación.
