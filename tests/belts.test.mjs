import test from "node:test";
import assert from "node:assert/strict";
import {openBeltLength,centerDistanceFromBeltLength,calculateVBeltDrive,calculateGatesHiPowerIIRating} from "../assets/js/belts.mjs";
import {getVBeltProfile,getVBeltProfiles,getVBeltSeries,getVBeltMinimumSheave,getVerifiedVBeltProducts} from "../assets/js/belts-catalog.mjs";
const base={powerKW:2.2,inputRPM:1450,smallDatumMm:100,largeDatumMm:200,centerDistanceMm:500,serviceFactor:1.3,beltCount:2};
test("open belt length matches independent geometry",()=>{
 const L=openBeltLength(500,100,200);
 const expected=2*500+Math.PI/2*(100+200)+(200-100)**2/(4*500);
 assert.ok(Math.abs(L-expected)<1e-12);
 assert.ok(Math.abs(L-1476.23889803847)<1e-8);
});
test("inverse belt length returns the original center distance",()=>{
 const L=openBeltLength(500,100,200);
 assert.ok(Math.abs(centerDistanceFromBeltLength(L,100,200)-500)<1e-10);
});
test("ratio, speed, torque, belt speed and force close independently",()=>{
 const r=calculateVBeltDrive(base);
 assert.equal(r.geometry.ratio,2);
 assert.equal(r.kinematics.outputRPM,725);
 assert.ok(Math.abs(r.kinematics.beltSpeed-Math.PI*.1*1450/60)<1e-12);
 assert.ok(Math.abs(r.kinematics.torqueInput-9550*2.2/1450)<1e-12);
 assert.ok(Math.abs(r.loads.tangentialForce*r.kinematics.beltSpeed-2200)<1e-9);
});
test("capacity remains not evaluable without corrected rating and source",()=>{
 const r=calculateVBeltDrive(base);
 assert.equal(r.capacity.capacityEvaluable,false);
 assert.equal(r.checks.capacity,null);
 assert.match(r.conclusion,/NO EVALUABLE/);
});
test("service factor is explicit and changes design power without changing transmitted torque",()=>{
 const r=calculateVBeltDrive({...base,serviceFactor:3.0});
 assert.equal(r.loads.powerKW,2.2);
 assert.equal(r.loads.serviceFactor,3.0);
 assert.ok(Math.abs(r.loads.designPowerKW-6.6)<1e-12);
 assert.ok(Math.abs(r.kinematics.torqueInput-9550*2.2/1450)<1e-12);
});
test("capacity compares corrected per-belt rating times belt count with design power",()=>{
 const r=calculateVBeltDrive({...base,ratedPowerPerBeltKW:2,ratingSource:"Gates table, profile B, corrected for selected drive"});
 assert.ok(Math.abs(r.loads.designPowerKW-2.86)<1e-12);
 assert.equal(r.capacity.totalRatedPowerKW,4);
 assert.equal(r.capacity.passes,true);
 const fail=calculateVBeltDrive({...base,ratedPowerPerBeltKW:1,ratingSource:"Manufacturer table"});
 assert.equal(fail.capacity.passes,false);
});
test("selected belt length overrides center input and recalculates center distance",()=>{
 const L=openBeltLength(500,100,200);
 const r=calculateVBeltDrive({...base,centerDistanceMm:"",beltLengthMm:L});
 assert.ok(Math.abs(r.geometry.centerDistanceMm-500)<1e-10);
});
test("rejects invalid diameters, center distance and noninteger belt count",()=>{
 assert.throws(()=>calculateVBeltDrive({...base,smallDatumMm:0}),/mayor que cero/);
 assert.throws(()=>calculateVBeltDrive({...base,centerDistanceMm:20}),/no permite/);
 assert.throws(()=>calculateVBeltDrive({...base,beltCount:1.5}),/entero/);
 assert.throws(()=>calculateVBeltDrive({...base,largeDatumMm:50}),/igual o mayor/);
});
test("profile catalog distinguishes classical and narrow sections",()=>{
 assert.equal(getVBeltProfile("SPB","gates","super-hc").family,"narrow");
 assert.equal(getVBeltProfile("A","gates","hi-power-ii").family,"classical");
 assert.deepEqual(getVBeltProfiles("gates","classical","hi-power-ii").map(x=>x.id),["A","B","C","D","E"]);
 assert.equal(getVBeltProfile("Z","gates","hi-power-ii"),null);
 assert.equal(getVBeltProfile("Y","gates"),null);
 assert.equal(getVBeltProfile("Y/6","optibelt","vb-sc").family,"classical");
 assert.deepEqual(getVBeltSeries("gates").series.map(x=>x.id),["hi-power-ii","super-hc","truflex"]);
 assert.ok(getVBeltProfiles("optibelt","narrow","sk-sc").some(x=>x.id==="SPB"));
});

