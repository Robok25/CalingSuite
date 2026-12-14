import test from "node:test";
import assert from "node:assert/strict";
import {analyzeFourBar} from "../assets/js/fourbar.mjs";
const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<=eps,`Expected ${a} near ${b}, difference ${a-b}`);
const base={groundMm:180,inputMm:50,couplerMm:160,outputMm:120,inputAngleDeg:60,speedRPM:120,angularAccelerationRadS2:0,branch:"open"};
test("valid four-bar, exact closure and Grashof classification",()=>{
 const r=analyzeFourBar(base),{A,B,O4}=r.current;
 close(Math.hypot(B.x-A.x,B.y-A.y),160);
 close(Math.hypot(B.x-O4.x,B.y-O4.y),120);
 close(Math.hypot(A.x,A.y),50);
 assert.equal(r.geometry.grashof,"GRASHOF");
 assert.equal(r.geometry.fullRotationGeometricallyPossible,true);
 assert.equal(r.diagram.length,721);
 assert.ok(r.current.kinematicsEvaluable);
 assert.ok(r.status.includes("RESISTENCIA NO EVALUADA"));
});
test("open and crossed branches yield distinct intersections at same crank phase",()=>{
 const open=analyzeFourBar(base).current;
 const crossed=analyzeFourBar({...base,branch:"crossed"}).current;
 close(open.A.x,crossed.A.x);close(open.A.y,crossed.A.y);
 assert.ok(Math.hypot(open.B.x-crossed.B.x,open.B.y-crossed.B.y)>50);
 close(Math.hypot(crossed.B.x-crossed.A.x,crossed.B.y-crossed.A.y),160);
});
test("angular kinematics agree with independent finite differences",()=>{
 const angle=60,h=1e-4,r=analyzeFourBar(base);
 const p=analyzeFourBar({...base,inputAngleDeg:angle+h}).current;
 const m=analyzeFourBar({...base,inputAngleDeg:angle-h}).current;
 const thetaStep=h*Math.PI/180,omega=120*2*Math.PI/60;
 const dAngle=(a,b)=>{let d=(a-b)*Math.PI/180;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};
 const expectedWC=dAngle(p.couplerAngleDeg,m.couplerAngleDeg)/(2*thetaStep)*omega;
 const expectedWD=dAngle(p.outputAngleDeg,m.outputAngleDeg)/(2*thetaStep)*omega;
 close(r.current.couplerAngularVelocityRadPerS,expectedWC,1e-5);
 close(r.current.outputAngularVelocityRadPerS,expectedWD,1e-5);
 const dp=dAngle(p.outputAngleDeg,r.current.outputAngleDeg);
 const dm=dAngle(m.outputAngleDeg,r.current.outputAngleDeg);
 close(r.current.outputAngularAccelerationRadPerS2,(dp+dm)/(thetaStep*thetaStep)*omega*omega,0.25);
});
test("angular acceleration input adds physically correct tangential term",()=>{
 const first=analyzeFourBar(base);
 const second=analyzeFourBar({...base,angularAccelerationRadS2:5});
 close(first.current.couplerAngularVelocityRadPerS,second.current.couplerAngularVelocityRadPerS);
 close(first.current.outputAngularVelocityRadPerS,second.current.outputAngularVelocityRadPerS);
 assert.ok(Math.abs(first.current.outputAngularAccelerationRadPerS2-second.current.outputAngularAccelerationRadPerS2)>1e-3);
});
test("reverse crank rotation reverses output angular velocity without changing centrifugal acceleration",()=>{
 const forward=analyzeFourBar(base).current;
 const reverse=analyzeFourBar({...base,speedRPM:-120}).current;
 close(forward.outputAngularVelocityRadPerS,-reverse.outputAngularVelocityRadPerS);
 close(forward.outputAngularAccelerationRadPerS2,reverse.outputAngularAccelerationRadPerS2);
});
test("non Grashof geometry can have local closure but not complete revolution",()=>{
 const r=analyzeFourBar({...base,groundMm:170,inputMm:100,couplerMm:100,outputMm:100,inputAngleDeg:60});
 assert.equal(r.geometry.grashof,"NO GRASHOF");
 assert.equal(r.geometry.fullRotationGeometricallyPossible,false);
 assert.ok(r.warnings.some(w=>w.includes("NO puede completar")));
});
test("rejects impossible closure at requested angle without retaining results",()=>{
 assert.throws(()=>analyzeFourBar({...base,groundMm:400,inputMm:20,couplerMm:60,outputMm:30}),/no permite cerrar/);
 assert.throws(()=>analyzeFourBar({...base,couplerMm:-1}),/mayores que cero/);
 assert.throws(()=>analyzeFourBar({...base,inputAngleDeg:""}),/ángulo/);
 assert.throws(()=>analyzeFourBar({...base,branch:"missing"}),/configuración/);
});
test("singular alignment is not represented as valid angular rates",()=>{
 const r=analyzeFourBar({groundMm:200,inputMm:50,couplerMm:100,outputMm:50,inputAngleDeg:0,speedRPM:120,branch:"open"});
 assert.equal(r.current.valid,true);
 assert.equal(r.current.kinematicsEvaluable,false);
 assert.ok(r.status.includes("NO EVALUABLE"));
});
