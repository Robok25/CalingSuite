# CalingSuite · N03: Preparación y distribución de aire comprimido

Fecha: 15 de diciembre de 2026. **Pendiente de validación conjunta del usuario.** No altera los cálculos ni el estado validado de N01/N02.

## Propósito

Conectar N02 con el predimensionamiento de la alimentación para varios cilindros. El módulo N03 distingue:
- Demanda pico: Qpico de **un actuador** calculada por N02 (que YA incluye su margen) × número simultáneo × margen **adicional de red** (por defecto 1.0).
- Consumo promedio: consumo promedio por actuador × número total.
- Caída de presión de **un tramo equivalente**, con diámetro INTERIOR, longitud, rugosidad y pérdidas locales ΣK.
- Criterios objetivo orientativos de caída de presión y velocidad.
- Verificación de **capacidad real FRL NO EVALUABLE**: aun si el valor Q nominal introducido supera el caudal requerido, faltan curvas Δp frente a caudal y condiciones reales.

La biblioteca de tuberías incluye diámetros interiores **geométricos de referencia**, no productos certificados. Los accesorios FRL se muestran funcionalmente, sin referencias inventadas: filtro, regulador, lubricador solamente si la aplicación lo exige.

## Modelo

Hipótesis: aire ideal seco, flujo estacionario, isotermo, un solo tramo, referencia del NL a 1.01325 bar abs y 20 °C (ρref 1.204 kg/m³), Raire=287.05 J/(kg·K).

1. Flujo másico: ṁ=ρref×QN /(60 000), con QN en NL/min.
2. Sección de tubería: A=π(ID/1000)²/4.
3. Densidad de entrada: ρin=pin/(R T), presión absoluta pin=(presión manométrica + presión atmosférica)×10⁵ Pa.
4. Velocidad de entrada v=ṁ/(ρin A).
5. Reynolds Re=ṁ D/(A μ). Viscosidad dinámica aprox. 1.81×10⁻⁵ Pa·s a 20 °C, extrapolación Sutherland.
6. Factor Darcy: 64/Re para Re<2300; Haaland aproximado para turbulento (zona de transición advertida).
7. Fórmula integrada aproximada para gas isotermo y resistencia constante:
   **pin² − pout² = (f L/D + ΣK) × (ṁ/A)² × R × T**.
   Se calcula Δp=pin−pout y salida manométrica. Si pout²≤0: **NO EVALUABLE**.
8. Si Δp representa más del 10 % de la presión absoluta de entrada, la app retira la calificación de este modelo y pasa a **NO EVALUABLE** por falta de un modelo más completo.

Se presenta **VERIFICACIÓN PARCIAL · TUBERÍA PRELIMINAR** cuando los objetivos indicados se satisfacen y el modelo no excede sus límites. **Nunca equivale a aprobación de FRL, compresor, depósito, accesorios, velocidad real de actuador ni un diseño de red ramificada.**

## Transferencia N02 → N03

N02 presenta **Enviar demanda a N03** y **Ir a N03**. N03 muestra magnitudes y el nombre del módulo de origen y tiene **Importar demanda de N02** y **Ir a N02**, contiguos. Las entradas y la procedencia se conservan en la sesión. La importación solo actualiza pico, promedio, presión y presión atmosférica. Simultaneidad y geometría siguen editables.

## Validación conjunta: capturas y resultados esperados

En **Ingeniería neumática → 03 · Preparación y distribución de aire**:

| Campo real N03 | Valor |
|---|---:|
| Demanda pico por actuador | 318.02 NL/min |
| Consumo promedio por actuador | 75.02 NL/min |
| Número total de actuadores | 2 |
| Actuadores simultáneos | 1 |
| Presión de suministro | 6 bar |
| Reserva adicional de red | 1 |
| Diámetro interior del tubo | 10 mm |
| Longitud total del tramo | 5 m |
| Pérdidas locales acumuladas ΣK | 2 |
| Caída de presión admisible | 0.2 bar |
| Velocidad de aire máxima objetivo | 20 m/s |
| Rugosidad interna (Avanzado) | 0.007 mm |
| Temperatura (Avanzado) | 20 °C |
| Presión atmosférica (Avanzado) | 1.01325 bar |

Pulsar **Calcular y verificar**. Valores esperados con redondeo:

- Caudal pico conjunto: **318.02 NL/min**.
- Consumo promedio total: **150.04 NL/min**.
- Velocidad del aire (entrada): **9.75 m/s**.
- Caída de presión: **≈0.0542 bar**.
- Presión de salida: **≈5.946 bar manométricos**.
- Estado: **VERIFICACIÓN PARCIAL · TUBERÍA PRELIMINAR**.
- Validación FRL: **NO EVALUABLE**.

**Caso 2: simultaneidad imposible.** Mantener 2 actuadores e introducir 3 simultáneos. El módulo debe impedir el cálculo: «Los actuadores deben ser enteros y los simultáneos no pueden superar el total».

**Caso 3: diámetro pequeño.** Cambiar diámetro interior a 4 mm y simultáneos a 2. Debe aparecer **NO EVALUABLE · TUBERÍA FUERA DE ALCANCE**. No debe declarar CUMPLE.

**Caso 4: curva FRL ausente.** En Avanzado introducir caudal nominal de FRL = 1000 NL/min. La comparación numérica puede resultar superior a la demanda, pero **la validación FRL sigue NO EVALUABLE**.

**Caso 5: transferencia.** En N02 calcular caso previamente validado (D50, d20, carrera300, p6 bar, avance1s, retroceso1s, 10 ciclos/min, reserva1.3), pulsar **Enviar demanda a N03** y **Ir a N03**. N03 debe identificar la fuente y, al importar, completar el pico y promedio sin duplicar la reserva anterior. **Los valores y origen deben permanecer visibles al navegar de vuelta y regresar a N03.**

**Criterio de aceptación:** pruebas automáticas más revisión del usuario de cálculos y visualización. N03 permanece **pendiente de aceptación** hasta sus resultados.

## Fuentes principales
- [Festo · Air preparation: the basics](https://media.festo.com/media/107322_documentation.pdf)
- [Festo · White paper Compressed air preparation in pneumatics](https://assets.ctfassets.net/0dp0q8fwqppq/GCC0gu7v85RCwyDFtuUJ6/e5a6cc5149bfbd8a00c7e63d3d179ebf/White_Paper_-_Compressed_air_preparation_in_pneumatics.pdf)
- [Estudio técnico de pérdidas Darcy para aire comprimido](https://www.mdpi.com/2073-8994/17/12/2018)

Pruebas de regresión: `tests/pneumatic-distribution.test.mjs`, `tests/regression-browser-all.mjs`, `tests/layout-browser.mjs`. PWA v169.
