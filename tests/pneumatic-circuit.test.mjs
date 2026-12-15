import test from "node:test";
import assert from "node:assert/strict";
import {calculatePneumaticCircuit} from "../assets/js/pneumatic-circuit.mjs";
import {calculatePneumaticCycles,publishN05CircuitData,importedN05CircuitData} from "../assets/js/pneumatic-cycles.mjs";
const A={boreMm:40,rodMm:16,strokeMm:200,loadN:200,extendTimeS:1.5,retractTimeS:1.5,startDelayS:0};
const B={boreMm:32,rodMm:12,strokeMm:150,loadN:120,extendTimeS:1.2,retractTimeS:1.2,startDelayS:0};
const base={actuatorCount:1,sequence:"sequential",gaugePressureBar:6,atmosphericBar:1.01325,networkLossBar:.0542,effectiveFadNLMin:200,valveNominalFlowNLMin:"",flowReserveFactor:1.3,cyclePeriodS:20,cycleCount:20,receiverVolumeL:100,pressureHighBar:8,pressureLowBar:6.5,initialFillFraction:1,requiredSafetyFactor:1.5,mechanicalEfficiency:.85,actuators:[A,B]};
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
test("N06 single cylinder reuses N01 force and N02 volume exactly",()=>{
 const r=calculatePneumaticCircuit(base);
 assert.equal(r.actuators.length,1);assert.equal(r.stages.length,2);
 const a=r.actuators[0];
 near(r.flow.cycleConsumptionNL,a.valve.volumes.cycleNormalL);
 near(r.flow.averageNLMin,r.flow.cycleConsumptionNL*60/20);
 near(r.flow.peakNLMin,Math.max(a.valve.flow.extendNLMin,a.valve.flow.retractNLMin));
 assert.equal(r.checks.forcePass,true);
 assert.equal(r.checks.valveVerified,false);
 assert.equal(r.checks.serviceVerified,false);
 assert.equal(r.reservoir.pass,true);
 assert.equal(r.checks.pressurePass,true);
 assert.equal(r.checks.servicePressurePass,true);
 assert.match(r.status,/VERIFICACIÓN PARCIAL/);
});
test("N06 3/2 pilot and exhaust regulators are documented without inventing valve capacity",()=>{
 const normal=calculatePneumaticCircuit(base);
 const pilot=calculatePneumaticCircuit({...base,controlType:"pilot32",speedControl:"meterOut"});
 near(normal.flow.peakNLMin,pilot.flow.peakNLMin);
 near(normal.flow.cycleConsumptionNL,pilot.flow.cycleConsumptionNL);
 assert.equal(pilot.input.controlType,"pilot32");
 assert.equal(pilot.input.speedControl,"meterOut");
 assert.equal(pilot.checks.valveVerified,false);
 assert.ok(pilot.warnings.some(w=>w.includes("Mando 3/2")));
 assert.ok(pilot.warnings.some(w=>w.includes("Estrangulación en escape")));
 assert.throws(()=>calculatePneumaticCircuit({...base,controlType:"unknown"}),/mando válido/);
 assert.throws(()=>calculatePneumaticCircuit({...base,speedControl:"unknown"}),/regulación/);
});
test("N06 simultaneous cylinders sum overlapping flows and raise peak",()=>{
 const seq=calculatePneumaticCircuit({...base,actuatorCount:2,sequence:"sequential"});
 const par=calculatePneumaticCircuit({...base,actuatorCount:2,sequence:"simultaneous"});
 near(seq.flow.cycleConsumptionNL,par.flow.cycleConsumptionNL);
 near(seq.flow.averageNLMin,par.flow.averageNLMin);
 assert.ok(par.flow.peakNLMin>seq.flow.peakNLMin);
 assert.deepEqual(seq.stages.map(x=>x.label),["A+","A−","B+","B−"]);
 assert.equal(par.stages[0].startS,par.stages[2].startS);
 assert.equal(seq.stages[2].startS,seq.stages[1].endS);
});
test("N06 catches insufficient reserve and required force",()=>{
 const storage=calculatePneumaticCircuit({...base,receiverVolumeL:1,effectiveFadNLMin:0});
 assert.equal(storage.reservoir.firstFailureCycle,1);
 assert.equal(storage.reservoir.pass,false);
 assert.equal(storage.checks.pressurePass,true);
 assert.equal(storage.checks.servicePressurePass,false);
 assert.match(storage.status,/NO CUMPLE/);
 const force=calculatePneumaticCircuit({...base,actuators:[{...A,loadN:10000}]});
 assert.equal(force.checks.forcePass,false);
 assert.match(force.status,/NO CUMPLE/);
});
test("N06 no catalog data remains partial not certified",()=>{
 const r=calculatePneumaticCircuit({...base,valveNominalFlowNLMin:"",effectiveFadNLMin:"",receiverVolumeL:"",pressureHighBar:"",pressureLowBar:"",networkLossBar:""});
 assert.equal(r.checks.valveNominalComparison,null);
 assert.equal(r.checks.supplyAveragePass,null);
 assert.equal(r.checks.pressureEvaluable,false);
 assert.equal(r.checks.pressurePass,null);
 assert.equal(r.checks.servicePressurePass,null);
 assert.equal(r.reservoir,null);
 assert.equal(r.checks.serviceVerified,false);
 assert.ok(r.warnings.some(x=>x.includes("NO EVALUABLE")));
});
test("N06 validates timing, geometry, pressures and input counts",()=>{
 for(const adjustment of [
  {actuatorCount:3},{actuatorCount:0},{sequence:"wrong"},{cyclePeriodS:2},{cycleCount:0},{cycleCount:1001},
  {pressureHighBar:6,pressureLowBar:6.5},{flowReserveFactor:.9},{mechanicalEfficiency:1.1},
  {actuators:[{...A,rodMm:45}]},{actuators:[{...A,extendTimeS:0}]},
  {actuatorCount:2,sequence:"sequential",cyclePeriodS:4}
 ])assert.throws(()=>calculatePneumaticCircuit({...base,...adjustment}),JSON.stringify(adjustment));
});
test("N06 reports pressure failure for excessive distribution losses",()=>{
 const r=calculatePneumaticCircuit({...base,networkLossBar:7});
 assert.equal(r.checks.pressurePass,false);
 assert.match(r.status,/NO CUMPLE/);
});
test("N06 rejects an undersupplied pressure target even with sufficient force calculations",()=>{
 const r=calculatePneumaticCircuit({...base,pressureLowBar:5.5});
 assert.equal(r.checks.pressurePass,false);
 assert.match(r.status,/NO CUMPLE/);
 assert.match(r.warnings.join(" "),/inferior a la requerida/);
});
test("N06 reports no forced pressure approval for unknown distribution loss",()=>{
 const r=calculatePneumaticCircuit({...base,networkLossBar:""});
 assert.equal(r.input.pressureAtActuatorBar,null);
 assert.equal(r.checks.pressureEvaluable,false);
 assert.equal(r.reservoir.pressureAtLowBar,null);
});

test("N05 to N06 transfers only schedule and supply, not prior circuit demands",()=>{
 const n05=calculatePneumaticCycles({peakNLMin:318.02,backgroundNLMin:150.04,effectiveFadNLMin:200,pulseDurationS:30,cyclePeriodS:120,cycleCount:20,receiverVolumeL:100,pressureHighBar:8,pressureLowBar:6.5,atmosphericBar:1.01325,initialFillFraction:1,requiredGaugePressureBar:6,networkLossBar:.0542});
 const sent=publishN05CircuitData(n05);
 assert.equal(sent.cyclePeriodS,120);
 assert.equal(sent.effectiveFadNLMin,200);
 assert.equal(sent.receiverVolumeL,100);
 assert.equal("peakNLMin" in sent,false);
 sent.cyclePeriodS=1;
 assert.equal(importedN05CircuitData().cyclePeriodS,120);
 assert.throws(()=>publishN05CircuitData({}),/Calcula N05/);
});
