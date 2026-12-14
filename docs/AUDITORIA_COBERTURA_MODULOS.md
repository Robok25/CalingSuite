# CalingSuite · Auditoría de cobertura funcional (12 módulos)

Fecha: 14 de diciembre de 2026. Revisión de código de producción (`assets/js/`), motores de cálculo y pruebas automatizadas (`tests/`). **Esta es una revisión de inventario y brechas, NO una certificación de ingeniería, ensayo exhaustivo o verificación independiente de todas las fórmulas.**

## Qué significa "terminado"

Un módulo **no** estará marcado como funcionalmente completo hasta:
1. Tener un **alcance concreto de aplicaciones habituales** declarado y navegable. No se promete resolver literalmente toda la ingeniería del ramo.
2. Cubrir los **casos comunes** de ese alcance, con modelos alternativos cuando cambian apoyos, tipo de carga, geometría, efectos de operación o estado límite.
3. Verificar todos los **estados límite obligatorios** para declarar CUMPLE y marcar como **VERIFICACIÓN PARCIAL / NO EVALUABLE** los no cubiertos, sin aprobación general engañosa.
4. Referenciar **fuentes y ediciones de normas / catálogos** por selección de material o componente; diferenciar datos orientativos de propiedades garantizadas.
5. Disponer de **referencias numéricas independientes, límites, combinaciones, regresiones y pruebas de interfaz**, modos Guiado/Avanzado, mm/in cuando tenga sentido, ejemplos CUMPLE/NO CUMPLE/FUERA DE ALCANCE.
6. Pasar validación conjunta con casos reales, incluidas entradas fuera de rango y selección de fabricante.

## Hallazgo general

Todos los doce módulos tienen funcionalidad calculada y se pueden abrir; **ninguno está acreditado todavía como verificador integral de todas las aplicaciones que su nombre general sugiere**. Lo aprobado hasta ahora es una colección de **casos específicos**. Las pruebas de CI actuales miden la corrección de los modelos implementados, no el grado de cobertura del problema de ingeniería.

### Matriz por módulo

