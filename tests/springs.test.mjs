import test from "node:test";
import assert from "node:assert/strict";
import {calculateCompressionSpring,springMaterialCatalog} from "../assets/js/springs.mjs";
const base={wireDiameterMm:3,outerDiameterMm:30,activeCoils:8,freeLengthMm:70,workingLengthMm:60,endType:"squared-ground",supportCondition:"fixed-fixed",shearModulusMPa:79300,elasticModulusMPa:206000,tensileA:2060,tensileExponent:.163,shearYieldRatio:.45,targetSafetyFactor:1.2};
test("compression spring geometry, rate, force and corrected shear stress",()=>{
 const r=calculateCompressionSpring(base);
 assert.equal(r.geometry.meanDiameterMm,27);assert.equal(r.geometry.innerDiameterMm,24);assert.equal(r.geometry.totalCoils,10);assert.equal(r.geometry.solidHeightMm,30);assert.equal(r.geometry.pitchMm,8);
 assert.ok(Math.abs(r.performance.springRateNPerMm-5.099022633744856)<1e-10);
 assert.ok(Math.abs(r.performance.forceN-50.99022633744856)<1e-9);
 assert.ok(Math.abs(r.performance.wahlFactor-1.1620833333333334)<1e-12);
 assert.ok(Math.abs(r.performance.shearStressMPa-150.8913439097453)<1e-8);
});
test("solid-height safety is checked separately from working stress",()=>{
 const r=calculateCompressionSpring(base);assert.ok(r.performance.shearStressAtSolidMPa>r.performance.shearStressMPa);assert.ok(r.performance.safetyFactorAtSolid<r.performance.safetyFactor);assert.equal(r.checks.staticPass,r.performance.safetyFactorAtSolid>=1.2);
});
test("linear force-deflection relation is consistent",()=>{
 const a=calculateCompressionSpring({...base,workingLengthMm:65}),b=calculateCompressionSpring({...base,workingLengthMm:60});
 assert.ok(Math.abs((b.performance.forceN-a.performance.forceN)-a.performance.springRateNPerMm*5)<1e-9);
});
test("end treatment changes total coils and solid height",()=>{
 const ground=calculateCompressionSpring(base),closed=calculateCompressionSpring({...base,endType:"squared"});
 assert.equal(closed.geometry.totalCoils,10);assert.equal(closed.geometry.solidHeightMm,33);assert.equal(closed.geometry.pitchMm,7.625);
});
test("buckling screen responds to end support condition",()=>{
 const fixed=calculateCompressionSpring({...base,freeLengthMm:110,workingLengthMm:100,supportCondition:"fixed-fixed"});
 const pinned=calculateCompressionSpring({...base,freeLengthMm:110,workingLengthMm:100,supportCondition:"pivot-pivot"});
 assert.equal(fixed.checks.bucklingPass,true);assert.equal(pinned.checks.bucklingPass,false);
});
test("invalid solid contact, dimensions and spring index are handled",()=>{
 assert.throws(()=>calculateCompressionSpring({...base,workingLengthMm:30}),/altura sólida/);
 assert.throws(()=>calculateCompressionSpring({...base,outerDiameterMm:5}),/mayor que dos veces/);
 const outside=calculateCompressionSpring({...base,outerDiameterMm:14});assert.equal(outside.checks.springIndexValid,false);assert.equal(outside.checks.overallPass,null);
});
test("material diameter limits prevent unsupported strength extrapolation",()=>{
 const r=calculateCompressionSpring({...base,wireDiameterMm:7,outerDiameterMm:70,freeLengthMm:120,workingLengthMm:100,materialMinWireMm:.1,materialMaxWireMm:6.5});
 assert.equal(r.checks.materialRangeValid,false);assert.equal(r.checks.overallPass,null);
});
test("catalog includes only wire grades with documented tensile fits",()=>{
 assert.deepEqual(springMaterialCatalog.map(x=>x.id),["A228","A229","A227","A232","A401"]);assert.equal(springMaterialCatalog[0].range,"0.10–6.5 mm");
});

test("Goodman cyclic spring stress from force range matches Wahl stress exactly",()=>{
 const input={...base,fatigueEnabled:true,fatigueMinForceN:20,fatigueMaxForceN:80,fatigueEnduranceShearMPa:400,fatigueUltimateShearMPa:900};
 const r=calculateCompressionSpring(input),f=r.fatigue,k=r.performance.wahlFactor*8*r.geometry.meanDiameterMm/(Math.PI*r.geometry.wireDiameterMm**3);
 assert.equal(f.evaluated,true);
 assert.ok(Math.abs(f.minStressMPa-20*k)<1e-9);
 assert.ok(Math.abs(f.maxStressMPa-80*k)<1e-9);
 assert.ok(Math.abs(f.amplitudeStressMPa-30*k)<1e-9);
 assert.ok(Math.abs(f.meanStressMPa-50*k)<1e-9);
 assert.ok(Math.abs(f.goodmanFactor-1/(f.amplitudeStressMPa/400+f.meanStressMPa/900))<1e-10);
});
test("requested fatigue without real Sse/Ssu stays NO EVALUABLE",()=>{
 const r=calculateCompressionSpring({...base,fatigueEnabled:true,fatigueMinForceN:20,fatigueMaxForceN:80,fatigueEnduranceShearMPa:"",fatigueUltimateShearMPa:""});
 assert.equal(r.fatigue.evaluated,false);
 assert.equal(r.checks.overallPass,null);
 assert.equal(r.checks.fatiguePass,null);
 assert.match(r.status,/NO EVALUABLE/);
});
test("fatigue failure cannot be masked by previous static compliance",()=>{
 const r=calculateCompressionSpring({...base,fatigueEnabled:true,fatigueMinForceN:20,fatigueMaxForceN:80,fatigueEnduranceShearMPa:20,fatigueUltimateShearMPa:100});
 assert.equal(r.fatigue.evaluated,true);
 assert.equal(r.fatigue.passes,false);
 assert.equal(r.checks.overallPass,false);
 assert.match(r.status,/NO CUMPLE/);
});
test("cyclic force hitting solid height and invalid force ordering are rejected",()=>{
 const r=calculateCompressionSpring(base);
 assert.throws(()=>calculateCompressionSpring({...base,fatigueEnabled:true,fatigueMinForceN:40,fatigueMaxForceN:20}),/máxima cíclica/);
 assert.throws(()=>calculateCompressionSpring({...base,fatigueEnabled:true,fatigueMinForceN:20,fatigueMaxForceN:r.performance.forceAtSolidN}),/altura sólida/);
});
