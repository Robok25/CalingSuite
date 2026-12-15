import test from "node:test";
import assert from "node:assert/strict";
import {calculatePneumaticCycles,publishN04CycleData,importedN04CycleData} from "../assets/js/pneumatic-cycles.mjs";
import {calculatePneumaticStorage} from "../assets/js/pneumatic-storage.mjs";
const base={peakNLMin:318.02,backgroundNLMin:150.04,effectiveFadNLMin:200,pulseDurationS:30,cyclePeriodS:120,cycleCount:20,receiverVolumeL:100,pressureHighBar:8,pressureLowBar:6.5,requiredGaugePressureBar:6,networkLossBar:.0542,initialFillFraction:1,atmosphericBar:1.01325};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test("N05 balanced cyclic load maintains reserve and pressure",()=>{
 const r=calculatePneumaticCycles(base);
 close(r.reserve.capacityNL,148.0384900074);
 close(r.demand.peakDeltaNL,-59.01);
 close(r.demand.restDeltaNL,74.94);
 close(r.demand.averageCycleNLMin,192.035);
 close(r.reserve.minimumNL,r.reserve.capacityNL-59.01);
 close(r.reserve.finalNL,r.reserve.capacityNL);
 assert.equal(r.checks.cyclicBalancePass,true);
 assert.equal(r.checks.reservePass,true);
 assert.equal(r.checks.servicePressurePass,true);
 assert.equal(r.checks.pressurePass,true);
 assert.equal(r.checks.certificationVerified,false);
 assert.equal(r.status,"VERIFICACIÓN PARCIAL · CICLOS SIMULADOS");
});
test("N05 detects insufficient receiver during first pulse",()=>{
 const r=calculatePneumaticCycles({...base,receiverVolumeL:20});
 assert.equal(r.reserve.firstFailedCycle,1);
 assert.ok(r.reserve.firstFailedTimeS>0&&r.reserve.firstFailedTimeS<30);
 assert.equal(r.checks.reservePass,false);
 assert.equal(r.checks.pressurePass,true); // Comparación estática favorable, pero insuficiente para el ciclo.
 assert.equal(r.checks.servicePressurePass,false);
 close(r.reserve.overdrawNL,20*(59.01-r.reserve.capacityNL));
 assert.match(r.warnings.join(" "),/no puede garantizarse/);
 assert.match(r.status,/NO CUMPLE/);
});
test("N05 detects unsustainable average demand",()=>{
 const r=calculatePneumaticCycles({...base,effectiveFadNLMin:120,cycleCount:100});
 assert.equal(r.checks.cyclicBalancePass,false);
 assert.match(r.warnings.join(" "),/ninguna reserva finita/);
});
test("N05 handles no recharge and initially depleted receiver",()=>{
 const r=calculatePneumaticCycles({...base,effectiveFadNLMin:0,initialFillFraction:0});
 assert.equal(r.reserve.firstFailedCycle,1);
 close(r.reserve.minimumNL,0);
});
test("N05 refuses to invent pressure loss",()=>{
 const r=calculatePneumaticCycles({...base,networkLossBar:""});
 assert.equal(r.checks.pressurePass,null);
 assert.equal(r.checks.servicePressurePass,null);
 assert.equal(r.checks.pressureAtLowBar,null);
 assert.match(r.warnings.join(" "),/NO EVALUABLE/);
});
test("N05 checks physical and numerical boundaries",()=>{
 for(const c of [{cyclePeriodS:29},{cyclePeriodS:0},{cycleCount:1.5},{cycleCount:10001},{initialFillFraction:1.1},{initialFillFraction:-.2},{backgroundNLMin:400},{pressureHighBar:6.5},{receiverVolumeL:0},{peakNLMin:""}]){
  assert.throws(()=>calculatePneumaticCycles({...base,...c}),JSON.stringify(c));
 }
});
test("N04 to N05 supply is preserved and deep-cloned",()=>{
 const n04=calculatePneumaticStorage({peakNLMin:318.02,averageNLMin:150.04,compressorFadNLMin:200,availableFraction:1,pulseDurationS:30,receiverVolumeL:100,pressureHighBar:8,pressureLowBar:6.5,requiredGaugePressureBar:6,networkLossBar:.0542,atmosphericBar:1.01325,storageFactor:1.2});
 const sent=publishN04CycleData(n04);
 close(sent.effectiveFadNLMin,200);
 close(sent.backgroundNLMin,150.04);
 sent.peakNLMin=1;
 close(importedN04CycleData().peakNLMin,318.02);
 assert.throws(()=>publishN04CycleData({}),/Calcula N04/);
});
