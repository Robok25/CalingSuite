import test from "node:test";
import assert from "node:assert/strict";
import {analyzeBeam} from "../assets/js/beams.mjs";
import {aiscWProfiles,ptrProfiles,ptrCatalogSource} from "../assets/js/beams-catalog.mjs";
const base={lengthMm:3000,elasticModulusMPa:200000,yieldStrengthMPa:250,targetSafetyFactor:1.5,deflectionLimit:360,section:{type:"rectangle",widthMm:100,depthMm:150},supports:[{x:0,type:"simple"},{x:3000,type:"simple"}],pointLoads:[{x:1500,forceKN:10}],distributedLoads:[]};
test("simply supported beam with central point load: reactions, moment and deflection",()=>{
 const r=analyzeBeam(base),I=100*150**3/12;
 assert.ok(Math.abs(r.reactions[0].verticalN-5000)<1e-5);
 assert.ok(Math.abs(r.reactions[1].verticalN-5000)<1e-5);
 assert.ok(Math.abs(r.performance.maxMomentKNm-7.5)<1e-6);
 const expected=10000*3000**3/(48*200000*I);
 assert.ok(Math.abs(r.performance.maxDeflectionMm-expected)<1e-5, 'deflexión obtenida '+r.performance.maxDeflectionMm+' mm; esperada '+expected+' mm');
 assert.equal(r.checks.overallPass,true);
});
test("simply supported beam with full-span uniform load",()=>{
 const r=analyzeBeam({...base,pointLoads:[],distributedLoads:[{start:0,end:3000,intensityKNm:4}]});
 const I=100*150**3/12,expected=5*4*3000**4/(384*200000*I);
 assert.ok(Math.abs(r.reactions[0].verticalN-6000)<1e-4);
 assert.ok(Math.abs(r.reactions[1].verticalN-6000)<1e-4);
 assert.ok(Math.abs(r.performance.maxMomentKNm-4.5)<.002);
 assert.ok(Math.abs(r.performance.maxDeflectionMm-expected)<.002);
});
test("cantilever with end load: fixed reaction and classic deflection",()=>{
 const r=analyzeBeam({...base,supports:[{x:0,type:"fixed"}],pointLoads:[{x:3000,forceKN:2}]});
 const I=100*150**3/12;
 assert.ok(Math.abs(r.reactions[0].verticalN-2000)<1e-5);
 assert.ok(Math.abs(r.reactions[0].momentNmm-6000000)<1e-3);
 assert.ok(Math.abs(r.performance.maxMomentKNm-6)<1e-6);
 assert.ok(Math.abs(r.performance.maxMomentPositionMm)<1e-7,"El momento máximo de un voladizo ocurre en el empotramiento");
 assert.ok(Math.abs(r.diagram[0].momentNmm+6000000)<1e-3,"El diagrama debe incluir el momento del empotramiento");
 assert.ok(Math.abs(r.diagram.at(-1).momentNmm)<1e-3,"El momento en el extremo libre es cero");
 assert.ok(Math.abs(r.performance.maxDeflectionMm-(2000*3000**3/(3*200000*I)))<1e-5);
});
test("section formulas for idealized I, tube and circular sections",()=>{
 const i=analyzeBeam({...base,section:{type:"ibeam",depthMm:200,flangeWidthMm:100,webThicknessMm:6,flangeThicknessMm:10}});
 assert.ok(i.section.inertiaMm4>0&&i.section.sectionModulusMm3>0);
 const t=analyzeBeam({...base,section:{type:"tube",widthMm:100,depthMm:150,thicknessMm:5}});
 assert.ok(t.section.inertiaMm4>0&&t.section.areaMm2>0);
 const c=analyzeBeam({...base,section:{type:"circle",diameterMm:100}});
 assert.ok(Math.abs(c.section.inertiaMm4-Math.PI*100**4/64)<1e-6);
});
test("multiple supports and loads satisfy global vertical equilibrium",()=>{
 const r=analyzeBeam({...base,supports:[{x:0,type:"simple"},{x:1500,type:"simple"},{x:3000,type:"simple"}],pointLoads:[{x:700,forceKN:3},{x:2400,forceKN:5}],distributedLoads:[{start:500,end:2500,intensityKNm:1.2}]});
 assert.ok(Math.abs(r.loads.equilibriumErrorN)<1e-5);
 assert.ok(r.reactions.every(x=>Number.isFinite(x.verticalN)));
});
test("invalid unstable support arrangement and invalid section are rejected",()=>{
 assert.throws(()=>analyzeBeam({...base,supports:[{x:0,type:"simple"}]}),/un solo apoyo necesita un empotramiento/);
 assert.throws(()=>analyzeBeam({...base,section:{type:"tube",widthMm:50,depthMm:50,thicknessMm:30}}),/espesor del tubo/);
});