test("documented minimum sheave diameters are applied only to matching product families",()=>{
 assert.equal(getVBeltMinimumSheave("gates","hi-power-ii","A").diameterMm,76.2);
 assert.equal(getVBeltMinimumSheave("gates","hi-power-ii","E").diameterMm,533.4);
 assert.equal(getVBeltMinimumSheave("optibelt","vb-sc","Z/10").diameterMm,50);
 assert.equal(getVBeltMinimumSheave("gates","truflex","3L"),null);
});
test("undersized small sheave is flagged as not compliant",()=>{
 const r=calculateVBeltDrive({...base,smallDatumMm:60,largeDatumMm:120,minimumSheaveMm:76.2});
 assert.equal(r.sheave.passes,false);
 assert.equal(r.checks.minimumSheave,false);
 assert.ok(r.warnings.some(x=>x.includes("NO CUMPLE")));
});
test("verified Gates A51 and A52 retain distinct length systems",()=>{
 const p=getVerifiedVBeltProducts("gates","hi-power-ii","A");
 const a51=p.find(x=>x.part==="A51"),a52=p.find(x=>x.part==="A52");
 assert.ok(p.length>=50);
 assert.equal(a51.effectiveLengthMm,1344);
 assert.ok(Math.abs(a51.datumLengthMm-1328.42)<1e-9);
 assert.ok(Math.abs(a52.datumLengthMm-1353.82)<1e-9);
 const cA51=centerDistanceFromBeltLength(a51.datumLengthMm,100,200);
 assert.ok(Math.abs(cA51-425.7)<0.1);
 assert.equal(a51.insideLengthMm,1295);
 assert.equal(getVerifiedVBeltProducts("gates","hi-power-ii","B").length,0);
});

test("Gates Hi-Power II A51 rating follows D34 and is cross-checked against Table 18",()=>{
 const C=centerDistanceFromBeltLength(1328.42,100,200);
 const r=calculateGatesHiPowerIIRating({profile:"A",smallDatumMm:100,largeDatumMm:200,centerDistanceMm:C,inputRPM:1450,datumLengthMm:1328.42,lengthCorrectionFactor:.92});
 assert.equal(r.evaluable,true);
 assert.ok(Math.abs(r.pitchDiameterIn-(100/25.4+.25))<1e-12);
 assert.equal(r.kSR,.224);
 assert.equal(r.kPhi,.96);
 assert.equal(r.kLength,.92);
 assert.ok(Math.abs(r.ratedKWPerBelt-2.3994558808)<1e-8);
});
test("catalog rating is available only for verified A51/A52 and flags nominal length mismatch",()=>{
 const common={powerKW:2.2,inputRPM:1450,smallDatumMm:100,largeDatumMm:200,serviceFactor:1.3,beltCount:2,minimumSheaveMm:76.2,catalogProfile:"A",catalogDatumLengthMm:1328.42,catalogLengthCorrectionFactor:.92,catalogLengthToleranceMm:8.89};
 const mismatch=calculateVBeltDrive({...common,centerDistanceMm:500,catalogPart:"A51"});
 assert.equal(mismatch.capacity.capacityEvaluable,false);
 assert.equal(mismatch.capacity.catalogLengthCompatible,false);
 assert.equal(mismatch.capacity.passes,null);
 assert.ok(Math.abs(mismatch.capacity.ratedPowerPerBeltKW-2.4244502129)<1e-8);
 const matchingCenter=centerDistanceFromBeltLength(1328.42,100,200);
 const matching=calculateVBeltDrive({...common,centerDistanceMm:matchingCenter,catalogPart:"A51"});
 assert.equal(matching.capacity.catalogLengthCompatible,true);
 assert.equal(matching.capacity.passes,true);
 assert.ok(Math.abs(matching.capacity.totalRatedPowerKW-4.7989117616)<1e-8);
 const unsupported=calculateVBeltDrive({...common,centerDistanceMm:500,catalogPart:"A52",catalogProfile:"B"});
 assert.equal(unsupported.capacity.capacityEvaluable,false);
});

