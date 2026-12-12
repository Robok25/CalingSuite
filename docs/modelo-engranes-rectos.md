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

## Resistencia superficial por contacto · implementación inicial AGMA

Se implementó el esfuerzo de contacto fundamental para engranes externos rectos en unidades SI, siguiendo la formulación AGMA 2101-D04 y la notación de la edición métrica:

- `σH = ZE √[Ft Ko Kv Ks KH Cf /(d₁ b I)]`
- `ZE = √{1 / [π((1−ν₁²)/E₁ +(1−ν₂²)/E₂)]}`
- Para engranes externos rectos: `I = (cos α sin α / 2) · z₂/(z₁+z₂)` (factor normal de relación de contacto para engranes rectos).

El coeficiente elástico se calcula por separado para cada par de módulos de elasticidad y Poisson. El diámetro primitivo del piñón y el ancho de cara se expresan en mm; la fuerza tangencial en N; el resultado de `ZE` es √MPa y `σH` queda en MPa. El factor combinado que ya usa el módulo representa Ko·Kv·KH; no se multiplica KH por segunda vez. Ks y Cf se muestran como entradas independientes.

La ecuación entrega el esfuerzo de contacto del par. Se compara con los esfuerzos admisibles de contacto introducidos por separado para piñón y rueda, calculando FS = σH,adm / σH. El FS requerido para contacto es independiente del FS requerido para flexión. Los admisibles no se deducen de fluencia, dureza genérica ni nombre de material. Deben estar respaldados por la norma/material/tratamiento y la vida objetivo.

**Alcance deliberadamente incompleto:** todavía no se automatizan los admisibles AGMA, el factor de ciclos de esfuerzo ZN, la relación de dureza CH, temperatura KT ni confiabilidad KR. Por ello, el esfuerzo puede calcularse aunque los FS superficiales queden NO EVALUABLE. La ecuación se restringe a relación de contacto transversal entre 1 y 2, dentro del alcance declarado por ANSI/AGMA 2101-D04. No representa una certificación AGMA completa ni sustituye el cálculo detallado con todos los factores y criterios de la norma.

## Catálogo inicial de materiales

Se añadió un selector independiente para piñón y rueda. La primera lista contiene acero genérico y condiciones concretas de AISI 1020, AISI 1045 y AISI 4140. Cada ficha distingue condición de suministro/tratamiento y muestra, cuando la fuente lo publica, límite elástico, resistencia a tracción y dureza. Los valores publicados son referencias de ficha técnica y pueden variar con diámetro, proceso, lote y proveedor.

El selector completa únicamente E y ν para el cálculo del coeficiente elástico. Para los grados con datos publicados por condición se muestran las propiedades mecánicas como referencia informativa; **no se convierten en esfuerzo admisible de flexión ni de contacto**. Los valores de esfuerzo admisible σF y σH siguen siendo campos independientes que requieren fuente de diseño y condiciones de vida. El usuario puede editar E y ν después de elegir el material.

Fuentes iniciales:
- AISI 1020 normalizado: MatWeb, propiedades para condición normalizada, incluyendo E=186 GPa y ν=0.29: https://apm.matweb.com/search/datasheet.aspx?ckck=1&matguid=4072670e291540e5971a2cf398f06610&n=1
- AISI 1045 normalizado y templado/revenido: ficha técnica Fushun Special Steel (propiedades por condición): https://www.fushunspecialsteel.com/wp-content/uploads/2026/11/Fushun-AISI-1045-Datasheet.pdf
- AISI 4140 templado y revenido: ficha Aceros Levinson, que especifica mínimos y rango de dureza para condición QT: https://aceroslevinson.com/wp-content/uploads/2025/01/Acero-4140.pdf
- AISI 1020 recocido, como referencia adicional de la variación de propiedades según condición: https://adler.cl/wp-content/uploads/2022/09/sae_1020.pdf

Para los materiales sin E/ν publicados en la misma ficha, el catálogo usa valores elásticos típicos de acero (E=207 GPa, ν=0.30), identificados como aproximación genérica y editables. No deben interpretarse como valores certificados del lote.

