import test from "node:test";
import assert from "node:assert/strict";
import {calculatePneumaticValve,calculateRodEuler,publishPneumaticCylinder,importedPneumaticCylinder} from "../assets/js/pneumatic-valve.mjs";
import {calculatePneumaticCylinder} from "../assets/js/pneumatic-cylinder.mjs";
const input={boreMm:50,rodMm:20,strokeMm:300,gaugePressureBar:6,extendTimeS:1,retractTimeS:1,cyclesPerMin:10,reserveFactor:1.3};
const approx=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,String(a)+" differs from "+b);
test("N02 flow demand uses separate annular and piston volume at reference-air conditions",()=>{
 const r=calculatePneumaticValve(input),p=(6+1.01325)/1.01325;
 const ve=Math.PI*50**2/4*300/1e6*p,vr=Math.PI*(50**2-20**2)/4*300/1e6*p;
 approx(r.volumes.extendNormalL,ve);approx(r.volumes.retractNormalL,vr);
 approx(r.flow.extendNLMin,ve*60);approx(r.flow.retractNLMin,vr*60);
 approx(r.flow.peakRequiredNLMin,ve*60*1.3);
 approx(r.flow.averageNLMin,(ve+vr)*10);
 approx(r.speed.extendMmS,300);assert.equal(r.checks.valveVerified,false);
 assert.match(r.status,/VERIFICACIÓN PARCIAL/);
});
test("Duty cycle catches physically impossible target cycle times without selecting valve",()=>{
 const r=calculatePneumaticValve({...input,extendTimeS:2,retractTimeS:3,cyclesPerMin:20,catalogFlowNLMin:10000});
 assert.equal(r.checks.motionPossible,false);assert.equal(r.checks.catalogFlowComparison,true);
 assert.match(r.status,/NO CUMPLE · TIEMPOS/);
 assert.equal(r.checks.valveVerified,false);
 const zero=calculatePneumaticValve({...input,cyclesPerMin:0});
 assert.equal(zero.checks.motionPossible,null);assert.equal(zero.flow.averageNLMin,0);
});
test("N02 refuses invalid pressures, diameters, times and reserve",()=>{
 for(const data of [{...input,rodMm:50},{...input,gaugePressureBar:0},{...input,extendTimeS:""},{...input,retractTimeS:-1},{...input,reserveFactor:.9},{...input,boreMm:"abc"}]){
  assert.throws(()=>calculatePneumaticValve(data));
 }
});
test("N01 to N02 handoff is immutable, traceable and derived from valid calculated cylinder",()=>{
 const cylinder=calculatePneumaticCylinder({boreMm:50,rodMm:20,strokeMm:300,gaugePressureBar:6,loadN:500,cyclesPerMinute:10});
 const snapshot=publishPneumaticCylinder(cylinder);
 assert.equal(snapshot.boreMm,50);assert.equal(snapshot.source,"N01 · Cilindros");
 snapshot.boreMm=100;
 assert.equal(importedPneumaticCylinder().boreMm,50);
 approx(importedPneumaticCylinder().cycleNormalL,cylinder.consumption.normalVolumePerCycleL);
 assert.throws(()=>publishPneumaticCylinder({}),/Calcula/);
});
test("Euler rod stability screening uses effective length, actual I and rejects stout-member approval",()=>{
 const r=calculateRodEuler({rodMm:20,elasticModulusMPa:200000,unsupportedMm:600,endFactor:1,compressiveLoadN:1000,safetyFactor:2});
 approx(r.geometry.inertiaMm4,Math.PI*20**4/64);
 approx(r.force.criticalN,Math.PI**2*200000*(Math.PI*20**4/64)/600**2);
 assert.equal(r.checks.eulerApplicable,true);
 assert.equal(r.checks.pass,true);
 assert.match(r.status,/CUMPLE · SOLO PANDEO/);
 const short=calculateRodEuler({rodMm:20,elasticModulusMPa:200000,unsupportedMm:100,endFactor:.5,compressiveLoadN:1000,safetyFactor:2});
 assert.equal(short.checks.eulerApplicable,false);assert.equal(short.checks.pass,null);
 assert.match(short.status,/NO EVALUABLE/);
 const overload=calculateRodEuler({rodMm:20,elasticModulusMPa:200000,unsupportedMm:1000,endFactor:2,compressiveLoadN:10000,safetyFactor:2});
 assert.equal(overload.checks.pass,false);assert.match(overload.status,/NO CUMPLE/);
});
