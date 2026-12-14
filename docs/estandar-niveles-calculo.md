# Estándar de experiencia, cálculo y documentación — CalingSuite

**Estado:** estándar obligatorio para módulos existentes y futuros  
**Versión:** 2.0  
**Alcance:** mecánica, neumática, eléctrica y control/automatización

## 1. Propósito

CalingSuite debe ayudar tanto a ingenieros como a usuarios que necesitan resolver problemas técnicos cotidianos. La complejidad matemática y normativa debe permanecer en el motor y en la documentación técnica, no convertirse en una barrera de uso.

La aplicación no será una calculadora superficial: debe conservar rigor, explicar sus resultados y permitir que un especialista inspeccione y controle el método completo.

**Principio rector: hacer accesible la ingeniería sin ocultar sus fundamentos ni fingir certeza cuando faltan datos.**

## 2. Tres niveles de experiencia

Los niveles son presentaciones distintas de un mismo modelo y motor. No son tres métodos de cálculo ni tres grados de exactitud.

### 2.1 Guiado — predeterminado

Dirigido a usuarios comunes, técnicos, estudiantes e ingenieros que desean resolver una necesidad sin dominar previamente la terminología normativa.

- Preguntar primero por el problema físico y el objetivo, no por coeficientes normativos.
- Usar lenguaje cotidiano y explicar cada dato solicitado: qué significa, dónde suele encontrarse y por qué importa.
- Solicitar únicamente datos independientes necesarios para el caso.
- Ofrecer unidades, ejemplos, catálogos y opciones habituales.
- Proponer valores solo cuando exista una base técnica defendible; identificarlos como propuestas y permitir confirmarlos o cambiarlos.
- Resolver automáticamente conversiones, geometría derivada, factores justificables y parámetros intermedios.
- Presentar un resumen de hipótesis y datos asumidos en lenguaje claro.
- Mostrar advertencias, incumplimientos, datos faltantes y limitaciones con la misma visibilidad que en los otros niveles.
- No exigir que el usuario conozca símbolos como K_v, Y_N, φ o Z_E para poder iniciar un cálculo.

### 2.2 Avanzado

Dirigido a diseñadores e ingenieros que desean controlar los parámetros del modelo.

- Exponer variables independientes, factores, materiales, condiciones de frontera y opciones del método.
- Permitir editar solo parámetros técnicamente independientes y compatibles con el modelo.
- Mostrar ecuaciones, variables intermedias, unidades y procedencia.
- Permitir comparar hipótesis y analizar sensibilidad cuando sea útil.
- No convertir resultados derivados en entradas libres sin una justificación explícita.

### 2.3 Normativo / Especialista

Dirigido a usuarios que trabajan deliberadamente con una norma, edición y método de calificación determinados.

- Identificar norma, edición, correcciones, método, cláusulas, tablas y anexos aplicables.
- Implementar el procedimiento completo que corresponda al alcance declarado; no presentar una ecuación aislada como cumplimiento integral.
- Exponer factores, criterios, condiciones de aplicación, límites, excepciones y trazabilidad.
- Registrar la fuente de cada valor y si fue calculado, tabulado, introducido o estimado.
- Validar contra ejemplos publicados, casos de referencia independientes y pruebas de límites.
- Si no se dispone de una fuente normativa verificable o faltan partes del método, etiquetar la evaluación como parcial/no evaluable. Nunca rellenar huecos con factores de otra edición sin declararlo.

Un nivel Normativo solo se habilita en un módulo cuando su implementación y documentación están completas y verificadas. No debe existir un selector que prometa un nivel que todavía no está implementado.

## 3. Reglas comunes e invariables

