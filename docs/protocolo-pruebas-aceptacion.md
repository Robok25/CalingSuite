# Protocolo de pruebas y aceptación conjunta — CalingSuite

## Regla principal
Cada módulo nuevo y cada adaptación sustancial de un módulo existente debe pasar validación técnica automatizada y una prueba funcional conjunta entre el asistente y el usuario. No se declara terminado únicamente porque compile o pase CI.

## Responsabilidades

### Asistente
- Preparar casos reproducibles y resultados esperados.
- Ejecutar pruebas unitarias, integración, sintaxis y regresión.
- Contrastar resultados con referencias o cálculo independiente.
- Revisar Guiado, Avanzado, unidades, ayudas, advertencias, referencias y estados.
- Publicar y comprobar CI/despliegue antes de confirmar disponibilidad.
- Guiar la prueba práctica con casos concretos, sin pedir al usuario que resuelva decisiones normativas especializadas.

### Usuario
- Probar el flujo real en la aplicación publicada.
- Introducir los casos acordados.
- Compartir resultados, capturas o errores observados.
- Confirmar claridad, utilidad y comportamiento desde la perspectiva del usuario.

Ambas partes son necesarias: la validación matemática no sustituye la prueba de uso y viceversa.

## Ciclo obligatorio
1. Definir alcance y casos.
2. Implementar motor, interfaz, documentación y referencias.
3. Ejecutar pruebas automatizadas.
4. Contrastar al menos un caso con cálculo independiente o referencia fiable.
5. Publicar versión candidata y verificar despliegue.
6. Probar conjuntamente caso nominal, caso límite/inválido y caso de advertencia/no evaluable.
7. Verificar cambio de Guiado a Avanzado sin pérdida de datos y consistencia de resultados.
8. Corregir y repetir pruebas afectadas.
9. Registrar commit, versión, pruebas ejecutadas, resultados y aceptación.

## Matriz mínima
- Matemática: nominal, conversiones/unidades, límites, inválidos y comparación independiente.
- Ingeniería: hipótesis, dimensiones, cargas, condiciones de frontera y coherencia física.
- Interfaz: navegación, ayuda contextual, responsive, legibilidad y conservación de datos.
- Resultados: CUMPLE, NO CUMPLE, NO EVALUABLE, advertencias y conclusión.
- Fuentes: referencias, edición y procedencia.
- Publicación: CI y despliegue completados.

## Estados de avance
- **Implementado:** código integrado.
- **Validado técnicamente:** pruebas automatizadas y referencias verificadas.
- **Aceptado conjuntamente:** prueba funcional completada por asistente y usuario.

No presentar estos estados como equivalentes. Mantener una lista de pendientes si una parte del ciclo no se ha completado.
