import test from "node:test";
import assert from "node:assert/strict";
import {calculatePneumaticDistribution,publishN02Demand,importedN02Demand,pneumaticTubeReference} from "../assets/js/pneumatic-distribution.mjs";
import {calculatePneumaticValve} from "../assets/js/pneumatic-valve.mjs";
const base={peakPerActuatorNLMin:318.02,averagePerActuatorNLMin:75.02,actuatorCount:2,simultaneousCount:1,gaugePressureBar:6,tubeInsideDiameterMm:10,tubeLengthM:5,minorLossK:2,allowedPressureDropBar:.2,maxVelocityMS:20};
test("N03 aggregate peak uses concurrency whereas average uses total equipment",()=>{
 const r=calculatePneumaticDistribution(base);
 assert.equal(r.demand.peakTotalNLMin,318.02);
 assert.equal(r.demand.averageTotalNLMin,150.04);
 assert.equal(r.checks.frlVerified,false);
 const both=calculatePneumaticDistribution({...base,simultaneousCount:2,extraReserve:1.2});
 assert.ok(Math.abs(both.demand.peakTotalNLMin-763.248)<1e-6);
 assert.equal(both.demand.averageTotalNLMin,150.04);
 assert.ok(both.pipe.velocityInletMS>r.pipe.velocityInletMS);
});
test("Isothermal pipe pressure drop increases with flow and length, decreases with diameter",()=>{
 const a=calculatePneumaticDistribution(base);
 const long=calculatePneumaticDistribution({...base,tubeLengthM:8});
 const wide=calculatePneumaticDistribution({...base,tubeInsideDiameterMm:16});
 assert.ok(a.pipe.pressureDropBar>0&&Number.isFinite(a.pipe.pressureDropBar));
 assert.ok(long.pipe.pressureDropBar>a.pipe.pressureDropBar);
 assert.ok(wide.pipe.pressureDropBar<a.pipe.pressureDropBar);
 assert.ok(wide.pipe.velocityInletMS<a.pipe.velocityInletMS);
 assert.ok(a.pipe.outletPressureGaugeBar<6);
 assert.ok(Number.isFinite(a.pipe.reynolds)&&Number.isFinite(a.pipe.frictionFactor));
});
test("FRL nominal flow comparison never becomes real manufacturer verification",()=>{
 const r=calculatePneumaticDistribution({...base,frlRatedNLMin:1000});
 assert.equal(r.checks.frlNominalFlowComparison,true);
 assert.equal(r.checks.frlVerified,false);
 assert.match(r.status,/PARCIAL|NO CUMPLE|NO EVALUABLE/);
 assert.ok(r.warnings.some(x=>/curvas de fabricante|curvas de fabricante|curva/.test(x)));
});
test("N03 rejects impossible inputs and deliberately avoids blessing invalid flow models",()=>{
 for(const bad of [{simultaneousCount:3},{actuatorCount:1.5},{tubeInsideDiameterMm:0},{gaugePressureBar:0},{extraReserve:.8},{temperatureC:-273.15},{peakPerActuatorNLMin:""}])
  assert.throws(()=>calculatePneumaticDistribution({...base,...bad}));
 const restriction=calculatePneumaticDistribution({...base,tubeInsideDiameterMm:4,simultaneousCount:2});
 assert.equal(restriction.checks.withinModel,false);
 assert.match(restriction.status,/NO EVALUABLE/);
 assert.equal(restriction.checks.frlVerified,false);
});
test("N02 publication is immutable and includes exact peak with prior reserve only once",()=>{
 const prior=calculatePneumaticValve({boreMm:50,rodMm:20,strokeMm:300,gaugePressureBar:6,extendTimeS:1,retractTimeS:1,cyclesPerMin:10,reserveFactor:1.3});
 const sent=publishN02Demand(prior);
 assert.equal(sent.source,"N02 · Caudal y válvulas");
 assert.equal(sent.peakNLMin,prior.flow.peakRequiredNLMin);
 sent.peakNLMin=1;
 assert.equal(importedN02Demand().peakNLMin,prior.flow.peakRequiredNLMin);
 const n03=calculatePneumaticDistribution({...base,peakPerActuatorNLMin:importedN02Demand().peakNLMin,averagePerActuatorNLMin:importedN02Demand().averageNLMin});
 assert.equal(n03.demand.peakTotalNLMin,prior.flow.peakRequiredNLMin);
 assert.equal(pneumaticTubeReference.length,8);
 assert.throws(()=>publishN02Demand({}),/Calcula N02/);
});