1. Un único motor de cálculo por modelo físico.
2. Mismos datos efectivos, unidades, hipótesis y versión del método producen los mismos resultados en Guiado, Avanzado y Normativo.
3. Cambiar de nivel nunca modifica ecuaciones ni borra datos.
4. El modo Guiado será la apertura predeterminada.
5. No inventar geometría, cargas, condiciones de operación, propiedades críticas ni criterios de aceptación.
6. Un valor propuesto debe mostrar su origen, motivo, condición de uso y posibilidad de edición.
7. La selección automática de un componente no equivale a aprobación, certificación ni garantía de vida.
8. Separar claramente resultados calculados, estimaciones, recomendaciones y verificaciones.
9. No mostrar «CUMPLE» si hay verificaciones críticas sin evaluar. Usar estados independientes y una conclusión global honesta.
10. La interfaz no debe ocultar incumplimientos, advertencias, hipótesis ni fenómenos excluidos.
11. Los cálculos deben usar unidades coherentes y mostrar unidades en entradas, resultados y ecuaciones.
12. Las ecuaciones críticas deben vivir en motores puros o servicios de cálculo probables/testeables, no dispersas entre controladores visuales.
13. Una revisión normativa debe registrar edición y fecha de revisión de fuentes; las actualizaciones no deben cambiar silenciosamente resultados históricos.
14. Si dos métodos válidos producen resultados diferentes, explicar el método seleccionado y permitir comparación solo cuando ambos estén implementados correctamente.

## 4. Captura inteligente y procedencia de datos

Clasificar cada dato relevante como:

- **Introducido:** dato proporcionado por el usuario.
- **Catálogo / fabricante:** dato publicado en catálogo o ficha identificada.
- **Normativo:** dato tomado de una norma identificada, edición y referencia concreta.
- **Calculado:** resultado derivado por el motor.
- **Propuesto / estimado:** hipótesis sugerida, con explicación y confirmación cuando sea crítica.
- **No definido:** dato aún desconocido.

Para cada dato propuesto o externo conservar, cuando corresponda: fuente, fabricante, documento, edición/revisión, tabla o sección, fecha de consulta, unidad original, conversión aplicada y notas de aplicabilidad.

Los datos críticos no definidos deben bloquear la verificación que dependa de ellos. La aplicación puede calcular resultados parciales independientes, pero debe identificarlos como parciales.

## 5. Explicación para todos los usuarios

Cada módulo debe incluir una explicación en dos capas:

- **Explicación breve:** qué se está calculando, qué significa el resultado y qué decisión práctica ayuda a tomar.
- **Detalle técnico:** ecuaciones, símbolos, unidades, desarrollo, hipótesis y criterios.

La ayuda contextual se abre bajo demanda (por ejemplo, al pulsar «?»); no debe interrumpir automáticamente el flujo con ventanas emergentes.

Cada resultado importante debe responder:
- ¿Qué significa?
- ¿Cómo se obtuvo?
- ¿Qué datos influyeron más?
- ¿Con qué límite o criterio se compara?
- ¿Qué no está contemplado?
- ¿Qué debe comprobar el usuario antes de fabricar, instalar o poner en servicio?

## 6. Contrato mínimo de cada módulo

### Entradas
- Objetivo del cálculo y aplicación.
- Datos físicos independientes.
- Unidades, rangos y ejemplos.
- Procedencia y criticidad.
- Ayuda contextual.

### Método
- Nombre y versión del modelo.
- Ecuaciones y definiciones.
- Hipótesis y condiciones de frontera.
- Referencias y trazabilidad de parámetros.
- Justificación de factores propuestos.

### Resultados
- Resultados principales en lenguaje claro.
- Unidades y desglose técnico.
- Estado por verificación: **CUMPLE**, **NO CUMPLE**, **NO EVALUABLE** o **ADVERTENCIA**.
- Conclusión global que no oculte verificaciones pendientes.
- Datos faltantes, sensibilidad y recomendaciones prudentes.

### Documentación
- Alcance y usos previstos.
- Casos no cubiertos.
- Fuentes primarias y secundarias.
- Ediciones y fechas.
- Validaciones numéricas reproducibles.
- Historial de cambios del modelo.

## 7. Referencias y jerarquía de fuentes

Priorizar, según el tema:

