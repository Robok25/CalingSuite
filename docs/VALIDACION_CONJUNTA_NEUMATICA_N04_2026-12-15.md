# CalingSuite · N04 · Compresor y depósito de aire · Validación conjunta

**15 de diciembre de 2026. Estado: EN PRUEBAS INTERNAS, pendiente de validación manual del usuario.**

N04 sigue a N01 cilindro → N02 demanda por carrera → N03 distribución → N04 capacidad y reserva. El módulo no modifica las fórmulas previamente aceptadas.

## Alcance del cálculo

- Comparación preliminar de **FAD útil** (aire libre realmente entregado por el compresor a la presión de servicio) frente al **consumo promedio de la red**, con fracción de disponibilidad documentada.
- **Reserva necesaria** de un depósito para un **pulso rectangular único** de demanda pico. Se descuenta el aporte del compresor durante el pulso, cuando dicho aporte está disponible.
- Capacidad geométrica de depósito, aire libre recuperable entre dos presiones manométricas, presión mínima en consumidor (si hay pérdida de red documentada), y tiempo orientativo para recuperar el déficit a demanda promedio.
- Los modos **Guiado** y **Avanzado** muestran diferentes parámetros. El motor usa los mismos criterios numéricos.
- Los datos importados de N03 **se muestran con un máximo de cuatro decimales**; la precisión interna no se elimina por mostrar redondeo. La información de procedencia y los botones de navegación permanecen visibles.

### Hipótesis y ecuaciones

Referencia NL a las condiciones declaradas en módulos anteriores. Para presión manométrica en bar, presión atmosférica absoluta en bar, volumen del depósito en L, caudal en NL/min:

```text
FAD disponible = FAD de ficha × fracción de disponibilidad
Déficit pico [NL/min] = máx(0, Qpico - FAD disponible)
Aire libre de déficit [NL] = déficit pico × duración [s] / 60
Aire libre entre presiones [NL] = Vdepósito [L] × (pAlta - pBaja) / pAtm
V requerido [L] = aire de déficit × pAtm/(pAlta - pBaja) × factor
Tiempo de recarga [s] = déficit [NL] / (FAD disponible - Qpromedio) × 60
```

Tiempo de recarga solo si el denominador es positivo; cuando el déficit es cero, tiempo cero. Es una estimación isotérmica y supone que el compresor funciona durante el pulso y la recarga según la fracción disponible. No representa arranques/h, variaciones de temperatura, perfiles de presión real, ramales, fugas o controles.

**Clasificación:** NO CUMPLE condiciones operativas cuando no alcanza el FAD promedio, no alcanza la reserva de pulso, presión mínima en consumidor (si evaluable) o hay una presión de ficha declarada inferior a la operación. En otros casos, **VERIFICACIÓN PARCIAL · RESERVA PRELIMINAR**; nunca CUMPLE recipiente certificado.

### Seguridad y cumplimiento

Un depósito es un **recipiente sujeto a presión**: esta app NO determina ni valida espesores, materiales, soldadura, esfuerzos, alivio, inspección y pruebas, categorización, potencia del compresor, consumo eléctrico ni selección comercial. No fabricar, modificar ni instalar un depósito usando únicamente este cálculo. En México consultar **NOM-020-STPS-2011**, condiciones de operación y reglamentación aplicable. El ingreso de presión máxima de catálogo es **una comparación numérica**, jamás certificación. Esquema con manómetro, alivio y drenaje es solo funcional.

