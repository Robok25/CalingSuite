# Modelo verificable de rigidez para uniones atornilladas

**Estado:** implementado y validado analíticamente en el alcance documentado; pendiente confirmación funcional final en la PWA. No equivale a validación física por FEA o ensayo.  
**Módulo:** 03 · Tornillería y uniones  
**Alcance inicial:** unión coaxial, simétrica, lineal-elástica, con tornillo pasante y paquete de miembros comprimidos. Sin excentricidad, momentos, flexión de placas ni *prying*.

## 1. Objetivo y decisión de método

Sustituir el campo arbitrario `Aeq` del modelo actual por una representación geométrica del paquete comprimido basada en elementos de tronco de cono anular (*frusta*), con materiales, espesores, agujeros y superficies de apoyo explícitos.

La implementación no debe limitarse a calcular una única rigidez y reutilizarla indiscriminadamente. Se deben distinguir:

- **Rigidez de la zona comprimida, (K_c):** respuesta del material bajo la precarga entre las superficies de apoyo de cabeza/arandela y tuerca/arandela.
- **Rigidez del camino de carga a tensión de los miembros, (K_a):** rigidez que corresponde al camino por el que entra la carga externa de separación. No tiene por qué ser igual a (K_c).
- **Rigidez del tornillo, (K_b):** rigidez axial efectiva del sujetador, calculada con sus tramos y áreas correspondientes.

Esta distinción es obligatoria. NASA/TM-2025-0005284 explica que el uso de (K_c) como sustituto de (K_a) es una aproximación y puede alterar el factor de carga del tornillo; el camino de carga a tensión puede incluir la zona comprimida y material adicional de las bridas en serie. Por tanto, el factor actual (C=K_b/(K_b+K_m)), usando una rigidez equivalente genérica de compresión, no se conservará como modelo geométrico definitivo sin especificar la posición de los planos de introducción de carga.

**Decisión para el primer piloto:** implementar y validar (K_c) mediante frustas, pero mantener separado el cálculo del camino de carga a tensión. El reparto externo se habilitará únicamente cuando se proporcione un perfil axial explícito del camino de carga a tensión (módulo y área efectiva por tramo) y dos planos de introducción seleccionados por criterio de ingeniería. Con esos datos se calcularán (K_a), la rigidez del camino de alivio, la rigidez de la región comprimida, el SBLIF (n) y el factor de rigidez (φ). No se inferirá el área efectiva de tensión a partir de los conos de compresión ni se sustituirá (K_a) por (K_c) sin etiquetarlo como aproximación. Si no se conocen las áreas efectivas o existen varios caminos de carga no colineales, alas flexibles, ménsulas o más de dos regiones de introducción, el reparto se marcará «no evaluable».

## 2. Geometría y entradas necesarias

### 2.1 Sujetador y apoyo

Por cada extremo de apriete:

- diámetro del agujero pasante (d_h);
- diámetro efectivo exterior de apoyo (D_s);
- espesor de arandela, si existe;
- material y módulo de elasticidad (E) de la arandela;
- geometría real de apoyo de cabeza o tuerca si no hay arandela.

El diámetro efectivo de apoyo no debe suponerse igual al diámetro exterior de la arandela sin comprobar el área de contacto real. Debe respetar el diámetro de apoyo de cabeza/tuerca, chaflanes, radios, avellanados y arandelas especificadas. Las zonas de contacto reales pueden requerir una idealización documentada.

### 2.2 Miembros unidos

Para cada placa o miembro, desde la superficie de contacto hasta el siguiente límite geométrico:

- espesor (t_i);
- módulo de elasticidad (E_i);
- diámetro del agujero (d_{h,i});
- material (para obtener (E_i), no para inferir resistencia sin fuente);
- continuidad de contacto y orden de apilamiento.

Se admiten varias placas y materiales. Las capas deben conservar su orden físico. Las arandelas se modelan como capas separadas, no se suman silenciosamente al espesor de una placa.

### 2.3 Configuración del método

- semiángulo del cono (	heta), explícito y editable en Avanzado;
- método geométrico elegido y versión;
- condición de borde/diámetro límite del miembro;
- ubicación de los planos de introducción de carga externa;
- configuración de tornillo pasante, tuerca, inserto o rosca en placa.