1. Normas oficiales y documentos normativos vigentes, con edición identificada.
2. Manuales y catálogos oficiales de fabricantes.
3. Textos técnicos reconocidos y literatura revisada.
4. Artículos técnicos, universidades y organismos profesionales.
5. Fuentes secundarias, solo como apoyo y nunca como sustituto silencioso de una norma.

No citar una página comercial como si fuera la norma completa. No atribuir a una edición ecuaciones o tablas que solo se verificaron en otra. Si la fuente no es accesible, registrar la limitación y no afirmar conformidad.

Cada módulo tendrá una sección visible «Método y referencias» y un documento técnico dentro de `docs/`. Las referencias deben estar cerca de la ecuación o propiedad que respaldan, además de listarse al final.

## 8. Arquitectura de software

Separar:

1. **Caso / datos:** entradas físicas y configuración.
2. **Resolución:** unidades, catálogos, normalización y parámetros derivados.
3. **Motor puro:** ecuaciones, verificaciones y resultados estructurados.
4. **Presentación:** Guiado, Avanzado y, cuando esté listo, Normativo.
5. **Documentación:** explicaciones, fuentes, hipótesis, validaciones y limitaciones.

El nivel de experiencia es una preferencia de interfaz, no una variable física. La salida del motor debe ser independiente de la vista.

## 9. Aplicación por especialidad

El patrón es común, pero las variables y criterios son propios de cada disciplina.

- **Mecánica:** geometría, materiales, cargas, apoyos, cinemática, resistencia, rigidez, vida, estabilidad y fabricación cuando aplique.
- **Neumática:** carga, movimiento, geometría del mecanismo, presión real disponible, fuerza, velocidad, caudal, consumo, válvulas y tuberías.
- **Eléctrica:** alimentación, potencia, instalación, conductores, caída de tensión, protecciones, puesta a tierra y normativa local aplicable.
- **Control y automatización:** proceso, secuencia, entradas/salidas, sensores, actuadores, temporización, estados, enclavamientos y condiciones de fallo.

No forzar el mismo formulario ni los mismos supuestos entre disciplinas. Compartir principios de experiencia, trazabilidad y calidad.

## 10. Aplicación a módulos existentes

La adaptación debe preservar motores y resultados ya validados. No se reescribirá una ecuación solo para cambiar la interfaz.

- **Ejes:** convertir la captura de apoyos, cargas y material en un flujo Guiado que explique cómo obtener los datos; conservar el control geométrico y de cargas en Avanzado. Mostrar claramente que la verificación actual es estática nominal y no cubre fatiga, concentradores ni velocidad crítica.
- **Rodamientos:** Guiado debe pedir aplicación, cargas, rpm, vida objetivo y entorno en términos comprensibles; seleccionar referencias de catálogo solo con datos trazables. Avanzado expone factores X/Y/X₀/Y₀, límites y datos del fabricante. No declarar vida modificada ISO 281 si no se implementa.
- **Tornillería y uniones:** Guiado debe separar la selección/resistencia básica de la unión precargada y pedir geometría/carga de forma comprensible. Avanzado expone clase, áreas, precarga, rigideces y camino de carga. La evaluación geométrica NASA debe conservar sus restricciones explícitas.
- **Engranes rectos:** Guiado debe centrarse en potencia, velocidad, relación, aplicación y geometría conocida o propuesta justificadamente. Avanzado expone módulo, dientes, ancho, materiales, factores y admisibles. El cálculo Lewis y la ecuación de contacto preliminar no se deben etiquetar como calificación AGMA completa. El nivel Normativo AGMA solo se habilitará cuando se disponga de referencias suficientes para implementar y validar la edición seleccionada de extremo a extremo.

## 11. Incorporación de módulos futuros

Antes de publicar un módulo nuevo se debe completar:
- definición de problema y usuario objetivo;
- modelo físico y dominio de validez;
- selección de método y referencias;
- motor independiente de la interfaz;
- experiencia Guiada y Avanzada;
- explicación de variables y resultados;
- validación independiente y pruebas de límites;
- documentación de fuentes, hipótesis y limitaciones.