Fuentes: [Atlas Copco · Compressed Air Distribution](https://www.atlascopco.com/en-ee/compressors/wiki/compressed-air-articles/compressed-air-distribution), [CAGI · Compressed Air System Design](https://www.cagi.org/assets/documents/pdfs/handbook/Chapter%204%20handbook_Final2021.pdf), [Diario Oficial · NOM-020-STPS-2011](https://sidof.segob.gob.mx/notas/5229908).

## Caso 1 · Referencia con volumen suficiente

En **Ingeniería neumática → 04 · Compresor y depósito**, introducir:

| Campo (etiqueta real de N04) | Valor |
|---|---:|
| Demanda pico de la red | 318.02 NL/min |
| Consumo promedio de la red | 150.04 NL/min |
| Caudal útil FAD del compresor | 200 NL/min |
| Duración de la demanda pico | 30 s |
| Volumen nominal del depósito | 100 L |
| Presión alta del depósito | 8 bar |
| Presión baja del depósito | 6.5 bar |
| Presión requerida en el actuador | 6 bar |
| Caída de presión estimada en distribución | 0.0542 bar |
| Fracción de FAD disponible (Avanzado) | 1 |
| Margen adicional de volumen (Avanzado) | 1.2 |
| Presión atmosférica absoluta (Avanzado) | 1.01325 bar |

**Resultados esperados al pulsar Calcular y verificar:**
- Estado **VERIFICACIÓN PARCIAL · RESERVA PRELIMINAR**.
- FAD útil: **200.00 NL/min**.
- Aire libre de déficit durante pulso: **59.01 NL**.
- Volumen de depósito requerido: **47.83 L**.
- Aire libre de reserva disponible: **148.04 NL**.
- Tiempo de recuperación de reserva: **70.9 s**.
- Banda de presión: **1.50 bar**.
- Presión estimada en actuador a presión baja: **6.4458 bar manométricos**, mayor que 6 bar de referencia.
- Capacidad ante consumo promedio y pulso: **CUMPLE · SOLO PROMEDIO** y **CUMPLE · SOLO RESERVA**.
- **Certificación del depósito**: **NO EVALUABLE · REQUIERE EQUIPO CERTIFICADO**.

## Caso 2 · Compresor insuficiente

Cambiar solo **Caudal útil FAD del compresor = 100 NL/min** y mantener Qpromedio 150.04 NL/min.

Esperado: **NO CUMPLE · CONDICIONES OPERATIVAS**, aviso que el compresor no cubre el consumo promedio y **Tiempo de recuperación de reserva = NO EVALUABLE**.

## Caso 3 · Depósito demasiado pequeño

Restablecer FAD = 200 NL/min y cambiar **Volumen nominal del depósito = 20 L**.

Esperado: **NO CUMPLE · CONDICIONES OPERATIVAS**. Volumen requerido sigue siendo ≈47.83 L.

## Caso 4 · Presiones inválidas y límites de fabricante

Restablecer depósito a 100 L. Cambiar **Presión baja = 8 bar** con alta 8 bar. Debe impedir el cálculo: «La presión alta debe superar a la baja».

En Avanzado volver a presión baja 6.5, introducir **Presión máxima admisible del depósito = 7 bar** manteniendo alta 8. Debe indicar **NO CUMPLE · CONDICIONES OPERATIVAS**. Con valor 10 bar puede indicar superior por comparación, pero **Certificación del depósito** continúa **NO EVALUABLE**.

## Caso 5 · Transferencia N03 → N04

En N03 usar el caso validado: Qpico por actuador 318.02 NL/min, Qpromedio 75.02 NL/min, dos actuadores, uno simultáneo, p6 bar, tubo 10 mm, tramo 5 m, ΣK=2 y caída objetivo .2 bar.

1. Pulsar **Calcular y verificar** y luego **Enviar demanda a N04** en los resultados. Se debe ver la confirmación de valores y destino.
2. Pulsar **Ir a N04 · Compresor y depósito**, después **Importar demanda de N03**.
3. Comprobar origen **DATOS IMPORTADOS · N03 · Preparación y distribución**. Pico ≈318.02 NL/min, promedio ≈150.04 NL/min, presión 6 bar y pérdida de tramo ≈0.0542 bar, sin más de cuatro decimales visibles.
4. Navegar a N03 y regresar a N04. Los datos importados y el origen deben continuar visibles. La transferencia **no** altera el FAD, volumen ni presiones del depósito.

## Pruebas automáticas

`tests/pneumatic-storage.test.mjs`: matemáticas, señales de falla, presión, seguridad y envío.

`tests/regression-browser-all.mjs`: botones, importación/retorno, validaciones normales y negativas.

`tests/layout-browser.mjs`: control de pantalla 320/390/900/1440 px, Guiado/Avanzado.

La **aceptación final** requiere resultados reales comprobados por el usuario y el asistente. No confundas pruebas unitarias verdes con certificado de diseño.
