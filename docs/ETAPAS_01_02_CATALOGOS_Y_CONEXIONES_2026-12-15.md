# Etapas 1 y 2 · Catálogos comerciales y conexión de calculadoras

**Fecha:** 15 diciembre 2026. Este documento describe funcionalidad implementada y verificación; no certifica diseños o catálogos fuera de sus fuentes y rangos.

## Etapa 1: índice comercial central, catálogos existentes y trazabilidad

- La biblioteca M13 incluye **07 · Catálogos comerciales de componentes**, con filtro por familia, texto y designación, detalles técnicos, advertencia de estado límite y enlace a la fuente.
- Los datos se toman de los mismos catálogos utilizados por los motores:
  - **Rodamientos** SKF, FAG/Schaeffler, NTN/SNR: designación, diámetro interior/exterior, ancho, capacidad dinámica/estática y límite de RPM publicado. La calculadora incorpora **filtro de diámetro interior** además del fabricante y búsqueda textual. Los factores X/Y solo son automáticos para familias y tablas documentadas.
  - **Cadenas** Tsubaki BS/DIN y ANSI: designación, paso y norma. Las capacidades de potencia únicamente se obtienen para combinaciones con tabla documentada; resto NO EVALUABLE.
  - **Bandas** Gates Hi-Power II sección A: designación y longitud datum, factor de longitud, trazabilidad de manual y ficha cuando existe. No extrapolar curvas de potencia ni cotas nominales a series diferentes.
  - **Perfiles** AISC W y PTR: geometría/properties existentes; valores comerciales sujetos a proveedor, forma, norma y tolerancias.
  - **Soldadura** E60XX/E70XX/E80XX: *clases de resistencia de aporte* con FEXX, **no SKU comerciales ni proceso de soldadura certificado**.
- Al elegir una referencia y pulsar «Abrir calculadora correspondiente», se conserva su selección temporal y se propone dentro de Rodamientos, Cadenas, Bandas, Vigas/PTR o Soldaduras. No se crea aprobación ni selección automática fuera del catálogo válido.
- El índice reutiliza las referencias publicadas anteriormente; **no se han inventado SKU, capacidad admisible o ficha de lote adicional**. La ampliación a nuevas familias o proveedores continúa condicionada a datos trazables.

## Etapa 2: transferencia explícita entre cálculos

### 05 Cadenas → 01 Ejes
1. Calcular transmisión y pulsar «Enviar carga a Ejes».
2. En Ejes, elegir posición X (mm) y plano Y/Z y pulsar «Importar carga de transmisión».
3. Se agrega una carga independiente al modelo, con Ft nominal, torque de entrada y RPM del eje motriz como dato operativo editable. No reemplaza cargas originales.
4. **Advertencia:** la tensión del ramal flojo, transitorios, lubricación, desalineación y fuerza radial completa no se han calculado. El torque requiere otras cargas para representar correctamente el diagrama torsional.

### 06 Bandas → 01 Ejes
La transferencia utiliza la **fuerza tangencial ideal** Ft=T₁−T₂, torque nominal y RPM del eje motriz. **No es la reacción radial T₁+T₂ en el eje de la polea**; sin tensiones de cada ramal y pretensado no puede declararse capacidad integral del eje o de sus rodamientos.

### 01 Ejes → 02 Rodamientos
1. En Ejes, introducir apoyos, fuerzas Fy/Fz y calcular.
2. Pulsar «Enviar reacciones a Rodamientos» para publicar Ry/Rz por apoyo.
3. Abrir Rodamientos; seleccionar un apoyo **simple** y «Importar reacción radial».
4. Fr=√(Ry²+Rz²) en N, conservando signo solo en componentes de origen. Los **apoyos empotrados** no se consideran rodamientos simples; se bloquea su conversión.
5. Se traslada también el diámetro de eje en mm: se propone una referencia del catálogo con diámetro interior coincidente; una referencia incompatible produce NO EVALUABLE.
6. Se prellena Fa=0 solo como dato **provisional**, NO como afirmación de ausencia de carga axial. La RPM no se inventa ni se deriva de reacciones: el campo opcional «Velocidad de giro del eje» permite publicar una velocidad operativa en Ejes; si no existe, se conserva el dato local de Rodamientos y se exige confirmación. Se exige confirmar explícitamente Fa, RPM, montaje y equivalencia del apoyo antes de calcular vida L10.

## Contrato de unidades, seguridad y persistencia

- SI canónico: posiciones/diámetros en mm, fuerzas N, torque N·m, RPM rev/min. Las selecciones se copian defensivamente en memoria de sesión.
- No se sincronizan pestañas, ni se guarda un proyecto, ni se publica material con certificación implícita.
- Los cambios en las cargas de Ejes, Cadenas y Bandas invalidan el último dato publicado de ese mismo tipo. Para volver a enviarlo hay que recalcular y publicar explícitamente.
- Cada motor conserva las etiquetas CUMPLE/NO CUMPLE/NO EVALUABLE y su alcance parcial. **La transferencia no convierte una evaluación parcial en diseño verificado de conjunto**.

## Pruebas
- `tests/component-catalogs.test.mjs`: referencias, procedencia y búsqueda de familias.
- `tests/engineering-links.test.mjs`: magnitud resultante, unidades, copias defensivas, incompatibilidad y caducidad.
- `tests/regression-browser-all.mjs`: búsqueda y selección de modelos comerciales, flujos Ejes→Rodamientos y Cadenas/Bandas→Ejes, bloqueo NO EVALUABLE sin confirmación de datos.
- `tests/layout-browser.mjs`: diseño responsive existente de 13 módulos en varios anchos.
- Confirmar en GitHub Actions sobre el **último commit**, no solo sobre uno intermedio.

## Siguientes límites de catálogo
Capacidad de cadenas bajo combinaciones adicionales de servicio, potencia por banda completa para distintas secciones, catálogo de apoyos especiales de rodamientos, más perfiles con propiedades completas, y consumibles de soldadura comerciales por proceso exigirán catálogos y ensayos independientes antes de ofrecer una selección definitiva.
