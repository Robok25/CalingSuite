# Módulo 06 · Bandas y poleas

**Estado:** primera etapa implementada; validación técnica automatizada en curso y aceptación funcional del usuario pendiente.  
**Modelo:** `v-belt-drive-open-v1`.  
**Alcance de esta etapa:** transmisión abierta de dos poleas con bandas trapezoidales clásicas o estrechas, geometría y cinemática idealizadas, y comparación opcional de capacidad corregida de fabricante.

## 1. Alcance y decisiones

Se inicia con bandas trapezoidales porque son una aplicación industrial general y permiten establecer una base geométrica y de selección clara. Las bandas síncronas/dentadas, Poly-V, planas, variadores y transmisiones con poleas tensoras se incorporarán como métodos separados; no se deben mezclar sus criterios de capacidad ni sus diámetros de referencia.

El selector distingue fabricante, línea comercial y sección. **Gates Hi-Power II se limita a A, B, C, D y E**, que son las secciones publicadas en el catálogo industrial vigente consultado; no se ofrece Z en esa línea dentro de este catálogo. Gates Super HC y Truflex tienen familias separadas. Optibelt VB S=C PLUS incluye Y/6, Z/10, A/13, B/17, C/22, D/32 y E/40. La sección no equivale a una referencia comercial completa: la designación final depende también de longitud, construcción y código de pedido. Se conserva entrada manual para productos no incluidos.

## 2. Entradas y procedencia

- Potencia transmitida y rpm motriz: introducidas.
- Diámetros de referencia de las poleas: introducidos; deben corresponder al sistema de referencia del fabricante (datum/effective), no mezclarse con diámetro exterior.
- Distancia entre centros o longitud de referencia: introducida.
- Factor de servicio: propuesta editable en Avanzado; el valor Guiado es una hipótesis orientativa y no sustituye las tablas de aplicación del fabricante.
- Número de bandas: introducido.
- Potencia admisible corregida por banda y fuente: dato de fabricante introducido. Debe corresponder al perfil, diámetro menor, rpm, longitud, ángulo de contacto y aplicación.
- La capacidad base de una banda sin factores de corrección no es suficiente para declarar CUMPLE.

## 3. Ecuaciones

Para transmisión abierta, diámetros de referencia d y D (D ≥ d) y distancia entre centros C:

- Relación ideal: i = D/d = n₁/n₂.
- Velocidad lineal: v = π·d·n₁/60, con d en metros.
- Par: T = 9550·P/n, con P en kW y n en rpm.
- Fuerza tangencial ideal: Ft = 1000·P/v.
- Longitud aproximada: L = 2C + π(D+d)/2 + (D−d)²/(4C).
- Ángulo de contacto en polea menor: θ = 180° − 2 asin((D−d)/(2C)).
- Potencia de diseño: Pd = P·Ks.
- Capacidad total comparada: Pcap = número de bandas × potencia admisible corregida por banda.

Si se especifica una longitud datum de banda, la ecuación aproximada se invierte para calcular una distancia nominal compatible. La entrada avanzada es longitud datum, no longitud efectiva. Las longitudes efectivas de las fichas comerciales se muestran como datos independientes; no se convierten ni se usan para recalcular centros sin una relación dimensional documentada para esa sección y sistema de poleas. Las ecuaciones son predimensionamiento; para fabricación/compra se debe usar la longitud de referencia y tolerancias de la norma/fabricante.

## 4. Criterios de evaluación

- Geometría: evaluable si las dimensiones son físicamente válidas.
- Capacidad: Gates Hi-Power II sección A, tamaños A43–A83, con D34, factores D26/D45, KL de tabla 50 y tolerancia de longitud D21; A85–A180 muestran rating calculado, pero la capacidad final queda **NO EVALUABLE** por falta de tolerancia de centro aplicable. Otras familias/perfiles requieren rating corregido y fuente trazable.
- CUMPLE solo significa que la capacidad total documentada supera la potencia de diseño bajo las condiciones declaradas; no certifica vida, tensión, adherencia ni montaje.
- No se infiere capacidad de un perfil por una tabla de otro fabricante o familia.

### Diámetro mínimo de polea

