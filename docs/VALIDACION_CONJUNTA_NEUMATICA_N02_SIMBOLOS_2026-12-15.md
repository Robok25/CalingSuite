# CalingSuite · N02 · Símbolo neumático 5/2 y validación conjunta

**15 de diciembre de 2026 · Pruebas de simbología y cálculos N02 aceptadas por el usuario.**

## Cambio visual

El apartado **03 · Esquema neumático del circuito** ahora presenta un diagrama funcional de una válvula direccional 5/2, siguiendo la convención gráfica de **ISO 1219-1** en forma simplificada:

- Dos cuadros contiguos = **dos posiciones de la válvula**, no dos válvulas.
- Cinco puertos externos: **1 (P)** aire de alimentación; **2 (A)** cámara posterior del cilindro; **4 (B)** cámara del vástago; **3 (R)** escape de A; **5 (S)** escape de B.
- **Monoestable, valor por defecto:** accionamiento por solenoide Y1, retorno por resorte. En reposo, 1(P)→4(B) y 2(A)→3(R). Energizada Y1, 1(P)→2(A) y 4(B)→5(S).
- **Biestable, variante ilustrativa:** dos solenoides Y1/Y2, sin posición de reposo supuesta. La opción cambia **solo la simbología**, no selecciona un producto ni modifica la física calculada.
- El esquema incluye fuente de aire, líneas A/B, cilindro doble efecto, escapes, texto de accesibilidad y leyenda de cada puerto.
- **Ampliar esquema** permite desplazar el dibujo dentro de su panel en móviles sin provocar desplazamiento horizontal de toda la página.
- El diagrama **no** representa FRL, regulación de caudal, silenciadores, pérdidas ni el circuito efectivamente diseñado por el usuario.

