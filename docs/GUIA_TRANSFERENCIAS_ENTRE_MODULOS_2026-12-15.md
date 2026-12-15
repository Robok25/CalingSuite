# Transferencias entre calculadoras · guía de interfaz (2026-12-15)

## Objetivo
Evitar confusión entre los módulos que **envían** y **reciben** datos de un cálculo, y hacer visible cuándo los datos proceden de otra calculadora. El diseño oscuro y las fórmulas existentes se mantienen.

## Flujos disponibles
| Módulo de origen | Botón / acción de publicación | Módulo receptor | Datos y confirmaciones |
|---|---|---|---|
| 05 · Cadenas | Enviar carga a Ejes | 01 · Ejes | Fuerza tangencial Ft, par motriz, RPM. El usuario confirma posición X y plano Y/Z. Ft no sustituye la carga radial total. |
| 06 · Bandas | Enviar carga ideal a Ejes | 01 · Ejes | Ft=T1-T2, par motriz, RPM. No equivale a T1+T2 ni incluye pretensión o dinámica. |
| 01 · Ejes | Enviar reacciones a Rodamientos | 02 · Rodamientos | Fr resultante del apoyo, RPM si existe y diámetro de eje. Confirmar Fa, disposición y montaje antes de verificar. |
| 13 · Materiales | Calcular / compartir material de referencia compatible | 01, 08, 11 (restricción estructural) y 12 | Constantes del material de referencia, no cargas ni verificación de conjunto. |
| 13 · Catálogos comerciales | Abrir calculadora correspondiente | Rodamientos, Cadenas, Bandas, Vigas o Soldaduras | Selección comercial de referencia, no cálculo aprobado. |

## Interfaz
- El panel **Transferencia entre calculadoras** de Ejes ocupa todo el ancho disponible del módulo. A la izquierda se muestran datos recibidos y controles de importación; a la derecha se explican las cargas, el origen, las verificaciones pendientes y el siguiente destino.
- Cuando no hay publicación válida: **SIN DATOS RECIBIDOS** y el botón se deshabilita. Se muestran instrucciones concretas para publicar los datos en M05 o M06.
- Cuando existe una publicación: **DATOS RECIBIDOS**, origen explícito, magnitudes y advertencia de alcance. La importación añade las cargas únicamente cuando el usuario la solicita.
- En Rodamientos se indica M01 como origen, el apoyo seleccionado y la confirmación necesaria de Fa/RPM/montaje. Si no hay datos, importación deshabilitada.
- En los resultados de Cadenas, Bandas y Ejes, el bloque dice adónde se envían los datos y cómo recibirlos. El botón cambia a **CARGA ENVIADA** o **REACCIONES ENVIADAS** después de publicar.
- En M13 se diferencia la transferencia de material o designación comercial de la transferencia de cálculos.
- Estilos compartidos responsive en `assets/css/beams.css`, una columna en anchos reducidos.
- La transferencia es temporal y específica de esta sesión; no se envía al servidor ni se asegura persistencia entre recargas.

## Comprobaciones
`tests/regression-browser-all.mjs` valida procedencia, no-disponibilidad, bloqueos, distribución del panel y flujo entre Ejes/Bandas/Rodamientos. El resto de pruebas y validación numérica se mantiene vigente. La PWA usa caché `v165`.