No se impondrá un ángulo universal. NASA/TM-2025-0005284 analiza frustas con semiángulos de 21.8° y 30° y advierte que la elección afecta la aproximación. Para el modo Guiado se podrá proponer 30° como hipótesis de método, siempre visible y modificable en Avanzado; se deberá ejecutar sensibilidad con 21.8° y 30° antes de cerrar el piloto.

## 3. Ecuación de rigidez de un elemento frustal anular

Se representa un elemento de espesor (t), módulo (E), diámetro interior constante (d_h), diámetro menor (D_1) y semiángulo (	heta). El diámetro exterior crece linealmente:

[
D(x)=D_1+2x	an	heta,quad 0le xle t
]

El área resistente de cada sección es:

[
A(x)=rac{pi}{4}left[D(x)^2-d_h^2ight]
]

La flexibilidad axial se obtiene integrando las secciones diferenciales en serie:

[
rac{1}{K_i}=int_0^trac{dx}{E A(x)}
]

Para (d_h>0), la forma cerrada equivalente es:

[
K_i=
rac{pi E d_h	an	heta}
{lnleft(
rac{(D_2-d_h)(D_1+d_h)}
{(D_2+d_h)(D_1-d_h)}
ight)}
]

donde:

[
D_2=D_1+2t	an	heta
]

Para el límite cilíndrico (	heta	o0):

[
K_i=rac{Epi(D_1^2-d_h^2)}{4t}
]

**Dominio válido:** (E>0), (t>0), (D_1>d_h>0), (0le	heta<90^circ), y todos los diámetros en la misma unidad. La implementación debe comprobar que el logaritmo tenga argumento positivo y que el resultado sea finito y positivo. Para evitar cancelación numérica en ángulos muy pequeños se debe usar el límite cilíndrico o una evaluación numéricamente estable.

Unidades recomendadas para el motor: N, mm y MPa (= N/mm²); la rigidez resultante queda en N/mm.

## 4. Ensamble de elementos en serie

Cuando el camino de compresión queda representado por elementos sucesivos, cada uno aporta flexibilidad:

[
rac{1}{K_c}=sum_{i=1}^{m}rac{1}{K_i}
]

La secuencia de elementos debe representar la zona de compresión física desde un apoyo hasta el otro. Debe incluir las arandelas y los segmentos de placa que atraviesa la zona de compresión.

**No permitido:** sumar áreas, sumar rigideces directamente, usar una sola área equivalente arbitraria o superponer dos conos completos como si fueran independientes cuando sus geometrías se cruzan.

Cuando los conos de ambos apoyos se expanden y se encuentran, se debe construir la envolvente geométrica común y segmentarla en el punto de encuentro o en el límite geométrico aplicable. Para dos frustas *back-to-back* con el mismo semiángulo (θ), longitud total (L_c), diámetro superior (D_U) e inferior (D_L), NASA/TM-20250005284, Apéndice D, Ec. (D.6), establece la posición del diámetro máximo medida desde el extremo superior:\n\n\\[ X_d=\\frac{L_c}{2}+\\frac{D_L-D_U}{4\\tan(\\theta)} \\]\n\nEl diámetro máximo se obtiene por cualquiera de los lados: (D_max=D_U+2X_d tan θ=D_L+2(L_c−X_d)tan θ). Debe verificarse que (0<X_d<L_c); de lo contrario, la hipótesis de dos conos que se encuentran dentro del paquete no es válida. No se supondrá que el plano medio es siempre el punto de encuentro.

Cuando una placa limita lateralmente la expansión del cono, el modelo debe detectar el límite (borde, proximidad de otro agujero, solapamiento con otro cono o geometría no circular). Si no puede resolverlo con el método documentado, debe marcar el caso como fuera de alcance, no inventar una rigidez.

Para materiales distintos, cada segmento usa su propio (E_i). Las flexibilidades se suman en serie a través de las interfaces, siempre que el modelo unidimensional de deformación sea aplicable.

## 5. Rigidez del tornillo

La aproximación actual (L_b=grip+0.5d) es provisional y no debe convertirse en regla universal.

La rigidez axial se calculará por tramos:

[
rac{1}{K_b}=sum_jrac{L_j}{E_b A_j}
]

