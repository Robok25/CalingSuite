const finite=(value,name)=>{const n=Number(value);if(!Number.isFinite(n))throw new Error(`${name} debe ser un número finito.`);return n;};
const positive=(value,name)=>{const n=finite(value,name);if(n<=0)throw new Error(`${name} debe ser mayor que cero.`);return n;};
const integer=(value,name,min=1)=>{const n=positive(value,name);if(!Number.isInteger(n)||n<min)throw new Error(`${name} debe ser un entero mayor o igual a ${min}.`);return n;};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

export function chainPitchDiameter(pitchMm,teeth){
 const p=positive(pitchMm,"Paso de cadena"),z=integer(teeth,"Número de dientes",5);
 return p/Math.sin(Math.PI/z);
}
export function chainLengthInPitches(centerDistanceMm,pitchMm,z1,z2){
 const C=positive(centerDistanceMm,"Distancia entre centros"),p=positive(pitchMm,"Paso");
 const a=integer(z1,"Dientes del piñón",5),b=integer(z2,"Dientes de la catarina",5);
 const x=C/p;
 return 2*x+(a+b)/2+((b-a)**2)/(4*Math.PI**2*x);
}
export function centerDistanceFromLinks(links,pitchMm,z1,z2){
 const L=integer(links,"Longitud de cadena",2),p=positive(pitchMm,"Paso");
 const a=integer(z1,"Dientes del piñón",5),b=integer(z2,"Dientes de la catarina",5);
 const A=L-(a+b)/2,disc=A*A-2*(b-a)**2/Math.PI**2;
 if(disc<0)throw new Error("La longitud de cadena no permite una distancia entre centros real para estos dientes.");
 const x=(A+Math.sqrt(disc))/4;
 if(!(x>0))throw new Error("La distancia entre centros calculada no es positiva.");
 return x*p;
}
export function calculateRollerChainDrive(input){
 const powerKW=positive(input.powerKW,"Potencia transmitida");
 const inputRPM=positive(input.inputRPM,"Velocidad de entrada");
 const pitchMm=positive(input.pitchMm,"Paso de cadena");
 const z1=integer(input.smallTeeth,"Dientes del piñón",5),z2=integer(input.largeTeeth,"Dientes de la catarina",5);
 const serviceFactor=positive(input.serviceFactor??1,"Factor de servicio");
 const strands=integer(input.strands??1,"Número de hileras",1);
 if(z1>120||z2>150)throw new Error("El número de dientes está fuera del intervalo de esta herramienta (máximo 120/150).");
 const ratio=z2/z1,outputRPM=inputRPM/ratio;
 const torqueInput=9550*powerKW/inputRPM,torqueOutput=9550*powerKW/outputRPM;
 const pitchDiameter1=chainPitchDiameter(pitchMm,z1),pitchDiameter2=chainPitchDiameter(pitchMm,z2);
 const chainSpeed=pitchMm/1000*z1*inputRPM/60;
 const tangentialForce=powerKW*1000/chainSpeed;
 const designPowerKW=powerKW*serviceFactor;
 const centerInput=input.centerDistanceMm===""||input.centerDistanceMm==null?null:positive(input.centerDistanceMm,"Distancia entre centros");
 const linksInput=input.chainLinks===""||input.chainLinks==null?null:integer(input.chainLinks,"Número de pasos",2);
 if(centerInput===null&&linksInput===null)throw new Error("Indica la distancia entre centros o la longitud de cadena en pasos.");
 let theoreticalLinks,selectedLinks,actualCenterDistance,centerAdjustment;
 if(linksInput!==null){
  if(linksInput%2!==0)throw new Error("Para esta selección básica utiliza un número par de pasos; los eslabones acodados requieren reducción de capacidad del fabricante.");
  selectedLinks=linksInput;theoreticalLinks=chainLengthInPitches(centerDistanceFromLinks(linksInput,pitchMm,z1,z2),pitchMm,z1,z2);
  actualCenterDistance=centerDistanceFromLinks(selectedLinks,pitchMm,z1,z2);centerAdjustment=centerInput===null?null:actualCenterDistance-centerInput;
 }else{
  theoreticalLinks=chainLengthInPitches(centerInput,pitchMm,z1,z2);
  selectedLinks=Math.ceil(theoreticalLinks/2)*2;
  actualCenterDistance=centerDistanceFromLinks(selectedLinks,pitchMm,z1,z2);
  centerAdjustment=actualCenterDistance-centerInput;
 }
 const ratedPower=input.ratedPowerKW===""||input.ratedPowerKW==null?null:positive(input.ratedPowerKW,"Potencia admisible de catálogo");
 const capacityEvaluable=ratedPower!==null&&String(input.ratingSource??"").trim().length>0;
 const capacityPass=capacityEvaluable?designPowerKW<=ratedPower:null;
 const chainElongation=input.measuredLengthMm===""||input.measuredLengthMm==null?null:positive(input.measuredLengthMm,"Longitud medida de cadena");
 const nominalMeasuredLength=positive(input.measuredLinks??100,"Número de pasos medidos")*pitchMm;
 const elongationPercent=chainElongation===null?null:(chainElongation-nominalMeasuredLength)/nominalMeasuredLength*100;
 if(chainElongation!==null&&chainElongation<nominalMeasuredLength)throw new Error("La longitud medida no puede ser menor que la longitud nominal de los pasos indicados.");
 const allowedWearPercent=input.maxElongationPercent===""||input.maxElongationPercent==null?null:positive(input.maxElongationPercent,"Límite de elongación del fabricante");
 const wearSource=String(input.wearSource??"").trim();
 const wearEvaluable=elongationPercent!==null&&allowedWearPercent!==null&&wearSource.length>0;
 const wearPass=wearEvaluable?elongationPercent<=allowedWearPercent:null;
 const warnings=[];
 if(z1<15)warnings.push("El piñón tiene menos de 15 dientes; aumenta la articulación y la variación poligonal. Revisa el criterio del fabricante y la aplicación.");
 if(z2>120)warnings.push("La catarina grande supera 120 dientes; revisa dimensiones, desgaste y recomendaciones del fabricante.");
 if(chainSpeed>20)warnings.push("Velocidad de cadena elevada: la lubricación y el límite de velocidad deben verificarse con el fabricante.");
 if(selectedLinks%2!==0)warnings.push("Se requiere un eslabón acodado: la capacidad puede reducirse; esta versión evita recomendarlo y redondea a pasos pares.");
 if(capacityEvaluable&&!capacityPass)warnings.push("La potencia de diseño supera la potencia admisible de catálogo introducida.");
 if(!capacityEvaluable)warnings.push("Capacidad de transmisión NO EVALUABLE: falta potencia admisible de fabricante para la referencia, número de hileras, dientes, rpm y lubricación seleccionados, además de su fuente.");
 if(elongationPercent!==null&&!wearEvaluable)warnings.push("Desgaste NO EVALUABLE: captura límite de elongación permitido y referencia específica de fabricante/aplicación.");
 if(wearPass===false)warnings.push("NO CUMPLE · La elongación medida supera el límite de desgaste documentado; revisar reemplazo de cadena/catarinas.");
 if(wearPass===true)warnings.push("Elongación medida dentro del límite introducido por el usuario; no evalúa fisuras, rigidez de articulaciones, fatiga, lubricación ni resistencia residual.");
 return {
  geometry:{ratio,pitchMm,smallTeeth:z1,largeTeeth:z2,pitchDiameter1,pitchDiameter2,theoreticalLinks,selectedLinks,actualCenterDistance,centerAdjustment,centerDistanceInput:centerInput},
  kinematics:{inputRPM,outputRPM,chainSpeed,torqueInput,torqueOutput},
  loads:{tangentialForce,designPowerKW,serviceFactor,strands},
  capacity:{ratedPowerKW:ratedPower,capacityEvaluable,passes:capacityPass,ratingSource:String(input.ratingSource??"").trim()},
  wear:{measuredLengthMm:chainElongation,measuredLinks:chainElongation===null?null:positive(input.measuredLinks??100,"Pasos medidos"),elongationPercent,allowedWearPercent,wearSource,evaluable:wearEvaluable,passes:wearPass},
  checks:{geometry:true,capacity:capacityPass,wear:wearPass},
  warnings,
  conclusion:wearPass===false?"NO CUMPLE · DESGASTE DE CADENA":capacityEvaluable?(capacityPass?"CAPACIDAD CUMPLE":"CAPACIDAD NO CUMPLE"):"GEOMETRÍA CALCULADA · CAPACIDAD NO EVALUABLE"
 };
}
