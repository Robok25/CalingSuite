// N03 · Aire comprimido: demanda agregada y tramo de tubería idealizado.
// Un solo tramo recto equivalente; gas ideal isotermo y Darcy–Weisbach integrado.
// Caudal "normal" definido a 1.01325 bar abs y 20 °C (NO certifica capacidad FRL).
let n02Publication=null;
const copy=x=>x==null?null:JSON.parse(JSON.stringify(x));
const pos=(v,label,zero=false)=>{if(v==null||v==="")throw Error(label+" es obligatorio.");const n=Number(v);if(!Number.isFinite(n)||(zero?n<0:n<=0))throw Error(label+" debe ser "+(zero?"no negativo":"positivo")+".");return n;};
export const pneumaticTubeReference=Object.freeze([
 {id:"tube-4",label:"Tubo neumático · Ø interior 4 mm · referencia geométrica",idMm:4},
 {id:"tube-6",label:"Tubo neumático · Ø interior 6 mm · referencia geométrica",idMm:6},
 {id:"tube-8",label:"Tubo neumático · Ø interior 8 mm · referencia geométrica",idMm:8},
 {id:"tube-10",label:"Tubo neumático · Ø interior 10 mm · referencia geométrica",idMm:10},
 {id:"tube-12",label:"Tubo neumático · Ø interior 12 mm · referencia geométrica",idMm:12},
 {id:"tube-16",label:"Tubo neumático · Ø interior 16 mm · referencia geométrica",idMm:16},
 {id:"tube-20",label:"Tubo neumático · Ø interior 20 mm · referencia geométrica",idMm:20},
 {id:"tube-25",label:"Tubo neumático · Ø interior 25 mm · referencia geométrica",idMm:25}
]);
export const PNEUMATIC_SUPPLY_SOURCES=Object.freeze([
 {name:"Festo · fundamentos de preparación del aire",url:"https://media.festo.com/media/107322_documentation.pdf"},
 {name:"Festo · white paper sobre filtros, presión y caudal",url:"https://assets.ctfassets.net/0dp0q8fwqppq/GCC0gu7v85RCwyDFtuUJ6/e5a6cc5149bfbd8a00c7e63d3d179ebf/White_Paper_-_Compressed_air_preparation_in_pneumatics.pdf"},
 {name:"Darcy-Weisbach y restricciones para aire comprimido",url:"https://www.mdpi.com/2073-8994/17/12/2018"}
]);
export function publishN02Demand(r){
 if(!r?.input||!r.flow||!(r.flow.peakRequiredNLMin>0)||!(r.flow.averageNLMin>=0))throw Error("Calcula N02 con datos válidos antes de enviar.");
 n02Publication=copy({source:"N02 · Caudal y válvulas",peakNLMin:r.flow.peakRequiredNLMin,averageNLMin:r.flow.averageNLMin,pressureBar:r.input.gaugePressureBar,ambientPressureBar:r.input.ambientPressureBar,scope:"Caudal de pico requerido con margen de N02; no es caudal nominal certificado ni velocidad real."});
 return copy(n02Publication);
}
export function importedN02Demand(){return copy(n02Publication);}
export function calculatePneumaticDistribution(d){
 const peak=pos(d.peakPerActuatorNLMin,"Demanda máxima por actuador"),average=pos(d.averagePerActuatorNLMin,"Consumo promedio por actuador",true);
 const count=pos(d.actuatorCount,"Número de actuadores"),sim=pos(d.simultaneousCount,"Actuadores simultáneos");
 if(!Number.isInteger(count)||!Number.isInteger(sim)||sim>count)throw Error("Los actuadores deben ser enteros y los simultáneos no pueden superar el total.");
 const pressure=pos(d.gaugePressureBar,"Presión de trabajo"),atmos=pos(d.atmosphericPressureBar??1.01325,"Presión de referencia absoluta");
 const tube=pos(d.tubeInsideDiameterMm,"Diámetro interior del tubo"),length=pos(d.tubeLengthM,"Longitud del tramo",true),K=pos(d.minorLossK??0,"Suma de pérdidas locales K",true);
 const roughMm=pos(d.roughnessMm??.007,"Rugosidad absoluta",true),tempC=Number(d.temperatureC??20);
 if(!Number.isFinite(tempC)||tempC<=-273.15||tempC>150)throw Error("Temperatura fuera del rango de cálculo.");
 const reserve=pos(d.extraReserve??1,"Margen adicional de red",true);
 if(reserve<1)throw Error("El margen adicional no puede ser menor que 1.00.");
 const limit=pos(d.allowedPressureDropBar??.2,"Pérdida de presión objetivo");
 const velocityLimit=pos(d.maxVelocityMS??20,"Velocidad máxima objetivo");
 const ratedFlow=d.frlRatedNLMin==null||d.frlRatedNLMin===""?null:pos(d.frlRatedNLMin,"Caudal nominal FRL");
 const outletTarget=pressure-limit;
 const maxNLmin=peak*sim*reserve,avgNLmin=average*count;
 const referenceK=293.15,T=tempC+273.15,referenceDensity=1.204,referenceP=101325;
 const R=287.05,viscosity=1.81e-5*Math.pow(T/referenceK,1.5)*(referenceK+110.4)/(T+110.4);
 const area=Math.PI*Math.pow(tube/1000,2)/4,massFlow=maxNLmin/60000*referenceDensity;
 const inletAbs=(pressure+atmos)*1e5,refRatio=atmos*1e5/referenceP;
 // El caudal declarado en NL/min se considera referido a 1.01325 bar y 20 °C.
 const rhoIn=inletAbs/(R*T),velocity=massFlow/(rhoIn*area),reynolds=massFlow*(tube/1000)/(area*viscosity);
 const relativeRough=(roughMm/1000)/(tube/1000);
 const f=reynolds<2300?64/reynolds:Math.pow(-1.8*Math.log10(Math.pow(relativeRough/3.7,1.11)+6.9/reynolds),-2);
 const coeff=f*length/(tube/1000)+K;
 const outletSquared=inletAbs**2-coeff*massFlow**2*R*T/area**2;
 const physical=outletSquared>0;
 const outAbs=physical?Math.sqrt(outletSquared):null;
 const dropBar=physical?(inletAbs-outAbs)/1e5:null;
 const outGauge=physical?outAbs/1e5-atmos:null;
 const pressurePass=physical&&dropBar<=limit;
 const velocityPass=velocity<=velocityLimit;
 const catalogComparison=ratedFlow===null?null:ratedFlow>=maxNLmin;
 const narrow=physical&&dropBar/inletAbs*1e5<=.1;
 const warnings=[
 "Tramo equivalente único y caudal estacionario: en redes con ramales se necesita el caudal por tramo y topología real.",
 "La caída de presión usa gas ideal isotermo, fricción Darcy (Haaland/laminar) y pérdidas locales K supuestas. No modela transitorios, fugas, turbulencia en accesorios individuales ni temperatura variable.",
 "El diámetro indicado es INTERIOR. Las dimensiones seleccionables son ejemplos geométricos, no productos ni fichas certificadas.",
 "La potencia del compresor, el tamaño del depósito, la capacidad de FRL y el desempeño de reguladores/válvulas siguen NO EVALUABLES sin datos de fabricante."
 ];
 if(!physical)warnings.push("La ecuación produce una presión de salida no física con este caudal y sección: se requiere aumentar diámetro, revisar simultaneidad o usar un modelo de flujo compresible apropiado.");
 else if(!narrow)warnings.push("La caída supera 10 % de presión absoluta de entrada: la aproximación isotérmica simplificada queda fuera del rango prudente de predimensionamiento.");
 if(reynolds>=2300&&reynolds<=4000)warnings.push("Flujo en región de transición; el factor de fricción aproximado tiene mayor incertidumbre.");
 if(ratedFlow!==null)warnings.push("La comparación con NL/min nominal FRL no verifica capacidad a la presión y caída reales: consulta curvas de fabricante a tu Δp.");
 if(!velocityPass)warnings.push("La velocidad de aire excede el objetivo elegido; aumenta diámetro o revisa demanda.");
 const withinModel=physical&&narrow;
 const status=!withinModel?"NO EVALUABLE · TUBERÍA FUERA DE ALCANCE":(!pressurePass||!velocityPass)?"NO CUMPLE · OBJETIVOS DE TUBERÍA":"VERIFICACIÓN PARCIAL · TUBERÍA PRELIMINAR";
 return {input:{peakPerActuatorNLMin:peak,averagePerActuatorNLMin:average,actuatorCount:count,simultaneousCount:sim,gaugePressureBar:pressure,atmosphericPressureBar:atmos,tubeInsideDiameterMm:tube,tubeLengthM:length,minorLossK:K,roughnessMm:roughMm,temperatureC:tempC,extraReserve:reserve,allowedPressureDropBar:limit,maxVelocityMS:velocityLimit,frlRatedNLMin:ratedFlow},
 demand:{peakTotalNLMin:maxNLmin,averageTotalNLMin:avgNLmin},pipe:{areaM2:area,massFlowKgS:massFlow,velocityInletMS:velocity,reynolds,frictionFactor:f,pressureDropBar:dropBar,outletPressureGaugeBar:outGauge,inletPressureAbsoluteBar:inletAbs/1e5,pressureDropRatio:physical?dropBar/(inletAbs/1e5):null},checks:{physical,withinModel,pressurePass,velocityPass,frlNominalFlowComparison:catalogComparison,frlVerified:false},status,warnings};
}