test("self-weight is converted to a full-span distributed load",()=>{
 const r=analyzeBeam({...base,pointLoads:[],distributedLoads:[],selfWeightKgPerM:100});
 const q=100*9.80665/1000;
 assert.ok(Math.abs(r.loads.totalAppliedN-100*9.80665*3)<1e-6);
 assert.ok(Math.abs(r.reactions[0].verticalN-r.loads.totalAppliedN/2)<1e-5);
 assert.ok(Math.abs(r.performance.maxMomentKNm-q*3**2/8)<.002);
});
test("an unloaded beam cannot be reported as passing",()=>{
 assert.throws(()=>analyzeBeam({...base,pointLoads:[],distributedLoads:[]}),/Introduce al menos una carga/);
});

test("AISC W-shape catalog carries traceable SI properties and mass",()=>{
 const w8=aiscWProfiles.find(p=>p.id==="W8X18"),w12=aiscWProfiles.find(p=>p.id==="W12X26");
 assert.equal(aiscWProfiles.length,3);
 assert.equal(w8.inertiaXmm4,25.8e6);
 assert.equal(w12.sectionModulusXmm3,547e3);
 assert.ok(w12.massKgPerM>0&&w12.sourceUrl.toLowerCase().includes("w12x26"));
 for(const profile of aiscWProfiles){
  assert.ok(profile.depthMm>0&&profile.inertiaXmm4>0&&profile.sectionModulusXmm3>0&&profile.areaMm2>0&&profile.massKgPerM>0);
  const result=analyzeBeam({...base,section:{type:"custom",customLabel:profile.id,depthMm:profile.depthMm,inertiaMm4:profile.inertiaXmm4,sectionModulusMm3:profile.sectionModulusXmm3,areaMm2:profile.areaMm2,source:"AISC Shapes Database v16.0"}});
  assert.equal(result.section.label,profile.id);
  assert.equal(result.warnings.some(x=>x.includes("introducidas manualmente")),false);
 }
});

test("section-specific warnings are shown only for idealized I and tube geometries",()=>{
 const rectangular=analyzeBeam(base);
 assert.equal(rectangular.warnings.some(x=>x.includes("sección I idealizada")),false);
 assert.equal(rectangular.warnings.some(x=>x.includes("tubo rectangular")),false);
 const i=analyzeBeam({...base,section:{type:"ibeam",depthMm:200,flangeWidthMm:100,webThicknessMm:6,flangeThicknessMm:10}});
 assert.equal(i.warnings.some(x=>x.includes("sección I idealizada")),true);
 const tube=analyzeBeam({...base,section:{type:"tube",widthMm:100,depthMm:150,thicknessMm:5}});
 assert.equal(tube.warnings.some(x=>x.includes("tubo rectangular")),true);
});

test("Mexican PTR guided catalog has sourced dimensions and supplier mass",()=>{
 assert.ok(ptrProfiles.length>=7);
 assert.ok(ptrCatalogSource.startsWith("https://"));
 for(const p of ptrProfiles){
  assert.ok(p.widthMm>0&&p.depthMm>0&&p.thicknessMm>0&&p.massKgPerM>0);
  assert.ok(p.widthMm>2*p.thicknessMm&&p.depthMm>2*p.thicknessMm);
 }
 const sample=ptrProfiles.find(p=>p.id==="R-300-2-14");
 assert.equal(sample.massKgPerM,3.82);
 assert.equal(sample.widthMm,76.2);
 assert.equal(sample.depthMm,50.8);
});

