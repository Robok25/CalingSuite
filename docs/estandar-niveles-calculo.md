# Estándar de niveles de cálculo — CalingSuite

## Objetivo

Toda calculadora de CalingSuite ofrecerá dos experiencias de uso sobre un único modelo físico y un único motor de cálculo:

- **Guiado (predeterminado):** solicita los datos que normalmente conoce el usuario, propone valores normalizados cuando exista una base técnica para hacerlo y explica qué necesita y por qué.
- **Avanzado:** expone los parámetros técnicos relevantes del modelo y permite modificarlos cuando la metodología admita esa modificación.

Los niveles no son dos métodos de cálculo ni dos grados de rigor. Cambian la presentación, la asistencia y el control de entradas; no cambian silenciosamente las ecuaciones.

## Principios obligatorios

1. Un único motor de cálculo por modelo. No duplicar ecuaciones entre niveles.
2. Mismos datos efectivos + mismas hipótesis = mismos resultados en ambos niveles.
3. El modo Guiado será la opción inicial para un módulo nuevo.
4. Los valores automáticos deben ser visibles y tener procedencia identificable.
5. Ningún dato geométrico o de operación crítico se inventará para completar el formulario.
6. Los valores propuestos se etiquetarán como estimados y requerirán confirmación cuando afecten significativamente el resultado.
7. Los datos de catálogo/norma mostrarán fabricante, norma, edición o fuente cuando corresponda.
8. Los parámetros calculados por la aplicación serán de solo lectura, salvo que exista una razón técnica para permitir una sustitución manual.
9. Cambiar de nivel conservará todas las entradas. Volver a Guiado no borrará ajustes avanzados; indicará si alguno queda fuera de la vista.
10. Ambos niveles mostrarán resultados, unidades, estado de verificación, hipótesis, advertencias y limitaciones. El modo Guiado no ocultará un incumplimiento.
11. El resultado debe distinguir entre dato introducido, dato normalizado, dato calculado y dato estimado.
12. La selección automática de un componente no equivale a una aprobación de diseño ni a una certificación.

## Clasificación de datos

Cada entrada y resultado tendrá una de estas procedencias:

- **Introducido:** proporcionado directamente por el usuario.
- **Normalizado / catálogo:** obtenido de una norma o catálogo identificado.
- **Calculado:** obtenido por el motor a partir de otras entradas.
- **Estimado / propuesto:** sugerencia basada en una hipótesis explícita que el usuario debe revisar.
- **No definido:** dato necesario que todavía no se conoce; debe bloquear o limitar el cálculo según su criticidad.

## Comportamiento de los niveles

### Guiado

- Agrupar las entradas por intención física: aplicación, geometría, cargas y condiciones de operación.
- Usar listas y catálogos para selecciones comunes.
- Mostrar unidades junto a cada campo y ejemplos cuando ayuden.
- Explicar brevemente por qué se solicita cada dato.
- Proponer valores únicamente cuando exista una regla o fuente defendible.
- Mostrar parámetros técnicos secundarios en un resumen de hipótesis, sin ocultar los que sean críticos.
- Ofrecer acceso contextual a Avanzado.

### Avanzado

- Exponer los parámetros que gobiernan el modelo y sus hipótesis.
- Permitir edición solo de variables físicamente independientes y técnicamente justificadas.
- Mostrar variables intermedias, factores, ecuaciones y procedencia de datos.
- Señalar incompatibilidades y rangos fuera de la metodología.
- Evitar campos editables para resultados derivados; usar lectura y desglose.

## Arquitectura de software

Cada módulo separará cuatro responsabilidades:

1. **Modelo de datos:** entradas físicas independientes y configuración del caso.
2. **Resolución de datos:** catálogos, valores normalizados, conversiones y parámetros derivados.
3. **Motor:** ecuaciones, verificaciones y resultados; independiente del modo visual.
4. **Presentación:** formularios Guiado/Avanzado y documentación del procedimiento.

El selector de nivel será una preferencia de interfaz del módulo/caso, no un parámetro físico. El modo no debe alterar el resultado numérico.

Los módulos deben exponer una función de cálculo pura (o equivalente) que reciba un caso ya resuelto y devuelva resultados estructurados. La interfaz no debe contener ecuaciones críticas dispersas entre controladores de campos.

## Contrato mínimo de resultados

Cada cálculo debe poder presentar:

- Entradas y unidades.
- Procedencia de cada dato.
- Hipótesis del modelo.
- Ecuaciones y procedimiento.
- Resultados intermedios y finales.
- Criterios de aceptación y factores de seguridad, cuando apliquen.
- Estado: cumple, no cumple, no evaluable o advertencia.
- Limitaciones y fenómenos no considerados.
- Referencias técnicas y versión de los datos de catálogo.

## Aplicación por especialidad

El estándar es transversal, pero cada disciplina define sus propios datos críticos y criterios:

- **Mecánica:** geometría, materiales, cargas, apoyos, cinemática, resistencia, rigidez, vida y estabilidad.
- **Neumática:** carga, movimiento, geometría del mecanismo, presión disponible, actuadores, caudal y consumo.
- **Eléctrica:** alimentación, potencia, longitud, instalación, conductores, caída de tensión, protecciones y normativa aplicable.
- **Control y automatización:** proceso, entradas/salidas, secuencia, sensores, actuadores, temporización, estados y condiciones de fallo.

No se debe forzar el mismo formulario ni la misma lógica de ayuda entre disciplinas; se comparte el patrón de experiencia y el contrato de datos/resultados.

## Plan de implementación

### Fase 1 — Estándar y piloto
- Adoptar este documento como contrato común.
- Implementar el selector y la separación presentación/motor en Tornillería y uniones.
- Completar el modelo de rigidez de miembros con geometría de placas, arandelas y apoyos antes de presentar el cálculo de unión como modelo geométrico.
- Mantener las limitaciones explícitas: inicialmente unión coaxial, simétrica y sin prying ni momentos.

### Fase 2 — Módulos mecánicos existentes
- Adaptar Ejes y Rodamientos.
- Verificar casos de referencia y equivalencia entre Guiado y Avanzado.
- Revisar las entradas por procedencia y criticidad.

### Fase 3 — Módulos nuevos
- Aplicar el estándar desde el diseño inicial de cada módulo.
- No habilitar una calculadora nueva hasta documentar sus hipótesis, fuentes, validaciones y límites.

## Criterios de aceptación

Un módulo cumple el estándar cuando:

- Abre por defecto en Guiado.
- Permite cambiar a Avanzado sin perder datos.
- No duplica el motor ni cambia las ecuaciones por modo.
- Produce resultados idénticos con el mismo caso resuelto.
- Identifica procedencia y estado de los datos.
- No completa silenciosamente entradas críticas.
- Expone advertencias, hipótesis y limitaciones en ambos modos.
- Tiene casos de validación reproducibles y referencias técnicas.