Fuentes de comparación:
- [HAFNER · capítulos de esquemas ISO 1219 de distribuidores](https://hafner-pneumatik.com/knowledge-base-pneumatics/basics-training-course/Chapter-5/)
- [HAFNER · Esquemas 5/2 y símbolos](https://hafner-pneumatik.com/media/8e/e1/b4/1729516149/Chapter_5_-_Schemes_of_directional_control_valves_-_ISO-symbols.pdf)
- [ISO 1219-1 · Símbolos gráficos para sistemas de potencia fluida](https://www.iso.org/search.html?q=ISO%201219-1)

## Regla de validación de CalingSuite

**Una prueba automatizada aprobada NO equivale a módulo aceptado.** El asistente ejecuta regresiones internas, documenta entradas y salidas esperadas y el usuario verifica directamente en la PWA en su navegador. Se comparan resultados, diseño visual, responsive y comprensibilidad; sólo después de la confirmación explícita del usuario se da por validado el módulo.

## Casos para validar N02 juntos

### Prueba 1 · Simbología de la válvula

1. Abrir **Ingeniería neumática → 02 · Caudal, válvulas y velocidad**.
2. En **03 · Esquema neumático del circuito**, seleccionar **5/2 monoestable · solenoide y resorte**.
3. Confirmar visualmente **dos cuadrados**, bobina **Y1 a la izquierda**, resorte **a la derecha**, fuente de aire, cilindro doble efecto y cinco puertos **1(P), 2(A), 4(B), 3(R), 5(S)**.
4. Cambiar a **5/2 biestable · doble solenoide**: debe aparecer **Y2** a la derecha en lugar del resorte; el texto debe indicar que no se presupone reposo.
5. Pulsar **Ampliar esquema** y **Volver a vista completa**. En teléfono no debe surgir desplazamiento horizontal de toda la aplicación.
6. **No** deben cambiar los valores ni estados de los cálculos al seleccionar mono/biestable.

### Prueba 2 · Cálculo de referencia

| Campo tal como aparece en N02 | Valor |
|---|---:|
| Diámetro del pistón (D) | 50 mm |
| Diámetro del vástago (d) | 20 mm |
| Carrera (S) | 300 mm |
| Presión manométrica (p) | 6 bar |
| Tiempo de avance | 1 s |
| Tiempo de retroceso | 1 s |
| Ciclos completos | 10 ciclos/min |
| Margen de caudal | 1.3 |
| Presión atmosférica absoluta (Avanzado) | 1.01325 bar |
| Caudal nominal de catálogo | Sin llenar |

Pulsar **Calcular y verificar**. Resultados esperados con redondeo de pantalla:

| Resultado | Valor esperado |
|---|---:|
| Caudal requerido con margen | **318.02 NL/min** |
| Caudal avance | **244.63 NL/min** |
| Caudal retroceso | **205.49 NL/min** |
| Consumo promedio | **75.02 NL/min** |
| Avance objetivo | **300.0 mm/s** |
| Retroceso objetivo | **300.0 mm/s** |
| Tiempo de movimiento | **2.00 s** |
| Tiempo disponible por ciclo | **6.00 s** |
| Estado | **VERIFICACIÓN PARCIAL · VÁLVULA NO EVALUABLE** |

Nota: **300 mm/s es la velocidad objetivo derivada de tiempo introducido, no la velocidad real predicha**.

### Prueba 3 · Ciclo físicamente incompatible

Sin cambiar geometría, presión ni ciclos/minuto, introducir **tiempo de avance = 4 s** y **retroceso = 4 s**. El tiempo total de movimiento será **8.00 s**, mayor que los **6.00 s** disponibles por ciclo. Resultado: **NO CUMPLE · TIEMPOS DE CICLO**.

### Prueba 4 · Conexión N01 → N02

En **N01 · Cilindros**, calcular con D 50, d 20, carrera 300 y presión 6 bar. Pulsar **Enviar datos a N02**, abrir N02, pulsar **Importar cilindro desde N01**. Deben aparecer exactamente **50, 20, 300, 6**, conservando los tiempos que el usuario estableció en N02. El aviso debe indicar que los datos proceden de **N01**.

### Prueba 5 · Modo Avanzado y pandeo del vástago

Entrar a **Avanzado**. La herramienta de **Estabilidad del vástago** se muestra por separado y exige E, K, longitud libre, fuerza axial y FS. No se presenta su comprobación Euler como aprobación completa del cilindro. Con **longitud libre = 100 mm**, **d = 20 mm**, **K = 1**, debe devolver **NO EVALUABLE · EULER FUERA DE ALCANCE** (esbeltez 20).

## Comprobaciones internas

- `tests/pneumatic-symbols.test.mjs`: dos posiciones, cinco puertos, acciones monoestable y biestable.
- `tests/regression-browser-all.mjs`: estados visuales, selector, botón de ampliación, N01→N02 y cálculos.
- `tests/layout-browser.mjs`: dibujo y controles visibles a 320, 390, 900 y 1440 px, desplazamiento horizontal contenido.
- `tests/pneumatic-valve.test.mjs`: regresiones numéricas originales.
- PWA caché: **v167**.

**Estado de aceptación:** el usuario confirmó expresamente que las pruebas de simbología y los resultados de N02 son correctos. La nueva mejora de navegación directa y permanencia visible de los datos importados requiere una comprobación de interfaz por separado, sin alterar la aceptación de los cálculos previamente contrastados.

## Mejora posterior · datos visibles y navegación cruzada
- En N01, junto a **Enviar datos a N02**, se ofrece **Ir a N02 · Caudal y válvulas**. Tras enviar, permanecen visibles D, d, carrera, presión y confirmación del destino.
- En N02, junto a **Importar cilindro desde N01**, se ofrece **Ir a N01 · Cilindros**. El resumen de valores importados se mantiene, indicando origen y unidades; el mensaje de confirmación aparece junto al botón en vez de reemplazar los valores.
- Ambos módulos conservan sus entradas al navegar de uno a otro durante la sesión actual. Los resultados se recalculan al reabrir, y la transferencia sigue siendo opcional y explícita.
- La nueva interfaz debe comprobarse en navegador, pero no cambia las ecuaciones neumáticas.
