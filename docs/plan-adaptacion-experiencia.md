# Plan de adaptación de módulos a la experiencia CalingSuite

Este plan implementa el estándar definido en `estandar-niveles-calculo.md`. La adaptación debe ser incremental y no alterar motores ya validados sin una razón técnica y pruebas de regresión.

## Orden de trabajo

### Etapa 1 · Contrato común y documentación
- [x] Definir Guiado como experiencia predeterminada.
- [x] Definir Avanzado como control de parámetros.
- [x] Definir Normativo / Especialista como nivel opcional que solo se publica completo.
- [x] Establecer política de fuentes, procedencia, hipótesis y estados.
- [ ] Crear registro de referencias enlazado desde cada módulo.

### Etapa 2 · Auditoría y adaptación de módulos existentes
1. Engranes rectos: reorganizar Guiado alrededor del problema de transmisión; mover factores, propiedades elásticas, admisibles y captura de factores E25 al espacio técnico correspondiente; no presentar el registro E25 como herramienta normativa funcional hasta validar la edición y ecuaciones completas.
2. Rodamientos: flujo Guiado basado en aplicación, cargas, rpm y vida; catálogo y factores del fabricante en Avanzado; referencias accesibles.
3. Ejes: flujo Guiado para material, geometría, apoyos y cargas; mantener diagrama/entrada detallada en Avanzado.
4. Tornillería y uniones: separar selección básica de tornillo y diseño de unión precargada; presentar complejidad progresiva y explicar cuándo se necesita cada etapa.

Para cada módulo:
- inventariar entradas actuales y clasificarlas por criticidad/procedencia;
- separar o confirmar motor puro;
- diseñar Guiado sin duplicar el cálculo;
- verificar que Avanzado conserva el caso;
- comparar resultados de ambos niveles con pruebas de regresión;
- publicar referencias, hipótesis y límites;
- actualizar el service worker y ejecutar Actions.

### Etapa 3 · Nuevos módulos
Aplicar el estándar desde el primer commit. No crear primero un formulario experto para después intentar simplificarlo. Diseñar Guiado a partir de las preguntas que el usuario sí puede responder y derivar lo demás de forma transparente.

### Etapa 4 · Nivel Normativo
Agregarlo módulo por módulo, únicamente después de:
- confirmar texto/edición y alcance de la norma;
- verificar ecuaciones, tablas, factores y criterios;
- implementar todos los componentes requeridos para la calificación declarada;
- validar contra ejemplos independientes;
- documentar limitaciones y trazabilidad.

## Regla de publicación
No se considera terminada una adaptación por ocultar campos. Deben cambiar el orden y lenguaje de captura, las explicaciones, la procedencia de datos, el acceso a referencias y el contrato de resultados, sin alterar silenciosamente el motor.
