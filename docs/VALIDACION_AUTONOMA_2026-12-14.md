# CalingSuite · Validación autónoma integral de módulos · 14 diciembre 2026

## Resultado y alcance

**APROBADA** la batería de regresión automática para la cobertura actualmente implementada en los 12 módulos mecánicos; **no es certificación normativa integral** de todos los diseños posibles. Los modelos indican CUMPLE/NO CUMPLE/NO EVALUABLE/VERIFICACIÓN PARCIAL según los criterios específicos de su cálculo. Los límites de cobertura restantes están en [AUDITORIA_COBERTURA_MODULOS.md](./AUDITORIA_COBERTURA_MODULOS.md) y [AVANCE_COBERTURA_AUTONOMA_2026-12-14.md](./AVANCE_COBERTURA_AUTONOMA_2026-12-14.md).

### Evidencia de CI por commit de corrección Ejes 018e173d

- [Todas las pruebas numéricas de los módulos](https://github.com/Robok25/CalingSuite/actions/runs/49415701540): **SUCCESS**.
- [Chromium responsive + integración anterior + nueva batería integral](https://github.com/Robok25/CalingSuite/actions/runs/49415701598): **SUCCESS**.
- [Publicación GitHub Pages](https://github.com/Robok25/CalingSuite/actions/runs/49415701609): **SUCCESS**.

### Escenarios de usuario ejecutados automáticamente

La batería `tests/regression-browser-all.mjs` abre cada tarjeta real de la suite en Chromium, interactúa con el formulario y comprueba los resultados.

| # | Módulo | Escenarios automáticos comprobados |
|---|---|---|
| 01 | Ejes | Ejemplo precargado con dos apoyos, cálculo, esfuerzo equivalente, campos técnicos ocultos en Guiado y visibles en Avanzado. |
| 02 | Rodamientos | Cálculo base y espectro de dos etapas, introducción de fuente técnica, retorno a carga constante. |
| 03 | Tornillería | 4 × M10, 2 × 2, paso 80 mm, Fx=4000 N y Mz=100 N·m; cortante crítico ≈1349.19 N, equilibrio de momento, retorno Mz=0 con cortante 1000 N/tornillo. |
| 04 | Engranes | Ejecución guiada y avanzada, visualización de Lewis/AGMA y estado de verificación parcial. |
| 05 | Cadenas | Carga de catálogo y desgaste: longitud medida mayor al límite documentado produce NO CUMPLE; sin fuente de desgaste produce NO EVALUABLE. |
| 06 | Bandas | Reducción 1450→725 rpm y multiplicación 1450→2900 rpm al cambiar polea motriz. |
| 07 | Resortes | Activación de Goodman; Sse/Ssu vacíos impiden evaluar fatiga; con propiedades introducidas aparece el análisis; regreso Guiado desactiva Goodman. |
| 08 | Vigas | Botón Calcular en ambos modos y desglose de cortante transversal. |
| 09 | Soldaduras | 2 filetes, garganta 5/√2 mm, Mz=100 N·m produce τmáx≈17.261 MPa y Mz=0 produce τ≈14.142 MPa; vista de momento y regreso Guiado. |
| 10 | Mecanismos | Biela-manivela guiada y avanzada (aceleración α); cuatro barras en Avanzado con punto P desplazado a 60 mm y 20 mm. |
| 11 | Columnas | Rectángulo 50×100 mm, L2000 mm, P50 kN, Kx1; Ky2 produce Pa67.487 kN, Ky1 produce Pa269.949 kN; Ky0 produce NO EVALUABLE. |
| 12 | Placas | Selector visible desde Guiado, parche 125–375×75–225 mm activando Avanzado, área 37,500 mm² y carga 112.5 N, zona fuera de límites NO EVALUABLE, regreso a presión en toda la placa. |

### Validación de interfaz y estabilidad

- `tests/layout-browser.mjs`: 12 módulos más las dos calculadoras del módulo Mecanismos, tanto Guiado como Avanzado, a 1440/900/390/320 px. Comprueba que no aparezca desplazamiento horizontal de la página ni controles fuera del panel.
- `tests/interaction-browser.mjs`: otros 10 recorridos previos de las ampliaciones técnicas. Sigue ejecutándose.
- `tests/regression-browser-all.mjs`: 12 recorridos adicionales con estados de fallo y regreso al modo base, e inspección de excepciones JS durante la navegación completa.
- `.github/workflows/validate-all.yml`: revisión sintáctica de módulos JS/ESM y todas las pruebas numéricas `node --test tests/*.test.mjs`.
- El control automático se ejecuta en cada cambio de código o formulario relevante, junto con el despliegue estándar del proyecto.

### Incidencia detectada y corregida durante esta validación

**Ejes:** el código utilizaba `toLocaleString('es-MX')` para producir el atributo `value` de `input[type=number]` en posiciones de apoyos, cargas y conversión mm/in. Números como 1000 mm podían representarse como `1,000.000`, que el navegador rechaza como entrada numérica y puede dejar el apoyo sin posición. Se introdujo `inputNum()` que produce únicamente números sin separador de millares, reservando `fmt()` para resultados de lectura. Confirmado por Chromium: tras el cambio, el cálculo de Ejes y los 12 recorridos completos pasan.

### Restricciones que permanecen fuera del alcance de la validación

La aceptación automática cubre **los casos modelados y las condiciones incluidas en las pruebas**, no pruebas de carga reales, tolerancias de fabricación o validación por un ingeniero responsable. No declara completos los módulos que aún tienen verificaciones NO EVALUABLE o PARCIALES. En particular: fatiga y entallas de ejes; vida de rodamientos modificada, lubricación y montajes; fallas de placa, agujeros, roscas y precarga de grupos de tornillos; análisis AGMA/ISO integral de engranajes; tensiones, lubricación y vida de transmisiones; vida S-N de resortes; estabilidad local y lateral de vigas/columnas; metal base y soldaduras fuera del plano; fuerza/dinámica real de mecanismos; placas con apoyos distintos a los cuatro bordes simplemente apoyados.

**Conclusión:** los recorridos y verificaciones automáticas pendientes de esta fase se ejecutaron y aprobaron; las familias físicas aún no implementadas no pueden considerarse validadas.
