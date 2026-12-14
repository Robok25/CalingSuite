import test from "node:test";
import assert from "node:assert/strict";
import {analyzePlate,plateMaterials} from "../assets/js/plates.mjs";
const approx=(actual,expected,tolerance=1e-8)=>assert.ok(Math.abs(actual-expected)<=tolerance*Math.max(1,Math.abs(expected)),`Expected ${expected} got ${actual}`);
const data={lengthMm:500,widthMm:300,thicknessMm:8,pressureKPa:3,EMPa:200000,FyMPa:250,poisson:.3,safetyFactor:1.5,deflectionRatio:200,terms:21};
test("uniform pressure converts to force and Kirchhoff rigidity",()=>{
 const r=analyzePlate(data);
 approx(r.geometry.areaMm2,150000);
 approx(r.geometry.totalLoadN,450);
 approx(r.geometry.rigidityNmm,200000*8**3/(12*(1-.3**2)));
 approx(r.result.allowableStressMPa,250/1.5);
 approx(r.result.allowableDeflectionMm,300/200);
 assert.equal(r.result.thinPlateValid,true);
 assert.equal(r.input.terms,21);
});
test("simply supported boundaries have zero deflection and symmetric center response",()=>{
 const r=analyzePlate({...data,lengthMm:400,widthMm:400});
 assert.ok(r.center.deflectionMm>0);
 approx(r.center.momentX_N,r.center.momentY_N);
 approx(r.center.twistingMoment_N,0);
 approx(r.maxDeflection.deflectionMm,r.center.deflectionMm,1e-5);
 for(const point of [r.deflectionProfile[0],r.deflectionProfile[40]])approx(point.deflectionMm,0);
});
test("classical simply supported square plate coefficient wmax ≈ 0.004062 q a^4 / D",()=>{
 const r=analyzePlate({...data,lengthMm:400,widthMm:400,thicknessMm:6,pressureKPa:1,terms:41});
 const reference=.004062*(.001*400**4/r.geometry.rigidityNmm);
 assert.ok(Math.abs(r.center.deflectionMm/reference-1)<.0015);
});
test("pressure proportionality in the linear plate model and zero pressure",()=>{
 const a=analyzePlate(data),b=analyzePlate({...data,pressureKPa:6}),z=analyzePlate({...data,pressureKPa:0});
 approx(b.center.deflectionMm,2*a.center.deflectionMm);
 approx(b.maxStress.vonMisesMPa,2*a.maxStress.vonMisesMPa);
 approx(b.geometry.totalLoadN,2*a.geometry.totalLoadN);
 approx(z.maxStress.vonMisesMPa,0);approx(z.maxDeflection.deflectionMm,0);
 assert.equal(z.result.stressPass,true);assert.equal(z.result.deflectionPass,true);
});
test("thickness cubic stiffness and quadratic stress scaling",()=>{
 const thin=analyzePlate(data),thick=analyzePlate({...data,thicknessMm:16});
 approx(thick.center.deflectionMm,thin.center.deflectionMm/8);
 approx(thick.maxStress.vonMisesMPa,thin.maxStress.vonMisesMPa/4);
});
test("rotation of dimensions swaps X and Y moments at the center",()=>{
 const a=analyzePlate(data),b=analyzePlate({...data,lengthMm:300,widthMm:500});
 approx(a.center.deflectionMm,b.center.deflectionMm);
 approx(a.center.momentX_N,b.center.momentY_N);
 approx(a.center.momentY_N,b.center.momentX_N);
 approx(a.maxStress.vonMisesMPa,b.maxStress.vonMisesMPa,1e-6);
});
test("truncation converges from 21 to 41 odd harmonics",()=>{
 const a=analyzePlate(data),b=analyzePlate({...data,terms:41});
 assert.ok(Math.abs(a.center.deflectionMm/b.center.deflectionMm-1)<.0005);
});
test("geometries outside thin/linear theory must never show CUMPLE",()=>{
 const thick=analyzePlate({...data,thicknessMm:25});
 assert.equal(thick.result.thinPlateValid,false);
 assert.match(thick.result.status,/FUERA DE ALCANCE/);
 const severe=analyzePlate({...data,pressureKPa:5000});
 assert.equal(severe.result.smallDeflectionValid,false);
 assert.match(severe.result.status,/FUERA DE ALCANCE/);
});
test("strength utilization and serviceability are independent",()=>{
 const low=analyzePlate(data),high=analyzePlate({...data,pressureKPa:150});
 assert.ok(high.result.stressUtilization>low.result.stressUtilization);
 assert.ok(high.result.deflectionUtilization>low.result.deflectionUtilization);
 assert.ok(plateMaterials.some(m=>m.id==="a36"));
});
test("bad geometry, Poisson and input parameters are rejected",()=>{
 assert.throws(()=>analyzePlate({...data,lengthMm:""}),/valor numérico/);
 assert.throws(()=>analyzePlate({...data,widthMm:0}),/mayor que cero/);
 assert.throws(()=>analyzePlate({...data,pressureKPa:-1}),/mayor o igual/);
 assert.throws(()=>analyzePlate({...data,poisson:.5}),/menor que 0.5/);
 assert.throws(()=>analyzePlate({...data,thicknessMm:300}),/espesor/);
 assert.throws(()=>analyzePlate({...data,terms:12}),/impar/);
});
