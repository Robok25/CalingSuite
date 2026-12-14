# Módulo 13 · Propiedades de materiales

**Alcance:** biblioteca consultiva de materiales para predimensionamiento, no verificador de una pieza ni certificado del lote.

## Funcionalidades incluidas

- Modo Guiado: materiales A36, A572 Gr.50, A992, inoxidables 304/316 recocidos de referencia, aluminio 6061-T6; filtro por familia y nombre, comparación con el mismo volumen.
- Modo Avanzado: ficha personalizada editable, procedencia obligatoria para considerarla documentada, módulos G y K, relación Fu/Fy, Fy/E y resistencia específica orientativa.
- SI/imperial para E, Fy, Fu y densidad. Motor de cálculo y exportación siempre en unidades canónicas SI.
- Masa calculada como rho·volumen y dilatación libre ΔL=α·L·ΔT, admitiendo ΔT negativo. Indicadores E_A/E_B, Fy_A/Fy_B, rho_A/rho_B e índice comparativo de fluencia específica; ninguna relación numérica implica automáticamente que una pieza cumple.
- **COPIAR FICHA JSON:** formato `calingsuite.materials.comparison.v1` y objetos `calingsuite.material.v1`, esquema preparado para conectar los módulos futuros sin mezclar dimensiones ni unidades. No existe todavía sincronización bidireccional automática entre calculadoras.
- Persistencia del material personalizado: **solo memoria temporal de la vista**. No se guardan datos sensibles ni se infiere que una ficha ha sido aprobada.
- Botón **Calcular y verificar** y ayudas clicables «?».

## Referencias técnicas orientativas

- Aceros estructurales: [AISC · Engineering FAQs](https://www.aisc.org/aisc/solutions-center/engineering-faqs/) y [Mill Production and Tolerances](https://www.aisc.org/aisc/solutions-center/engineering-faqs/1-mill-production-and-tolerances/); propiedades E, ν, ρ y α nominales para referencia; Fy/Fu según tipo de producto y espesor.
- Aceros inoxidables austeníticos: [Outokumpu Core range](https://www.outokumpu.com/en/products/product-ranges/core); los valores típicos de 304 y 316 pueden cambiar según lote, condición, espesor y norma.
- Aluminio: [ASM/MatWeb · 6061-T6](https://asm.matweb.com/search/SpecificMaterial.asp?bassnum=MA6061T6); propiedades típicas suministradas por AA, explícitamente no para diseño final.

**Importante:** material de referencia ≠ certificado del fabricante. Materiales comerciales y tratamientos son distintos aunque coincidan en una denominación general. La resistencia de una pieza real exige verificar esfuerzos, geometría, procesos, fatiga, condiciones ambientales y normas.

## Pruebas automáticas

- `tests/materials.test.mjs`: catálogo y trazabilidad, constantes elásticas, propiedades y masa, comparación A36 vs aluminio, expansión térmica, entradas fuera de dominio, intercambio de unidades, JSON en SI.
- `tests/regression-browser-all.mjs`: tarjeta de Módulo 13, predeterminados, modos, material personalizado, referencia incompleta NO DOCUMENTADA, propiedades incoherentes NO EVALUABLE, vuelta SI/imperial, desplazamiento sin errores.
- `tests/layout-browser.mjs`: Guiado y Avanzado a 1440, 900, 390 y 320 px.
- `.github/workflows/validate-all.yml`: automatizado en cada cambio. No se han modificado los motores numéricos de los 12 módulos anteriores.

## Siguiente integración

Conectar el esquema JSON canónico y selector compartido con Ejes, Vigas, Columnas, Placas y otros módulos; distinguir propiedades orientativas de valores certificados. Hasta que esa conexión quede implementada, los módulos existentes mantienen sus propios catálogos.