Los tramos deben representar la longitud efectiva de vástago, zona roscada dentro del agarre y porciones efectivas bajo cabeza/tuerca cuando el método de referencia así lo requiera. Para la zona roscada se utiliza el área resistente de tracción (A_s); para el vástago, el área circular correspondiente. Las longitudes efectivas deben quedar documentadas por el método elegido y ser contrastadas con un caso de referencia.

No se debe usar el área nominal del vástago para toda la longitud cuando parte significativa del agarre está roscada.

## 6. Reparto de carga externa y separación

El modelo de resortes lineales solo se aplica después de identificar correctamente los caminos de carga.

Para una unión con dos planos de introducción de carga, se distinguen:

- (K_a): rigidez del camino completo de los miembros bajo carga a tensión.
- (K_rel): rigidez del camino de alivio entre los dos planos de introducción.
- (K_comp): rigidez de las regiones comprimidas fuera de esos planos.
- (K_b): rigidez axial del tornillo.

El factor de introducción de carga basado en rigidez es (n = K_a/K_rel). El factor de rigidez es (φ = K_b/(K_b + K_a)), donde (K_a) es la rigidez completa del camino de carga a tensión de los miembros. La fracción de carga externa que incrementa la tensión del tornillo es (nφ).

Antes de separación, para una carga externa axial (P) por unión:

- Carga en el tornillo: (P_b = P_0 + nφP).
- Compresión remanente en el camino de alivio: (P_r = P_0 − (1−nφ)P).
- Carga de separación ideal: (P_sep = P_0/(1−nφ)).

Estas expresiones corresponden al modelo lineal de dos planos de carga. Las posiciones de los planos requieren criterio de ingeniería. No se supondrá automáticamente (n=1), salvo cuando los planos de carga coincidan con los límites del camino completo modelado. El cálculo post-separación requiere un régimen específico y no se extrapolará silenciosamente el modelo anterior.

Para grupos de tornillos, el reparto uniforme solo se permite si la geometría, rigidez, precarga y aplicación de carga son simétricas. Si no, se requiere análisis del grupo.

### 6.1 Cálculo de SBLIF con un camino axial explícito

Se incorporó en `assets/js/fastener-stiffness.mjs` la función `calculateSblif`. Recibe una secuencia de miembros con espesor, módulo elástico y área efectiva del **camino de carga a tensión**, más las coordenadas de los dos planos de introducción. Divide automáticamente las capas cuando un plano cae dentro de una capa y calcula las flexibilidades por integración exacta de cada tramo de sección constante:

- Flexibilidad del camino completo: `1/Ka = integral[0,L] dx / (E(x) A(x))`.
- Flexibilidad del camino de alivio: `1/Krel = integral[l2,l4] dx / (E(x) A(x))`.
- Factor SBLIF: `n = Ka/Krel = integral[l2,l4] dx/(E A) / integral[0,L] dx/(E A)`.

El camino comprimido restante se obtiene de los tramos fuera de los planos de carga; permite comprobar de forma independiente la identidad `n = 1 - Ka/Kcomp`. El factor de rigidez es `phi = Kb/(Kb + Ka)`, donde `Ka` es la rigidez completa del camino de carga a tensión de los miembros (NASA/TM-20250005284, Ec. 25). La rigidez de la región comprimida se utiliza para expresar alternativamente el SBLIF, no para sustituir `Ka` en esta ecuación. La fracción de carga externa que incrementa la tensión del tornillo es `n*phi`.

### 6.2 Aproximación SBLIF a partir de la zona comprimida

También se implementó `calculateSblifUsingCompressionApproximation`. Esta función toma la geometría de frustas calculada para (K_c), exige que los planos de carga coincidan con límites de segmentos (que pueden generarse mediante `splitPositions`) y calcula el SBLIF usando las flexibilidades de los segmentos situados entre esos planos.

Esta segunda vía reproduce la aproximación analítica utilizada en el ejemplo NASA del Apéndice C: sustituye (K_a) por (K_c) y usa las frustas de la zona comprimida para aproximar los subcaminos. **El resultado siempre se etiqueta como aproximación**; no debe presentarse como una determinación física exacta de (K_a). NASA explica expresamente esta sustitución y sus limitaciones en el Apéndice B.

El motor conserva así dos vías distintas:
- Camino axial explícito por miembros y áreas efectivas: (K_a) y SBLIF de un modelo 1D de tensión.
- Aproximación basada en frustas de compresión: (K_c) como sustituto de (K_a), con advertencia explícita.

