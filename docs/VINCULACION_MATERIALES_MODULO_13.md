# Vinculación del módulo 13 · Biblioteca central de materiales

## Alcance implementado

Se vincularon **Módulo 13 → Ejes (01), Vigas (08), Columnas (11) y Placas (12)**. Se conservan los menús de materiales originales y todos los ejemplos de regresión previos cuando no existe una selección central activa.

1. En **Propiedades de materiales**, elegir **Material principal** y ejecutar **Calcular y verificar** publica la ficha validada a la sesión activa del navegador. La operación no utiliza almacenamiento permanente ni envía datos fuera de la PWA.
2. Al entrar a cualquiera de las cuatro calculadoras compatibles, se añade un grupo **Biblioteca central** dentro de su campo **Material**. Si existe una selección publicada aplicable, se propone automáticamente. Puede elegirse cualquier otra referencia de la biblioteca desde el mismo desplegable.
3. La aplicación transfiere **E en MPa** (transformado a GPa cuando el campo lo requiere), **Fy en MPa**, y **ν** en Placas. No modifica los valores de cargas, longitudes, geometrías, restricciones, catálogos de perfiles ni factores de seguridad.
4. La anotación adjunta indica nombre, condición y fuente de la ficha. Los valores se introducen de forma numérica, no con comas de millares.
5. La ficha propia requiere **fuente técnica introducida** para ser transferida. Una ficha sin fuente permite consulta local pero no sobrescribe la última ficha central válida.
6. **Columnas (AISC E3)** admite desde la biblioteca únicamente los tres aceros estructurales de referencia **A36, A572 Gr. 50 y A992**. El inoxidable, aluminio y material personalizado no se aplican automáticamente al método AISC E3; se informa de la incompatibilidad y se conserva el material estructural local. Esto previene una aprobación incorrecta por aplicar un procedimiento de acero estructural a otros metales.
7. **Vigas, Ejes y Placas** realizan verificaciones previas con propiedades isotrópicas; seleccionar aluminio u otros metales no amplía el alcance físico de cada método. Hay que confirmar forma, condición, fuente y estados límite particulares.

## Compatibilidad técnica

| Módulo | Datos transferidos | Unidad de campo | Restricciones |
|---|---|---|---|
| 01 Ejes | E, Fy (Sy) | GPa, MPa | Estado estático nominal parcial. |
| 08 Vigas | E, Fy | GPa, MPa | No incluye inestabilidad lateral/torsional ni diseño completo normativo. |
| 11 Columnas | E, Fy | MPa, MPa | Solo A36/A572 Gr.50/A992 según referencia AISC E3. |
| 12 Placas | E, Fy, ν | MPa, MPa, adimensional | Kirchhoff-Love de bordes simplemente apoyados, con limitaciones documentadas. |

## Contrato técnico

El motor de referencia `assets/js/materials.mjs` utiliza **SI canónico**. El módulo `assets/js/material-link.mjs` mantiene una copia aislada de la selección publicada en memoria de sesión y genera las opciones compartidas. Las verificaciones usan el mismo motor numérico que ya tenían antes de añadir la vinculación.

## Pruebas

- `tests/material-link.test.mjs`: unidades, copias defensivas, fuentes obligatorias, compatibilidad de acero estructural.
- `tests/regression-browser-all.mjs`: personalizar y documentar un material en M13, abrir Ejes/Vigas/Placas y confirmar E/Fy/ν, comprobar que Columnas no reutiliza un material no estructural, seleccionar A992 en M13 y confirmar la nueva capacidad de Columnas, cambiar A572 dentro de Columnas y verificar su reutilización por Ejes.
- `tests/layout-browser.mjs`: 13 módulos × Guiado/Avanzado × 4 anchos (1440/900/390/320 px).
- `node --test tests/*.test.mjs`: motores y regresiones numéricas de la suite.

## No implementado todavía

Compartir propiedades con Resortes, Soldaduras, Engranes, Tornillería, Cadenas, Rodamientos o Bandas **requiere modelos por clase, tratamiento o fabricante y no debe automatizarse con solo E y Fy**. Tampoco existe sincronización retrospectiva dentro de una calculadora abierta, guardado permanente de fichas, aprobación de materiales no documentados ni certificación de una pieza.