test("cantilever with off-center load: fixed-end moment, shear and free-end deflection",()=>{
 const r=analyzeBeam({...base,supports:[{x:0,type:"fixed"}],pointLoads:[{x:1500,forceKN:100}]});
 assert.ok(Math.abs(r.performance.maxMomentKNm-150)<1e-8);
 assert.ok(Math.abs(r.performance.maxMomentPositionMm)<1e-7);
 assert.ok(Math.abs(r.performance.maxDeflectionMm-50)<1e-7);
 assert.ok(Math.abs(r.performance.maxDeflectionPositionMm-3000)<1e-7);
 assert.equal(r.checks.overallPass,false);
 assert.ok(Math.abs(r.diagram.at(-1).momentNmm)<1e-5);
});
test("flexural resistance and deflection may both fail at high load",()=>{
 const r=analyzeBeam({...base,pointLoads:[{x:1500,forceKN:100}]});
 assert.ok(Math.abs(r.performance.bendingStressMPa-200)<1e-6);
 assert.ok(Math.abs(r.performance.maxDeflectionMm-10)<1e-6);
 assert.equal(r.checks.stressPass,false);
 assert.equal(r.checks.deflectionPass,false);
 assert.equal(r.checks.overallPass,false);
});
test("invalid point and distributed loads are never accepted silently",()=>{
 assert.throws(()=>analyzeBeam({...base,pointLoads:[{x:1500,forceKN:NaN}]}),/magnitud de las cargas puntuales/);
 assert.throws(()=>analyzeBeam({...base,pointLoads:[],distributedLoads:[{start:0,end:3000,intensityKNm:NaN}]}),/magnitud de cada carga distribuida/);
 assert.throws(()=>analyzeBeam({...base,pointLoads:[],distributedLoads:[{start:2000,end:1000,intensityKNm:3}]}),/inicio, final/);
});

test("transverse shear for rectangular and solid round sections matches strength of materials",()=>{
 const rect=analyzeBeam(base),round=analyzeBeam({...base,section:{type:"circle",diameterMm:100}});
 const V=5000,Ar=100*150,Ac=Math.PI*100**2/4;
 assert.ok(Math.abs(rect.performance.shearStressMPa-1.5*V/Ar)<1e-8);
 assert.ok(Math.abs(round.performance.shearStressMPa-4*V/(3*Ac))<1e-8);
 assert.equal(rect.checks.shearPass,true);
});
test("I and rectangular tube web shear is finite and increases as thickness is reduced",()=>{
 const heavy=analyzeBeam({...base,section:{type:"ibeam",depthMm:200,flangeWidthMm:100,webThicknessMm:10,flangeThicknessMm:12}});
 const light=analyzeBeam({...base,section:{type:"ibeam",depthMm:200,flangeWidthMm:100,webThicknessMm:5,flangeThicknessMm:12}});
 const tube=analyzeBeam({...base,section:{type:"tube",widthMm:100,depthMm:150,thicknessMm:5}});
 assert.ok(heavy.performance.shearStressMPa>0);
 assert.ok(light.performance.shearStressMPa>heavy.performance.shearStressMPa);
 assert.ok(tube.performance.shearStressMPa>0);
});
test("transverse shear failing case cannot be approved based only on bending and deflection",()=>{
 const p={...base,lengthMm:100,supports:[{x:0,type:"simple"},{x:100,type:"simple"}],
  section:{type:"rectangle",widthMm:8,depthMm:8},pointLoads:[{x:50,forceKN:10}],
  targetSafetyFactor:1.5,deflectionLimit:20};
 const r=analyzeBeam(p);
 assert.equal(r.checks.shearPass,false);
 assert.equal(r.checks.overallPass,false);
 assert.match(r.status,/NO CUMPLE/);
});
test("custom commercial beam remains shear non-evaluable without web geometry",()=>{
 const r=analyzeBeam({...base,section:{type:"custom",customLabel:"COMERCIAL",inertiaMm4:30000000,sectionModulusMm3:300000,depthMm:200,areaMm2:4000}});
 assert.equal(r.performance.shearStressMPa,null);
 assert.equal(r.checks.shearPass,null);
 assert.ok(r.warnings.some(x=>x.includes("Cortante NO EVALUABLE")));
});

test("commercial custom beam cannot be globally approved without shear section data",()=>{
 const r=analyzeBeam({...base,section:{type:"custom",customLabel:"Perfil manual",inertiaMm4:30000000,sectionModulusMm3:300000,depthMm:200,areaMm2:4000}});
 assert.equal(r.checks.shearPass,null);
 assert.equal(r.checks.overallPass,null);
 assert.match(r.status,/CORTANTE NO EVALUABLE/);
});
