// Dimensionamiento neumático: valores ideales y eficiencias definidas por el usuario.
// Los diámetros son elecciones NOMINALES (ISO 15552); varilla sugerida no es
// equivalente a una designación, referencia comercial, ni comprobación de pandeo.
export const pneumaticBoresMm=Object.freeze([32,40,50,63,80,100,125,160,200,250,320]);
export const suggestedRodMm=Object.freeze({32:12,40:16,50:20,63:20,80:25,100:25,125:32,160:40,200:50,250:63,320:80});
export const pneumaticReference=Object.freeze({standard:"ISO 15552:2018",sourceUrl:"https://www.iso.org/standard/66921.html",catalogUrl:"https://www.festo.com/media/catalog/204256_documentation.pdf",scope:"Dimensiones nominales de cilindros de montaje desmontable; no es selección de SKU ni certificación de fabricante."});
const positive=(v,name,allowZero=false)=>{if(v===""||v===null||v===undefined)throw Error(name+" es obligatorio.");const x=Number(v);if(!Number.isFinite(x)||x<0||(!allowZero&&x===0))throw Error(name+" debe ser "+(allowZero?"no negativo":"mayor que cero")+".");return x;};
export function calculatePneumaticCylinder(data){
 const bore=positive(data.boreMm,"Diámetro del pistón"),rod=positive(data.rodMm,"Diámetro del vástago");
 if(rod>=bore)throw Error("El vástago debe tener un diámetro menor al pistón.");
 const stroke=positive(data.strokeMm,"Carrera"),pressure=positive(data.gaugePressureBar,"Presión manométrica");
 const ambient=positive(data.ambientPressureBar??1.01325,"Presión atmosférica absoluta");
 const efficiency=positive(data.mechanicalEfficiency??.85,"Eficiencia mecánica");
 if(efficiency>1)throw Error("La eficiencia debe estar entre 0 y 1.");
 const load=positive(data.loadN??0,"Carga externa",true),fs=positive(data.requiredSafetyFactor??1.5,"Factor de seguridad");
 const cycles=positive(data.cyclesPerMinute??10,"Ciclos por minuto",true);
 const areaExtension=Math.PI*bore**2/4,areaRetraction=Math.PI*(bore**2-rod**2)/4;
 const pressureMPa=pressure*.1;
 const forceExtension=areaExtension*pressureMPa,forceRetraction=areaRetraction*pressureMPa;
 const netExtension=forceExtension*efficiency,netRetraction=forceRetraction*efficiency;
 const volumeExtensionL=areaExtension*stroke/1e6,volumeRetractionL=areaRetraction*stroke/1e6;
 const absoluteBar=pressure+ambient,normalVolumeL=(volumeExtensionL+volumeRetractionL)*absoluteBar/ambient;
 const normalFlowNLMin=normalVolumeL*cycles;
 const extensionFS=load===0?null:netExtension/load,retractionFS=load===0?null:netRetraction/load;
 const extensionPass=load===0?null:extensionFS>=fs,retractionPass=load===0?null:retractionFS>=fs;
 const availableNormalFlow=data.availableNormalFlowNLMin==null||data.availableNormalFlowNLMin===""?null:positive(data.availableNormalFlowNLMin,"Caudal disponible");
 const flowPass=availableNormalFlow===null?null:availableNormalFlow>=normalFlowNLMin;
 const sizingPass=extensionPass===null?null:extensionPass&&retractionPass;
 const warnings=[
 "Estimación teórica isotérmica de aire libre: no incluye volumen muerto, mangueras, válvulas, fugas, contrapresión ni picos de caudal.",
 "Eficiencia mecánica definida por el usuario: no sustituye curva de fuerzas, fricción, velocidad ni ficha del actuador.",
 "NO EVALUADO: pandeo del vástago, topes, amortiguación, fijaciones, cargas laterales y fuerzas dinámicas.",
 "El caudal promedio no dimensiona las válvulas ni demuestra la velocidad; faltan coeficientes de flujo y presión diferencial."
 ];
 if(!pneumaticBoresMm.includes(bore))warnings.push("Diámetro personalizado: no representa necesariamente una medida nominal de ISO 15552.");
 if(load===0)warnings.push("Carga externa igual a cero: la capacidad útil frente a carga no puede declararse CUMPLE.");
 if(flowPass===null)warnings.push("Caudal disponible NO EVALUADO: introdúcelo en Avanzado para comparación de consumo promedio.");
 const status=sizingPass===false||flowPass===false?"NO CUMPLE · MODELO PRELIMINAR":sizingPass===true&&(flowPass===true||flowPass===null)?"CUMPLE · MODELO PRELIMINAR":"NO EVALUABLE · CARGA POR DEFINIR";
 return {input:{boreMm:bore,rodMm:rod,strokeMm:stroke,gaugePressureBar:pressure,ambientPressureBar:ambient,mechanicalEfficiency:efficiency,loadN:load,requiredSafetyFactor:fs,cyclesPerMinute:cycles,availableNormalFlowNLMin:availableNormalFlow},areas:{extensionMm2:areaExtension,retractionMm2:areaRetraction},forces:{extensionN:forceExtension,retractionN:forceRetraction,effectiveExtensionN:netExtension,effectiveRetractionN:netRetraction},consumption:{volumeExtensionL,volumeRetractionL,normalVolumePerCycleL:normalVolumeL,normalFlowNLMin},checks:{extensionFS,retractionFS,extensionPass,retractionPass,flowPass,sizingPass},status,warnings};
}