## Ecuaciones
- Relación: (i=z_2/z_1); (n_2=n_1/i).
- Par: (T=9550P/n), con P en kW, n en rpm y T en N·m.
- Diámetros: (d=mz), (d_a=m(z+2)), (d_f=m(z-2.5)), (d_b=dcosalpha).
- Distancia entre centros: (a=m(z_1+z_2)/2).
- Fuerzas en engranes rectos: (F_t=2T_1/d_1), (F_r=F_t\tan\alpha), (F_a=0).
- Relación de contacto transversal: longitud de trayectoria de contacto dividida entre paso base.
- Lewis preliminar para dentado estándar de 20°: (sigma_F=F_tK_oK_vK_m/(bmY)). El factor Y se obtiene de la tabla 14-2 de Shigley (20° full-depth), con interpolación lineal entre cantidades de dientes tabuladas; para más de 400 dientes se usa el límite de cremallera Y=0.485. No se extrapola por debajo de 12 dientes.

## Validación numérica independiente

Se añadió `tests/gears-reference.test.mjs`, que compara el motor con resultados numéricos calculados independientemente a partir de las ecuaciones anteriores y de los factores Lewis tabulados de Shigley. Caso patrón:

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
| Factor Lewis tabulado piñón / rueda | 0.322 / 0.422 |
| Esfuerzo Lewis piñón / rueda | 11.363366 / 8.670625 MPa |

El benchmark AGMA superficial independiente utiliza el mismo par 20/60, m=3 mm, b=30 mm, 1.5 kW y 1450 rpm, con E₁=E₂=207000 MPa, ν₁=ν₂=0.30 y factores de carga unitarios. Entrega ZE=190.271851 √MPa, I=0.120522677 y σH=234.426440 MPa. Con admisible superficial de 500 MPa para ambos engranes, FS=2.132865. Este caso verifica la implementación de la ecuación, no valida los admisibles del material ni los factores de vida.

La prueba también comprueba conservación de potencia ideal (T₁n₁ = T₂n₂), efecto proporcional de los factores de carga, umbral aproximado de socavado, interpolación y límites de la tabla Lewis y que la resistencia no se declare aprobada si faltan esfuerzos admisibles o el factor no está tabulado.

Referencia del factor Lewis: Budynas y Nisbett, *Shigley's Mechanical Engineering Design*, 8.ª ed., McGraw-Hill, capítulo 14, tabla 14-2 y ecuaciones 14-1 a 14-8. La tabla indica factores para dientes de 20° de altura completa; los valores intermedios se interpolan linealmente. La ecuación lineal empírica Y=0.484−2.87/z también aparece en bibliografía de diseño, pero no reproduce exactamente todos los valores tabulados de Shigley; por eso esta implementación fija y declara la tabla elegida.

Estos benchmarks verifican la implementación de las ecuaciones del modelo preliminar. No constituyen una validación experimental ni sustituyen la comparación contra un software comercial o una norma completa de capacidad de carga.

## Pruebas automatizadas
- `tests/gears.test.mjs`: regresión de funciones, entradas inválidas, geometría, Lewis y estado no evaluable.
- `tests/gears-reference.test.mjs`: valores numéricos de referencia independientes y pruebas de invariantes.
- GitHub Actions ejecuta ambos grupos de pruebas además de las comprobaciones de sintaxis.

## Vida objetivo, ciclos de carga y aceros endurecidos superficialmente

La interfaz permite especificar una vida objetivo en horas y muestra el conteo cinemático de ciclos por diente:

- Piñón: `NL1 = n1 × 60 × horas`.
- Rueda: `NL2 = n2 × 60 × horas`.

Se asume funcionamiento continuo a la velocidad introducida, carga permanente y sentido constante. No incluye espectro de cargas, ciclos parciales, arranques/paros, inversión de giro ni factor de vida. El conteo no aplica `ZN` ni altera los esfuerzos admisibles.

Se agregaron referencias de material para AISI 8620 cementado y templado, AISI 9310 cementado y templado y AISI 4140 nitrurado. El selector identifica el proceso y muestra advertencias de especificación. No fija dureza superficial, dureza de núcleo ni profundidad efectiva de capa, ya que dependen de sección, ciclo térmico, proveedor y requisitos del componente. Deben obtenerse del certificado de tratamiento y verificarse en la zona correcta del diente. Tampoco se deduce automáticamente un esfuerzo admisible de contacto o flexión.

**Edición normativa:** ANSI/AGMA 2101-E25 es la edición vigente identificada por AGMA y revisa ANSI/AGMA 2101-D04. La implementación existente de contacto se conserva como cálculo preliminar; no se declara compatible con E25. Los factores de vida y esfuerzos admisibles se mantienen NO EVALUABLES hasta incorporar las ecuaciones/tablas verificadas de E25, sus factores aplicables y el grado de calidad metalúrgica correspondiente.

