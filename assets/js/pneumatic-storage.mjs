// N04 · Predimensionamiento de compresor y reserva de aire comprimido.
// Demanda libre NL/min; presión bar manométrica; hipótesis isotérmica.
let published=null;
const clone=o=>o==null?null:JSON.parse(JSON.stringify(o));
const requireN=(value,name,allowZero=false)=>{
 if(value===null||value===undefined||value==="")throw Error(name+" es obligatorio.");
 const n=Number(value);
 if(!Number.isFinite(n)||(allowZero?n<0:n<=0))throw Error(name+" debe ser "+(allowZero?"no negativo":"mayor que cero")+".");
 return n;
};
export function publishN03Supply(result){
 if(!result?.input||!result?.demand)throw Error("Calcula N03 antes de enviar sus datos.");
 const peak=Number(result.demand.peakTotalNLMin),average=Number(result.demand.averageTotalNLMin);
 if(!Number.isFinite(peak)||peak<=0||!Number.isFinite(average)||average<0)throw Error("La demanda de N03 no es válida.");
 published=clone({source:"N03 · Preparación y distribución",peakNLMin:peak,averageNLMin:average,requiredGaugePressureBar:result.input.gaugePressureBar,distributionDropBar:result.checks?.withinModel?result.pipe.pressureDropBar:null,atmosphericBar:result.input.atmosphericPressureBar,note:result.checks?.withinModel?"Caída estimada de un tramo equivalente, no incluye FRL ni ramales.":"Pérdida de red no evaluable: se requiere confirmar presión a los puntos de consumo."});
 return clone(published);
}
export function importedN03Supply(){return clone(published);}
export function calculatePneumaticStorage(d){
 const peak=requireN(d.peakNLMin,"Caudal pico de red");
 const avg=requireN(d.averageNLMin,"Consumo promedio de red",true);
 if(avg>peak)throw Error("El consumo promedio no puede superar la demanda pico de la red.");
 const fad=requireN(d.compressorFadNLMin,"Caudal FAD real del compresor",true);
 const availability=requireN(d.availableFraction??1,"Fracción de disponibilidad");
 if(availability>1)throw Error("La fracción de disponibilidad no puede exceder 1.");
 const pulse=requireN(d.pulseDurationS,"Duración del pico",true);
 const volume=requireN(d.receiverVolumeL,"Volumen del depósito",true);
 const pressureHigh=requireN(d.pressureHighBar,"Presión alta");
 const pressureLow=requireN(d.pressureLowBar,"Presión baja");
 if(pressureHigh<=pressureLow)throw Error("La presión alta debe superar a la baja.");
 const ambient=requireN(d.atmosphericBar??1.01325,"Presión atmosférica absoluta");
 const pressureRequired=requireN(d.requiredGaugePressureBar,"Presión requerida en el punto de consumo");
 const networkLoss=d.networkLossBar===""||d.networkLossBar===null||d.networkLossBar===undefined?null:requireN(d.networkLossBar,"Pérdida estimada en red",true);
 const factor=requireN(d.storageFactor??1.2,"Factor adicional de reserva");
 if(factor<1)throw Error("El factor de reserva debe ser al menos 1.00.");
 const maxReceiverRating=d.receiverMaxWorkingPressureBar===""||d.receiverMaxWorkingPressureBar==null?null:requireN(d.receiverMaxWorkingPressureBar,"Presión máxima admisible del depósito");
 const maxCompPressure=d.compressorMaxWorkingPressureBar===""||d.compressorMaxWorkingPressureBar==null?null:requireN(d.compressorMaxWorkingPressureBar,"Presión máxima del compresor");
 const effective=fad*availability;
 const deltaPressure=pressureHigh-pressureLow;
 const peakDeficitNLmin=Math.max(0,peak-effective);
 const pulseDeficitNL=peakDeficitNLmin*pulse/60;
 const reserveNL=volume*deltaPressure/ambient;
 const requiredVolumeL=pulseDeficitNL*ambient/deltaPressure*factor;
 const reserveRequiredNL=pulseDeficitNL*factor;
 const capacityMarginNL=reserveNL-reserveRequiredNL;
 const pressureAtActuatorBar=networkLoss===null?null:pressureLow-networkLoss;
 const sustainable=effective>=avg;
 const storagePass=volume>=requiredVolumeL-1e-9;
 const rechargeSurplusNLMin=effective-avg;
 const rechargeTimeS=pulseDeficitNL<=1e-12?0:rechargeSurplusNLMin>0?pulseDeficitNL/rechargeSurplusNLMin*60:null;
 const pressurePass=pressureAtActuatorBar===null?null:pressureAtActuatorBar+1e-9>=pressureRequired;
 const receiverRated=maxReceiverRating==null?null:maxReceiverRating>=pressureHigh;
 const compressorRated=maxCompPressure==null?null:maxCompPressure>=pressureHigh;
 const warnings=[
  "La reserva se calcula para un único pulso rectangular de caudal constante; NO simula ciclos repetidos, control carga/descarga, arranques por hora ni picos transitorios.",
  "El FAD debe ser caudal útil entregado por el compresor en las condiciones reales de presión; no usar desplazamiento geométrico como sustituto.",
  "Se supone compresor aportando aire durante todo el pulso. La fracción de disponibilidad es una hipótesis de servicio, no un ciclo de control certificado.",
  "El depósito es un recipiente a presión: la capacidad de almacenamiento NO valida su resistencia, espesor, válvula de alivio, inspecciones ni cumplimiento de NOM-020-STPS-2011. Consultar equipos certificados y personal competente.",
  "No se evalúa tamaño de secador, potencia eléctrica, eficiencia energética, calidad del aire, fugas ni curva de fabricante.",
  "Los caudales NL/min se tratan como volúmenes equivalentes a la presión atmosférica absoluta introducida. Para valores normalizados de catálogo, confirmar que FAD y demanda usen la misma condición de referencia de presión y temperatura.",
  "El tiempo de recuperación solo repone el déficit neto del pulso con FAD excedente sobre el promedio; no incluye el margen adicional ni los controles del compresor."
 ];
 if(networkLoss==null)warnings.push("Pérdida de presión de la red NO EVALUABLE: verificar presión mínima en el punto de consumo.");
 if(!sustainable)warnings.push("El compresor entrega menos que el consumo promedio: el depósito se agotará si este régimen se mantiene.");
 if(!storagePass)warnings.push("La reserva del depósito es inferior a la necesaria para el pico y factor introducidos.");
 if(rechargeTimeS===null)warnings.push("Sin excedente de FAD sobre demanda promedio no se puede reponer el déficit tras el pulso.");
 if(receiverRated===null)warnings.push("Falta presión máxima admisible documentada del depósito: seguridad del recipiente NO EVALUABLE.");
 if(compressorRated===null)warnings.push("Falta presión de servicio máxima documentada del compresor: capacidad a presión NO EVALUABLE.");
 const operationalFail=!sustainable||!storagePass||pressurePass===false||receiverRated===false||compressorRated===false;
 return {input:{peakNLMin:peak,averageNLMin:avg,compressorFadNLMin:fad,availableFraction:availability,pulseDurationS:pulse,receiverVolumeL:volume,pressureHighBar:pressureHigh,pressureLowBar:pressureLow,atmosphericBar:ambient,requiredGaugePressureBar:pressureRequired,networkLossBar:networkLoss,storageFactor:factor,receiverMaxWorkingPressureBar:maxReceiverRating,compressorMaxWorkingPressureBar:maxCompPressure},
 supply:{effectiveFadNLMin:effective,averageMarginNLMin:effective-avg,peakDeficitNLMin:peakDeficitNLmin},
 reserve:{pressureBandBar:deltaPressure,freeAirAvailableNL:reserveNL,freeAirNeededNL:pulseDeficitNL,freeAirRequiredWithFactorNL:reserveRequiredNL,receiverVolumeRequiredL:requiredVolumeL,freeAirMarginNL:capacityMarginNL,rechargeTimeS},
 checks:{sustainable,storagePass,pressurePass,pressureAtActuatorBar,receiverRated,compressorRated,vesselSafetyVerified:false,compressorSelectionVerified:false},
 status:operationalFail?"NO CUMPLE · CONDICIONES OPERATIVAS":"VERIFICACIÓN PARCIAL · RESERVA PRELIMINAR",warnings};
}
