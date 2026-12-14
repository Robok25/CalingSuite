# Módulo 05 · Cadenas de transmisión

**Estado:** módulo base aceptado funcionalmente por el usuario; selector de catálogo Tsubaki implementado; pendiente de validación funcional de la ampliación.  
**Modelo:** `roller-chain-drive-v1`  
**Alcance:** transmisión de potencia por cadena de rodillos de paso corto entre dos catarinas, ejes paralelos, operación continua y geometría idealizada.

## 1. Objetivo y límites

El módulo calcula geometría y cinemática de una transmisión de cadena. La verificación de capacidad requiere potencia admisible publicada por el fabricante para la referencia, número de hileras, velocidad del piñón, dientes y lubricación aplicables. El motor no infiere capacidad a partir de resistencia última a tracción.

No se declara conformidad integral con ISO 606 ni ASME B29.1: esas normas respaldan características dimensionales y mecánicas de cadenas/catarinas, pero la selección de potencia debe seguir la tabla y procedimiento del fabricante.

## 2. Entradas y procedencia

- Potencia transmitida, velocidad de entrada, paso de cadena, dientes de ambas catarinas y distancia entre centros: datos introducidos.
- Factor de servicio: propuesta seleccionable en Guiado (1.00 suave, 1.30 moderado, 1.50 alto) y editable en Avanzado. Los valores son una simplificación orientativa de la tabla general Tsubaki para motor/turbina; deben confirmarse con la tabla específica de la aplicación.
- Número de hileras: introducido. No se aplica un multiplicador universal de capacidad por hileras.
- Potencia admisible: dato de fabricante introducido con referencia obligatoria. La referencia debe identificar serie/tamaño, número de hileras, dientes, rpm y lubricación.
- Longitud medida y número de pasos medidos: opcionales, introducidos; la elongación es informativa y no tiene criterio de aceptación universal.

## 3. Ecuaciones

Con paso (p), número de dientes (z), velocidad (n), distancia entre centros (C), potencia (P):

- Diámetro primitivo: (d=p/\sin(\pi/z)).
- Relación: i = z₂/z₁ = n₁/n₂.
- Velocidad de cadena: v = p·z₁·n₁/60, usando p en metros y v en m/s.
- Par: T = 9550·P/n, con P en kW, n en rpm y T en N·m.
- Fuerza tangencial transmitida: Ft = 1000·P/v, con P en kW y v en m/s.
- Longitud aproximada en pasos: (L_p=2C/p+(z_1+z_2)/2+((z_2-z_1)^2/(4\pi^2))(p/C)).
- Longitud comercial de predimensionamiento: redondeo hacia arriba al siguiente número par de pasos. Se invierte la ecuación de longitud para recalcular la distancia entre centros compatible con la longitud seleccionada.
- Potencia de diseño: Pd = P·Ks. Solo se compara con la potencia admisible de catálogo correspondiente a las condiciones declaradas.

La ecuación de longitud es una aproximación geométrica de transmisión abierta de dos catarinas; no incluye tensor, guía, flecha de cadena, ajuste de montaje ni tolerancias de fabricante.

## 4. Criterios de evaluación

- Geometría: calculable con entradas físicas válidas.
- Capacidad: evaluable únicamente con potencia admisible de fabricante y fuente trazable. Si falta, estado **NO EVALUABLE**.
- Si P_diseño ≤ P_admisible, la comparación de capacidad introducida resulta **CUMPLE** dentro de ese dato y alcance; si no, **NO CUMPLE**.
- El módulo no declara aceptación integral de la transmisión por una comparación aislada de potencia.

## 5. Hipótesis y limitaciones

- Dos catarinas, cadena abierta, ejes paralelos, alineados, sin tensor ni guía.
- Paso corto de cadena de rodillos; la selección final debe verificar serie/estándar compatible (ANSI/ASME o ISO/DIN), dimensiones de catarina, ancho y tipo de eslabón.
- La fuerza tangencial es la diferencia ideal de tensiones de ramales para transmitir potencia; no es la carga radial total del eje ni incluye tensión de ramal flojo, peso propio, pretensión o dinámica.
- No se calculan fatiga detallada, presión de articulación, desgaste de bujes, lubricación, temperatura, corrosión, vibración, cargas de arranque/frenado, cargas laterales, desalineación, guardas ni seguridad de máquina.
- Eslabones acodados y reducciones de capacidad por conectores especiales quedan fuera del alcance; se redondea a pasos pares.
- El número de hileras se registra, pero no se convierte en un multiplicador genérico de capacidad.
- La elongación de desgaste se informa, pero no se califica sin el límite de inspección aplicable del fabricante y de la aplicación.

## 6. Fuentes

