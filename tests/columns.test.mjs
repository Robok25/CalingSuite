import test from "node:test";
import assert from "node:assert/strict";
import {analyzeColumn,columnSupportTypes} from "../assets/js/columns.mjs";
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`Actual ${a}; expected ${b}`);
const base={section:"rectangle",widthMm:50,heightMm:50,lengthMm:2000,loadKN:50,EMPa:200000,FyMPa:250,support:"pinned",K:1,omega:1.67};
test("rectangular cross-section exact inertia and Euler independent from ASD strength",()=>{
 const r=analyzeColumn(base),I=50**4/12,A=2500,Pe=Math.PI**2*200000*I/2000**2/1000;
 near(r.geometry.areaMm2,A);near(r.geometry.inertiaXmm4,I);near(r.geometry.inertiaYmm4,I);
 near(r.axes[0].eulerKN,Pe);near(r.axes[1].eulerKN,Pe);
 const Fe=Pe*1000/A;
 const Fcr=250/Fe<=2.25?Math.pow(.658,250/Fe)*250:.877*Fe;
 near(r.result.allowableKN,Fcr*A/1000/1.67);
 assert.equal(r.result.passes,true);assert.equal(r.input.K,1);
 assert.equal(r.result.axis,"X / Y · capacidad idéntica");
 assert.ok(r.warnings.some(x=>x.includes("pandeo local")));
});
test("overload fails, zero load has no ratio and no negative sign",()=>{
 const high=analyzeColumn({...base,loadKN:250}),zero=analyzeColumn({...base,loadKN:0});
 assert.equal(high.result.passes,false);assert.ok(high.result.utilization>100);
 assert.equal(zero.result.passes,true);assert.equal(zero.result.margin,null);near(zero.result.utilization,0);
});
test("support effective length changes Pcr by inverse K squared",()=>{
 const a=analyzeColumn(base),free=analyzeColumn({...base,support:"cantilever",K:2}),fixed=analyzeColumn({...base,support:"fixed",K:.5});
 near(free.result.eulerCriticalKN,a.result.eulerCriticalKN/4);
 near(fixed.result.eulerCriticalKN,a.result.eulerCriticalKN*4);
 assert.ok(free.result.allowableKN<a.result.allowableKN);
 assert.ok(fixed.result.allowableKN>a.result.allowableKN);
 assert.equal(columnSupportTypes.length,4);
});
test("weak axis governs non-square rectangle and round bar axes match",()=>{
 const r=analyzeColumn({...base,widthMm:50,heightMm:100});
 assert.equal(r.result.axis,"Y");
 assert.ok(r.axes[1].slenderness>r.axes[0].slenderness);
 const c=analyzeColumn({...base,section:"circle",diameterMm:50});
 near(c.axes[0].eulerKN,c.axes[1].eulerKN);
 near(c.geometry.areaMm2,Math.PI*50**2/4);
});
test("idealized tube verifies properties and thickness bounds",()=>{
 const t=analyzeColumn({...base,section:"tube",widthMm:100,heightMm:50,thicknessMm:3});
 near(t.geometry.areaMm2,100*50-94*44);
 assert.ok(t.result.allowableKN>0);
 assert.throws(()=>analyzeColumn({...base,section:"tube",widthMm:50,heightMm:50,thicknessMm:25}),/espesor/);
});
test("manual properties accept separate axes and choose governing axis",()=>{
 const s=analyzeColumn({...base,section:"manual",areaMm2:3000,inertiaXmm4:3e6,inertiaYmm4:1e6});
 near(s.geometry.areaMm2,3000);
 assert.equal(s.result.axis,"Y");
});
test("Euler elastic branch and AISC inelastic branch are distinct",()=>{
 const short=analyzeColumn({...base,lengthMm:500});
 const long=analyzeColumn({...base,lengthMm:10000});
 assert.ok(short.axes[0].regime.startsWith("INELÁSTICO"));
 assert.ok(long.axes[0].regime.startsWith("ELÁSTICO"));
 near(long.axes[0].FcrMPa,.877*long.axes[0].FeMPa);
 assert.ok(short.axes[0].FcrMPa<=250);
});
test("reject negative compression, invalid geometry, K and zero E/Fy",()=>{
 assert.throws(()=>analyzeColumn({...base,loadKN:-1}),/mayor o igual/);
 assert.throws(()=>analyzeColumn({...base,widthMm:0}),/mayor que cero/);
 assert.throws(()=>analyzeColumn({...base,lengthMm:""}),/válido/);
 assert.throws(()=>analyzeColumn({...base,K:0}),/mayor que cero/);
 assert.throws(()=>analyzeColumn({...base,FyMPa:0}),/mayor que cero/);
 assert.throws(()=>analyzeColumn({...base,section:"xyz"}),/sección/);
 assert.throws(()=>analyzeColumn({...base,omega:.9}),/inferior/);
});

test("distinct K factors by buckling axis change only that axis and governing capacity",()=>{
 const input={lengthMm:2000,EMPa:200000,FyMPa:250,loadKN:50,omega:1.67,support:"pinned",section:"rectangle",widthMm:50,heightMm:100};
 const nominal=analyzeColumn({...input,K:1}),unbraced=analyzeColumn({...input,K:1,Kx:1,Ky:2});
 const x0=nominal.axes.find(a=>a.axis==="X"),x1=unbraced.axes.find(a=>a.axis==="X");
 const y0=nominal.axes.find(a=>a.axis==="Y"),y1=unbraced.axes.find(a=>a.axis==="Y");
 assert.ok(Math.abs(x0.eulerKN-x1.eulerKN)<1e-9);
 assert.ok(Math.abs(y1.eulerKN-y0.eulerKN/4)<1e-7);
 assert.ok(Math.abs(y1.slenderness-y0.slenderness*2)<1e-8);
 assert.ok(unbraced.result.allowableKN<nominal.result.allowableKN);
 assert.equal(unbraced.geometry.effectiveLengthXmm,2000);
 assert.equal(unbraced.geometry.effectiveLengthYmm,4000);
});
test("invalid independent effective K factors are rejected",()=>{
 const input={lengthMm:1000,EMPa:200000,FyMPa:250,loadKN:50,omega:1.67,support:"pinned",section:"rectangle",widthMm:50,heightMm:50};
 assert.throws(()=>analyzeColumn({...input,Kx:0}),/Kx/);
 assert.throws(()=>analyzeColumn({...input,Ky:11}),/fuera del rango/);
});
