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

test("rectangular patch covering full plate reproduces original full-pressure Navier solution",()=>{
 const full=analyzePlate(data);
 const patch=analyzePlate({...data,loadRegion:"patch",patchX1Mm:0,patchX2Mm:500,patchY1Mm:0,patchY2Mm:300});
 const close=(x,y)=>assert.ok(Math.abs(x-y)<=1e-7*Math.max(1,Math.abs(y)),`${x} ≠ ${y}`);
 close(patch.center.deflectionMm,full.center.deflectionMm);
 close(patch.center.momentX_N,full.center.momentX_N);
 close(patch.center.momentY_N,full.center.momentY_N);
 close(patch.maxStress.vonMisesMPa,full.maxStress.vonMisesMPa);
 close(patch.geometry.totalLoadN,full.geometry.totalLoadN);
});
test("centered uniform rectangular pressure patch has lower total load and deflection",()=>{
 const full=analyzePlate(data);
 const patch=analyzePlate({...data,loadRegion:"patch",patchX1Mm:125,patchX2Mm:375,patchY1Mm:75,patchY2Mm:225});
 approx(patch.geometry.loadedAreaMm2,250*150);
 approx(patch.geometry.totalLoadN,112.5);
 assert.ok(patch.center.deflectionMm>0&&patch.center.deflectionMm<full.center.deflectionMm);
 assert.equal(patch.input.loadRegion,"patch");
 assert.equal(patch.result.thinPlateValid,true);
});
test("asymmetric patch load produces asymmetric responses at mirrored plate points",()=>{
 const left=analyzePlate({...data,loadRegion:"patch",patchX1Mm:25,patchX2Mm:175,patchY1Mm:30,patchY2Mm:130});
 const right=analyzePlate({...data,loadRegion:"patch",patchX1Mm:325,patchX2Mm:475,patchY1Mm:30,patchY2Mm:130});
 approx(left.geometry.totalLoadN,right.geometry.totalLoadN);
 assert.ok(Math.abs(left.center.deflectionMm-right.center.deflectionMm)<1e-6);
 approx(left.maxDeflection.deflectionMm,right.maxDeflection.deflectionMm,1e-4);
});
test("invalid pressure patches and distribution names are rejected",()=>{
 const patch={...data,loadRegion:"patch",patchX1Mm:125,patchX2Mm:375,patchY1Mm:75,patchY2Mm:225};
 assert.throws(()=>analyzePlate({...patch,patchX2Mm:600}),/dentro de la placa/);
 assert.throws(()=>analyzePlate({...patch,patchY2Mm:20}),/área positiva/);
 assert.throws(()=>analyzePlate({...patch,patchX1Mm:""}),/valor válido/);
 assert.throws(()=>analyzePlate({...patch,loadRegion:"point"}),/distribución de presión/);
});
