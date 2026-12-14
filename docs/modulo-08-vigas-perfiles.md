# Módulo 08 · Vigas y perfiles estructurales

## Alcance de la primera etapa

Análisis elástico lineal de vigas prismáticas con sección constante, material homogéneo y flexión en un plano. El modelo admite:
- Apoyos simples y empotramientos en posiciones arbitrarias.
- Vigas biapoyadas, voladizos y sistemas continuos con varios apoyos.
- Fuerzas puntuales verticales.
- Cargas distribuidas uniformes por tramos.
- Peso propio lineal opcional, introducido en kg/m y convertido a carga uniforme sobre toda la luz.
- Geometría rectangular maciza, sección I idealizada, tubo rectangular idealizado y sección circular maciza.
- Selector inicial de perfiles W AISC: W8X18, W10X22 y W12X26, con Ix, Sx, área, peralte y masa lineal procedentes de AISC Shapes Database v16.0. La lista es una muestra inicial, no un catálogo completo ni una garantía de disponibilidad en México.
- Propiedades de perfil comercial introducidas por el usuario (Ix, Sx y peralte), con referencia de catálogo.

El motor resuelve desplazamientos y giros nodales por el método de rigidez matricial de elementos Euler–Bernoulli. Las cargas distribuidas se incorporan mediante fuerzas nodales consistentes y discretización local para muestrear la respuesta.

## Ecuaciones y propiedades de sección

Para un elemento de longitud L y rigidez EI, la matriz local de rigidez es:

\[
\frac{EI}{L^3}
\begin{bmatrix}
12&6L&-12&6L\\
6L&4L^2&-6L&2L^2\\
-12&-6L&12&-6L\\
6L&2L^2&-6L&4L^2
\end{bmatrix}
\]

La matriz global se ensambla en todos los nodos. Se aplican restricciones de desplazamiento vertical para apoyos simples y de desplazamiento y giro para empotramientos. El peso propio opcional se convierte mediante q = m·g y se suma como carga distribuida uniforme.

La comparación elástica de flexión se realiza con:

\[
\sigma_{max}=\frac{|M_{max}|}{S_x},\qquad
\sigma_{adm}=\frac{F_y}{FS}
\]

La deflexión máxima se compara con el límite configurable L/n. Este valor es un criterio de servicio propuesto, no un límite universal.

Propiedades geométricas ideales:
- Rectángulo macizo: Ix = b h³/12; Sx = Ix/(h/2).
- Sección I idealizada: suma de inercias de alas y alma, sin radios de laminación.
- Tubo rectangular idealizado: resta de la inercia del vacío interior.
- Circular maciza: Ix = πd⁴/64; Sx = Ix/(d/2).
- Perfil comercial: Ix, Sx y peralte deben provenir del catálogo y corresponder al eje de flexión utilizado.

## Materiales

Se precargan valores típicos de referencia para acero ASTM A36 (E=200 GPa, Fy=250 MPa), ASTM A572 Grado 50 (E=200 GPa, Fy=345 MPa) y ASTM A992 (E=200 GPa, Fy=345 MPa). Al seleccionar un perfil W AISC se propone ASTM A992, de uso habitual en W-shapes; confirma el grado especificado en el proyecto y certificado del proveedor. Los valores se pueden editar y no sustituyen certificados, especificación de compra ni verificación del grado y condición real.

## Estados de verificación

- **CUMPLE · VERIFICACIÓN ELÁSTICA PARCIAL:** el esfuerzo de flexión no supera Fy/FS y la deflexión no supera L/n.
- **NO CUMPLE · VERIFICACIÓN ELÁSTICA PARCIAL:** falla al menos uno de esos dos criterios.
- El estado no representa una certificación estructural ni cumplimiento integral de AISC 360 u otro reglamento.

## Hipótesis y limitaciones

- Material elástico lineal, homogéneo e isotrópico.
- Pequeñas deformaciones y teoría de Euler–Bernoulli; se desprecia la deformación por cortante.
- Sección prismática constante y flexión en un solo plano.
- Cargas estáticas y verticales; no se incluye torsión ni flexión biaxial.
- La sección I y el tubo rectangular se tratan como geometrías ideales, sin radios, tolerancias, pandeo local ni clasificación de elementos.
- Se calcula el diagrama de fuerza cortante, pero no se verifica su resistencia. Tampoco se evalúan pandeo lateral-torsional, pandeo local, resistencia de diseño de AISC, conexiones, aplastamiento del alma, vibración, fatiga, cargas dinámicas, sismo, fuego ni interacción de estados límite.
- La selección automática de perfiles comerciales y la comprobación normativa completa se reservan para una fase posterior con catálogo trazable y modelo de resistencia completo.

## Fuentes

1. AISC, *Shapes Database v16.0*, datos dimensionales y propiedades geométricas de perfiles, consistentes con la 16.ª edición del Steel Construction Manual (2023). https://www.aisc.org/aisc/publications/steel-construction-manual/shapes-database-v160/
2. AISC, *ANSI/AISC 360-22, Specification for Structural Steel Buildings*, 2022. Referencia normativa futura para desarrollar resistencia a flexión, estabilidad y estados límite; no está implementada integralmente en esta etapa. https://www.aisc.org/aisc/publications/current-standards/aisc-360/
3. AISC, *Revisions and Errata*, página de seguimiento de correcciones de ANSI/AISC 360-22. https://www.aisc.org/aisc/publications/revisions-and-errata
4. Labee Labs, páginas de propiedades W8X18, W10X22 y W12X26, que reproducen los valores de AISC Shapes Database v16.0 y mantienen la designación SI asociada. Se usan como transcripción trazable de la tabla, no como autoridad normativa: https://labeelabs.com/SteelSections/shapes/w8x18/ · https://labeelabs.com/SteelSections/?shape=W10X22 · https://labeelabs.com/SteelSections/shapes/w12x26/.
5. Hibbeler, R. C., *Structural Analysis*, método de rigidez y análisis de vigas; la implementación se contrasta además con soluciones cerradas clásicas de vigas simplemente apoyadas y voladizos.

## Validación automatizada

Pruebas de referencia: viga biapoyada con carga puntual centrada, viga biapoyada con carga uniforme, voladizo con carga en el extremo, propiedades geométricas de sección, equilibrio vertical en sistema con varios apoyos y rechazo de modelos inestables/geometrías inválidas.
