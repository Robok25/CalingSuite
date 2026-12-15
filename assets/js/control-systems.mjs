// CalingSuite C01-C06: análisis preliminar y educativo; nunca genera lógica de seguridad certificada.
const required=(v,name,min=0)=>{if(v==null||v==="")throw Error(name+" es obligatorio.");const n=Number(v);if(!Number.isFinite(n)||n<min)throw Error(name+" fuera de rango.");return n;};
const optional=(v,name,min=0)=>v==null||v===""?null:required(v,name,min);
const integer=(v,name,min=0)=>{const n=required(v,name,min);if(!Number.isInteger(n))throw Error(name+" debe ser entero.");return n;};
const finite=n=>Number.isFinite(n)?n:null;
const status=c=>Object.values(c).some(v=>v===false)?"NO CUMPLE · VERIFICACIÓN PARCIAL":"VERIFICACIÓN PARCIAL · CRITERIOS INGRESADOS";
const clone=o=>o==null?null:JSON.parse(JSON.stringify(o));
let transfers={};
export function publishControl(code,result){if(!result?.input||!result?.checks)throw Error("Primero calcula correctamente.");transfers[code]=clone({source:code,...result.handoff});return clone(transfers[code]);}
export function importedControl(code){return clone(transfers[code]??null);}
const limit01=(v,name)=>{const n=required(v,name);if(n>1)throw Error(name+" debe ser ≤ 1.");return n;};
export function calculateSequence(d){
 const count=integer(d.cylinders,"Cilindros",1);if(count>4)throw Error("Se admiten de 1 a 4 cilindros para esta secuencia didáctica.");
 const steps=String(d.sequence??"").toUpperCase().replace(/[−–—]/g,"-").replace(/＋/g,"+").replace(/\s+/g,"").split(/[,;→]+/).filter(Boolean);
 if(!steps.length||steps.length>24)throw Error("La secuencia debe contener de 1 a 24 movimientos separados por comas.");
 const positions=Array(count).fill(false),events=[],used=new Set();let conflict=false;
 for(let i=0;i<steps.length;i++){const m=/^([A-D])([+-])$/.exec(steps[i]);if(!m)throw Error("Movimiento "+(i+1)+" inválido. Ejemplo: A+, B+, B-, A-.");
 const index=m[1].charCodeAt(0)-65;if(index>=count)throw Error("Movimiento de cilindro no declarado: "+m[1]+".");
 const extended=m[2]==="+";if(positions[index]===extended)conflict=true;
 positions[index]=extended;used.add(index);
 events.push({step:i+1,movement:steps[i],sensor:m[1]+(extended?"1":"0"),state:positions.map((x,j)=>String.fromCharCode(65+j)+(x?"1":"0")).join(" · ")});
 }
 const closed=positions.every(x=>!x),allUsed=used.size===count;
 const maxPlannedSteps=integer(d.maxPlannedSteps??24,"Límite de pasos",1);
 const requireHome=(d.requireHome??"yes")==="yes";
 if(!["yes","no"].includes(d.requireHome??"yes"))throw Error("Criterio de fin de secuencia no reconocido.");
 const checks={validTransitions:!conflict,returnsHome:requireHome?closed:null,allCylindersUsed:allUsed,stepsWithinLimit:steps.length<=maxPlannedSteps,physicalCircuitValidated:null};
 return {input:{count,sequence:steps.join(", "),maxPlannedSteps,requireHome},metrics:{steps:steps.length,cylinders:count,distinctCylinders:used.size,returnHome:closed?1:0,stepLimitMargin:maxPlannedSteps-steps.length},checks,status:status(checks),events,handoff:{cylinders:count,sequence:steps.join(", "),steps:steps.length,requiredInputs:count*2,requiredOutputs:count*2},notes:["Se asume inicio con todos los cilindros retraídos (A0, B0...). Se comprueban posiciones discretas, no tiempos ni colisiones.","La transferencia a C02 supone dos sensores de extremo y dos salidas de mando por cilindro; la electroválvula real puede requerir otra cantidad.","Cada paso exige confirmación del fin de carrera correspondiente. La máquina requiere definir reset, paro, fallos, temporizadores y enclavamientos reales.","Si no se exige retorno, el estado final es informativo y el criterio de vuelta a origen queda NO EVALUABLE.","La simulación no valida la selección de válvulas, seguridad funcional, señales eléctricas o programación PLC."]};
}
export function calculateIO(d){
 const di=integer(d.digitalInputs,"Entradas digitales"),doN=integer(d.digitalOutputs,"Salidas digitales");
 const ai=integer(d.analogInputs,"Entradas analógicas"),ao=integer(d.analogOutputs,"Salidas analógicas");
 const spare=required(d.reservePct,"Reserva",0);if(spare>100)throw Error("Reserva excesiva para este modelo.");
 const slots={di:Math.ceil(di*(1+spare/100)),do:Math.ceil(doN*(1+spare/100)),ai:Math.ceil(ai*(1+spare/100)),ao:Math.ceil(ao*(1+spare/100))};
 const moduleDI=integer(d.diModulePoints,"Puntos por módulo DI",1),moduleDO=integer(d.doModulePoints,"Puntos por módulo DO",1);
 const moduleAI=integer(d.aiModulePoints,"Canales por módulo AI",1),moduleAO=integer(d.aoModulePoints,"Canales por módulo AO",1);
 const modules={di:Math.ceil(slots.di/moduleDI),do:Math.ceil(slots.do/moduleDO),ai:Math.ceil(slots.ai/moduleAI),ao:Math.ceil(slots.ao/moduleAO)};
 const available=d.availableModules==null||d.availableModules===""?null:integer(d.availableModules,"Módulos disponibles");
 const total=Object.values(modules).reduce((a,b)=>a+b,0);
 const checks={capacity:available===null?null:total<=available,ioAssignmentVerified:null,plcElectricalCompatibility:null};
 return {input:{di,doN,ai,ao,spare,available},metrics:{digitalInputsWithReserve:slots.di,digitalOutputsWithReserve:slots.do,analogInputsWithReserve:slots.ai,analogOutputsWithReserve:slots.ao,modulesDI:modules.di,modulesDO:modules.do,modulesAI:modules.ai,modulesAO:modules.ao,totalModules:total,availableMargin:available===null?null:available-total},checks,status:status(checks),handoff:{digitalInputs:slots.di,digitalOutputs:slots.do,analogInputs:slots.ai,analogOutputs:slots.ao,totalModules:total},notes:["La reserva se redondea hacia arriba por tipo de señal; los módulos se cuentan separadamente por DI, DO, AI y AO.","No se consideran módulos mixtos ni canales compartidos, señales de seguridad, direccionamiento, memoria, CPU, buses, alimentación o tarjetas específicas.","La asignación definitiva exige lista de instrumentos y ficha de PLC."]};
}
export function calculateSensor(d){
 const type=d.sensorType??"proximity";if(!["proximity","photoelectric"].includes(type))throw Error("Tipo de sensor no reconocido.");
 const supply=required(d.supplyV,"Alimentación",1),minV=required(d.minSupplyV,"Voltaje mínimo del sensor",1),maxV=required(d.maxSupplyV,"Voltaje máximo del sensor",1);
 if(maxV<minV)throw Error("Rango del sensor invertido.");
 const sensing=required(d.detectionDistanceMm,"Distancia útil",0);
 const rated=required(d.ratedDistanceMm,"Distancia nominal",0);
 const response=required(d.responseMs,"Tiempo de respuesta",0),objectSpeed=required(d.objectSpeedMps,"Velocidad",0);
 const requiredRepeat=optional(d.requiredResponseMs,"Tiempo disponible",0);
 const travel=objectSpeed*response; // m/s * ms = mm
 const checks={voltage:supply>=minV&&supply<=maxV,distance:sensing<=rated,response:requiredRepeat===null?null:response<=requiredRepeat,installationValidated:null};
 return {input:{type,supply,minV,maxV,sensing,rated,response,objectSpeed},metrics:{supplyV:supply,sensingMarginMm:rated-sensing,responseMs:response,motionDuringResponseMm:travel,availableTimeMarginMs:requiredRepeat===null?null:requiredRepeat-response},checks,status:status(checks),handoff:{sensorType:type,supplyV:supply,responseMs:response,detectionDistanceMm:sensing},notes:["La distancia nominal indicada por el fabricante no siempre equivale al alcance efectivo sobre el material real.","No se evalúa color, reflectividad, histéresis, entorno electromagnético, compatibilidad PNP/NPN, cableado o montaje.","El movimiento durante la respuesta supone velocidad constante; no incluye tiempo de lectura de PLC ni accionamiento."]};
}
export function calculateAnalog(d){
 const min=required(d.engineeringMin,"Mínimo de ingeniería",-1e12),max=required(d.engineeringMax,"Máximo de ingeniería",-1e12);
 if(max<=min)throw Error("El máximo de ingeniería debe superar al mínimo.");
 const low=required(d.signalLowMa,"Señal mínima",0),high=required(d.signalHighMa,"Señal máxima",0);
 if(high<=low)throw Error("La señal máxima debe superar a la mínima.");
 const input=required(d.signalMa,"Señal medida",0);
 const bits=integer(d.resolutionBits,"Bits de resolución",1);if(bits>24)throw Error("Resolución superior al alcance de este módulo.");
 const failLow=optional(d.faultLowMa,"Umbral inferior de diagnóstico"),failHigh=optional(d.faultHighMa,"Umbral superior de diagnóstico");
 if(failLow!==null&&failHigh!==null&&failHigh<=failLow)throw Error("Umbrales de diagnóstico invertidos.");
 const fraction=(input-low)/(high-low);
 const value=min+fraction*(max-min),lsb=(max-min)/(2**bits-1);
 const checks={signalInRange:input>=low&&input<=high,faultWindow:failLow===null||failHigh===null?null:input>=failLow&&input<=failHigh,wiringValidated:null};
 return {input:{min,max,low,high,input,bits},metrics:{engineeringValue:value,signalPercent:fraction*100,quantizationStep:lsb,nominalMarginLowerMa:input-low,nominalMarginUpperMa:high-input},checks,status:status(checks),handoff:{signalMa:input,engineeringValue:value,engineeringMin:min,engineeringMax:max},notes:["Escalamiento lineal sin saturación: fuera del rango nominal se informa el valor extrapolado y NO CUMPLE.","Resolución: rango/(2^bits−1), modelo ideal sin ruido, exactitud, calibración o errores del transmisor.","Los umbrales de fallo deben documentarse; sin ellos no se afirma diagnóstico de ruptura de cable."]};
}
export function calculatePID(d){
 const kp=required(d.kp,"Kp",0),ki=required(d.ki,"Ki",0),kd=required(d.kd,"Kd",0),dt=required(d.sampleTimeS,"Periodo de muestreo",1e-9);
 const setpoint=required(d.setpoint,"Consigna",-1e12),process=required(d.processValue,"Variable medida",-1e12);
 const previous=required(d.previousError,"Error anterior",-1e12),integral=required(d.integralErrorS,"Integral previa",-1e12);
 const outMin=required(d.outputMin,"Salida mínima",-1e12),outMax=required(d.outputMax,"Salida máxima",-1e12);
 if(outMax<=outMin)throw Error("Límites de salida invertidos.");
 const error=setpoint-process,integ=integral+error*dt;
 const p=kp*error,i=ki*integ,deriv=kd*(error-previous)/dt;
 const unbounded=p+i+deriv,output=Math.min(outMax,Math.max(outMin,unbounded));
 const maxDt=optional(d.maxSampleTimeS,"Periodo máximo");
 const checks={sampleTime:maxDt===null?null:dt<=maxDt,notSaturated:unbounded>=outMin&&unbounded<=outMax,stableTuning:null,fieldValidated:null};
 return {input:{kp,ki,kd,dt,setpoint,process,previous,integral,outMin,outMax},metrics:{error,proportional:p,integralContribution:i,derivativeContribution:deriv,rawOutput:unbounded,limitedOutput:output,nextIntegral:integ},checks,status:status(checks),handoff:{setpoint,processValue:process,error,command:output,outputMin:outMin,outputMax:outMax},notes:["Forma PID paralela discreta con derivada del error; cálculo de UNA iteración sin dinámica de planta.","El término integral no aplica anti-windup; la saturación identifica una limitación, no certifica un lazo inestable.","Al importar PV desde C04, comprueba que consigna y variable medida usan las mismas unidades.","No se evalúan estabilidad, sintonización, ruido derivativo, acción directa/inversa ni tiempo real del controlador."]};
}
export function calculateInterlocks(d){
 const bool=(v,name,defaultValue)=>{const state=String(v??defaultValue);if(!["yes","no"].includes(state))throw Error(name+" debe ser Sí o No.");return state==="yes";};
 const start=bool(d.startRequest,"Solicitud de marcha","yes"),stop=bool(d.stopRequest,"Paro operativo","no");
 const guard=bool(d.guardClosed,"Estado de resguardo","yes"),air=bool(d.airPressureOK,"Presión de aire","yes"),sensor=bool(d.sensorReady,"Sensor listo","yes");
 const fault=bool(d.faultPresent,"Fallo operativo","no"),reset=bool(d.resetCompleted,"Reset","yes");
 const external=bool(d.externalPermit,"Permiso externo","yes"),maintenance=bool(d.maintenanceMode,"Mantenimiento","no");
 const allowed=start&&!stop&&guard&&air&&sensor&&!fault&&reset&&external&&!maintenance;
 const blocks=[!start?"Sin solicitud de marcha":null,stop?"Paro solicitado":null,!guard?"Resguardo abierto":null,!air?"Presión insuficiente":null,!sensor?"Sensor no listo":null,fault?"Fallo activo":null,!reset?"Reset pendiente":null,!external?"Permiso externo ausente":null,maintenance?"Modo de mantenimiento activo":null].filter(Boolean);
 const checks={startPermitted:allowed,guardsSatisfied:guard&&!fault,realSafetyValidation:null,safetyPerformanceLevel:null};
 return {input:{start,stop,guard,air,sensor,fault,reset,external,maintenance},metrics:{readySignals:Number(guard)+Number(air)+Number(sensor)+Number(!fault)+Number(reset)+Number(external)+Number(!maintenance),blockingConditions:blocks.length,commandEnable:allowed?1:0},checks,status:status(checks),blocks,handoff:{commandEnable:allowed,blockingConditions:blocks.length,blocks},notes:["La autorización es una tabla de verdad ilustrativa de PERMISIVOS OPERATIVOS, no un circuito de seguridad.","Nunca usar esta salida para controlar directamente paro de emergencia, guardas, dispositivos de seguridad o una máquina real.","Los permisivos avanzados de habilitación externa y mantenimiento representan solo lógica operativa y no autorizan modos especiales de máquina.","La función de seguridad exige análisis de riesgos, arquitectura, categorías/PL/SIL, equipos certificados, diagnóstico, reset físico y validación independiente."]};
}
