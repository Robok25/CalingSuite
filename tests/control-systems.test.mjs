import test from "node:test";
import assert from "node:assert/strict";
import {calculateSequence as seq,calculateIO as io,calculateSensor as sensor,calculateAnalog as analog,calculatePID as pid,calculateInterlocks as interlocks,publishControl,importedControl} from "../assets/js/control-systems.mjs";
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const c1={cylinders:2,sequence:"A+, B+, B-, A-"};
test("C01: secuencia doble cilindro, eventos y retorno con sensores correctos",()=>{const r=seq(c1);assert.equal(r.metrics.steps,4);assert.equal(r.checks.validTransitions,true);assert.equal(r.checks.returnsHome,true);assert.deepEqual(r.events.map(e=>e.sensor),["A1","B1","B0","A0"]);assert.equal(r.handoff.requiredInputs,4);assert.equal(seq({...c1,sequence:"A＋, B＋, B−, A−"}).checks.validTransitions,true);});
test("C01: transición repetida, retorno incompleto y sintaxis inválida",()=>{assert.equal(seq({...c1,sequence:"A+, A+"}).checks.validTransitions,false);assert.equal(seq({...c1,sequence:"A+, B+"}).checks.returnsHome,false);assert.throws(()=>seq({...c1,sequence:"Z+"}));assert.throws(()=>seq({...c1,sequence:"A+, B?, B-"}));assert.throws(()=>seq({...c1,cylinders:5}));assert.equal(seq({...c1,maxPlannedSteps:3}).checks.stepsWithinLimit,false);assert.equal(seq({...c1,sequence:"A+, B+",requireHome:"no"}).checks.returnsHome,null);});
const c2={digitalInputs:8,digitalOutputs:6,analogInputs:2,analogOutputs:1,reservePct:20,diModulePoints:16,doModulePoints:16,aiModulePoints:4,aoModulePoints:2,availableModules:5};
test("C02: puntos por categoría, módulos y falta de capacidad",()=>{const r=io(c2);assert.equal(r.metrics.digitalInputsWithReserve,10);assert.equal(r.metrics.digitalOutputsWithReserve,8);assert.equal(r.metrics.analogInputsWithReserve,3);assert.equal(r.metrics.totalModules,4);assert.equal(r.checks.capacity,true);assert.equal(io({...c2,availableModules:3}).checks.capacity,false);assert.equal(io({...c2,availableModules:""}).checks.capacity,null);});
test("C02: entradas no válidas",()=>{assert.throws(()=>io({...c2,digitalInputs:1.5}));assert.throws(()=>io({...c2,diModulePoints:0}));assert.throws(()=>io({...c2,reservePct:120}));});
const c3={sensorType:"proximity",supplyV:24,minSupplyV:10,maxSupplyV:30,detectionDistanceMm:6,ratedDistanceMm:8,responseMs:2,objectSpeedMps:.5,requiredResponseMs:5};
test("C03: margen distancia, tensión, desplazamiento por respuesta",()=>{const r=sensor(c3);close(r.metrics.motionDuringResponseMm,1);assert.equal(r.checks.voltage,true);assert.equal(r.checks.distance,true);assert.equal(r.checks.response,true);assert.equal(sensor({...c3,supplyV:36,detectionDistanceMm:9}).checks.voltage,false);assert.equal(sensor({...c3,requiredResponseMs:1}).checks.response,false);});
const c4={engineeringMin:0,engineeringMax:10,signalLowMa:4,signalHighMa:20,signalMa:12,resolutionBits:12,faultLowMa:"",faultHighMa:""};
test("C04: escalamiento mA, cuantificación ideal y fuera de rango",()=>{const r=analog(c4);close(r.metrics.engineeringValue,5);close(r.metrics.quantizationStep,10/4095);assert.equal(r.checks.signalInRange,true);assert.equal(r.checks.faultWindow,null);const under=analog({...c4,signalMa:3.8});assert.equal(under.checks.signalInRange,false);assert.ok(under.metrics.engineeringValue<0);assert.throws(()=>analog({...c4,engineeringMax:0}));});
const c5={kp:2,ki:.5,kd:.1,sampleTimeS:.1,setpoint:50,processValue:45,previousError:4,integralErrorS:1,outputMin:0,outputMax:100,maxSampleTimeS:""};
test("C05: una iteración PID, términos y saturación",()=>{const r=pid(c5);close(r.metrics.proportional,10);close(r.metrics.integralContribution,.75);close(r.metrics.derivativeContribution,1);close(r.metrics.limitedOutput,11.75);assert.equal(r.checks.notSaturated,true);assert.equal(pid({...c5,outputMax:10}).checks.notSaturated,false);assert.equal(pid({...c5,maxSampleTimeS:.01}).checks.sampleTime,false);});
const c6={startRequest:"yes",stopRequest:"no",guardClosed:"yes",airPressureOK:"yes",sensorReady:"yes",faultPresent:"no",resetCompleted:"yes"};
test("C06: permisivos operativos positivos, paro, fallo y resguardo",()=>{const r=interlocks(c6);assert.equal(r.metrics.commandEnable,1);assert.equal(r.checks.realSafetyValidation,null);for(const d of [{stopRequest:"yes"},{guardClosed:"no"},{airPressureOK:"no"},{sensorReady:"no"},{faultPresent:"yes"},{resetCompleted:"no"},{externalPermit:"no"},{maintenanceMode:"yes"}]){const fail=interlocks({...c6,...d});assert.equal(fail.metrics.commandEnable,0);assert.match(fail.status,/NO CUMPLE/);}});
test("C01-C06: transferencias sin referencias mutables",()=>{const a=publishControl("C01",seq(c1)),b=importedControl("C01");assert.equal(b.requiredInputs,4);a.requiredInputs=999;assert.equal(importedControl("C01").requiredInputs,4);publishControl("C04",analog(c4));assert.equal(importedControl("C04").engineeringValue,5);assert.throws(()=>publishControl("C06",{}));});

