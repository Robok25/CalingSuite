import test from "node:test";
import assert from "node:assert/strict";
import {analyzeRectangularBoltGroup} from "../assets/js/bolt-group.mjs";
const near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const base={rows:2,cols:2,pitchXmm:80,pitchYmm:80,shearN:4000,shearAngleDeg:0,inPlaneMomentNm:0};
test("four-bolt rectangle has elastic direct shear 1000N per bolt",()=>{
 const g=analyzeRectangularBoltGroup(base);
 assert.equal(g.boltLoads.length,4);
 near(g.geometry.polarSumMm2,12800);
 for(const b of g.boltLoads){near(b.shearN,1000);near(b.fxN,1000);near(b.fyN,0);}
});
test("eccentric in-plane moment changes the governing bolt load and recovers force/moment balance",()=>{
 const g=analyzeRectangularBoltGroup({...base,inPlaneMomentNm:100});
 const F=1000+100000*40/12800,transverse=100000*40/12800;
 near(g.critical.shearN,Math.hypot(F,transverse));
 assert.ok(g.critical.shearN>1000);
 near(g.equilibrium.errorForceXN,0);near(g.equilibrium.errorForceYN,0);near(g.equilibrium.errorMomentNm,0);
});
test("pure in-plane torsional moment produces tangential bolt forces",()=>{
 const g=analyzeRectangularBoltGroup({...base,shearN:0,inPlaneMomentNm:100});
 for(const b of g.boltLoads)near(b.shearN,100000*Math.hypot(b.xMm,b.yMm)/g.geometry.polarSumMm2);
});
test("rotated shear direction changes force components without changing uniform load magnitude",()=>{
 const g=analyzeRectangularBoltGroup({...base,shearAngleDeg:90});
 for(const b of g.boltLoads){near(b.fxN,0);near(b.fyN,1000);}
});
test("asymmetric rectangular patterns and negative moments conserve equilibrium",()=>{
 const g=analyzeRectangularBoltGroup({...base,rows:3,cols:2,pitchXmm:50,pitchYmm:100,shearAngleDeg:37,inPlaneMomentNm:-356});
 near(g.equilibrium.errorForceXN,0);near(g.equilibrium.errorForceYN,0);near(g.equilibrium.errorMomentNm,0);
 assert.equal(g.geometry.count,6);
});
test("invalid zero pitch, noninteger rows and unresisted single-bolt torsion are rejected",()=>{
 assert.throws(()=>analyzeRectangularBoltGroup({...base,rows:2.5}),/filas y columnas enteras/);
 assert.throws(()=>analyzeRectangularBoltGroup({...base,pitchYmm:0}),/separaciones/);
 assert.throws(()=>analyzeRectangularBoltGroup({...base,rows:1,cols:1,inPlaneMomentNm:40}),/brazo de palanca/);
 assert.throws(()=>analyzeRectangularBoltGroup({...base,shearN:-1}),/no negativa/);
});
