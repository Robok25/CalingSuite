import test from "node:test";
import assert from "node:assert/strict";
import {calculatePneumaticStorage,publishN03Supply,importedN03Supply} from "../assets/js/pneumatic-storage.mjs";
import {calculatePneumaticDistribution} from "../assets/js/pneumatic-distribution.mjs";
const base={peakNLMin:318.02,averageNLMin:150.04,compressorFadNLMin:200,availableFraction:1,pulseDurationS:30,receiverVolumeL:100,pressureHighBar:8,pressureLowBar:6.5,requiredGaugePressureBar:6,networkLossBar:.0542,atmosphericBar:1.01325,storageFactor:1.2};
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,a+" ≠ "+b);
test("N04 correct buffer volume, free-air reserves and compressor recovery time",()=>{
 const r=calculatePneumaticStorage(base);
 close(r.supply.effectiveFadNLMin,200);
 close(r.supply.peakDeficitNLMin,118.02);
 close(r.reserve.freeAirNeededNL,59.01);
 close(r.reserve.receiverVolumeRequiredL,47.833506);
 close(r.reserve.freeAirAvailableNL,148.0384900074);
 close(r.reserve.rechargeTimeS,70.8686949559);
 close(r.reserve.pressureBandBar,1.5);
 assert.equal(r.checks.sustainable,true);
 assert.equal(r.checks.storagePass,true);
 assert.equal(r.checks.pressurePass,true);
 assert.equal(r.status,"VERIFICACIÓN PARCIAL · RESERVA PRELIMINAR");
 assert.equal(r.checks.vesselSafetyVerified,false);
});
test("N04 catches inadequate mean FAD, undersized receiver and insufficient pressure",()=>{
 for(const adjustment of [{compressorFadNLMin:100},{receiverVolumeL:20},{pressureLowBar:6.02}]){
  const r=calculatePneumaticStorage({...base,...adjustment});
  assert.equal(r.status,"NO CUMPLE · CONDICIONES OPERATIVAS");
 }
 const unsustainable=calculatePneumaticStorage({...base,compressorFadNLMin:100});
 assert.equal(unsustainable.reserve.rechargeTimeS,null);
 assert.equal(unsustainable.checks.sustainable,false);
});
test("N04 does not certify vessels even if supplied pressure ratings appear sufficient",()=>{
 const r=calculatePneumaticStorage({...base,receiverMaxWorkingPressureBar:10,compressorMaxWorkingPressureBar:10});
 assert.equal(r.checks.receiverRated,true);
 assert.equal(r.checks.compressorRated,true);
 assert.equal(r.checks.vesselSafetyVerified,false);
 assert.equal(r.checks.compressorSelectionVerified,false);
 assert.equal(r.status,"VERIFICACIÓN PARCIAL · RESERVA PRELIMINAR");
 const wrong=calculatePneumaticStorage({...base,receiverMaxWorkingPressureBar:7});
 assert.equal(wrong.checks.receiverRated,false);
 assert.equal(wrong.status,"NO CUMPLE · CONDICIONES OPERATIVAS");
});
test("N04 pressure drop unknown remains not evaluable instead of assuming no loss",()=>{
 const r=calculatePneumaticStorage({...base,networkLossBar:null});
 assert.equal(r.checks.pressurePass,null);
 assert.match(r.warnings.join(" "),/red NO EVALUABLE/);
});
test("N04 rejects invalid and nonphysical operating inputs",()=>{
 for(const changes of [{pressureLowBar:8},{pressureHighBar:6},{availableFraction:1.5},{storageFactor:.9},{pulseDurationS:-1},{peakNLMin:""},{receiverVolumeL:-3},{networkLossBar:-.1}]){
  assert.throws(()=>calculatePneumaticStorage({...base,...changes}),JSON.stringify(changes));
 }
});
test("N04 reports reserve sizing transparently and pressure at the actuator",()=>{
 const r=calculatePneumaticStorage(base);
 close(r.input.receiverVolumeL,100);
 close(r.reserve.freeAirRequiredWithFactorNL,59.01*1.2);
 close(r.reserve.freeAirMarginNL,r.reserve.freeAirAvailableNL-r.reserve.freeAirRequiredWithFactorNL);
 close(r.checks.pressureAtActuatorBar,6.5-.0542);
 close(r.supply.averageMarginNLMin,49.96);
 assert.ok(r.warnings.some(w=>w.includes("misma condición de referencia")));
 assert.ok(r.warnings.some(w=>w.includes("tiempo de recuperación")));
});
test("N04 rejects mean demand exceeding the nominal peak",()=>{
 assert.throws(()=>calculatePneumaticStorage({...base,averageNLMin:320}),/promedio no puede superar/);
});
test("N04 pulse edge cases do not report false complete verification",()=>{
 const noPulse=calculatePneumaticStorage({...base,pulseDurationS:0});
 close(noPulse.reserve.freeAirNeededNL,0);
 close(noPulse.reserve.receiverVolumeRequiredL,0);
 close(noPulse.reserve.rechargeTimeS,0);
 const noCompressor=calculatePneumaticStorage({...base,compressorFadNLMin:0});
 assert.equal(noCompressor.checks.sustainable,false);
 assert.equal(noCompressor.reserve.rechargeTimeS,null);
 const unknownLoss=calculatePneumaticStorage({...base,networkLossBar:""});
 assert.equal(unknownLoss.checks.pressurePass,null);
 assert.equal(unknownLoss.checks.pressureAtActuatorBar,null);
});
test("N03 to N04 preserves exact demand and source; cannot certify upstream drop when N03 out of model",()=>{
 const n03=calculatePneumaticDistribution({peakPerActuatorNLMin:318.015622662382,averagePerActuatorNLMin:75.0190699613824,actuatorCount:2,simultaneousCount:1,gaugePressureBar:6,tubeInsideDiameterMm:10,tubeLengthM:5,minorLossK:2,allowedPressureDropBar:.2,maxVelocityMS:20});
 const sent=publishN03Supply(n03);
 close(sent.peakNLMin,318.015622662382);
 close(sent.averageNLMin,150.0381399227648);
 assert.equal(sent.source,"N03 · Preparación y distribución");
 assert.ok(sent.distributionDropBar>0);
 sent.peakNLMin=1;
 close(importedN03Supply().peakNLMin,318.015622662382);
 const invalidDrop=calculatePneumaticDistribution({peakPerActuatorNLMin:318.02,averagePerActuatorNLMin:75.02,actuatorCount:2,simultaneousCount:2,gaugePressureBar:6,tubeInsideDiameterMm:4,tubeLengthM:5,minorLossK:2,allowedPressureDropBar:.2,maxVelocityMS:20});
 const limited=publishN03Supply(invalidDrop);
 assert.equal(limited.distributionDropBar,null);
 assert.throws(()=>publishN03Supply({}),/Calcula N03/);
});
