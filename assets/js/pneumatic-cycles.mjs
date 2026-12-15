// N05 · Ciclos neumáticos: balance idealizado de aire libre por intervalos.
// Todo el caudal se expresa en NL/min a una referencia común; presiones manométricas.
let supplied=null,cyclePublication=null;
const copy=x=>x==null?null:JSON.parse(JSON.stringify(x));
const num=(x,label,zero=false)=>{if(x===""||x==null||!Number.isFinite(Number(x))||(zero?Number(x)<0:Number(x)<=0))throw Error(label+" debe ser "+(zero?"no negativo":"mayor que cero")+".");return Number(x);};
export function publishN04CycleData(result){
 if(!result?.input||!result?.supply||!result?.reserve)throw Error("Calcula N04 para enviar sus datos.");
 supplied=copy({source:"N04 · Compresor y depósito",peakNLMin:result.input.peakNLMin,backgroundNLMin:result.input.averageNLMin,effectiveFadNLMin:result.supply.effectiveFadNLMin,receiverVolumeL:result.input.receiverVolumeL,pressureHighBar:result.input.pressureHighBar,pressureLowBar:result.input.pressureLowBar,atmosphericBar:result.input.atmosphericBar,pulseDurationS:result.input.pulseDurationS,requiredGaugePressureBar:result.input.requiredGaugePressureBar,networkLossBar:result.input.networkLossBar});
 return copy(supplied);
}
export function importedN04CycleData(){return copy(supplied);}
export function publishN05CircuitData(result){
 if(!result?.input||!result?.demand||!result?.reserve)throw Error("Calcula N05 antes de enviar sus datos.");
 const i=result.input;
 cyclePublication=copy({source:"N05 · Ciclos de consumo",cyclePeriodS:i.cyclePeriodS,cycleCount:i.cycleCount,effectiveFadNLMin:i.effectiveFadNLMin,receiverVolumeL:i.receiverVolumeL,pressureHighBar:i.pressureHighBar,pressureLowBar:i.pressureLowBar,atmosphericBar:i.atmosphericBar,initialFillFraction:i.initialFillFraction,requiredGaugePressureBar:i.requiredGaugePressureBar,networkLossBar:i.networkLossBar,note:"Los caudales de consumo N05 no se transfieren: el nuevo circuito recalcula sus propios movimientos."});
 return copy(cyclePublication);
}
export function importedN05CircuitData(){return copy(cyclePublication);}
export function calculatePneumaticCycles(data){
 const peak=num(data.peakNLMin,"Caudal pico");
 const background=num(data.backgroundNLMin,"Caudal entre pulsos",true);
 const fad=num(data.effectiveFadNLMin,"FAD útil continuo",true);
 const duration=num(data.pulseDurationS,"Duración del pulso");
 const period=num(data.cyclePeriodS,"Periodo del ciclo");
 if(duration>period)throw Error("La duración del pulso no puede superar el periodo del ciclo.");
 if(background>peak)throw Error("El caudal entre pulsos no puede superar el caudal pico.");
 const cycles=num(data.cycleCount,"Cantidad de ciclos");
 if(!Number.isInteger(cycles)||cycles>10000)throw Error("Cantidad de ciclos: entero entre 1 y 10,000.");
 const volume=num(data.receiverVolumeL,"Volumen nominal del depósito");
 const high=num(data.pressureHighBar,"Presión alta");
 const low=num(data.pressureLowBar,"Presión baja",true);
 if(high<=low)throw Error("La presión alta debe superar a la presión baja.");
 const atmosphere=num(data.atmosphericBar??1.01325,"Presión atmosférica absoluta");
 const fill=num(data.initialFillFraction??1,"Fracción inicial de reserva",true);
 if(fill>1)throw Error("La fracción inicial debe estar entre 0 y 1.");
 const required=num(data.requiredGaugePressureBar,"Presión requerida en actuador");
 const loss=data.networkLossBar===""||data.networkLossBar==null?null:num(data.networkLossBar,"Pérdida en red",true);
 const reserveMax=volume*(high-low)/atmosphere;
 const pulseSeconds=duration,restSeconds=period-duration;
 const peakDelta=(fad-peak)*pulseSeconds/60;
 const restDelta=(fad-background)*restSeconds/60;
 const averageDemand=(peak*duration+background*restSeconds)/period;
 const averageBalance=fad-averageDemand;
 let reserve=reserveMax*fill,minimum=reserve,firstFailedCycle=null,firstFailedTimeS=null,overdraw=0,overflow=0;
 const samples=[{cycle:0,timeS:0,reserveNL:reserve,pressureGaugeBar:low+reserve*atmosphere/volume}];
 const segments=[{seconds:pulseSeconds,delta:peakDelta},{seconds:restSeconds,delta:restDelta}];
 for(let i=1;i<=cycles;i++){
  let elapsed=(i-1)*period;
  for(const seg of segments){
   if(seg.seconds===0)continue;
   const before=reserve,raw=before+seg.delta;
   if(raw< -1e-9&&firstFailedCycle===null){
    firstFailedCycle=i;
    firstFailedTimeS=elapsed+seg.seconds*(before/(before-raw));
   }
   overdraw+=Math.max(0,-raw);
   overflow+=Math.max(0,raw-reserveMax);
   reserve=Math.max(0,Math.min(reserveMax,raw));
   minimum=Math.min(minimum,reserve);
   elapsed+=seg.seconds;
  }
  // La presión no se extrapola fuera de la banda: el déficit se informa por separado.
  if(i<=150||i===cycles||i%Math.ceil(cycles/150)===0)samples.push({cycle:i,timeS:i*period,reserveNL:reserve,pressureGaugeBar:low+reserve*atmosphere/volume});
 }
 const pressureAtLow=loss==null?null:low-loss;
 const pressurePass=pressureAtLow==null?null:pressureAtLow+1e-9>=required;
 const cyclicBalancePass=averageBalance>=-1e-9;
 const reservePass=firstFailedCycle===null;
 // Una comparación estática en el corte bajo no garantiza presión durante un pulso con reserva agotada.
 const servicePressurePass=reservePass?pressurePass:false;
 const operationalPass=cyclicBalancePass&&reservePass&&servicePressurePass!==false;
 const warnings=[
  "Análisis de pulsos rectangulares periódicos, FAD constante e isotermia idealizada. No modela arranques, parada por presostato, caudales transitorios ni tiempos mínimos del compresor.",
  "La presión se calcula dentro de la banda de reserva; al agotarla se señala déficit, pero no se simula la presión real por debajo del corte bajo.",
  "FAD y demanda deben estar expresados con la misma referencia de aire libre; no equivale a una curva certificada de compresor.",
  "No se verifica resistencia ni certificación de recipientes, válvulas de seguridad, FRL, calidad de aire ni vida de equipos."
 ];
 if(!cyclicBalancePass)warnings.push("El FAD útil es inferior al consumo promedio del ciclo: ninguna reserva finita sostiene ciclos indefinidamente.");
 if(!reservePass)warnings.push("La reserva cae hasta el corte bajo durante la secuencia simulada. La presión requerida no puede garantizarse durante todo el ciclo, aunque la comparación estática al corte bajo sea favorable.");
 if(overdraw>0)warnings.push("El déficit acumulado suma faltantes teóricos por tramo bajo el corte bajo; no representa volumen almacenado negativo ni una demanda de reposición simultánea.");
 if(loss===null)warnings.push("No se conoce la pérdida de red: presión mínima en actuador NO EVALUABLE.");
 if(pressurePass===false)warnings.push("La presión en el actuador al corte bajo es inferior a la requerida.");
 return {input:{peakNLMin:peak,backgroundNLMin:background,effectiveFadNLMin:fad,pulseDurationS:duration,cyclePeriodS:period,cycleCount:cycles,receiverVolumeL:volume,pressureHighBar:high,pressureLowBar:low,atmosphericBar:atmosphere,initialFillFraction:fill,requiredGaugePressureBar:required,networkLossBar:loss},demand:{averageCycleNLMin:averageDemand,averageBalanceNLMin:averageBalance,peakDeltaNL:peakDelta,restDeltaNL:restDelta},reserve:{capacityNL:reserveMax,initialNL:reserveMax*fill,minimumNL:minimum,finalNL:reserve,overdrawNL:overdraw,overflowNL:overflow,firstFailedCycle,firstFailedTimeS,minimumGaugePressureBar:low+minimum*atmosphere/volume},checks:{cyclicBalancePass,reservePass,pressurePass,servicePressurePass,pressureAtLowBar:pressureAtLow,operationalPass,certificationVerified:false},status:operationalPass?"VERIFICACIÓN PARCIAL · CICLOS SIMULADOS":"NO CUMPLE · SERVICIO CÍCLICO",warnings,samples};
}