Fuentes técnicas de selección de material:
- AISI 8620, Ellwood Specialty Metals Mexico: https://esmx.elwd.com/product/8620/
- AISI 8620 cementado, MatWeb (condición de probeta específica): https://www.matweb.com/search/datasheettext.aspx?matid=8298
- AISI 9310 VAC-ARC, Carpenter Technology / Latrobe: https://www.carpentertechnology.com/hubfs/7407324/Material%20Saftey%20Data%20Sheets/9310.pdf
- AISI 9310, Aircraft Materials: https://www.aircraftmaterials.com/data/alstst/9310.html
- AISI 4140, voestalpine HPM (incluye aptitud para nitruración): https://www.voestalpine.com/highperformancemetals/australia/en-au/products/aisi-4140/

## Limitaciones importantes
La implementación de contacto es una etapa inicial de la ecuación AGMA fundamental, no una calificación completa AGMA 2101 ni ISO 6336. No incluye cálculo automático de admisibles ni factores de vida de ANSI/AGMA 2101-E25; tampoco CH, KT, KR ni esfuerzo de contacto corregido por vida, fatiga detallada, desgaste, scuffing, lubricación, calidad de precisión, errores de transmisión, modificación de perfil, backlash, interferencia de herramienta específica, dinámica torsional, ejes, rodamientos, carcasa ni análisis térmico. La regla de dientes mínimos es una alerta aproximada de socavado para cremallera estándar, no sustituye el análisis de herramienta y corrección de perfil. El factor Lewis es una estimación de flexión de raíz, no una resistencia admisible de material; el usuario debe introducir valores admisibles respaldados por material, tratamiento y criterio de vida.

## Criterio de estado
La geometría y cinemática pueden calcularse sin propiedades del material. La verificación a flexión permanece **NO EVALUABLE** hasta que se introduzcan ambos esfuerzos admisibles. Las alertas geométricas no deben interpretarse como certificación.


## Registro manual de factores y trazabilidad (preparación AGMA E25)

La interfaz incluye un registro documental opcional para capturar valores de referencia asociados a vida a flexión (YN), vida a contacto (ZN), temperatura (KT), confiabilidad (KR), condición superficial (ZR), geometría de flexión (J) y geometría de contacto (I). Cada valor tiene un estado de procedencia: no definido, introducido, catálogo/fuente o estimado/propuesto. Se registra además una referencia documental común (documento, edición, tabla, página o certificado).

**Estos campos son exclusivamente de trazabilidad y no participan en el motor de cálculo.** No se validan sus rangos ni su aplicabilidad normativa. La nomenclatura y cada ecuación deben cotejarse con ANSI/AGMA 2101-E25 antes de conectarlos al cálculo. Capturar un número o marcarlo como procedente de catálogo no implica que haya sido verificado.

La ecuación preliminar de contacto, el cálculo Lewis y sus pruebas de referencia permanecen sin cambios. El resultado no debe interpretarse como una calificación completa E25. Para habilitar esa calificación todavía se requiere confirmar ecuaciones, tablas, condiciones de aplicación, factores y esfuerzos admisibles de la edición E25.


## Adaptación de experiencia · Guiado / Avanzado

La interfaz incorpora una entrada Guiada orientada al problema: potencia, velocidad de entrada, relación de reducción deseada, dientes del piñón, módulo y ancho de cara. A partir de la relación objetivo propone el entero de dientes de la rueda más cercano, informa la relación real y el porcentaje de diferencia. Esta operación es una propuesta geométrica explícita; no selecciona automáticamente módulo, ancho, material ni dimensiones por espacio disponible y no representa una recomendación de diseño validada.

El modo Guiado permite seleccionar materiales para completar únicamente las propiedades elásticas documentadas. No infiere esfuerzos admisibles de flexión o contacto. Si estos admisibles no se introducen en Avanzado, las verificaciones resistentes permanecen NO EVALUABLE y la conclusión no se presenta como cumplimiento.

El modo Avanzado conserva el acceso a los parámetros independientes, factores, propiedades, esfuerzos admisibles y registro documental E25. Cambiar entre modos conserva los datos efectivos; la propuesta Guiada se sincroniza con los campos técnicos del mismo motor. No se modifica `calculateSpurGearPair` ni sus ecuaciones.

La salida Guiada prioriza métricas principales, estado de verificaciones y conclusión. El desarrollo detallado puede desplegarse bajo demanda. Las advertencias y verificaciones no evaluables permanecen visibles.

Pruebas añadidas para la propuesta de dientes: relación exacta 3:1, redondeo de rueda para relaciones no enteras y rechazo de entradas inválidas.