test("C01 aceptación: cinco movimientos con repetición generan NO CUMPLE aunque retorne al origen",()=>{
 const r=seq({cylinders:2,sequence:"A+, A+, B+, B-, A-"});
 assert.equal(r.metrics.steps,5);assert.equal(r.metrics.distinctCylinders,2);
 assert.equal(r.metrics.stepLimitMargin,19);
 assert.equal(r.checks.validTransitions,false);
 assert.equal(r.checks.returnsHome,true);
 assert.equal(r.checks.stepsWithinLimit,true);
 assert.equal(r.checks.physicalCircuitValidated,null);
 assert.equal(r.status,"NO CUMPLE · VERIFICACIÓN PARCIAL");
});
test("C01 límites por cilindro, secuencia y campo Avanzado",()=>{
 assert.equal(seq({cylinders:1,sequence:"A+, A-"}).checks.validTransitions,true);
 assert.equal(seq({cylinders:4,sequence:"A+,B+,C+,D+,D-,C-,B-,A-"}).checks.returnsHome,true);
 for(const d of [{cylinders:0},{cylinders:1.5},{sequence:""},{sequence:"A-,A+"},{sequence:"A+,B+,C+"}]){
  if(d.sequence==="A-,A+")assert.equal(seq({...c1,...d}).checks.validTransitions,false);
  else assert.throws(()=>seq({...c1,...d}),JSON.stringify(d));
 }
 assert.equal(seq({...c1,maxPlannedSteps:4}).checks.stepsWithinLimit,true);
 assert.equal(seq({...c1,maxPlannedSteps:3}).checks.stepsWithinLimit,false);
 assert.throws(()=>seq({...c1,requireHome:"invalid"}));
});
test("C02 exactitud de módulos y capacidad entera",()=>{
 assert.equal(io({...c2,reservePct:0}).metrics.totalModules,4);
 assert.equal(io({...c2,digitalInputs:16,reservePct:0}).metrics.modulesDI,1);
 assert.equal(io({...c2,digitalInputs:17,reservePct:0}).metrics.modulesDI,2);
 assert.throws(()=>io({...c2,availableModules:4.5}));
 assert.throws(()=>io({...c2,availableModules:-1}));
});
test("C03 bordes de alimentación, alcance, respuesta y campos ausentes",()=>{
 for(const v of [10,30])assert.equal(sensor({...c3,supplyV:v}).checks.voltage,true);
 assert.equal(sensor({...c3,detectionDistanceMm:8}).checks.distance,true);
 assert.equal(sensor({...c3,requiredResponseMs:2}).checks.response,true);
 assert.equal(sensor({...c3,requiredResponseMs:""}).checks.response,null);
 assert.throws(()=>sensor({...c3,minSupplyV:32,maxSupplyV:30}));
 assert.throws(()=>sensor({...c3,sensorType:"encoder"}));
});
test("C04 escalamiento en extremos y diagnósticos",()=>{
 close(analog({...c4,signalMa:4}).metrics.engineeringValue,0);
 close(analog({...c4,signalMa:20}).metrics.engineeringValue,10);
 assert.equal(analog({...c4,faultLowMa:3.6,faultHighMa:21}).checks.faultWindow,true);
 assert.equal(analog({...c4,faultLowMa:13,faultHighMa:21}).checks.faultWindow,false);
 assert.throws(()=>analog({...c4,faultLowMa:20,faultHighMa:4}));
 assert.throws(()=>analog({...c4,resolutionBits:0}));
});
test("C05 valores negativos de error y límite inferior de saturación",()=>{
 assert.equal(pid({...c5,setpoint:40,processValue:45}).metrics.error,-5);
 const limited=pid({...c5,setpoint:40,processValue:45});
 assert.equal(limited.metrics.limitedOutput,0);
 assert.equal(limited.checks.notSaturated,false);
 assert.equal(pid({...c5,maxSampleTimeS:""}).checks.sampleTime,null);
 assert.throws(()=>pid({...c5,sampleTimeS:0}));
 assert.throws(()=>pid({...c5,outputMin:100,outputMax:50}));
});
test("C06 todas las entradas booleanas rechazadas si no son Sí/No",()=>{
 for(const key of Object.keys(c6))assert.throws(()=>interlocks({...c6,[key]:"invalid"}),key);
 for(const key of ["externalPermit","maintenanceMode"])assert.throws(()=>interlocks({...c6,[key]:"invalid"}),key);
 assert.equal(interlocks(c6).checks.realSafetyValidation,null);
 assert.equal(interlocks(c6).checks.safetyPerformanceLevel,null);
});
