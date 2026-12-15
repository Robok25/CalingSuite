import test from "node:test";
import assert from "node:assert/strict";
import {analyzeBeam} from "../assets/js/beams.mjs";
import {extraPTRProfiles,angleProfiles,channelProfiles,roundPipeProfiles,flatBarProfiles,extraAiscWProfiles,extendedSource} from "../assets/js/beams-profiles-extra.mjs";
import {allAiscWProfiles,aiscWProfiles} from "../assets/js/beams-catalog.mjs";
import {commercialComponentCatalog,findCommercialComponents} from "../assets/js/component-catalogs.mjs";
const base={lengthMm:3000,elasticModulusMPa:200000,yieldStrengthMPa:250,targetSafetyFactor:1.5,deflectionLimit:360,supports:[{x:0,type:"simple"},{x:3000,type:"simple"}],pointLoads:[{x:1500,forceKN:5}],distributedLoads:[]};
const evaluate=(type,p)=>analyzeBeam({...base,section:{type,...p}});
test("Expanded Mexican catalog has independent dimensional entries from documented sources",()=>{
 assert.ok(extraPTRProfiles.length>=40);
 assert.ok(angleProfiles.length>=12);
 assert.ok(channelProfiles.length>=10);
 assert.ok(roundPipeProfiles.length>=18);
 const rows=[...extraPTRProfiles,...angleProfiles,...channelProfiles,...roundPipeProfiles];
 assert.equal(new Set(rows.map(p=>p.id)).size,rows.length);
 for(const p of rows){assert.ok(p.id&&p.label&&p.sourceUrl.startsWith("https://"));assert.ok(p.massKgPerM>0);}
 assert.ok(rows.length>=85);
 assert.ok(extraPTRProfiles.some(p=>p.family==="square"&&p.widthMm===50.8&&p.thicknessMm===1.9));
 assert.ok(extraPTRProfiles.some(p=>p.family==="rectangular"&&p.widthMm===50.8&&p.depthMm===101.6));
 assert.ok(Object.values(extendedSource).every(x=>x.startsWith("https://")));
});
test("Square PTR and rectangular PTR can be analyzed without a false difference in section formula",()=>{
 const p=extraPTRProfiles.find(x=>x.family==="square"&&x.widthMm===50.8&&x.thicknessMm===1.9);
 const r=evaluate("tube",p),b=p.widthMm,h=p.depthMm,t=p.thicknessMm;
 const expected=(b*h**3-(b-2*t)*(h-2*t)**3)/12;
 assert.ok(Math.abs(r.section.inertiaMm4-expected)<1e-6);
 assert.equal(r.section.depthMm,50.8);
 assert.equal(r.section.areaMm2,b*h-(b-2*t)*(h-2*t));
 const p2=extraPTRProfiles.find(x=>x.family==="rectangular"&&x.depthMm>p.widthMm);
 assert.ok(evaluate("tube",p2).section.inertiaMm4>0);
});
test("Pipe annulus uses true hollow circular Ix and reports shear non-evaluable",()=>{
 const p=roundPipeProfiles.find(x=>x.label.includes("NPS 2 ")&&x.label.includes("cédula 40"));
 assert.ok(p);
 const r=evaluate("roundtube",p),D=p.diameterMm,di=D-2*p.thicknessMm;
 assert.ok(Math.abs(r.section.inertiaMm4-Math.PI*(D**4-di**4)/64)<1e-5);
 assert.ok(Math.abs(r.section.areaMm2-Math.PI*(D**2-di**2)/4)<1e-5);
 assert.equal(r.checks.shearPass,null);
 assert.notEqual(r.checks.overallPass,true);
 assert.match(r.status,/PARCIAL/);
 assert.throws(()=>evaluate("roundtube",{diameterMm:20,thicknessMm:11}),/diámetro exterior/);
});
test("Angle L is referenced to centroid and uses smaller elastic section modulus",()=>{
 const p=angleProfiles.find(x=>x.widthMm===50.8&&x.thicknessMm<3.3);
 const r=evaluate("angle",p);
 const t=p.thicknessMm,b=p.widthMm,h=p.depthMm;
 const a1=t*h,a2=b*t,a3=t*t,yc=(a1*h/2+a2*t/2-a3*t/2)/(a1+a2-a3);
 const I=t*h**3/12+a1*(h/2-yc)**2+b*t**3/12+a2*(t/2-yc)**2-t**4/12-a3*(t/2-yc)**2;
 assert.ok(Math.abs(r.section.inertiaMm4-I)<1e-6);
 assert.ok(Math.abs(r.section.sectionModulusMm3-I/Math.max(yc,h-yc))<1e-7);
 assert.equal(r.checks.shearPass,null);
 assert.ok(r.warnings.some(x=>x.includes("torsión")));
 assert.throws(()=>evaluate("angle",{widthMm:3,depthMm:50,thicknessMm:4}),/superar el espesor/);
});
test("CPS channel uses non-overlapping flange/web Ix and does not approve torsion",()=>{
 const p=channelProfiles[0],r=evaluate("channel",p),h=p.depthMm,b=p.flangeWidthMm,tf=p.flangeThicknessMm,tw=p.webThicknessMm;
 const hw=h-2*tf,I=tw*hw**3/12+2*(b*tf**3/12+b*tf*(h/2-tf/2)**2);
 assert.ok(Math.abs(r.section.inertiaMm4-I)<1e-5);
 assert.equal(r.checks.shearPass,null);
 assert.notEqual(r.checks.overallPass,true);
 assert.match(r.status,/PARCIAL/);
 assert.throws(()=>evaluate("channel",{depthMm:10,flangeWidthMm:8,flangeThicknessMm:6,webThicknessMm:2}),/revisa peralte/);
});
test("Central library finds commercially referenced angles, pipes and PTR square",()=>{
 for(const query of ["PTR cuadrado","Ángulo L","Canal CPS","Tubo NPS 2"]){
  const results=findCommercialComponents({category:"profiles",query});
  assert.ok(results.length,query);
  assert.ok(results.every(x=>x.moduleId==="beam"));
 }
 assert.ok(commercialComponentCatalog.filter(x=>x.category==="profiles").length>80);
});

test("curated expanded W list preserves original validated AISC profiles and traceable SI quantities",()=>{
 assert.equal(aiscWProfiles.length,3);
 assert.ok(extraAiscWProfiles.length>=30);
 assert.equal(allAiscWProfiles.length,aiscWProfiles.length+extraAiscWProfiles.length);
 assert.equal(new Set(allAiscWProfiles.map(x=>x.id)).size,allAiscWProfiles.length);
 for(const p of allAiscWProfiles){assert.ok(p.depthMm>0&&p.inertiaXmm4>0&&p.sectionModulusXmm3>0&&p.massKgPerM>0&&p.areaMm2>0);assert.ok(p.sourceUrl.startsWith("https://"));}
 for(const p of extraAiscWProfiles){assert.equal(p.areaEstimated,true);assert.ok(p.sourceLabel.includes("verificar"));}
 assert.ok(flatBarProfiles.length>=12);
 for(const p of flatBarProfiles){assert.ok(p.widthMm>0&&p.depthMm>p.widthMm);assert.ok(commercialComponentCatalog.some(x=>x.category==="profiles"&&x.id===p.id));}
 assert.ok(findCommercialComponents({category:"profiles",query:"W18X35"}).length>0);
 assert.ok(findCommercialComponents({category:"profiles",query:"Solera"}).length>=12);
});