| Módulo | Implementado / ensayado | Brechas relevantes para casos cotidianos | Cierre de cobertura |
|---|---|---|---|
| **01 Ejes** | Eje prismático de diámetro uniforme, cargas, apoyos, cortante/momento, combinación estática y deflexión. | Ejes escalonados, ranuras/chaveteros y concentraciones Kt/Kf, fatiga por cargas rotativas, rigidez torsional y giros, flecha/ángulo en rodamientos, velocidad crítica, efectos de cargas dinámicas, integración de reacciones con rodamientos. | **ABIERTO, prioridad alta.** |
| **02 Rodamientos** | Catálogo inicial, vida básica L10 ISO 281, carga equivalente de modelos documentados, estática y límite de velocidad. | Familias distintas a casos catalogados, disposición de apoyos/fijo-flotante, cargas combinadas variables, vida modificada (lubricación, contaminación, confiabilidad), desalineación, precarga, ajuste/montaje, temperatura. No extrapolar factores sin fuente del fabricante. | **ABIERTO, prioridad alta.** |
| **03 Tornillería y uniones** | Tornillo individual con axial+cortante; subcalculadora de unión precargada, rigidez, separación y deslizamiento según hipótesis. | Grupos sometidos a momentos y excentricidad, carga excéntrica sobre placas, aplastamiento/arrancamiento y borde, extracción de rosca, fatiga, asentamiento/preload scatter, distribución no uniforme por flexión, modos de falla de placa y rosca. Distinguir claramente tornillo individual y unión completa. | **ABIERTO, prioridad alta.** |
| **04 Engranes rectos** | Geometría recta, cinemática, fuerzas, Lewis preliminar; contacto/AGMA parcial con factores documentados o manuales. | Verificación completa y trazable de flexión y picadura por vida/confiabilidad, cargas de choque, geometría y factores AGMA por catálogo, desgaste, lubricación, temperatura, calidad, socavado/corrección de perfil, engranes helicoidales/cónicos (en subcalculadoras diferentes). No convertir AGMA parcial en CUMPLE integral. | **ABIERTO, prioridad alta.** |
| **05 Cadenas** | Relación, longitud/pasos, centros, diámetro primitivo, fuerza, datos comerciales limitados y comprobación de potencia si existe capacidad documentada. | Rangos comerciales y fabricantes ampliados, servicio variable, lubricación/velocidad, número de hileras, tensiones de instalación y carga dinámica, desgaste/elongación, longitud de montaje y tensado, resistencia del eje/catarina; capacidad NO EVALUABLE sin curva válida. | **ABIERTO, prioridad media-alta.** |
| **06 Bandas y poleas** | Banda trapezoidal abierta reductora, geometría, contacto, velocidad, selección Gates parcial, capacidad cuando hay tabla aplicable. | Transmisión multiplicadora y reversible, poleas tensoras, multi-ranura/tipos de banda fuera de catálogo, tensado inicial, flexión y reacción radial de eje, deslizamiento, vida, condiciones de montaje, validación de longitud real con tensores. Bandas sincronizadas y Poly-V necesitan modelos propios. | **ABIERTO, prioridad media-alta.** |
| **07 Resortes** | Compresión helicoidal, constante k, esfuerzo estático Wahl, altura sólida, topes y cribado de pandeo. | Fatiga bajo amplitudes de carga, esfuerzo alternante/medio, vida, relajación/temperatura, tolerancias y extremos, materiales normalizados por diámetro, resonancia y vibración, efecto de guiado, casos de extensión/torsión como subcalculadoras independientes. | **ABIERTO, prioridad alta.** |
| **08 Vigas** | Método matricial, apoyos, cargas puntuales y distribuidas, deformación y esfuerzo elástico, perfiles básicos y comerciales iniciales. | Cortante y pandeo lateral-torsional, pandeo local/clasificación de secciones, conexiones/aplastamiento de apoyos, vigas biaxiales, torsión, cargas dinámicas, segundo orden cuando proceda, interacción y verificaciones de norma ASD/LRFD por forma/perfil. | **ABIERTO, prioridad alta.** |
| **09 Soldaduras** | Cordón recto de filete, garganta efectiva y fuerzas directas, resistencia estática preliminar metal de aporte. | Grupos rectangulares/circulares con torsión y momentos excéntricos, cordones mixtos, conexiones a placas, resistencia del metal base, geometría de borde, diferentes procesos y soldaduras a tope/penetración, fatiga, tamaño mínimo/máximo y reglas de fabricación. | **ABIERTO, prioridad alta.** |
| **10 Mecanismos** | Biela-manivela y cuatro barras: posiciones, velocidades y aceleraciones, cierre geométrico y singularidades. | Análisis de fuerzas/par por cargas y masas, reacciones en pivotes, fricción, interferencias, trayectorias de puntos arbitrarios/acoplador, síntesis dimensional, límites en ciclo, transmisión, análisis dinámico y verificación mecánica de eslabones. | **ABIERTO, prioridad media-alta.** |
| **11 Columnas** | Euler, ambos ejes, resistencia flexional global AISC E3 ASD, K idealizado. | Clasificación de sección y pandeo local E7, pandeo torsional/flexotorsional E4, flexocompresión H, momentos de excentricidad, análisis de estabilidad del marco/segundo orden, longitud efectiva por eje, conexiones, corrosión/materiales/perfiles reales. | **ABIERTO, prioridad alta.** |
| **12 Placas y soportes** | Placa rectangular delgada con cuatro bordes simplemente apoyados y presión uniforme; Navier, esfuerzos y flecha, avisos fuera de teoría lineal. | Bordes empotrados/libres y combinaciones, ménsulas, soportes atornillados/soldados, cargas puntuales/parciales, placa gruesa (cortante), reacción de los apoyos, flexión localizada, deflexiones grandes, perforaciones, concentración/fatiga y verificación de uniones. | **ABIERTO, prioridad inmediata.** |