Este método corresponde al modelo axial unidimensional de NASA/TM-20250005284, ecuaciones (30)–(33) y (51)–(53). Los planos de carga siguen requiriendo criterio de ingeniería; las áreas efectivas deben proceder de la geometría real del miembro y no del campo de compresión. El método no representa flexión de placas, *prying*, trayectorias múltiples ni concentraciones locales. NASA advierte que sustituir `Ka` por `Kc` es una aproximación porque el camino de carga a tensión incorpora también la estructura entre la zona comprimida y el punto donde se aplica la carga.

## 7. Precarga y torque: tratamiento separado

La precarga objetivo (P_0) debe proceder de una especificación o método identificado. No se debe tratar un porcentaje de (S_p A_s) como recomendación universal.

El torque (T=K P_0 d) es una estimación empírica dependiente del factor de tuerca, lubricación, acabado, recubrimiento y geometría de apoyo. No es una medición precisa de precarga. La aplicación debe mostrarlo como estimado y evitar presentar un valor único como garantía de tensión real.

El análisis deberá distinguir:
- precarga mínima, nominal y máxima cuando se disponga de dispersión de montaje;
- pérdida por asentamiento/relajación si se modela;
- precarga inicial de cálculo;
- carga externa de servicio.

Para el primer piloto, si no se modela dispersión ni asentamiento, debe indicarse expresamente que se usa una precarga nominal ideal.

## 8. Caso de referencia publicado y pruebas reproducibles

### 8.1 Prueba unitaria de elemento frustal

NASA/TM-2025-0005284, Apéndice C, elemento I, ecuaciones C.3–C.5, presenta estos datos:

| Parámetro | Valor |
|---|---:|
| (E) | 10.6 × 10⁶ psi |
| (D_1) | 0.54375 in |
| (d_h) | 0.3835 in |
| (t) | 0.21 in |
| (	heta) | 30° |
| (D_2) calculado | 0.78624 in |
| (K_i) publicado | 10,697,723.5641 lbf/in |

La implementación debe reproducir el valor publicado dentro de una tolerancia numérica acordada (objetivo inicial: error relativo menor que 0.01 %), usando unidades inglesas para comparar y luego comprobar conversión consistente a N/mm.

Esta prueba valida la fórmula de un elemento, no todo el modelo de una unión.

### 8.2 Pruebas matemáticas independientes

Crear pruebas con resultados obtenidos por integración numérica independiente de:

[
1/K_i=int_0^t dx/[E A(x)]
]

Casos obligatorios:
- cono con agujero y (	heta>0);
- límite cilíndrico (	heta=0);
- dos o más capas con módulos diferentes;
- secuencia de capas en serie;
- comparación entre forma cerrada e integración numérica;
- conversión in↔mm y psi↔MPa sin cambio del resultado físico.

### 8.3 Pruebas de comportamiento físico

- Aumentar (E) debe aumentar la rigidez proporcionalmente.
- Aumentar el espesor manteniendo la geometría de inicio debe reducir la rigidez del elemento.
- Aumentar el diámetro efectivo de apoyo suele aumentar la rigidez, pero se debe comprobar en el dominio geométrico aplicable.
- Una arandela más flexible debe aumentar la flexibilidad total del paquete.
- Agregar una capa en serie debe aumentar la flexibilidad total (reducir (K_c)).
- El límite (	heta	o0) debe converger a la solución cilíndrica.
- Geometría inválida, conos truncados sin modelo de borde o interferencias no resueltas deben bloquear el cálculo o marcarlo como no evaluable.

### 8.4 Pruebas del modelo de unión

- Caso sin carga externa: carga del tornillo igual a la precarga inicial en el modelo ideal.
- Incremento axial antes de separación: verificar el reparto por resortes contra solución algebraica independiente.
- Carga de separación: fuerza de contacto llega a cero dentro de tolerancia.
- Justo antes y después de separación: comprobar continuidad física y cambio de régimen.
- Múltiples placas del mismo material: comparar contra una capa equivalente cuando la geometría frustal sea continua.
- Múltiples materiales: comparar con suma de flexibilidades.
- Guiado y Avanzado con el mismo caso resuelto: resultados idénticos.

## 8.5 Oráculo de pruebas independiente del repositorio

