// N02 · Predimensionamiento de caudal requerido por carrera.
// QN es una demanda media durante el desplazamiento, NO un rating ISO 6358
// ni un pronóstico de velocidad en presencia de restricción de válvula.
let transferred=null;
const cp=x=>x==null?null:JSON.parse(JSON.stringify(x));
const val=(x,label,zero=false)=>{if(x==null||x==="")throw Error(label+" es obligatorio.");const n=Number(x);if(!Number.isFinite(n)||(zero?n<0:n<=0))throw Error(label+" debe ser "+(zero?"no negativo":"mayor que cero")+".");return n;};
export function publishPneumaticCylinder(result){if(!result?.input||!result.areas||!result.consumption)throw Error("Calcula el cilindro antes de transferirlo.");transferred=cp({source:"N01 · Cilindros",boreMm:result.input.boreMm,rodMm:result.input.rodMm,strokeMm:result.input.strokeMm,gaugePressureBar:result.input.gaugePressureBar,ambientPressureBar:result.input.ambientPressureBar,areaExtendMm2:result.areas.extensionMm2,areaRetractMm2:result.areas.retractionMm2,cycleNormalL:result.consumption.normalVolumePerCycleL});return cp(transferred);}
export function importedPneumaticCylinder(){return cp(transferred);}
export function calculatePneumaticValve(data){
 const bore=val(data.boreMm,"Diámetro pistón"),rod=val(data.rodMm,"Diámetro vástago");
 if(rod>=bore)throw Error("El vástago debe ser menor al pistón.");
 const stroke=val(data.strokeMm,"Carrera"),pressure=val(data.gaugePressureBar,"Presión manométrica"),atm=val(data.ambientPressureBar??1.01325,"Presión atmosférica");
 const extendTime=val(data.extendTimeS,"Tiempo de avance"),retractTime=val(data.retractTimeS,"Tiempo de retroceso");
 const cycles=val(data.cyclesPerMin??10,"Ciclos por minuto",true),reserve=val(data.reserveFactor??1.3,"Margen de caudal");
 if(reserve<1)throw Error("El margen debe ser al menos 1.00.");
 const piston=Math.PI*bore*bore/4,annular=Math.PI*(bore*bore-rod*rod)/4;
 const ratio=(pressure+atm)/atm;
 const extendNL=piston*stroke/1e6*ratio,retractNL=annular*stroke/1e6*ratio;
 const flowExtendNLMin=extendNL*60/extendTime,flowRetractNLMin=retractNL*60/retractTime;
 const peakRequiredNLMin=Math.max(flowExtendNLMin,flowRetractNLMin)*reserve;
 const averageNLMin=(extendNL+retractNL)*cycles;
 const targetCycleTime=cycles===0?null:60/cycles;
 const motionTime=extendTime+retractTime;
 const motionPossible=targetCycleTime===null?null:motionTime<=targetCycleTime;
 const catalogFlow=data.catalogFlowNLMin==null||data.catalogFlowNLMin===""?null:val(data.catalogFlowNLMin,"Caudal nominal del proveedor");
 const comparison=catalogFlow===null?null:catalogFlow>=peakRequiredNLMin;
 const speedExtendMmS=stroke/extendTime,speedRetractMmS=stroke/retractTime;
 const warnings=[
 "El flujo por carrera es una demanda promedio durante cada tiempo especificado, no el flujo instantáneo máximo real.",
 "Una cifra de caudal nominal Qn del proveedor no garantiza velocidad ni compatibilidad: hay que verificar la presión y temperatura de ensayo, Δp, conductancia sónica C, relación crítica b y curva del conjunto válvula-tubería.",
 "Sin coeficientes de la válvula y pérdidas en líneas/conectores: SELECCIÓN DE VÁLVULA NO EVALUABLE.",
 "Modelo isotérmico ideal: no incluye contrapresión, volumen muerto, fugas, simultaneidad de actuadores, compresibilidad transitoria, amortiguación ni cargas dinámicas."
 ];
 if(motionPossible===false)warnings.push("Los tiempos de movimiento son incompatibles con los ciclos por minuto indicados, incluso sin pausas.");
 if(catalogFlow!==null)warnings.push("Comparación numérica solo orientativa. Caudal de catálogo NO verificado para las condiciones reales de servicio.");
 return {input:{boreMm:bore,rodMm:rod,strokeMm:stroke,gaugePressureBar:pressure,ambientPressureBar:atm,extendTimeS:extendTime,retractTimeS:retractTime,cyclesPerMin:cycles,reserveFactor:reserve,catalogFlowNLMin:catalogFlow},
 volumes:{extendNormalL:extendNL,retractNormalL:retractNL,cycleNormalL:extendNL+retractNL},
 flow:{extendNLMin:flowExtendNLMin,retractNLMin:flowRetractNLMin,peakRequiredNLMin,averageNLMin},
 speed:{extendMmS:speedExtendMmS,retractMmS:speedRetractMmS},
 checks:{targetCycleTimeS:targetCycleTime,motionTimeS:motionTime,motionPossible,catalogFlowComparison:comparison,valveVerified:false},
 status:motionPossible===false?"NO CUMPLE · TIEMPOS DE CICLO":"VERIFICACIÓN PARCIAL · VÁLVULA NO EVALUABLE",warnings};
}
export function calculateRodEuler(data){
 const d=val(data.rodMm,"Diámetro del vástago"),E=val(data.elasticModulusMPa,"Módulo E"),L=val(data.unsupportedMm,"Longitud libre"),K=val(data.endFactor,"Factor K"),load=val(data.compressiveLoadN,"Carga axial",true),factor=val(data.safetyFactor??2,"FS requerido");
 const I=Math.PI*d**4/64,A=Math.PI*d**2/4,slenderness=K*L/(d/4);
 const pcr=Math.PI**2*E*I/(K*L)**2,fs=load===0?null:pcr/load;
 const eulerApplicable=slenderness>=100;
 const status=!eulerApplicable?"NO EVALUABLE · EULER FUERA DE ALCANCE":load===0?"NO EVALUABLE · SIN CARGA":fs<factor?"NO CUMPLE · PANDEO EULER":"CUMPLE · SOLO PANDEO EULER";
 return {geometry:{areaMm2:A,inertiaMm4:I,effectiveLengthMm:K*L,slenderness},force:{criticalN:pcr,fs},checks:{eulerApplicable,pass:eulerApplicable&&load>0?fs>=factor:null},status,warnings:["K y longitud libre deben representar las fijaciones y extensión reales del fabricante.","Euler es una comprobación elástica de barra ideal, no una certificación del cilindro ni del guiado; no incluye excentricidad, flexión, cilindro, camisa, conexiones ni carga lateral.","El umbral de esbeltez λ≥100 es un criterio conservador de alcance de esta herramienta, no una norma de aprobación; fuera de él requiere un modelo de columna apropiado."]};
}
