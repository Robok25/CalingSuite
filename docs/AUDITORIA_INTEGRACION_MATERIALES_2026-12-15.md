# Auditoría de integración del catálogo central · 15 diciembre 2026

## Alcance

Auditoría del contrato de transferencia, no homologación de materiales ni certificación de los módulos. La biblioteca central (módulo 13) usa unidades SI, trazabilidad de ficha y selección temporal en memoria. Se revisaron `material-link.mjs`, los cuatro consumidores (`shaft.js`, `beams.js`, `columns.js`, `plates.js`) y el contrato de los módulos restantes. Se añadió `materialModuleCoverage`/`materialCompatibility` y una prueba de regresión para impedir aprobaciones implícitas por propagación de propiedades insuficientes.

## Matriz de decisión

| Módulo | Transferencia permitida desde M13 | Propiedades y condición |
|---|---|---|
| 01 Ejes | Sí | E, Fy/Sy; esfuerzo/deflexión estática preliminar, sin fatiga. |
| 02 Rodamientos | No automática | C, C0, factores del tipo y límites provienen del fabricante. |
| 03 Tornillería y uniones | No automática | Clase de resistencia, Sp, Rp0.2, propiedades de rosca y unión. |
| 04 Engranes | No automática | Tensiones admisibles de contacto/flexión, tratamiento y factores AGMA. |
| 05 Cadenas | No automática | Capacidad por referencia, condiciones de operación y potencia admisible. |
| 06 Bandas/poleas | No automática | Capacidad por modelo, factores de contacto/longitud/servicio. |
| 07 Resortes | No automática | Sut y resistencia a fatiga dependientes de alambre/diámetro, acabado y tratamiento. |
| 08 Vigas | Sí | E, Fy; alcance elástico parcial, no sustituto de diseño AISC integral. |
| 09 Soldaduras | No automática | Metal de aporte, consumible, proceso y resistencia del metal base. |
| 10 Mecanismos | No aplica al motor cinemático actual | Sin análisis de esfuerzos dependiente de material. |
| 11 Columnas | Solo A36, A572 Gr.50, A992 | E, Fy; rama AISC E3 solamente. |
| 12 Placas | Sí | E, Fy, nu; teoría de placa delgada idealizada. |
| 13 Materiales | Origen | E, Fy, Fu, nu, densidad, expansión térmica y fuente. |

## Invariantes y seguridad del resultado

1. No trasladar Fy a resistencia admisible a fatiga, contacto, soldadura o capacidad de elemento comercial sin modelo y fuente propios.
2. Una ficha personalizada solo se comparte cuando indica fuente técnica; su selección no transforma automáticamente su uso en verificación normativa.
3. Columnas solo recibe tres aceros estructurales compatibles; aluminio, inoxidables y personalizados deben seguir excluidos.
4. El cambio de material no altera geometría, cargas, factor de seguridad, selección comercial ni restricciones.
5. Los valores de catálogo son orientativos sujetos a producto, forma, espesor, condición y edición; NO EVALUABLE o VERIFICACIÓN PARCIAL siguen aplicando a los estados límite no cubiertos.
6. La sesión central no es persistencia de proyecto. No prometer sincronización de pestañas, guardar fichas o trazabilidad de lote.

## Verificación

- Pruebas unitarias: `node --test tests/*.test.mjs` y en particular `tests/material-link.test.mjs`.
- Prueba de navegador: `tests/regression-browser-all.mjs` para transferencia de E/Fy/nu, exclusión de Columnas, y cambio de materiales.
- Responsive: `tests/layout-browser.mjs`.
- La ejecución automática debe confirmarse mediante GitHub Actions; una actualización de código por sí sola no implica pruebas aprobadas.
- La auditoría es documental y de contrato. **Los otros siete módulos especializados y Mecanismos no están integrados al catálogo central** por insuficiencia del modelo de propiedades común, no por una falla de conexión.

## Siguiente ampliación técnica

Para cada módulo especializado, definir ficha propia con norma/fabricante/edición, propiedad física necesaria, rango de aplicación, tratamiento/condición, política de ausencia de datos y casos numéricos de referencia antes de habilitar cualquier transferencia. Mantener los datos de referencia documentados y no introducir valores genéricos como admisibles de diseño.