Se agregó `tests/validate_frustum_stiffness.py`, un programa de verificación escrito en Python estándar, independiente del motor JavaScript de CalingSuite. Ejecutar desde la raíz del repositorio:

```bash
python3 tests/validate_frustum_stiffness.py
```

El programa comprueba:
- ejemplo publicado de NASA/TM-20250005284;
- reconstrucción de los siete elementos frustales del ejemplo NASA a partir de sus diámetros, espesores y módulos publicados, y combinación en serie contrastada con la rigidez total publicada de 4,761,678 lbf/in (tolerancia de 2 ppm por redondeo de dimensiones intermedias);
- forma cerrada frente a integración numérica compuesta de Simpson;
- límite cilíndrico;
- rigideces de capas en serie con módulos distintos;
- proporcionalidad con el módulo elástico;
- rechazo de geometrías inválidas;
- invariancia ante conversión de unidades.

Estos oráculos verifican la ecuación de rigidez, la suma en serie y la reconstrucción geométrica del caso específico NASA del Apéndice C, incluyendo la intersección asimétrica de los conos y la partición en siete segmentos. Las pruebas JavaScript adicionales contrastan (K_a), SBLIF, φ y el equilibrio completo de la unión antes, en el umbral y después de la separación contra ecuaciones algebraicas independientes. Esto valida la implementación matemática del modelo 1D, pero **no** sustituye una comparación física con FEA o ensayo ni valida geometrías generales con arandelas, bordes o interferencias.

## 8.6 Motor geométrico y análisis integrado (JavaScript)

El motor puro `assets/js/fastener-stiffness.mjs` ya está conectado a la etapa 2 de `assets/js/fastener-joint.js` mediante `analyzePreloadedJoint`. La interfaz no implementa ecuaciones de rigidez ni reparto: reúne los datos, llama al motor y presenta sus resultados. El motor geométrico genera la zona comprimida por capas; el análisis completo calcula la rigidez del tornillo, el camino de carga a tensión explícito (cuando se proporcionan áreas efectivas), SBLIF, precarga, par, carga de tornillo, separación, deslizamiento y verificaciones estáticas.

El motor recibe:
- diámetro del agujero pasante;
- diámetro efectivo de apoyo superior e inferior;
- semiángulo común de expansión de los conos;
- lista ordenada de capas, cada una con espesor y módulo elástico (y diámetro exterior opcional para detectar truncamiento por borde).

El algoritmo:
1. valida dimensiones y propiedades;
2. calcula el espesor total del paquete;
3. determina la intersección asimétrica de los conos mediante la Ec. (D.6);
4. divide cada capa que cruce el plano de intersección;
5. calcula la rigidez de cada segmento con la ecuación frustal;
6. combina flexibilidades en serie para obtener (K_c).

El módulo también incluye funciones puras para rigidez axial del tornillo por tramos, SBLIF con camino de tensión explícito y SBLIF aproximado usando la zona comprimida. Las dos últimas funciones están separadas y la segunda devuelve una advertencia de aproximación.

**Límites deliberados:** el motor requiere dos conos que se encuentren dentro del paquete, salvo el límite cilíndrico con diámetros de apoyo iguales. Si la intersección queda fuera, devuelve error en lugar de extrapolar. Si se proporciona diámetro exterior y el cono lo rebasa, rechaza el caso porque no resuelve el recorte por borde. Sin diámetro exterior, declara como hipótesis que no hay truncamiento lateral. No resuelve todavía arandelas con geometría no circular, avellanados generales, varios agujeros, interferencia entre conos de tornillos vecinos, flexión de placa, *prying* ni una geometría tridimensional exacta del camino de tensión.

Las pruebas de `tests/fastener-stiffness.test.mjs` ejercitan el propio módulo JavaScript y contrastan la flexibilidad multicapa con integración numérica compuesta de Simpson, calculada independientemente. Incluyen asimetría, inversión del paquete, límite cilíndrico, rechazo de intersección no física, recorte por borde, rigidez de tornillo por tramos, SBLIF 1D con perfiles heterogéneos y reproducción del SBLIF≈0.30 del ejemplo NASA mediante la aproximación (K_a≈K_c).

## 8.8 Rigidez axial del tornillo por longitud roscada y vástago

La integración de la etapa 2 ahora distingue la longitud roscada que queda dentro del agarre de la longitud de vástago liso. La entrada es `threadedGripLength`, medida dentro del espesor sujetado, y debe cumplir:

