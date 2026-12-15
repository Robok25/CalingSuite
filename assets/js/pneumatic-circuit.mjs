// N06 · Evaluación preliminar de circuitos neumáticos de uno o dos cilindros.
// Reutiliza N01 y N02; barrido exacto de intervalos constantes, NO simulación dinámica.
import {calculatePneumaticCylinder} from "./pneumatic-cylinder.mjs";
import {calculatePneumaticValve} from "./pneumatic-valve.mjs";
const number=(v,name,zero=false)=>{if(v==null||v===""||!Number.isFinite(Number(v))||(zero?Number(v)<0:Number(v)<=0))throw Error(name+" debe ser "+(zero?"no negativo":"mayor que cero")+".");return Number(v)};
const optional=(v,name)=>v==null||v===""?null:number(v,name,true);
const EPS=1e-8;
export function calculatePneumaticCircuit(data){
 const count=number(data.actuatorCount,"Cantidad de cilindros");
 if(!Number.isInteger(count)||count<1||count>2)throw Error("Se admite uno o dos cilindros de doble efecto.");
 const strategy=data.sequence==="simultaneous"?"simultaneous":data.sequence==="sequential"?"sequential":null;
 if(!strategy)throw Error("Selecciona secuencia simultánea o secuencial.");
 const controlType=data.controlType??"solenoid52";
 if(!["solenoid52","pilot32"].includes(controlType))throw Error("Selecciona un tipo de mando válido: 5/2 directo o 5/2 pilotado por 3/2.");
 const speedControl=data.speedControl??"none";
 if(!["none","meterOut"].includes(speedControl))throw Error("Selecciona un método de regulación de velocidad válido.");
 const gauge=number(data.gaugePressureBar,"Presión de trabajo");
 const atm=number(data.atmosphericBar??1.01325,"Presión atmosférica");
 const loss=optional(data.networkLossBar,"Pérdida de red");
 // La presión ingresada es la requerida en el actuador, no la presión de cabecera.
 // La presión realmente disponible requiere cotejar depósito/compresor y pérdidas.
 const pressureAtActuator=loss===null?null:gauge;
 const availableFad=optional(data.effectiveFadNLMin,"FAD útil disponible");
 const ratedValve=optional(data.valveNominalFlowNLMin,"Caudal nominal declarado de válvula");
 const margin=number(data.flowReserveFactor??1.3,"Factor de margen de caudal");
 if(margin<1)throw Error("El margen de caudal debe ser al menos 1.");
 const cyclePeriod=number(data.cyclePeriodS,"Periodo del ciclo");
 const repeats=number(data.cycleCount??10,"Cantidad de ciclos");
 if(!Number.isInteger(repeats)||repeats>1000)throw Error("Cantidad de ciclos debe ser un entero de 1 a 1000.");
 const receiver=optional(data.receiverVolumeL,"Volumen de depósito");
 const high=optional(data.pressureHighBar,"Presión alta del depósito");
 const low=optional(data.pressureLowBar,"Presión baja del depósito");
 const fill=number(data.initialFillFraction??1,"Fracción inicial de reserva",true);
 if(fill>1)throw Error("La fracción inicial debe estar entre 0 y 1.");
 const storageProvided=receiver!==null||high!==null||low!==null;
 if(storageProvided&&(receiver===null||receiver===0||high===null||low===null||high<=low))throw Error("Para evaluar depósito proporciona volumen y presiones alta y baja coherentes.");
 const requestedFS=number(data.requiredSafetyFactor??1.5,"Factor de seguridad");
 const efficiency=number(data.mechanicalEfficiency??.85,"Eficiencia mecánica");
 if(efficiency>1)throw Error("Eficiencia mecánica no puede superar 1.");
 if(!Array.isArray(data.actuators)||data.actuators.length<count)throw Error("Faltan los datos de los cilindros.");
 const stages=[],events=[],actuators=[];
 let sequenceEnd=0;
 for(let i=0;i<count;i++){
  const a=data.actuators[i],label=i===0?"A":"B";
  if(!a)throw Error("Faltan datos del cilindro "+label);
  const tExt=number(a.extendTimeS,"Tiempo avance "+label);
  const tRet=number(a.retractTimeS,"Tiempo retroceso "+label);
  const delay=number(a.startDelayS??0,"Retardo inicial "+label,true);
  const start= i===0?delay:strategy==="sequential"?sequenceEnd+delay:delay;
  const end=start+tExt+tRet;
  const pressure=gauge;
  const c=calculatePneumaticCylinder({boreMm:a.boreMm,rodMm:a.rodMm,strokeMm:a.strokeMm,gaugePressureBar:pressure,ambientPressureBar:atm,mechanicalEfficiency:efficiency,loadN:a.loadN??0,requiredSafetyFactor:requestedFS,cyclesPerMinute:60/cyclePeriod});
  const flow=calculatePneumaticValve({boreMm:a.boreMm,rodMm:a.rodMm,strokeMm:a.strokeMm,gaugePressureBar:pressure,ambientPressureBar:atm,extendTimeS:tExt,retractTimeS:tRet,cyclesPerMin:60/cyclePeriod,reserveFactor:margin});
  actuators.push({label,cylinder:c,valve:flow,startS:start,endS:end,motionS:tExt+tRet});
  stages.push({label:label+"+",startS:start,endS:start+tExt,flowNLMin:flow.flow.extendNLMin});
  stages.push({label:label+"−",startS:start+tExt,endS:end,flowNLMin:flow.flow.retractNLMin});
  events.push({timeS:start,delta:flow.flow.extendNLMin},{timeS:start+tExt,delta:flow.flow.retractNLMin-flow.flow.extendNLMin},{timeS:end,delta:-flow.flow.retractNLMin});
  sequenceEnd=Math.max(sequenceEnd,end);
 }
 if(sequenceEnd>cyclePeriod+EPS)throw Error("El tiempo de movimientos excede el periodo del ciclo. Aumenta el periodo o reduce tiempos/retardos.");
 const marks=[0,cyclePeriod,...events.map(x=>x.timeS)].sort((a,b)=>a-b);
 const times=marks.filter((t,i)=>i===0||t-marks[i-1]>EPS);
 let peakFlow=0,totalFreeNL=0,activeFlow=0;const intervals=[];
 for(let i=0;i<times.length-1;i++){
  const t0=times[i],t1=times[i+1],seconds=t1-t0;
  const mid=(t0+t1)/2;
  const demand=stages.filter(x=>x.startS<=mid&&mid<x.endS).reduce((sum,x)=>sum+x.flowNLMin,0);
  intervals.push({startS:t0,endS:t1,flowNLMin:demand,netFlowNLMin:availableFad===null?null:availableFad-demand,active:stages.filter(x=>x.startS<=mid&&mid<x.endS).map(x=>x.label)});
  peakFlow=Math.max(peakFlow,demand);totalFreeNL+=demand*seconds/60;
  if(demand>EPS)activeFlow=Math.max(activeFlow,demand);
 }
 const meanFlow=totalFreeNL*60/cyclePeriod;
 const peakWithMargin=peakFlow*margin;
 const netMean=availableFad===null?null:availableFad-meanFlow;
 const forcePass=actuators.every(x=>x.cylinder.checks.sizingPass===true);
 const forceEvaluable=actuators.every(x=>x.cylinder.checks.sizingPass!==null);
 const comparison= ratedValve===null?null:ratedValve+EPS>=Math.max(...actuators.map(x=>x.valve.flow.peakRequiredNLMin));
 const supplyAveragePass=netMean===null?null:netMean>=-EPS;
 const supplyPeakPass=availableFad===null?null:availableFad+EPS>=peakWithMargin;
 const referencePressurePass=pressureAtActuator===null?null:pressureAtActuator>0;
 let reservoir=null;
 if(storageProvided&&availableFad!==null){
  const capacity=receiver*(high-low)/atm;let stored=capacity*fill,minStored=stored,firstFailure=null,firstFailureTimeS=null,unserved=0,vented=0;
  const trace=[{timeS:0,storedNL:stored}];
  for(let k=0;k<repeats;k++){
   for(const step of intervals){
    const dt=step.endS-step.startS,raw=stored+(availableFad-step.flowNLMin)*dt/60;
    if(raw < -EPS&&firstFailure===null){
     firstFailure=k+1;
     firstFailureTimeS=k*cyclePeriod+step.startS+stored/(step.flowNLMin-availableFad)*60;
    }
    unserved+=Math.max(0,-raw);vented+=Math.max(0,raw-capacity);
    stored=Math.min(capacity,Math.max(0,raw));minStored=Math.min(minStored,stored);
   }
   if(k<149||k===repeats-1||k%Math.ceil(repeats/150)===0)trace.push({timeS:(k+1)*cyclePeriod,storedNL:stored});
  }
  reservoir={capacityNL:capacity,minimumNL:minStored,finalNL:stored,unservedNL:unserved,ventedNL:vented,firstFailureCycle:firstFailure,firstFailureTimeS,pass:firstFailure===null,trace,pressureAtLowBar:loss===null?null:low-loss};
 }
 const pressurePass=reservoir===null||loss===null?null:reservoir.pressureAtLowBar+EPS>=gauge;
 const servicePressurePass=reservoir?.pass===false?false:pressurePass;
 const failed=forceEvaluable&&!forcePass||supplyAveragePass===false||reservoir?.pass===false||pressurePass===false;
 const warnings=[
  "Circuito de uno o dos cilindros de doble efecto, con válvula 5/2 ideal por actuador. La secuencia representa tiempos impuestos, no automatismos ni simulación física.",
  "Las fuerzas usan N01 y la demanda por carrera usa N02 a la presión requerida en el actuador, que es una hipótesis de cálculo hasta verificar suministro y pérdidas. No incluyen contrapresión, fricción variable, amortiguación, fugas, golpes ni efectos dinámicos.",
  "El pico es la suma temporal de flujos medios de movimientos superpuestos. No determina el caudal instantáneo máximo real ni verifica conductancia ISO 6358.",
  "FAD y caudales calculados deben compartir la misma referencia de volumen de aire libre (presión y temperatura).",
  "El caudal nominal de válvula es una comparación documental únicamente; SIN curva de fabricante, selección de válvula NO EVALUABLE.",
  "El esquema es funcional y no constituye un plano ISO 1219 completo ni especificación de seguridad de maquinaria.",
  "No se evalúa la seguridad funcional, enclavamientos, paro de emergencia, sensores, PLC ni la certificación de depósito/compresor."
 ];
 if(controlType==="pilot32")warnings.push("Mando 3/2 de pilotaje seleccionado: lógica de pilotaje, consumo de señal, pilotaje mínimo y respuesta de válvula NO EVALUABLE.");
 if(speedControl==="meterOut")warnings.push("Estrangulación en escape seleccionada: la velocidad introducida es un objetivo; coeficiente del regulador, estabilidad y contrapresión NO EVALUABLE.");
 if(loss===null)warnings.push("Pérdida de distribución desconocida: presión real en actuador NO EVALUABLE; las fuerzas usan la presión objetivo introducida.");
 if(pressurePass===false)warnings.push("La presión disponible al corte bajo, descontada la pérdida de red, es inferior a la requerida en los actuadores.");
 if(pressurePass===null)warnings.push("No se puede verificar la presión requerida durante todo el servicio con los datos de depósito y red disponibles.");
 if(ratedValve===null)warnings.push("Falta caudal nominal de válvula: comparación documental NO EVALUABLE.");
 if(!forceEvaluable)warnings.push("Una o más cargas son cero: fuerza frente a carga NO EVALUABLE, no declarar CUMPLE.");
 if(availableFad===null)warnings.push("FAD no especificado: suficiencia del suministro NO EVALUABLE.");
 if(!storageProvided)warnings.push("Sin datos de depósito, reserva en ciclos NO EVALUABLE.");
 if(reservoir&&!reservoir.pass)warnings.push("La reserva llega al corte bajo: no se garantiza presión durante todos los movimientos, aunque la comparación estática al corte bajo sea favorable.");
 if(reservoir&&reservoir.unservedNL>0)warnings.push("El déficit acumulado representa demanda teórica insatisfecha por intervalos bajo el corte bajo, no volumen negativo dentro del depósito.");
 if(supplyAveragePass===false)warnings.push("El FAD es insuficiente para la demanda media: ningún depósito finito sostiene ciclos indefinidamente.");
 return {input:{actuatorCount:count,sequence:strategy,controlType,speedControl,gaugePressureBar:gauge,atmosphericBar:atm,networkLossBar:loss,pressureAtActuatorBar:pressureAtActuator,cyclePeriodS:cyclePeriod,cycleCount:repeats,effectiveFadNLMin:availableFad,valveNominalFlowNLMin:ratedValve,flowReserveFactor:margin,mechanicalEfficiency:efficiency,requiredSafetyFactor:requestedFS},actuators,stages,intervals,flow:{peakNLMin:peakFlow,peakWithMarginNLMin:peakWithMargin,averageNLMin:meanFlow,cycleConsumptionNL:totalFreeNL,netAverageNLMin:netMean},reservoir,checks:{forcePass:forceEvaluable?forcePass:null,supplyAveragePass,supplyPeakComparison:supplyPeakPass,valveNominalComparison:comparison,valveVerified:false,pressureEvaluable:pressurePass!==null,pressurePass,servicePressurePass,reservoirPass:reservoir?.pass??null,serviceVerified:false},status:failed?"NO CUMPLE · CRITERIO PRELIMINAR":"VERIFICACIÓN PARCIAL · CIRCUITO IDEALIZADO",warnings};
}
