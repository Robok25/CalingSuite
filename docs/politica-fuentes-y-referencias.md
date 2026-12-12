# Política de fuentes, referencias y trazabilidad — CalingSuite

## Objetivo
Toda cifra, propiedad, ecuación, factor, recomendación o criterio de aceptación que influya en un cálculo debe tener un origen identificable y una explicación comprensible. La aplicación debe permitir que un usuario común entienda el resultado y que un ingeniero rastree su fundamento.

## Jerarquía de fuentes
1. Norma oficial y edición exacta.
2. Catálogo/ficha oficial del fabricante.
3. Manual técnico o libro reconocido.
4. Publicación académica, organismo profesional o artículo técnico.
5. Fuente secundaria, solo como apoyo.

Una ficha comercial, extracto, vista previa o catálogo bibliográfico no equivale al texto completo de una norma. No se afirmará conformidad con una edición que no haya podido verificarse.

## Registro mínimo por referencia
- Identificador interno.
- Título y autor/organismo/fabricante.
- Edición, revisión o fecha.
- URL o identificador bibliográfico.
- Sección, tabla, ecuación o página que respalda el dato.
- Fecha de consulta.
- Módulo, ecuación, material o parámetro respaldado.
- Restricciones de uso y notas de interpretación.

## Registro de parámetros
Para cada parámetro externo o propuesto se debe conservar:
- nombre y símbolo;
- valor y unidad;
- procedencia: introducido, catálogo, normativo, calculado, propuesto o no definido;
- fuente exacta;
- método de conversión, si aplica;
- razón de selección;
- si requiere confirmación del usuario.

## Presentación en la aplicación
Cada módulo debe ofrecer:
1. Explicación breve del método.
2. Desarrollo técnico con ecuaciones y definición de símbolos.
3. Referencias asociadas a cada método/material/factor.
4. Hipótesis y limitaciones.
5. Versión del modelo y fecha de revisión.

Las referencias no deben quedar escondidas únicamente en el código ni en un documento inaccesible desde el módulo. La interfaz debe enlazar la documentación técnica correspondiente.

## Tratamiento de incertidumbre
- No transformar una propiedad típica en propiedad certificada.
- No inferir esfuerzos admisibles a partir de propiedades que no los definen.
- No combinar tablas de ediciones diferentes sin justificar y declarar la combinación.
- No rellenar parámetros normativos ausentes con valores por defecto silenciosos.
- Si falta una referencia o condición necesaria, mostrar «No evaluable» en esa verificación y explicar cómo resolverlo.

## Validación
Una fuente no valida por sí sola una implementación. Cada motor debe contar con pruebas unitarias, ejemplos de referencia y, cuando sea posible, comparación independiente. Las tolerancias y diferencias metodológicas deben quedar documentadas.