El nivel Normativo se agrega como etapa especializada independiente cuando la evidencia y validación estén completas.

## 12. Criterios de aceptación

Un módulo se considera alineado cuando:
- abre en Guiado;
- ofrece Avanzado sin pérdida de datos;
- el mismo caso resuelto entrega resultados idénticos entre niveles;
- los datos y propuestas tienen procedencia;
- no inventa datos críticos;
- explica resultados en lenguaje claro y ofrece desarrollo técnico;
- muestra estados parciales y limitaciones;
- mantiene referencias verificables y edición;
- dispone de pruebas reproducibles;
- no promete un alcance normativo superior al realmente implementado.


## 13. Estándar visual y de interacción compartido

Todos los módulos deben sentirse parte de una misma suite, no como calculadoras independientes con convenciones distintas.

- Mantener la estructura visual común de CalingSuite: navegación lateral consistente, área de trabajo clara, encabezados y secciones numeradas, paneles de entrada y resultados, jerarquía tipográfica y espaciado uniforme.
- La navegación lateral conserva su propio desplazamiento; el contenido principal no debe provocar desplazamientos horizontales. En pantallas pequeñas se usa navegación móvil y los formularios/resultados se apilan de forma legible.
- Mantener el diseño responsive para escritorio, tablet y móvil, incluyendo ventanas de poca altura.
- Usar nombres comprensibles primero y el símbolo técnico después, por ejemplo: «Diámetro del eje (d)». Las unidades deben estar explícitas y visibles junto al dato.
- Conservar términos universales como RPM, voltaje, corriente, diámetro y longitud; explicar los términos especializados.
- La ayuda contextual se solicita mediante «?» y debe funcionar con ratón, teclado y tacto. No abrir explicaciones emergentes automáticamente.
- Los controles, botones, estados, tablas, diagramas y resultados deben mantener los patrones visuales comunes. No introducir estilos aislados sin necesidad funcional.
- Los resultados deben conservar el formato común: conclusión/estado visible, magnitudes principales con unidades, verificaciones, procedimiento y referencias.
- Las ilustraciones y diagramas deben representar el modelo físico y actualizarse con los datos cuando corresponda; deben incluir leyendas, ejes, unidades y convenciones claras. Un dibujo esquemático no debe aparentar precisión geométrica que no tiene.
- Mantener legibilidad, contraste y áreas táctiles adecuadas. No sacrificar información técnica importante para compactar la pantalla.

## 14. Protocolo obligatorio de pruebas colaborativas

Cada módulo nuevo y cada adaptación sustancial de un módulo existente debe probarse por dos vías: validación técnica automatizada y prueba funcional conjunta entre el asistente y el usuario. Un módulo no se declara terminado solo porque compile o pase GitHub Actions.

### 14.1 Responsabilidades

**Asistente**
- Implementar el módulo y preparar casos de prueba reproducibles.
- Ejecutar pruebas unitarias, de integración, sintaxis y validación disponibles.
- Revisar resultados esperados mediante cálculo independiente o referencias verificables.
- Revisar los tres niveles de uso disponibles, las unidades, las advertencias y las referencias.
- Publicar cambios y comprobar GitHub Actions y despliegue antes de afirmar que están listos.
- Preparar casos concretos para que el usuario pruebe el comportamiento en la aplicación publicada.

**Usuario**
- Probar el flujo real desde la perspectiva de uso y diseño.
- Introducir los valores de los casos acordados en la aplicación publicada.
- Compartir resultados, capturas o comportamientos observados.
- Confirmar si el flujo resulta comprensible y si la aplicación responde correctamente a la necesidad práctica.

La prueba del usuario no sustituye la validación matemática; la validación matemática no sustituye la prueba de uso real.

### 14.2 Ciclo de aceptación

