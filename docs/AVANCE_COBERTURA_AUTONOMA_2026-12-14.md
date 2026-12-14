# CalingSuite · Ampliación autónoma de cobertura · 2026-12-14

## Criterio de aceptación

Las pruebas anteriores validadas por el usuario se conservan como **regresión de casos específicos**; las funciones nuevas se incorporan únicamente si pasan los ensayos automáticos numéricos y de interfaz. **DISPONIBLE** significa que un módulo puede abrirse, no que permite un cálculo integral de cualquier máquina. La leyenda *VERIFICACIÓN PARCIAL* debe mantenerse cuando faltan modos de fallo o condiciones de servicio.

La auditoría maestra está en [AUDITORIA_COBERTURA_MODULOS.md](./AUDITORIA_COBERTURA_MODULOS.md). Las funcionalidades implementadas en esta intervención:

| Módulo | Nueva cobertura funcional | Comprobaciones automatizadas | Limitaciones que NO quedan resueltas |
|---|---|---|---|
| 01 Ejes | Selector Guiado y Avanzado, valores de referencia y resultado de estática **nominal parcial**; cargas responsive móviles sin scroll lateral | Chromium visual, pruebas previas de ejes | Ejes escalonados, chaveteros, fatiga, Kt/Kf, velocidad crítica, diseño completo |
| 02 Rodamientos | Dos etapas de carga dinámica equivalente y RPM: vida L10 por carga media **ponderada por revoluciones**, fuentes manuales obligatorias; separa carga pico para criterio estático | `bearing-duty.test.mjs`, pruebas ISO 281 ya existentes, Chromium | No calcula automáticamente Pi desde Fr/Fa de cada etapa; vida modificada, confiabilidad, lubricación, montaje |
| 03 Tornillería | Grupo de filas/columnas bajo fuerza cortante + momento excéntrico Mz en el plano, reparto elástico y perno crítico | `bolt-group.test.mjs`, rigidez unión existente, Chromium | Placas/agujeros, precarga bajo distribución excéntrica, cargas fuera del plano, fatiga, fallos de roscas |
| 04 Engranes | Resultado ahora expresa explícitamente **CUMPLE · VERIFICACIÓN PARCIAL** y no sugiere certificación AGMA completa | Pruebas Lewis/contacto ya existentes | AGMA/ISO contacto y flexión con factores de vida y confiabilidad aplicados, lubri­cación, servicio, engranes no rectos |
| 05 Cadenas | Límite de elongación permitido y fuente del fabricante para evaluar desgaste medido; sin fuente queda NO EVALUABLE | `chains.test.mjs` con aceptación/rechazo y sin fuente | Catálogos para todos los tipos, lubricación real, desgaste de articulaciones, tensores, altas dinámicas, fatiga |
| 06 Bandas | Polea motriz menor o mayor: reducciones y multiplicaciones; ratings utilizan RPM de polea pequeña | `belts.test.mjs` velocidades, par y catálogos previos | Poleas tensoras, tensión de montaje, otras familias (sincrónicas/Poly-V), vida y reacciones |
| 07 Resortes | Cargas cíclicas Fmin/Fmax y cribado Goodman con resistencias Sse y Ssu **documentadas**; sin ellas NO EVALUABLE | `springs.test.mjs` tensiones y límites | Vida finita S-N, vibraciones, temperatura, relajación y producción |
| 08 Vigas | Cortante transversal para geometrías conocidas, método VQ/It y límites preliminares; perfiles manuales sin detalles de alma quedan NO EVALUABLE | `beams.test.mjs` fórmulas, sobrecarga y regresión | Pandeo lateral-torsional, aplastamiento, estabilidad local, norma integral |
| 09 Soldaduras | Grupo de cordones paralelos bajo momento Mz en plano con método vectorial elástico, sección crítica y J | `welds.test.mjs` inercia y momentos, Chromium | Metal base, excentricidad fuera del plano, cordones en patrones arbitrarios, fatiga |
| 10 Mecanismos | Punto P del acoplador para cuatro barras: posición, velocidad y aceleración, con coordenadas locales u,v | `fourbar.test.mjs` cuerpo rígido y cierre, Chromium | Dinámica/inercia, reacciones, fuerzas, pares, diseño por fatiga y desgaste |
| 11 Columnas | Kx y Ky distintos en Avanzado para longitudes efectivas por plano | `columns.test.mjs` ejes, regresión, Chromium | E7 local, E4 flexotorsional, segundo orden, interacción con momento |
| 12 Placas | Presión uniforme en parche rectangular X1..X2,Y1..Y2 en Avanzado, serie Navier completa | `plates.test.mjs` equivalencia de área total, simetría y validación, Chromium | Bordes empotrados/libres, cargas concentradas, ménsulas, placas gruesas y conexiones |

## Pruebas y aseguramiento de interfaz

- `.github/workflows/validate-all.yml`: sintaxis JS/ESM y `node --test tests/*.test.mjs` para **todas** las pruebas numéricas de la suite.
- `.github/workflows/validate-layout.yml`: Playwright Chromium a **1440, 900, 390, 320 px**, Guiado/Avanzado, márgenes de campos y ausencia de desbordamiento; también `tests/interaction-browser.mjs` para flujos nuevos del modo Avanzado.
- Motores originales conservan entradas y salidas de cálculo cuando los nuevos parámetros opcionales están deshabilitados; esta compatibilidad es objeto de regresiones.
- `sw.js`: incremento de caché PWA para asegurar que los motores nuevos estén disponibles offline.

## Próximas familias de trabajo que requieren su propio estudio y validación

1. **Placas/estructuras:** bordes mixtos y empotrados, placa espesa con cortante, reacciones y diseños de ménsulas; no reutilizar arbitrariamente la serie Navier de bordes simplemente apoyados.
2. **Ejes y uniones:** concentraciones y fatiga verificables, tornillos con prying/aplastamiento, soldaduras excéntricas fuera de plano, verificación de materiales base.
3. **Vigas y columnas:** pandeo lateral-torsional/local y tensiones combinadas con normas y condiciones de apoyo específicas.
4. **Transmisiones:** ampliar fichas de fabricantes sin extrapolar capacidades, fatiga de engranajes, tensores/cargas de ejes y montaje real.
5. **Mecanismos y resortes:** dinámica con masa, fuerzas, pares y ciclos de vida; cuando no existan datos físicos certificados, mostrar NO EVALUABLE.

**El cierre de esta intervención se refiere a estas ampliaciones comprobadas, no a la certificación funcional integral de los 12 módulos.**