Para Gates Hi-Power II se incorporan los mínimos recomendados de diámetro datum menor por sección: A 76.2 mm, B 137.16 mm, C 228.6 mm, D 330.2 mm y E 533.4 mm. Fuente: *Gates Heavy Duty V-Belt Drive Design Manual*, tabla C4, mínimo recomendado para ranura estándar. Para Optibelt VB S=C PLUS se incorporan los valores publicados por perfil: Y/6 28 mm, Z/10 50 mm, A/13 71 mm, B/17 112 mm, C/22 180 mm, D/32 355 mm y E/40 500 mm. No se extrapolan estos valores a otras líneas/fabricantes. Los diámetros Gates de bandas estrechas se publican como exteriores en la fuente consultada, por lo que no se comparan con las entradas datum de este módulo hasta incorporar la conversión adecuada.

### Referencias comerciales verificadas

El selector incluye tamaños Gates Hi-Power II A43–A180 con longitud datum y factor KL de tabla 50 del manual 14995-A. A51 (producto 90022051) y A52 (90022052) además tienen fichas oficiales con longitudes interior, efectiva y exterior. Sus longitudes datum son A51 = 52.3 in (1328.42 mm) y A52 = 53.3 in (1353.82 mm). Para los demás tamaños se muestra la designación y longitud datum del manual, sin inventar SKU ni longitudes comerciales no verificadas. El módulo compara esa longitud datum nominal con la longitud geométrica calculada y calcula la distancia entre centros teórica que correspondería a la referencia seleccionada. La comparación es nominal y no sustituye tolerancias, recorrido de ajuste, tensión ni confirmación de montaje. La longitud efectiva de la ficha se muestra separada y no se usa en la ecuación datum.

### Capacidad Gates Hi-Power II · sección A

Para los tamaños A43–A180 con KL publicado en tabla 50, se calcula potencia admisible por banda con la fórmula D34 del manual Gates 14995-A: `Hp = d·r·[K1 − K2/d − K3·(d·r)² − K4·log10(d·r)] + KSR·r`. Se usan K1–K4 de tabla D40, KSR de tabla D45 según relación, Kφ de tabla D26 según arco de contacto y factor de longitud KL específico de cada tamaño según tabla 50. Para sección A en polea de ranura estándar, el diámetro de paso para D34 se toma como diámetro datum + 0.25 in conforme a tabla D17. Los HP se convierten a kW con 0.7457. La capacidad se muestra por banda individual y se multiplica por el número de bandas introducido. La ecuación se contrastó independientemente con la tabla 18 del manual 14995-A (edición 2001): para A, 1425 rpm y diámetro datum 4.0 in, la potencia básica tabulada es 3.37 hp y el add-on a relación ≥1.51 es 0.32 hp; D34 reproduce esos valores dentro del redondeo de tabla.

La interpolación de Kφ no se usa: se toma el siguiente valor tabulado de `(D−d)/C`, de forma conservadora. La relación de velocidad debe caer en uno de los intervalos D45; fuera de ellos la capacidad no se evalúa. La referencia de catálogo también debe coincidir nominalmente con la geometría: se compara el centro calculado con el centro real dentro de ±0.35 in (±8.89 mm), límite de tabla D21 para longitudes Hi-Power II de 35–85 in. Esta tolerancia se aplica a A43–A83; para A85–A180 no se declara compatibilidad ni capacidad final automática. Estar dentro del límite no sustituye el recorrido necesario para montaje, tensado y retensado.

No se extrapolan estos factores a otras longitudes, secciones, familias ni fabricantes. La fórmula y factores de fabricante no constituyen una certificación de producto ni una selección final de Gates.

## 5. Hipótesis y limitaciones

- Dos poleas, transmisión abierta, ejes paralelos, sin polea tensora.
- Velocidades y pares ideales; no se incluye deslizamiento, creep ni pérdidas.
- No se calcula tensión inicial, tensión de ramal tenso/flojo completa, carga radial sobre ejes/rodamientos, vibración, resonancia, flexión inversa, fatiga, temperatura, contaminación, conductividad, tolerancias, desalineación ni protección de máquina.
- El ángulo de contacto se informa; no se usa un factor universal para corregir capacidad.
- Diámetros de referencia y longitud deben usar el sistema dimensional que corresponda al producto seleccionado. No se intercambian diámetro exterior, datum y primitivo.
- La capacidad Gates se evalúa automáticamente para tamaños A43–A83 sección A, dentro de rangos documentados. A85–A180 no reciben verificación final de ajuste por falta de tolerancia D21 aplicable; se muestra NO EVALUABLE. Otros perfiles/familias requieren rating corregido y fuente trazable.

## 6. Fuentes

