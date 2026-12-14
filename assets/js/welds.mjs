// Módulo 09: filetes rectos bajo carga directa concéntrica, AISC 360-22 J2.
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
 if(fexx<100||omega<1)throw Error("Comprueba FEXX y Ω; deben representar valores físicos válidos.");
 if(fx===0&&fy===0)throw Error("Introduce al menos una fuerza no nula.");
 if(length<4*leg)throw Error("Cada cordón debe tener longitud mínima de 4 veces el tamaño del filete; revisa su geometría.");
 // No hay excentricidad ni momentos; todas las fuerzas se transfieren uniformemente al grupo.
 // AISC J2: garganta efectiva en filetes 90° = 0.7071 * tamaño; no se usa aumento direccional.
 const throat=leg/Math.SQRT2,ratio=length/leg;
 // Para cordones cargados por extremo (conservador): reducciones por longitud AISC J2.2.
 const beta=ratio<=100?1:ratio<=300?Math.max(0.6,1.2-0.002*ratio):0.6;
 const effectiveLength=length*beta,totalEffectiveLength=n*effectiveLength;
 const area=throat*totalEffectiveLength;
 const resultantN=1000*Math.hypot(fx,fy),stress=resultantN/area;
 const nominalStress=0.6*fexx,allowableStress=nominalStress/omega,capacityKN=allowableStress*area/1000;
 const utilization=stress/allowableStress;
 return {
  input:{legMm:leg,lengthPerWeldMm:length,weldCount:n,forceParallelKN:fx,forceTransverseKN:fy,fexxMPa:fexx,omega},
  geometry:{throatMm:throat,beta,effectiveLengthPerWeldMm:effectiveLength,totalEffectiveLengthMm:totalEffectiveLength,effectiveAreaMm2:area,ratioLengthToSize:ratio},
  performance:{resultantKN:resultantN/1000,stressMPa:stress,nominalStressMPa:nominalStress,allowableStressMPa:allowableStress,capacityKN,utilization,margin:allowableStress/stress},
  checks:{metalPass:utilization<=1+1e-10},
  status:utilization<=1+1e-10?"CUMPLE · METAL DE SOLDADURA":"NO CUMPLE · METAL DE SOLDADURA",
  warnings:[
   "Verificación parcial del metal de aporte para filetes rectos, iguales y cargados concéntricamente. La resistencia del metal base NO SE EVALÚA.",
   "Se supone carga directa uniforme sobre gargantas efectivas, orientación de 90° y sin incremento direccional de resistencia.",
   "No se comprueban excentricidad, momentos, flexión del grupo, fatiga, tensiones residuales, tamaño mínimo/máximo por espesor de placa, requisitos de procedimiento, proceso de soldeo ni calidad de ejecución.",
   "El resultado CUMPLE no equivale a aprobar el diseño de la unión completa; confirmar selección de electrodo, materiales y requisitos aplicables con un especialista."
  ]
 };
}