1. Definir el alcance y los casos representativos antes de cerrar el módulo.
2. Implementar motor, interfaz, documentación y referencias.
3. Ejecutar pruebas automatizadas y comparar al menos un caso con una referencia o cálculo independiente.
4. Publicar una versión candidata y comprobar que el despliegue terminó correctamente.
5. Probar conjuntamente en la aplicación: caso nominal, caso límite o inválido, y caso que produzca advertencia o «No evaluable».
6. Revisar que Guiado sea entendible sin conocimientos normativos y que Avanzado conserve el control técnico.
7. Corregir discrepancias y repetir las pruebas afectadas.
8. Registrar resultados, versión/commit y estado final de aceptación.

### 14.3 Matriz mínima por módulo

- **Matemática:** caso nominal, unidades/conversiones, límites, entradas inválidas y comparación independiente.
- **Física/ingeniería:** hipótesis, sentido de fuerzas/movimientos, condiciones de frontera y coherencia dimensional.
- **Interfaz:** navegación, captura, ayudas, cambio de nivel sin pérdida de datos, responsive y legibilidad.
- **Resultados:** estados CUMPLE/NO CUMPLE/NO EVALUABLE, advertencias, desglose y conclusión.
- **Fuentes:** referencias accesibles, edición correcta y procedencia de parámetros.
- **Publicación:** pruebas CI y despliegue completados.

### 14.4 Criterio de cierre

Un módulo queda **implementado** cuando el código está integrado; **validado técnicamente** cuando sus pruebas y referencias pasan; y **aceptado conjuntamente** cuando el usuario y el asistente han completado el ciclo funcional. Estos estados no deben confundirse.

No pedir al usuario que decida ecuaciones, factores o interpretaciones normativas que requieren especialización. El asistente debe investigar, seleccionar y justificar el método técnicamente defendible, y explicar las decisiones. Consultar al usuario únicamente por datos de su aplicación, preferencias funcionales o decisiones que no puedan inferirse con seguridad.
\n\n## 11. Vigencia de los resultados y recálculo\n\n- Después de ejecutar un cálculo, cualquier modificación de una entrada, selección, condición de apoyo, material, unidad que afecte los valores o parámetro del modelo debe marcar los resultados previos como **desactualizados**.\n- La interfaz debe mostrar el aviso: **«Los datos cambiaron. Pulsa Calcular y verificar para actualizar los resultados.»** El aviso debe permanecer visible hasta que el usuario ejecute nuevamente el cálculo.\n- No se deben presentar resultados anteriores como si correspondieran a las entradas nuevas. Cuando exista actualización automática, debe quedar claro si el resultado ya fue recalculado; el botón de cálculo explícito se conserva como acción verificable.\n- Este comportamiento es transversal y obligatorio para todos los módulos existentes y futuros, incluidos los que se incorporen a mecánica, neumática, electricidad y control.\n- Un cambio de modo de experiencia que no altere los datos efectivos no invalida el cálculo. Los cambios de unidad que solo conviertan la representación sin modificar la magnitud física tampoco deben invalidarlo.\n- Si el cálculo falla, mostrar el error y no conservar un estado de cumplimiento anterior como resultado vigente.\n

## 15. Precisión numérica y conversión de unidades

- En campos de captura y geometría mostrar **hasta 4 decimales**; preferir 3 cuando la resolución del dato lo permita. Quitar ceros decimales innecesarios y no introducir separadores de miles en `input[type=number]`.
- Conservar internamente la magnitud con su precisión completa en unidades de cálculo. Redondear **solo la presentación**, nunca los datos físicos para una conversión, las ecuaciones, el equilibrio, ni la validación de seguridad.
- Al alternar mm/in (o cualquier unidad), no reinterpretar como dato editado el valor redondeado que acabamos de mostrar: únicamente actualizar el valor canónico cuando el usuario modifique realmente el campo.
- Los resultados pueden mostrar la precisión técnica adicional necesaria (por ejemplo, tolerancias muy pequeñas, errores de equilibrio o propiedades geométricas); no esconder errores numéricos reales por aplicar un redondeo cosmético.
- Al programar o revisar los módulos actuales, aplicar esta regla uniformemente y añadir pruebas de cambio de unidad ida/vuelta, valores cercanos a extremos y conservación del equilibrio.