### Revisión de automatización

Existentes en `tests/`: pruebas específicas de vigas, rodamientos, transmisión por cadenas/bandas/engranes, resortes, columnas, placas, soldaduras, mecanismos y rigidez de unión atornillada, más `layout-browser.mjs`. Estas pruebas NO acreditan por sí solas el funcionamiento de escenarios todavía no implementados. La revisión responsive prueba campos fuera de contenedor, **no** todas las combinaciones de UI, accesibilidad o flujos de usuario.

### Problemas de producto detectados

- **Etiquetas de disponibilidad:** `mechanicalTools` marca los 12 módulos como `DISPONIBLE`; esto debe interpretarse como "se puede abrir", **no** "verificador completo". Mostrar por separado **COBERTURA EN DESARROLLO** y el alcance actual en la tarjeta/ficha.
- **Nombres generales:** nombres como "Placas y soportes" o "Uniones soldadas" pueden sugerir más casos que los implementados; añadir subtítulo con el tipo de cálculo y una lista de casos disponibles / próximos.
- **Estados finales:** CUMPLE debe ir siempre asociado al estado límite/sistema analizado. Si alguna comprobación importante no se ejecuta, usar VERIFICACIÓN PARCIAL o NO EVALUABLE y mostrar exactamente qué falta.
- **Datos comerciales:** no suponer que un perfil, polea, rodamiento, cadena o factor aplica fuera de las fichas o tablas documentadas. Incorporar metadatos de procedencia y rango.

## Orden propuesto de ejecución

**Bloque A — Corregir expectativas y asegurar conclusiones (antes de extender cálculos):**
- Publicar esta matriz dentro del repositorio y reflejar la cobertura parcial en tarjetas y pantallas.
- Hacer inventario de cada criterio de aceptación, campo obligatorio y caso NO EVALUABLE.
- Añadir pruebas para *falsos CUMPLE*: geometría fuera de alcance, falta de factor de catálogo, fatiga no revisada, cargas con momentos omitidos, mecanismos singulares.

**Bloque B — Terminar el módulo 12 por familias:**
1. Placa delgada con presión uniforme y **otras restricciones de borde** (modelos documentados, no reinterpretar fórmula de Navier actual).
2. Placas tipo ménsula / voladizo y cargas puntuales o parciales (modelos validados, limitaciones explícitas).
3. Soportes conectados por tornillería/soldadura, con excentricidad y reacciones; verificar uniones o indicar NO EVALUABLE.
4. Casos de placa gruesa/deflexiones grandes: agregar modelo apropiado o declarar no admitidos y ofrecer derivación a análisis estructural; no simular cumplimiento.

**Bloque C — Riesgo elevado de falsa aprobación:** ejes (fatiga y concentradores), vigas (cortante/inestabilidad), columnas (pandeo local e interacción), uniones (momentos y metal base), soldaduras (grupos excéntricos).

**Bloque D — Catálogos, vida y condiciones de servicio:** rodamientos, engranes, cadenas, bandas, resortes, mecanismos, con pruebas diferenciadas por modelo.

## Plan mínimo de pruebas para cada nueva familia

Cada implementación debe incluir: un caso de referencia numérica independiente con fuente, caso admisible, caso reprobado, caso fuera de alcance/no evaluable, variación de material y unidades, cambio Guiado/Avanzado, botón Calcular, actualización y persistencia de resultados, representación con cotas, prueba de UI en 1440/900/390/320 px. Añadir análisis de sensibilidad y límites físicos, especialmente en cambios de estado y transiciones de modelo.

## Estado global de auditoría

**Revisión del código y matriz de brechas completadas. Cierre funcional integral pendiente para los 12 módulos.** No significa que las 12 calculadoras actuales den resultados incorrectos; significa que no existe evidencia suficiente para afirmar que cubren todos los casos habituales sugeridos por cada nombre.
