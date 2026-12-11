export const specialties=[
 {id:'mechanical',name:'Ingeniería mecánica',icon:'⚙',description:'Diseño de máquinas, elementos mecánicos y análisis estructural.',active:true},
 {id:'pneumatic',name:'Ingeniería neumática',icon:'◉',description:'Actuadores, circuitos, fuerza y consumo de aire comprimido.'},
 {id:'electrical',name:'Ingeniería eléctrica',icon:'ϟ',description:'Motores, instalaciones, conductores y protecciones.'},
 {id:'control',name:'Control y automatización',icon:'⌁',description:'Sensores, PLC, instrumentación y control de movimiento.'}
];
export const mechanicalCategories=[
 {id:'all',label:'Todas'},
 {id:'transport',label:'Transportadores'},
 {id:'machine',label:'Diseño de máquinas'},
 {id:'elements',label:'Elementos mecánicos'},
 {id:'structures',label:'Estructuras'},
 {id:'materials',label:'Materiales'}
];
export const mechanicalTools=[
 {id:'conveyor-drive',category:'transport',name:'Motorización de transportadores',description:'Potencia requerida, torque, RPM, relación de reducción y revisión de motorreductor.',icon:'↻',status:'EN DESARROLLO'},
 {id:'belt-conveyor',category:'transport',name:'Dimensionamiento de transportadores',description:'Parámetros geométricos, cargas, velocidad y predimensionamiento del equipo.',icon:'⇢',status:'PLANEADO'},
 {id:'roller-conveyor',category:'transport',name:'Transportadores de rodillos',description:'Separación, capacidad, cargas y selección preliminar de rodillos.',icon:'◉',status:'PLANEADO'},
 {id:'shaft',category:'elements',name:'Diseño de ejes',description:'Torsión, flexión combinada, esfuerzos y diámetro preliminar.',icon:'⟷',status:'PLANEADO'},
 {id:'bearings',category:'elements',name:'Selección de rodamientos',description:'Cargas, vida nominal, velocidad y verificación básica.',icon:'◎',status:'PLANEADO'},
 {id:'fasteners',category:'elements',name:'Tornillería y uniones',description:'Precarga, tensión, cortante y selección de elementos de fijación.',icon:'⌁',status:'PLANEADO'},
 {id:'power-transmission',category:'machine',name:'Transmisión de potencia',description:'Relaciones de transmisión por engranes, cadenas, bandas y poleas.',icon:'⚙',status:'PLANEADO'},
 {id:'mechanisms',category:'machine',name:'Mecanismos y cinemática',description:'Movimiento, velocidades, aceleraciones y geometría de mecanismos.',icon:'⟳',status:'PLANEADO'},
 {id:'springs',category:'elements',name:'Resortes',description:'Rigidez, fuerza, deformación y selección preliminar.',icon:'≋',status:'PLANEADO'},
 {id:'beam',category:'structures',name:'Vigas y perfiles estructurales',description:'Reacciones, diagramas de cortante y momento, esfuerzo y deflexión.',icon:'⌗',status:'PLANEADO'},
 {id:'plates',category:'structures',name:'Placas y soportes',description:'Análisis de cargas, esfuerzos y deformación en placas.',icon:'▤',status:'PLANEADO'},
 {id:'materials',category:'materials',name:'Propiedades de materiales',description:'Consulta de propiedades mecánicas y comparación de materiales.',icon:'◈',status:'PLANEADO'}
];