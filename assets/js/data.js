export const specialties=[
 {id:'mechanical',name:'Ingeniería mecánica',icon:'⚙',description:'Diseño, dimensionamiento y verificación de máquinas y componentes.',active:true},
 {id:'pneumatic',name:'Ingeniería neumática',icon:'◉',description:'Actuadores, circuitos, fuerza y consumo de aire comprimido.',active:true},
 {id:'electrical',name:'Ingeniería eléctrica',icon:'ϟ',description:'Motores, instalaciones, conductores y protecciones.',active:true},
 {id:'control',name:'Control y automatización',icon:'⌁',description:'Secuencias, PLC, instrumentación, PID y permisivos operativos.',active:true}
];
export const mechanicalCategories=[
 {id:'all',label:'Todas'},
 {id:'machine',label:'Diseño de máquinas'},
 {id:'elements',label:'Elementos mecánicos'},
 {id:'transmission',label:'Transmisión de potencia'},
 {id:'structures',label:'Estructuras'},
 {id:'materials',label:'Materiales'}
];
export const mechanicalTools=[
 {id:'shaft',category:'elements',name:'Diseño y verificación de ejes',description:'Torsión, flexión combinada, esfuerzos, deformación y diámetro preliminar.',icon:'⟷',status:'DISPONIBLE'},
 {id:'bearings',category:'elements',name:'Selección de rodamientos',description:'Cargas equivalentes, vida nominal L10, capacidad estática y velocidad.',icon:'◎',status:'DISPONIBLE'},
 {id:'fasteners',category:'elements',name:'Tornillería y uniones',description:'Resistencia axial, cortante, esfuerzos combinados y factor de seguridad de tornillos métricos.',icon:'⌁',status:'DISPONIBLE'},
 {id:'gears',category:'transmission',name:'Engranes cilíndricos rectos',description:'Geometría de evolvente, relación, velocidades, fuerzas y verificaciones preliminares Lewis y contacto AGMA.',icon:'⚙',status:'DISPONIBLE'},
 {id:'chains',category:'transmission',name:'Transmisión por cadenas',description:'Geometría, relación, velocidad, fuerzas y verificación preliminar de capacidad.',icon:'⛓',status:'DISPONIBLE'},
 {id:'belts',category:'transmission',name:'Transmisión por bandas y poleas',description:'Bandas trapezoidales: geometría, relación, velocidad, longitud y capacidad documentada.',icon:'↻',status:'DISPONIBLE'},
 {id:'springs',category:'elements',name:'Resortes helicoidales de compresión',description:'Rigidez, fuerza, deformación, esfuerzo corregido, altura sólida y estabilidad.',icon:'≋',status:'DISPONIBLE'},
 {id:'beam',category:'structures',name:'Vigas y perfiles estructurales',description:'Reacciones, diagramas de cortante y momento, esfuerzo, deflexión y selección inicial de perfiles W.',icon:'⌗',status:'DISPONIBLE'},
 {id:'welds',category:'elements',name:'Diseño de uniones soldadas',description:'Filetes rectos: garganta efectiva, fuerzas directas y capacidad preliminar ASD del metal de aporte.',icon:'ϟ',status:'DISPONIBLE'},
 {id:'mechanisms',category:'machine',name:'Mecanismos y cinemática',description:'Biela-manivela y cuatro barras: posiciones, velocidades y aceleraciones de mecanismos planos.',icon:'⟳',status:'DISPONIBLE'},
 {id:'columns',category:'structures',name:'Columnas y pandeo',description:'Euler, esbeltez y resistencia axial ASD por pandeo flexional global (verificación parcial).',icon:'↕',status:'DISPONIBLE'},
 {id:'plates',category:'structures',name:'Placas y soportes',description:'Placa delgada rectangular con cuatro bordes apoyados y presión uniforme; esfuerzos y deflexión.',icon:'▤',status:'DISPONIBLE'},
 {id:'materials',category:'materials',name:'Propiedades de materiales',description:'Catálogo documentado, comparación de masa, rigidez, fluencia, expansión y ficha personalizada.',icon:'◈',status:'DISPONIBLE'}
];