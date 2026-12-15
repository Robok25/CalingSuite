# CalingSuite · Proyectos locales v1

Fecha: 2026-12-15.

## Objetivo
El apartado **Proyectos** ya permite organizar diseños y cálculos de ingeniería por equipo, en el dispositivo del usuario y sin conexión.

## Flujo de usuario
1. Abrir **Proyectos** y crear uno con nombre y descripción, por ejemplo «Transportador CBM-001».
2. Abrir una calculadora de Mecánica, Neumática, Eléctrica o Control.
3. Elegir proyecto en la barra «Guardar en proyecto» y pulsar **GUARDAR CÁLCULO**. Cada pulsación crea un registro independiente de entradas, evitando sobrescribir revisiones anteriores.
4. Regresar a **Proyectos**: abrir cualquiera de sus registros para volver al módulo original y recuperar entradas editables. El sistema vuelve a calcular si detecta el botón común «Calcular y verificar».
5. Duplicar, editar o eliminar proyectos. Para eliminar se exige confirmación del navegador.
6. **EXPORTAR RESPALDO JSON** para descargar todos los proyectos. **IMPORTAR RESPALDO JSON** fusiona proyectos nuevos; un identificador ya existente no se sobrescribe.

## Esquema
- Clave local: `calingsuite.projects.v1`; clave auxiliar de proyecto elegido `calingsuite.active-project.v1`.
- Formato exportable: `{"format":"calingsuite-projects","version":1,"projects":[...]}`.
- Proyecto: `id,name,description,createdAt,updatedAt,calculations[]`.
- Registro: `id,moduleId,title,fields,mode,createdAt,updatedAt,notes,resultExcerpt,status`.
- Cada `fields` guarda controles editables con `id`, tipo y valor de cadena. No se guardan fórmulas ejecutables.
- Los datos externos se validan: límite de proyectos, cálculos, controles, nombres, versiones, duplicados e IDs; no se inyectan como HTML.
- En importación el archivo debe ser como máximo de 3 MB, y la importación requiere confirmación.

## Limitaciones explícitas
- `localStorage` es local al origen/navegador. Puede borrarse por limpieza de datos; no existe cuenta, copias automáticas, sincronización ni almacenamiento de nube.
- Al abrir registros se restauran campos identificados y presentes en el formulario. Los módulos con formularios dinámicos, carga de archivos o estructuras que cambian de manera contextual pueden necesitar reconfirmación adicional; el usuario debe revisar entradas restauradas.
- El texto `resultExcerpt` es únicamente una referencia histórica, nunca un dictamen vigente. Todos los registros muestran «Recalcular al abrir» y no sustituyen memorias, normas, fichas, cálculos ni validación profesional.
- Los registros no constituyen todavía una línea de dependencias multidisciplinarias con propagación automática de cambios. Esa conexión es una etapa posterior.
- No incluir contraseñas, datos privados de clientes o información sensible en descripciones/cálculos si el dispositivo es compartido. El respaldo JSON no está cifrado.
- Exporta JSON antes de borrar almacenamiento, cambiar de dispositivo o reinstalar la PWA. La recuperación desde copia permite volver a crear entradas, pero no certifica resultados.

## Pruebas
- `tests/projects-store.test.mjs`: modelo, validación, persistencia, duplicados e importación segura.
- `tests/projects-browser.mjs`: CRUD, guardado de C01/E06, recuperación de cálculo, duplicado, descarga, borrado y respaldo.
- `.github/workflows/validate-all.yml`: pruebas numéricas y sintaxis; `.github/workflows/validate-layout.yml`: Chromium real y navegación responsive.

## Evolución prevista
Comparación de revisiones, documentos PDF, almacenamiento estructurado más amplio, dependencias entre módulos y sincronización opcional sin perder capacidad offline.
