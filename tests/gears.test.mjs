import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateSpurGearPair} from '../assets/js/gears.mjs';
const base={powerKW:1.5,inputRPM:1450,pinonTeeth:20,gearTeeth:60,module:3,faceWidth:30,pressureAngleDeg:20,serviceFactor:1,dynamicFactor:1,loadDistributionFactor:1,requiredSafetyFactor:1.5,requiredContactSafetyFactor:1.5,allowableBendingPinion:200,allowableBendingGear:200,elasticModulusPinion:207000,poissonPinion:0.3,elasticModulusGear:207000,poissonGear:0.3,allowableContactPinion:500,allowableContactGear:500,contactSizeFactor:1,surfaceConditionFactor:1};
test('spur pair computes ratio, center distance, speeds, torque and forces',()=>{
 const r=calculateSpurGearPair(base);
 assert.equal(r.geometry.ratio,3);
 assert.equal(r.geometry.centerDistance,120);
 assert.equal(r.kinematics.outputRPM,1450/3);
 assert.ok(Math.abs(r.kinematics.torque1-9.8793103448)<1e-9);
 assert.ok(Math.abs(r.forces.tangential-329.31034482758616)<1e-8);
 assert.ok(Math.abs(r.forces.radial-r.forces.tangential*Math.tan(Math.PI/9))<1e-9);
 assert.equal(r.forces.axial,0);
});
test('standard 20 degree geometry gives plausible contact ratio and base diameters',()=>{
 const r=calculateSpurGearPair(base);
 assert.ok(r.geometry.contactRatio>1&&r.geometry.contactRatio<2);
 assert.ok(Math.abs(r.geometry.base1-60*Math.cos(Math.PI/9))<1e-12);
 assert.equal(r.geometry.outside1,66);
 assert.equal(r.geometry.root1,52.5);
});
test('Lewis bending verification evaluates both members independently',()=>{
 const r=calculateSpurGearPair(base);
 assert.equal(r.bendingEvaluable,true);
 assert.ok(r.bending.stressPinion>r.bending.stressGear);
 assert.equal(r.checks.bending,true);
 assert.equal(r.passes,true);
});
test('overload factors scale bending stress without changing ideal kinematics',()=>{
 const a=calculateSpurGearPair(base),b=calculateSpurGearPair({...base,serviceFactor:1.5,dynamicFactor:1.2,loadDistributionFactor:1.1});
 assert.ok(Math.abs(b.bending.stressPinion/a.bending.stressPinion-1.5*1.2*1.1)<1e-12);
 assert.equal(a.kinematics.outputRPM,b.kinematics.outputRPM);
});
test('missing material allowable stress leaves strength check not evaluable',()=>{
 const r=calculateSpurGearPair({...base,allowableBendingPinion:'',allowableBendingGear:''});
 assert.equal(r.bendingEvaluable,false);
 assert.equal(r.checks.bending,null);
 assert.equal(r.passes,false);
});
test('undercut risk is flagged for low tooth count',()=>{
 const r=calculateSpurGearPair({...base,pinonTeeth:12});
 assert.equal(r.geometry.undercutRisk1,true);
 assert.equal(r.checks.undercut,false);
});
test('rejects invalid module, width, tooth count and unsupported pressure angle',()=>{
 assert.throws(()=>calculateSpurGearPair({...base,module:0}),/Módulo/);
 assert.throws(()=>calculateSpurGearPair({...base,faceWidth:0.5}),/ancho de cara/);
 assert.throws(()=>calculateSpurGearPair({...base,pinonTeeth:20.5}),/entero/);
 assert.throws(()=>calculateSpurGearPair({...base,pressureAngleDeg:25}),/limitada/);
});

test('AGMA contact stress evaluates elastic coefficient, geometry and safety factors',()=>{
 const r=calculateSpurGearPair(base);
 assert.ok(Math.abs(r.contact.elasticCoefficient-190.27185068963752)<1e-10);
 assert.ok(Math.abs(r.contact.geometryFactor-0.12052267681622614)<1e-12);
 assert.ok(r.contact.stress>0);
 assert.equal(r.contact.evaluable,true);
 assert.equal(r.checks.contact,true);
});
test('contact stress scales with load factors and remains separate from Lewis bending',()=>{
 const a=calculateSpurGearPair(base);
 const b=calculateSpurGearPair({...base,serviceFactor:1.5,dynamicFactor:1.2,loadDistributionFactor:1.1});
 assert.ok(Math.abs(b.contact.stress/a.contact.stress-Math.sqrt(1.5*1.2*1.1))<1e-12);
 assert.ok(Math.abs(b.bending.stressPinion/a.bending.stressPinion-(1.5*1.2*1.1))<1e-12);
});
test('missing contact allowables preserves calculated stress but leaves surface safety not evaluable',()=>{
 const r=calculateSpurGearPair({...base,allowableContactPinion:'',allowableContactGear:''});
 assert.ok(r.contact.stress>0);
 assert.equal(r.contact.evaluable,false);
 assert.equal(r.contact.fsPinion,null);
 assert.equal(r.checks.contact,null);
 assert.equal(r.passes,false);
});
test('missing elastic properties leaves AGMA contact stress not evaluable',()=>{
 const r=calculateSpurGearPair({...base,elasticModulusPinion:'',elasticModulusGear:''});
 assert.equal(r.contact.stress,null);
 assert.equal(r.contact.evaluable,false);
 assert.equal(r.checks.contact,null);
});

test('surface safety requirement is independent from bending safety requirement',()=>{
 const r=calculateSpurGearPair({...base,requiredSafetyFactor:2,requiredContactSafetyFactor:1.2});
 assert.equal(r.bending.requiredFS,2);
 assert.equal(r.contact.requiredFS,1.2);
 assert.equal(r.checks.contact,true);
});