1. ISO, **ISO 606:2015**, *Short-pitch transmission precision roller and bush chains, attachments and associated chain sprockets*, 4.ª edición, agosto 2015; confirmada en 2021. Alcance: dimensiones, tolerancias, medición de longitud, precarga, resistencia mínima a tracción y resistencia dinámica. https://www.iso.org/standard/61232.html
2. ASME, **ASME B29.1-2011 (R2022)**, *Precision Power Transmission Roller Chains, Attachments, and Sprockets*. Alcance: dimensiones generales, tolerancias, intercambiabilidad y geometría de dientes de catarina. https://www.asme.org/codes-standards/find-codes-standards/precision-power-transmission-roller-chains-attachments-and-sprockets
3. Tsubakimoto Chain, **Drive Chain & Sprockets, ver. 2**, catálogo técnico. Tablas de potencia admisible por serie, dientes y rpm, condiciones de lubricación y procedimientos de selección. https://tt-net.tsubakimoto.co.jp/lib/catalog/C_CDC_EN/book/data/all_page.pdf
4. Tsubakimoto Chain, *General Selection Method for Roller Chain Selection*. Condiciones de selección, factor de servicio, potencia de diseño, dientes y comprobación con tablas de capacidad. https://en.tt-net.tsubakimoto.co.jp/tecs/engd/cdc/engd_cdc_sen_ipn.asp
5. Tsubakimoto Chain, *Chain elongation inspection*. Método de medición y consideraciones de desgaste. https://en.tt-net.tsubakimoto.co.jp/tecs/engd/cdc/engd_cdc_tri_tkn.asp

## 7. Validación

Caso reproducible base:
- P = 2.2 kW; n1 = 1450 rpm; p = 12.7 mm; z1 = 19; z2 = 57; C = 500 mm; Ks = 1.30.
- Relación = 3.000; n2 = 483.333 rpm.
- Diámetros primitivos = 77.1593 mm y 230.5412 mm.
- Velocidad de cadena = 5.83142 m/s.
- Par de entrada = 14.4897 N·m; par de salida ideal = 43.4690 N·m.
- Fuerza tangencial ideal = 377.267 N.
- Longitud geométrica = 117.669 pasos; selección par = 118 pasos (1498.6 mm).
- Distancia entre centros recalculada = 502.125 mm.
- Potencia de diseño = 2.86 kW. Sin tabla de fabricante trazable, capacidad = **NO EVALUABLE**.

Las 14 pruebas automatizadas comparan los resultados con expresiones independientes, verifican cierre de potencia/par/fuerza, longitud inversa, redondeo de pasos, capacidad trazable, desgaste informativo y entradas inválidas.

## 8. Estado de aceptación

- Implementado: pendiente confirmación de CI y despliegue.
- Validado técnicamente: pendiente ejecución de pruebas automatizadas en GitHub Actions.
- Aceptado conjuntamente: pendiente prueba del usuario en la PWA.

## 9. Selector de catálogo Tsubaki (ampliación)

El selector inicial incluye referencias dimensionales BS/DIN (serie B, GT4 Winner) y ANSI (G8) de Tsubaki, incluyendo RS25 ANSI y los tamaños estándar publicados. Al elegir un modelo, la aplicación completa automáticamente el paso nominal y conserva la referencia seleccionada. Para modelos sin tabla de potencia integrada, la capacidad permanece NO EVALUABLE; no se extrapolan tablas entre tamaños, familias ni fabricantes.

La primera tabla de potencia integrada es **Tsubaki RS08B**, cadena BS/DIN de paso 12.70 mm. La lookup inicial cubre únicamente piñón de 19 dientes, lubricación B, velocidad del piñón entre 1000 y 4000 rpm y una, dos o tres hileras. La velocidad se resuelve usando la columna tabulada inmediatamente inferior o igual a la velocidad de entrada; para 1450 rpm se utiliza la columna 1400 rpm (9.43 kW por hilera simple). Para cadenas de dos y tres hileras se aplican los factores publicados 1.7 y 2.5, respectivamente. No se aplica factor genérico a cuatro hileras.

**Fuente de potencia:** Tsubaki, *Drive Chains & Sprockets*, sección Standard Roller Chains, BS/DIN, RS08B, tabla “Maximum kilowatt ratings”, fila 19 dientes, columnas 1000–4000 rpm; tabla “Multi-strand factors”; tabla “Lubrication systems and methods”. https://en.tsubaki.ph/assets/Tsubaki-Drive-Chains-and-Sprockets.pdf#page=62

**Fuente de dimensiones BS/DIN:** Tsubaki, Standard Roller Chain product specifications. https://tsubaki.es/productos/drive-chain/standard

**Fuente de dimensiones ANSI:** Tsubaki, ANSI Single Pitch Standard Chain. https://en.tsubaki.in/products/chain/attachment-chain/ansi-standard-attachment-chain/ansi-single-pitch-standard/

El usuario debe confirmar la lubricación real y verificar las condiciones de montaje/servicio antes de usar la comparación. La potencia de catálogo no constituye por sí sola una aceptación integral de la transmisión.

## Corrección de selección inicial del catálogo

La lista BS/DIN ahora preselecciona RS08B, que es la referencia con tabla de potencia integrada, en lugar del primer modelo RS05B. La familia ANSI preselecciona RS40 como referencia de 12.70 mm. La lubricación no se preselecciona automáticamente: debe confirmarse físicamente. Para RS08B la tabla de potencia solo es válida con piñón de 19 dientes, lubricación B y velocidad dentro del intervalo tabulado; fuera de esas condiciones se mantiene NO EVALUABLE. Los resultados muestran explícitamente el modelo y paso seleccionados.
