import test from "node:test";
import assert from "node:assert/strict";
import {analyzeSliderCrank,formatMechanismNumber} from "../assets/js/mechanisms.mjs";
const close=(actual,expected,tol=1e-7)=>assert.ok(Math.abs(actual-expected)<=tol,`Expected ${actual} close to ${expected}`);
const base={crankRadiusMm:50,rodLengthMm:200,crankAngleDeg:60,speedRPM:120,angularAccelerationRadS2:0};
test("exact stroke and dead centers at 0 and 180 degrees",()=>{
 const tdc=analyzeSliderCrank({...base,crankAngleDeg:0});
 const bdc=analyzeSliderCrank({...base,crankAngleDeg:180});
 close(tdc.geometry.strokeMm,100);close(tdc.kinematics.sliderXmm,250);
 close(tdc.kinematics.displacementFromTdcMm,0);
 close(bdc.kinematics.sliderXmm,150);close(bdc.kinematics.displacementFromTdcMm,100);
 close(tdc.kinematics.sliderVelocityMmPerS,0,1e-8);
 close(bdc.kinematics.sliderVelocityMmPerS,0,1e-8);
 close(tdc.geometry.cyclePeriodS,.5);
});
test("analytical position, velocity, and acceleration at theta 90 degrees",()=>{
 const r=analyzeSliderCrank({...base,crankAngleDeg:90});
 const omega=4*Math.PI,root=Math.sqrt(200**2-50**2);
 close(r.kinematics.sliderXmm,root);
 close(r.kinematics.displacementFromTdcMm,250-root);
 close(r.kinematics.sliderVelocityMmPerS,-50*omega);
 close(r.kinematics.sliderAccelerationMmPerS2,(50**2/root)*omega**2);
 close(r.kinematics.connectingRodAngleDeg,Math.asin(.25)*180/Math.PI);
});
test("finite difference validates exact first and second derivatives with off-center angle",()=>{
 const omega=120*2*Math.PI/60;
 const angle=43.2,h=0.001;
 const a=analyzeSliderCrank({...base,crankAngleDeg:angle});
 const p=analyzeSliderCrank({...base,crankAngleDeg:angle+h});
 const m=analyzeSliderCrank({...base,crankAngleDeg:angle-h});
 const dtheta=h*Math.PI/180;
 close((p.kinematics.sliderXmm-m.kinematics.sliderXmm)/(2*dtheta)*omega,a.kinematics.sliderVelocityMmPerS,.0001);
 close((p.kinematics.sliderXmm-2*a.kinematics.sliderXmm+m.kinematics.sliderXmm)/(dtheta*dtheta)*omega*omega,a.kinematics.sliderAccelerationMmPerS2,.03);
});
test("positive angular acceleration contributes dx/dtheta times alpha",()=>{
 const alpha=8;
 const a=analyzeSliderCrank({...base,crankAngleDeg:90});
 const b=analyzeSliderCrank({...base,crankAngleDeg:90,angularAccelerationRadS2:alpha});
 close(b.kinematics.sliderAccelerationMmPerS2-a.kinematics.sliderAccelerationMmPerS2,-50*alpha);
});
test("signed reverse rotation reverses velocity but preserves constant-speed acceleration",()=>{
 const a=analyzeSliderCrank(base),b=analyzeSliderCrank({...base,speedRPM:-120});
 close(a.kinematics.sliderVelocityMmPerS,-b.kinematics.sliderVelocityMmPerS);
 close(a.kinematics.sliderAccelerationMmPerS2,b.kinematics.sliderAccelerationMmPerS2);
});
test("zero RPM produces zero motion for constant speed and no period",()=>{
 const r=analyzeSliderCrank({...base,speedRPM:0});
 assert.equal(r.geometry.cyclePeriodS,null);
 close(r.kinematics.sliderVelocityMmPerS,0);
 close(r.kinematics.sliderAccelerationMmPerS2,0);
});
test("angles normalize and diagram includes full 360-degree revolution",()=>{
 const r=analyzeSliderCrank({...base,crankAngleDeg:420});
 close(r.input.crankAngleDeg,60);assert.equal(r.diagram.length,721);
 close(r.diagram[0].sliderXmm,r.diagram.at(-1).sliderXmm);
 close(r.extremes.maxSampledAbsVelocityMmPerS>0,true);
});
test("rejects nonphysical geometry and invalid numerical inputs",()=>{
 assert.throws(()=>analyzeSliderCrank({...base,rodLengthMm:50}),/mayor que el radio/);
 assert.throws(()=>analyzeSliderCrank({...base,crankRadiusMm:0}),/mayores que cero/);
 assert.throws(()=>analyzeSliderCrank({...base,crankAngleDeg:""}),/ángulo/);
 assert.throws(()=>analyzeSliderCrank({...base,speedRPM:NaN}),/velocidad/);
});
test("mechanical strength not misrepresented as verified",()=>{
 const r=analyzeSliderCrank(base);
 assert.ok(r.status.includes("NO EVALUADA"));
 assert.ok(r.warnings.some(w=>w.includes("NO EVALUABLE")));
});

test("formatting normalizes signed zero without altering physical calculations",()=>{
 const bdc=analyzeSliderCrank({...base,crankAngleDeg:180});
 assert.equal(formatMechanismNumber(bdc.kinematics.sliderVelocityMmPerS,3),"0.000");
 assert.equal(formatMechanismNumber(-0.00049,3),"0.000");
 assert.equal(formatMechanismNumber(-0.00051,3),"-0.001");
 assert.equal(formatMechanismNumber(-613.8102,3),"-613.810");
 assert.equal(formatMechanismNumber(12.5663706,4),"12.5664");
});
