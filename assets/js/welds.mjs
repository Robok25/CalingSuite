// Módulo 09: filetes rectos; carga directa y torsión Mz en el plano de grupos paralelos, AISC 360-22 J2.
export const electrodes=[
 {id:"e60",label:"E60XX · 60 ksi",fexxMPa:413.7},
 {id:"e70",label:"E70XX · 70 ksi",fexxMPa:482.6},
 {id:"e80",label:"E80XX · 80 ksi",fexxMPa:551.6}
];
export function analyzeFilletWeld(input){
 const finite=(v,name,positive=true)=>{if(v===""||v===null||v===undefined||!Number.isFinite(Number(v))||(positive&&Number(v)<=0))throw Error("Introduce un valor válido para "+name+".");return Number(v)};
 const leg=finite(input.legMm,"tamaño del filete"),length=finite(input.lengthPerWeldMm,"longitud de cada cordón"),n=finite(input.weldCount,"cantidad de cordones");
 if(!Number.isInteger(n)||n<1||n>20)throw Error("La cantidad de cordones debe ser un número entero entre 1 y 20.");
 const fx=finite(input.forceParallelKN,"fuerza paralela",false),fy=finite(input.forceTransverseKN,"fuerza transversal",false);
 const fexx=finite(input.fexxMPa,"resistencia FEXX"),omega=finite(input.omega??2,"factor Ω");
 const momentNm=finite(input.inPlaneMomentNm??0,"momento en el plano Mz",false);
 const spacingMm=finite(input.weldSpacingMm??0,"separación entre cordones",false);
 if(spacingMm<0)throw Error("La separación entre cordones no puede ser negativa.");
 if(momentNm!==0&&n>1&&spacingMm<=0)throw Error("Para calcular un grupo con momento Mz, indica la separación entre cordones paralelos.");
 if(fexx<100||omega<1)throw Error("Comprueba FEXX y Ω; deben representar valores físicos válidos.");
 if(fx===0&&fy===0&&momentNm===0)throw Error("Introduce al menos una fuerza o momento no nulo.");
 if(length<4*leg)throw Error("Cada cordón debe tener longitud mínima de 4 veces el tamaño del filete; revisa su geometría.");
 // Las fuerzas directas se distribuyen uniformemente; el momento Mz se reparte según el método vectorial elástico.
 // AISC J2: garganta efectiva en filetes 90° = 0.7071 * tamaño; no se usa aumento direccional.
 const throat=leg/Math.SQRT2,ratio=length/leg;
 // Para cordones cargados por extremo (conservador): reducciones por longitud AISC J2.2.
 const beta=ratio<=100?1:ratio<=300?Math.max(0.6,1.2-0.002*ratio):0.6;
 const effectiveLength=length*beta,totalEffectiveLength=n*effectiveLength;
 const area=throat*totalEffectiveLength;
 const resultantN=1000*Math.hypot(fx,fy),directStress=resultantN/area;
 // Elastic vector method for N equal, parallel, horizontal line welds.
 // Welds span -L/2..L/2; y coordinates are equally spaced around the centroid.
 // Uniform beta correction is applied to throat stiffness along each weld.
 const J=throat*beta*(n*length**3/12+length*spacingMm**2*n*(n*n-1)/12);
 let stress=directStress,criticalPoint={xMm:0,yMm:0,tauXMPa:1000*fx/area,tauYMPa:1000*fy/area};
 if(momentNm!==0){
  const M=momentNm*1000;
  for(let i=0;i<n;i++){
   const y=(i-(n-1)/2)*spacingMm;
   for(const x of [-length/2,length/2]){
    const taux=1000*fx/area-M*y/J,tauy=1000*fy/area+M*x/J;
    const at=Math.hypot(taux,tauy);
    if(at>=stress){stress=at;criticalPoint={xMm:x,yMm:y,tauXMPa:taux,tauYMPa:tauy};}
   }
  }
 }
 const nominalStress=0.6*fexx,allowableStress=nominalStress/omega,capacityKN=allowableStress*area/1000;
 const utilization=stress/allowableStress;
 return {
  input:{legMm:leg,lengthPerWeldMm:length,weldCount:n,forceParallelKN:fx,forceTransverseKN:fy,inPlaneMomentNm:momentNm,weldSpacingMm:spacingMm,fexxMPa:fexx,omega},
  geometry:{throatMm:throat,beta,effectiveLengthPerWeldMm:effectiveLength,totalEffectiveLengthMm:totalEffectiveLength,effectiveAreaMm2:area,ratioLengthToSize:ratio,polarMomentMm4:J,criticalPoint},
  performance:{resultantKN:resultantN/1000,directStressMPa:directStress,stressMPa:stress,nominalStressMPa:nominalStress,allowableStressMPa:allowableStress,capacityKN,utilization,margin:allowableStress/stress},
  checks:{metalPass:utilization<=1+1e-10},
  status:utilization<=1+1e-10?"CUMPLE · METAL DE SOLDADURA":"NO CUMPLE · METAL DE SOLDADURA",
  warnings:[
   "Verificación parcial del metal de aporte para filetes rectos e iguales. Las fuerzas directas se distribuyen uniformemente; en Avanzado puede incluirse torsión Mz en el plano mediante un modelo de grupo de cordones paralelos. La resistencia del metal base NO SE EVALÚA.",
   "Se supone distribución uniforme de las componentes directas sobre las gargantas, filete a 90° y sin incremento direccional de resistencia; la contribución torsional Mz se superpone elásticamente.",
   momentNm!==0?"Momento Mz en el plano evaluado por método vectorial elástico sobre segmentos paralelos de igual longitud, a distancia constante. No incluye flexión fuera del plano ni distribución plástica de esfuerzos.":"Sin momento aplicado; las cargas directas se consideran centradas.",
   "No se comprueban momentos de flexión fuera del plano, fatiga, tensiones residuales, tamaño mínimo/máximo por espesor de placa, requisitos de procedimiento, proceso de soldeo ni calidad de ejecución.",
   "El resultado CUMPLE no equivale a aprobar el diseño de la unión completa; confirmar selección de electrodo, materiales y requisitos aplicables con un especialista."
  ]
 };
}