test("Gates D34 reproduces the independent 2001 Table 18 A-section rating within printed rounding",()=>{
 const r=calculateGatesHiPowerIIRating({profile:"A",smallDatumMm:101.6,largeDatumMm:203.2,centerDistanceMm:500,inputRPM:1425,datumLengthMm:1328.42,lengthCorrectionFactor:.92});
 assert.equal(r.evaluable,true);
 assert.ok(Math.abs(r.basicHP-3.37)<.005);
 assert.ok(Math.abs(r.ratioAdditionHP-.32)<.002);
});

test("Gates A catalog exposes documented lengths and factors, with bounded fit checks",()=>{
 const products=getVerifiedVBeltProducts("gates","hi-power-ii","A");
 const a43=products.find(x=>x.part==="A43"),a51=products.find(x=>x.part==="A51"),a180=products.find(x=>x.part==="A180");
 assert.ok(products.length>=50);
 assert.ok(Math.abs(a43.datumLengthMm-44.3*25.4)<1e-9);
 assert.equal(a43.lengthCorrectionFactor,.88);
 assert.equal(a51.productNumber,"90022051");
 assert.equal(a51.catalogLengthToleranceMm,8.89);
 assert.equal(a180.lengthCorrectionFactor,1.19);
 assert.equal(a180.catalogLengthToleranceMm,null);
 const C=centerDistanceFromBeltLength(a43.datumLengthMm,100,200);
 const base={powerKW:2.2,inputRPM:1450,smallDatumMm:100,largeDatumMm:200,centerDistanceMm:C,serviceFactor:1.3,beltCount:2,catalogPart:"A43",catalogProfile:"A",catalogDatumLengthMm:a43.datumLengthMm,catalogLengthCorrectionFactor:a43.lengthCorrectionFactor,catalogLengthToleranceMm:a43.catalogLengthToleranceMm};
 const supported=calculateVBeltDrive(base);
 assert.equal(supported.capacity.catalogLengthCompatible,true);
 assert.equal(supported.capacity.capacityEvaluable,true);
 const long=products.find(x=>x.part==="A85");
 const longCenter=centerDistanceFromBeltLength(long.datumLengthMm,100,200);
 const notBounded=calculateVBeltDrive({...base,catalogPart:"A85",catalogDatumLengthMm:long.datumLengthMm,catalogLengthCorrectionFactor:long.lengthCorrectionFactor,catalogLengthToleranceMm:"",centerDistanceMm:longCenter});
 assert.equal(notBounded.capacity.catalogLengthCompatible,null);
 assert.equal(notBounded.capacity.capacityEvaluable,false);
});

test("speed-increasing belt transmission uses large motor sheave and smaller output sheave",()=>{
 const r=calculateVBeltDrive({...base,driverSheave:"large"});
 assert.equal(r.geometry.driverSheave,"large");
 assert.equal(r.kinematics.outputRPM,2900);
 assert.equal(r.kinematics.smallSheaveRPM,2900);
 assert.ok(Math.abs(r.kinematics.beltSpeed-Math.PI*0.2*1450/60)<1e-10);
 assert.ok(Math.abs(r.kinematics.torqueInput-9550*2.2/1450)<1e-10);
 assert.ok(Math.abs(r.kinematics.torqueOutput-9550*2.2/2900)<1e-10);
 assert.ok(Math.abs(r.loads.tangentialForce*r.kinematics.beltSpeed-2200)<1e-8);
});
test("reversing motor pulley with equivalent small-sheave speed preserves belt geometry and speed",()=>{
 const reducing=calculateVBeltDrive({...base,inputRPM:2900,driverSheave:"small"});
 const increasing=calculateVBeltDrive({...base,inputRPM:1450,driverSheave:"large"});
 assert.equal(reducing.kinematics.smallSheaveRPM,increasing.kinematics.smallSheaveRPM);
 assert.ok(Math.abs(reducing.kinematics.beltSpeed-increasing.kinematics.beltSpeed)<1e-12);
 assert.ok(Math.abs(reducing.geometry.beltLengthMm-increasing.geometry.beltLengthMm)<1e-12);
 assert.ok(Math.abs(reducing.geometry.wrapSmallDeg-increasing.geometry.wrapSmallDeg)<1e-12);
});
test("unsupported motor pulley selector is rejected",()=>{
 assert.throws(()=>calculateVBeltDrive({...base,driverSheave:"center"}),/polea es motriz/);
});