- (0 \leq L_{t,g} \leq L_g).
- Longitud lisa dentro del agarre: (L_{s,g}=L_g-L_{t,g}).
- Longitud roscada efectiva: (L_{t,ef}=L_{t,g}+0.5d).
- Longitud elástica equivalente total: (L_b=L_g+0.5d).

Se calcula la flexibilidad axial en serie:

[
\frac{1}{k_b}=\frac{L_{s,g}}{E_b A_d}+\frac{L_{t,ef}}{E_b A_s},
\qquad A_d=\frac{\pi d^2}{4}
]

El término adicional (0.5d) se asigna al tramo roscado como aproximación de la longitud efectiva de cabeza/tuerca. Este reparto debe entenderse como el método simplificado adoptado por el módulo; no sustituye la geometría real de cabeza, tuerca, rosca de acoplamiento ni las longitudes de deformación determinadas por una norma o modelo más detallado.

La interfaz solicita la longitud roscada dentro del agarre. El valor inicial coincide con el grip completo para conservar la hipótesis anterior y queda marcado como propuesto; el usuario debe confirmar el valor a partir del tornillo seleccionado. El resto del grip se calcula con el área nominal circular del vástago. Se bloquea el análisis si la longitud roscada es negativa o supera el grip.

Las pruebas comprueban el cálculo por flexibilidad en serie para un caso mixto, la longitud efectiva y el rechazo de una longitud roscada físicamente imposible. El valor anterior se conserva cuando (L_{t,g}=L_g), por lo que los casos existentes totalmente roscados mantienen el mismo (k_b).

## 8.7 Integración en la interfaz: modos Guiado y Avanzado

La etapa 2 de tornillería ya utiliza el motor geométrico en lugar del parámetro equivalente `Aeq`. Se implementaron dos niveles de entrada que llaman al mismo `analyzePreloadedJoint`:

- **Guiado (predeterminado):** una capa homogénea y geometría inicial propuesta para el paquete comprimido. No exige introducir áreas efectivas del camino de carga que normalmente un usuario general no conoce. El motor utiliza el método sustituto basado en la zona comprimida (frustas) para estimar el reparto; el resultado se identifica expresamente como aproximado. Los diámetros de apoyo iniciales, el agujero, el espesor y el ángulo son hipótesis editables que deben confirmarse contra la unión real.
- **Avanzado:** dos capas con espesor, módulo y área efectiva de tensión independientes, ángulo de expansión y posición de ambos planos de introducción de carga. El área efectiva del camino de tensión es obligatoria y debe proceder de la geometría real. Al cambiar de modo se conservan los valores; los campos avanzados quedan ocultos en Guiado, no se reinician.

Ambos modos utilizan el mismo motor `analyzePreloadedJoint`. Guiado no presenta la aproximación como solución exacta: el estado de resultado la identifica como «MODELO APROX.» y el texto de conclusión advierte que el reparto de carga es estimado. Avanzado utiliza el camino de tensión explícito 1D para calcular (K_a), SBLIF y (φ). Ninguno de los métodos constituye una solución tridimensional ni resuelve momentos, flexión local o *prying*.

**Comportamiento de interacción:** la etapa 2 presenta un cálculo inicial al abrirse y recalcula automáticamente al editar entradas o cambiar de nivel. El botón «Calcular unión» se conserva como acción explícita de verificación. Si Avanzado no tiene áreas efectivas válidas, el resultado debe quedar como no evaluable y solicitar esos datos; no se sustituye silenciosamente por la aproximación de Guiado.

El factor de carga efectivo es (C=nφ), por lo que las expresiones anteriores de precarga y separación utilizan esa fracción. La PWA incrementa la versión de caché e incluye el nuevo módulo JavaScript para que el motor también quede disponible después de la primera instalación/actualización en línea. Se mantiene la hipótesis de carga axial centrada y reparto uniforme entre tornillos. No se han añadido todavía momentos, excentricidad, *prying*, cálculo de grupo, flexión de placas ni distribución no uniforme.

### Criterios de aceptación del piloto

