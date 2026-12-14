# CalingSuite
Suite para calculos de ingenieria y diseño


## Estándar de cálculo

La suite utiliza dos niveles de uso —Guiado y Avanzado— sobre un mismo motor de cálculo. Consulta el [estándar de niveles de cálculo](docs/estandar-niveles-calculo.md) para conocer los principios, el contrato de datos/resultados y el plan de implementación.

## Validación de uniones atornilladas

La especificación del modelo geométrico de rigidez de miembros, sus ecuaciones, referencias y pruebas de aceptación está en [modelo verificable de rigidez para uniones atornilladas](docs/modelo-rigidez-union-atornillada.md). Es una especificación previa a implementación; el cálculo actual con área equivalente sigue siendo una aproximación.

Para ejecutar el oráculo independiente de la rigidez frustal: `python3 tests/validate_frustum_stiffness.py`. Consulta el [script de pruebas](tests/validate_frustum_stiffness.py). GitHub Actions ejecuta estas pruebas automáticamente cuando cambia el oráculo de validación.

## Publicación

El flujo de GitHub Pages serializa los despliegues para evitar ejecuciones simultáneas y artefactos duplicados.
