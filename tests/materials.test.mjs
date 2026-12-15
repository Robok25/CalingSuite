import test from "node:test";
import assert from "node:assert/strict";
import {materialCatalog,materialMetrics,compareMaterials,validateMaterial,materialUnits,exportMaterialRecord} from "../assets/js/materials.mjs";
const near=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<=eps*Math.max(1,Math.abs(b)),`Esperado ${b}; recibido ${a}`);
const find=id=>materialCatalog.find(m=>m.id===id);
test("structural references and polymer technical datasheets have complete SI comparison properties",()=>{
 assert.equal(materialCatalog.length,12);
 for(const m of materialCatalog){assert.ok(m.sourceUrl.startsWith("https://"));assert.ok(m.sourceName);assert.ok(m.kind);assert.ok(m.condition);assert.ok(validateMaterial(m));}
 assert.equal(new Set(materialCatalog.map(m=>m.id)).size,materialCatalog.length);
});
test("A36 bulk and shear moduli, 1 litre mass and 30 C thermal growth",()=>{
 const r=materialMetrics(find("a36"));
 near(r.massKg,7.85);near(r.G,200000/2.6);near(r.bulk,200000/1.2);
 near(r.elongationMm,.36);near(r.specificYield,250/7.85);
});
test("6061-T6 aluminium has expected mass and elastic ratio vs A36",()=>{
 const a=compareMaterials(find("a36"),find("6061t6"));
 near(a.B.massKg,2.7);near(a.massRatio,7.85/2.7);
 near(a.stiffnessRatio,200000/68900);near(a.yieldRatio,250/276);
 near(a.A.elongationMm,.36);near(a.B.elongationMm,.708);
});
test("comparison identical entries gives ratios one and negative delta T contracts",()=>{
 const a=compareMaterials(find("304"),find("304"),250,-20,500);
 for(const k of ["massRatio","stiffnessRatio","yieldRatio","specificYieldRatio","thermalRatio"])near(a[k],1);
 near(a.A.elongationMm,-.172);
});
test("reject invalid customized mechanical input, not falsely approved",()=>{
 const p=find("a36");
 assert.throws(()=>validateMaterial({...p,E:0}),/mayores que cero/);
 assert.throws(()=>validateMaterial({...p,Fu:100}),/no puede ser menor/);
 assert.throws(()=>validateMaterial({...p,nu:.5}),/Poisson/);
 assert.throws(()=>validateMaterial({...p,rho:""}),/valor válido/);
 assert.throws(()=>validateMaterial({...p,alpha:-1}),/fuera de rango/);
 assert.throws(()=>materialMetrics(p,0),/positivos/);
 assert.throws(()=>materialMetrics(p,1000,30,0),/positivos/);
});
test("material interchange record preserves canonical SI values, not converted display values",()=>{
 const p=find("6061t6"),r=exportMaterialRecord(p);
 assert.equal(r.schema,"calingsuite.material.v1");assert.equal(r.EMPa,68900);
 assert.equal(r.FyMPa,276);assert.equal(r.rhoKgm3,2700);
 assert.equal(r.alphaMicromPerMC,23.6);assert.ok(r.sourceUrl);
});
test("imperial display conversions round trip accurately",()=>{
 const p=find("a36");const eMsi=p.E/6894.757293168361,fyKsi=p.Fy*materialUnits.MPaToKsi,rhoLb=p.rho*materialUnits.kgm3ToLbIn3;
 near(eMsi*6894.757293168361,p.E);
 near(fyKsi/materialUnits.MPaToKsi,p.Fy);
 near(rhoLb/materialUnits.kgm3ToLbIn3,p.rho);
});