- [x] Un único motor matemático para Guiado y Avanzado.
- [x] Mismos datos físicos efectivos producen los mismos resultados independientemente del modo.
- [x] Cambio de modo conserva los datos avanzados.
- [x] El modelo geométrico sustituye el antiguo campo `Aeq` en la etapa 2.
- [x] La interfaz identifica como «Propuesto · confirmar» los datos geométricos iniciales y cambia a «Introducido» cuando el usuario los edita; los resultados calculados se muestran como tales. También declara el alcance de las hipótesis y rechaza geometría no evaluable.
- [ ] Validación física independiente del campo de compresión frente a FEA o ensayo.
- [x] Camino de carga a tensión explícito 1D integrado en la interfaz con áreas efectivas introducidas y pruebas independientes de (K_a), SBLIF y (φ).
- [ ] Validación física independiente del camino a tensión y de la distribución real de carga entre cuatro tornillos frente a FEA o ensayo.
- [ ] Arandelas, avellanados, múltiples agujeros y recorte de borde con geometría general.
- [ ] Momentos, flexión de placas, *prying* y distribución de carga en grupos de tornillos.

## 9. Casos que deben permanecer fuera del primer alcance

- carga excéntrica, momento, flexión de placa y *prying*;
- uniones con varias filas o grupos asimétricos de tornillos;
- proximidad de bordes, agujeros adyacentes y conos que interfieren sin solución geométrica implementada;
- placas delgadas con flexión local significativa;
- contacto no lineal, plasticidad, aplastamiento o deformación permanente;
- superficies rugosas, recubrimientos blandos, juntas, elastómeros y materiales compuestos sin modelo específico;
- precarga con dispersión, relajación, temperatura y fatiga;
- roscas en material base, insertos y uniones roscadas ciegas hasta disponer de modelos específicos.

El estado de estos casos debe ser «no evaluable con el modelo actual», nunca «cumple».

## 10. Criterios de aceptación y estado de implementación

La integración del camino a tensión explícito 1D ya está realizada. Para declarar validado el comportamiento físico de una unión real todavía deben cumplirse los siguientes puntos:

1. La ecuación de cada elemento esté revisada contra NASA/TM-2025-0005284, Apéndice F, y el ejemplo del Apéndice C.
2. La fórmula cerrada coincida con integración numérica independiente.
3. La segmentación geométrica de capas, arandelas y conos esté definida con dibujos de casos.
4. [x] Definición del camino de tensión por miembros, áreas efectivas y planos de carga; no reutilizar (K_c) para obtener (K_a).
5. [ ] Contrastar un caso completo de unión contra un caso publicado o solución independiente verificable, no solo las fórmulas unitarias.
6. [x] Pruebas de límites, unidades, geometría inválida y regresión del motor axial.
7. [x] La interfaz muestra método, rigideces, áreas efectivas, hipótesis y fenómenos excluidos.

## 11. Referencias técnicas

1. Chambers, J. A. (1995). **NASA-TM-106943, Preloaded Joint Analysis Methodology for Space Flight Systems.** NASA Glenn Research Center.  
   https://ntrs.nasa.gov/archive/nasa/casi.ntrs.nasa.gov/19960012183.pdf  
   Referencia de fundamentos de uniones precargadas, rigidez de tornillo/miembros, frustas y modos básicos de falla.

2. Ramsey, J. K. (2025). **NASA/TM-20250005284, Mechanics of Preloaded Bolt Tensile Loading With Focus on Load Introduction Factor.** NASA Glenn Research Center.  
   https://ntrs.nasa.gov/api/citations/20250005284/downloads/TM-20250005284_final_06042025.pdf  
   Referencia principal para la distinción entre rigidez de zona comprimida y camino de carga a tensión, factor de introducción de carga y rigidez de frustas anulares. En particular, Apéndices B, C y F.

3. NASA. **NASA-STD-5020A w/Change 1, Requirements for Threaded Fastening Systems in Spaceflight Hardware** (2018; cambio editorial 2019).  
   https://www.nasa.gov/wp-content/uploads/2018/01/nasa-std-5020a_w-chg_1_nasa_fastener_standards.pdf  
   Referencia de requisitos de diseño de sistemas de fijación roscados en hardware espacial. No se presentará como norma obligatoria para aplicaciones industriales generales.

4. Barrett, R. T. (1990). **NASA-RP-1228, Fastener Design Manual.** NASA Lewis Research Center.  
   https://ntrs.nasa.gov/archive/nasa/casi.ntrs.nasa.gov/19900009424.pdf  
   Referencia complementaria para sujetadores, torque, lubricación, arandelas, resistencia y modos de falla.

