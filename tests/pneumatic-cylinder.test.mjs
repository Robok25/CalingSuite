import test from "node:test";
import assert from "node:assert/strict";
import {calculatePneumaticCylinder,pneumaticBoresMm,suggestedRodMm,pneumaticReference} from "../assets/js/pneumatic-cylinder.mjs";
const base={boreMm:50,rodMm:20,strokeMm:300,gaugePressureBar:6,loadN:500,cyclesPerMinute:10,mechanicalEfficiency:.85,requiredSafetyFactor:1.5};
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`);
test("Cylinder areas and force outputs follow gauge pressure and rod annulus",()=>{
 const r=calculatePneumaticCylinder(base);
 close(r.areas.extensionMm2,Math.PI*50**2/4);
 close(r.areas.retractionMm2,Math.PI*(50**2-20**2)/4);
 close(r.forces.extensionN,r.areas.extensionMm2*.6);
 close(r.forces.retractionN,r.areas.retractionMm2*.6);
 close(r.forces.effectiveRetractionN,r.forces.retractionN*.85);
 assert.ok(r.forces.effectiveExtensionN>r.forces.effectiveRetractionN);
 assert.equal(r.checks.extensionPass,true);assert.equal(r.checks.retractionPass,true);
 assert.match(r.status,/CUMPLE · MODELO PRELIMINAR/);
});
test("Theoretical free air per double cycle uses absolute pressure and both chambers",()=>{
 const r=calculatePneumaticCylinder(base),atm=1.01325;
 close(r.consumption.volumeExtensionL,r.areas.extensionMm2*300/1e6);
 close(r.consumption.volumeRetractionL,r.areas.retractionMm2*300/1e6);
 close(r.consumption.normalVolumePerCycleL,(r.consumption.volumeExtensionL+r.consumption.volumeRetractionL)*(6+atm)/atm);
 close(r.consumption.normalFlowNLMin,r.consumption.normalVolumePerCycleL*10);
 const noCycle=calculatePneumaticCylinder({...base,cyclesPerMinute:0});
 assert.equal(noCycle.consumption.normalFlowNLMin,0);
});
test("Checks fail under high load or insufficient average air flow, no invented valve velocity",()=>{
 const high=calculatePneumaticCylinder({...base,loadN:2000});
 assert.equal(high.checks.sizingPass,false);assert.match(high.status,/NO CUMPLE/);
 const limited=calculatePneumaticCylinder({...base,availableNormalFlowNLMin:2});
 assert.equal(limited.checks.flowPass,false);assert.match(limited.status,/NO CUMPLE/);
 assert.ok(limited.warnings.some(w=>/no dimensiona las válvulas/i.test(w)));
 const zero=calculatePneumaticCylinder({...base,loadN:0});
 assert.equal(zero.checks.extensionFS,null);assert.match(zero.status,/NO EVALUABLE/);
});
test("Reject non physical geometry and pressure inputs",()=>{
 assert.throws(()=>calculatePneumaticCylinder({...base,rodMm:50}),/menor al pistón/);
 assert.throws(()=>calculatePneumaticCylinder({...base,rodMm:0}),/mayor que cero/);
 assert.throws(()=>calculatePneumaticCylinder({...base,strokeMm:""}),/obligatorio/);
 assert.throws(()=>calculatePneumaticCylinder({...base,gaugePressureBar:0}),/mayor que cero/);
 assert.throws(()=>calculatePneumaticCylinder({...base,mechanicalEfficiency:1.2}),/entre 0 y 1/);
 assert.deepEqual(pneumaticBoresMm,[32,40,50,63,80,100,125,160,200,250,320]);
 assert.ok(pneumaticBoresMm.every(x=>suggestedRodMm[x]>0&&suggestedRodMm[x]<x));
 assert.ok(pneumaticReference.sourceUrl.startsWith("https://www.iso.org/"));
});
