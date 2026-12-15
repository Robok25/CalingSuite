# Catálogos especializados · Integración 15 diciembre 2026

## Cambios publicados
- La biblioteca **Materiales (M13)** ahora dispone de la sección «06 · Catálogos especializados», con selector de alambre para resortes, clase ISO de tornillo y acero/condición de engranes.
- **Resortes (M07)** mantiene su propio catálogo `springMaterialCatalog` en `springs.mjs`: constantes A/m y intervalo dimensional del alambre. En M13 se consulta ese mismo origen; no se genera Sse ni Ssu ni se infiere resistencia a fatiga.
- **Tornillería (M03)** centraliza las clases 4.6, 5.8, 8.8, 10.9 y 12.9 en `specialized-materials.mjs`, utilizadas ahora por las dos calculadoras (tornillo individual y unión precargada). Propiedades en MPa: Rm, Rp0.2/fluencia, Sp/prueba. M13 presenta esas mismas clases sin transferirlas como acero estructural genérico.
- **Engranes (M04)** usa su catálogo `GEAR_MATERIALS` (módulo de Young, Poisson, tratamiento, y datos bibliográficos de referencia). M13 lo muestra sin inferir permisibles de contacto o flexión AGMA.
- La matriz de compatibilidad mantiene las transferencias permitidas E/Fy/ν exclusivamente en M01/M08/M11/M12. Los catálogos de M03/M04/M07 pasan a estar **consultables**; no se aplica propagación automática de un grado de tornillo o acero de engrane a otras calculadoras.

## Límites importantes
- No se considera una verificación de pieza ni aprobación de normas o certificados.
- Las fuentes existentes para algunos valores de referencia deben contrastarse con ediciones, condición metalúrgica, diámetros, temperatura y fabricantes antes de diseñar para fabricación.
- Rodamientos, Cadenas, Bandas y Soldaduras siguen necesitando catálogos propios por componente/aporte. Mecanismos cinemáticos no requiere propiedades por material en el modelo actual.
- La homologación de familias especializadas **no** debe basarse solo en Fy, Fu o E. Un catálogo parcial no reemplaza la información ausente: mantener NO EVALUABLE/VERIFICACIÓN PARCIAL.

## Regresión
`tests/specialized-materials.test.mjs`: identidad de 5 grados ISO, coherencia Rm≥Ry≥Sp, cinco familias de alambres, rango de diámetro, y ausencia de esfuerzos admisibles inventados en resortes y engranes.

Pruebas integrales CI: `node --test tests/*.test.mjs`, navegador `tests/regression-browser-all.mjs`, responsive `tests/layout-browser.mjs`. Ver estado en GitHub Actions, preferiblemente sobre el último commit.