5. Budynas, R. G. y Nisbett, J. K. **Shigley's Mechanical Engineering Design.** Edición y páginas específicas por confirmar antes de usar una ecuación concreta en el motor. Referencia secundaria de diseño mecánico; no sustituye la trazabilidad de ecuaciones a una edición identificada.

---

**Regla de publicación:** hasta completar y aprobar las pruebas de esta especificación, el cálculo actual con (A_{eq}) debe identificarse como aproximación de rigidez equivalente y no como un cálculo geométrico validado de la unión.


## 8.9 Experiencia progresiva de la etapa 1: resistencia estática

La etapa 1 incorpora los mismos niveles de experiencia que el resto de CalingSuite, sin duplicar ni modificar las ecuaciones del cálculo:

- **Guiado (predeterminado):** solicita cantidad de tornillos, carga axial y cortante totales, diámetro nominal, clase de propiedad y factor de seguridad requerido. Se adopta como hipótesis visible que la rosca cruza el plano cortante; el usuario debe confirmar que esa condición corresponde al montaje.
- **Avanzado:** permite seleccionar si el plano cortante atraviesa la rosca o el vástago liso y muestra el desglose por tornillo, áreas, esfuerzos admisibles, ecuaciones y criterios completos.
- Cambiar de nivel conserva las entradas y el resultado se vuelve a calcular con el mismo motor. El nivel solo cambia la presentación y la exposición de la hipótesis del plano cortante; no cambia el método ni las propiedades del sujetador.
- En ambos niveles se conserva la conclusión, las comprobaciones esenciales y las advertencias de alcance. El detalle matemático no se elimina: queda disponible en Avanzado.

La etapa 2 (precarga y comportamiento de la unión) mantiene su selector Guiado/Avanzado y el mismo motor geométrico. La etapa 1 verifica resistencia directa del sujetador; la etapa 2 analiza la interacción elástica de una unión precargada. Ninguna sustituye a la otra y un resultado favorable de la etapa 1 no valida por sí solo la unión completa.

**Limitación de la ruta Guiada:** asumir rosca en el plano cortante no significa que sea la configuración real ni la más desfavorable en todos los casos. Si la geometría del montaje no está confirmada, el resultado debe interpretarse como predimensionamiento condicionado y no como liberación para fabricación.


## 8.10 Experiencia progresiva de la etapa 2: precarga y comportamiento de la unión

- **Guiado:** evita solicitar áreas efectivas del camino de carga a tensión. Utiliza el método sustituto de zona comprimida, con hipótesis geométricas visibles y resultado rotulado como aproximado.
- **Avanzado:** permite inspeccionar y editar dos capas, espesores, módulos y ángulo de expansión. Por defecto conserva el método aproximado de Guiado; así cambiar de nivel no obliga a inventar áreas efectivas ni interrumpe el cálculo.
- **Camino de carga explícito 1D:** es una opción especializada dentro de Avanzado. Solo al seleccionarla se muestran y exigen las áreas efectivas reales por tornillo y las posiciones de los planos de carga. Si esos datos no se conocen, no se debe seleccionar este método.
- Con datos efectivos equivalentes, geometría, cargas e hipótesis iguales, Guiado y Avanzado deben entregar el mismo resultado mientras ambos usen la aproximación. El camino explícito puede diferir porque representa otro modelo físico y debe identificarse en los resultados.
- **Actualización:** el análisis se calcula al abrir la etapa, se actualiza al editar entradas y al cambiar de nivel. El botón «Calcular unión» permanece para ejecutar una verificación explícita.
- **Prueba funcional:** cambiar de nivel sin perder entradas; recalcular con el botón; cambiar un dato después del primer cálculo; confirmar que la aproximación está identificada; y comprobar que el método explícito bloquea el cálculo mientras falten áreas reales.
- **Separación de alcances:** etapa 1 comprueba resistencia estática del tornillo; etapa 2 analiza la unión precargada. Los resultados favorables de una etapa no sustituyen las comprobaciones de la otra.

**Estado:** integración y regresión automática completadas; CI y despliegue Pages exitosos. Pendiente únicamente la confirmación funcional final del usuario en la PWA publicada. La validación física por FEA/ensayo y los fenómenos excluidos permanecen fuera del alcance de esta versión.