1. ISO, **ISO 4184:2025**, *Belt drives — Classical and narrow V-belts — Lengths in datum system*, 3.ª edición, octubre 2025. https://www.iso.org/standard/88704.html
2. ISO, **ISO 4183:2026**, *Belt drives — Classical and narrow V-belts — Grooved pulleys (system based on datum width)*, 4.ª edición, enero 2026. https://www.iso.org/standard/88705.html
3. Gates, *Industrial Power Transmission Catalog*, sección **Hi-Power II & Hi-Power II PowerBand**, identifica las secciones clásicas A, B, C, D y E y sus designaciones comerciales. https://www.gates.com/content/dam/gates/home/knowledge-center/resource-library/catalogs/power-transmission-catalog.pdf
4. Gates, ficha oficial **Hi-Power II Belts**, muestra el producto y referencias de compra por sección (ejemplo A51) y confirma las secciones A–E. https://www.gates.com/us/en/power-transmission/v-belts/banded-v-belt.p.9002-000000-000000.v.9002-02043.html
5. Gates, *Heavy Duty V-Belt Drive Design Manual*, publicación 14995-A, septiembre 2010. Fórmula D34 y tablas D17, D26, D40, D45 y D21; tabla 18 de 2001 usada como verificación independiente. https://www.gates.com/content/dam/documents-library/catalogs/heavy-duty-vbelt-drive-design-manual-en.pdf
6. Gates, *Heavy Duty V-Belt Drive Design Manual*, publicación 14995-A, mayo 2001. Incluye tabla de tamaños Hi-Power II; A51 = 52.3 in datum y A52 = 53.3 in datum. https://files.catalogds.com/domains/gates.pt/pdf/drivedesign_heavyduty.pdf Incluye selección, factores de servicio, secciones, longitudes, potencia por banda, correcciones de ángulo y longitud. https://files.catalogds.com/domains/gates.pt/pdf/drivedesign_heavyduty.pdf
7. Gates, *Light Power & Precision Drive Design Manual*. Fuente de futura etapa síncrona; incluye GT3, HTD y bandas dentadas, tablas de longitud y potencia/torque. https://www.gates.com/content/dam/documents-library/catalogs/light-power-and-precision-manual.pdf
8. Optibelt, *Technical Manual V-Belts*. Referencia técnica complementaria para selección, cálculo, tensado, carga de eje y mantenimiento. https://pdf.directindustry.com/pdf/optibelt/technical-manual-v-belts/14255-469045.html

Referencias comerciales Gates verificadas: [A51 · producto 90022051](https://www.gates.com/us/en/power-transmission/v-belts/banded-v-belt.p.9002-000000-000000.v.9002-02051.html) y [A52 · producto 90022052](https://www.gates.com/us/en/power-transmission/v-belts/banded-v-belt.p.9002-000000-000000.v.9002-02052.html). Las fichas oficiales reportan longitud interior, efectiva y exterior. El manual de diseño Gates 14995-A, tabla de tamaños Hi-Power II sección A, reporta A51 = 52.3 in datum y A52 = 53.3 in datum: https://files.catalogds.com/domains/gates.pt/pdf/drivedesign_heavyduty.pdf (tabla en página impresa 6).

## 7. Validación

Caso base automatizado: P=2.2 kW, n₁=1450 rpm, d=100 mm, D=200 mm, C=500 mm, Ks=1.30, dos bandas. La longitud aproximada se calcula con la ecuación abierta y la velocidad de salida ideal es 725 rpm. La capacidad no se evalúa sin rating corregido y fuente.

Las pruebas comparan longitud con cálculo independiente, invierten la longitud para recuperar centros, comprueban cierre potencia/fuerza, evalúan estados de capacidad, rechazan entradas no físicas, verifican secciones y mínimos de polea, y contrastan la ecuación Gates D34 con tabla 18, varios factores KL, tamaños de catálogo y límites de tolerancia.

## 8. Estado

- Implementado: geometría, cinemática, Guiado/Avanzado, catálogo de perfiles, tamaños Gates A43–A180 con KL, SKU oficiales A51/A52 y rating Gates D34 para A43–A83.
- Validado técnicamente: CI `49323589169` SUCCESS; sintaxis y 16 pruebas del motor correctas, incluida la comparación independiente de D34 contra la tabla 18 Gates 14995-A y pruebas de catálogo A43–A180.
- Aceptado conjuntamente: pendiente validación funcional del usuario.
