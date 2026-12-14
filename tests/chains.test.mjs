import test from "node:test";
import {lookupTsubakiChainPower,getTsubakiChainModel} from "../assets/js/chains-catalog.mjs";
import assert from "node:assert/strict";
import {
  chainPitchDiameter,
  chainLengthInPitches,
  centerDistanceFromLinks,
  calculateRollerChainDrive
} from "../assets/js/chains.mjs";

const base={
  powerKW:2.2,inputRPM:1450,pitchMm:12.7,smallTeeth:19,largeTeeth:57,
  centerDistanceMm:500,serviceFactor:1.3,strands:1
};

test("pitch diameters agree with independent trigonometric calculation",()=>{
 const result=chainPitchDiameter(12.7,19);
 const independent=12.7/Math.sin(Math.PI/19);
 assert.ok(Math.abs(result-independent)<1e-12);
 assert.ok(Math.abs(result-77.1592795263731)<1e-9);
});

test("chain length in pitches agrees with independent geometry",()=>{
 const L=chainLengthInPitches(500,12.7,19,57);
 const x=500/12.7;
 const independent=2*x+(19+57)/2+(57-19)**2/(4*Math.PI**2*x);
 assert.ok(Math.abs(L-independent)<1e-12);
 assert.ok(Math.abs(L-117.66921194160501)<1e-9);
});

test("even-link rounding and inverse center-distance calculation are consistent",()=>{
 const r=calculateRollerChainDrive(base);
 assert.equal(r.geometry.selectedLinks,118);
 assert.ok(Math.abs(r.geometry.actualCenterDistance-502.1254764940595)<1e-9);
 assert.ok(Math.abs(chainLengthInPitches(r.geometry.actualCenterDistance,12.7,19,57)-118)<1e-10);
});

test("power, torque, chain speed and transmitted tangential force close independently",()=>{
 const r=calculateRollerChainDrive(base);
 const speed=0.0127*19*1450/60;
 const torque=9550*2.2/1450;
 const force=2200/speed;
 assert.ok(Math.abs(r.kinematics.chainSpeed-speed)<1e-12);
 assert.ok(Math.abs(r.kinematics.torqueInput-torque)<1e-12);
 assert.ok(Math.abs(r.loads.tangentialForce-force)<1e-10);
 assert.ok(Math.abs(r.loads.tangentialForce*r.kinematics.chainSpeed-2200)<1e-8);
});

test("catalog capacity is not evaluated without both rating and traceable source",()=>{
 const r=calculateRollerChainDrive(base);
 assert.equal(r.capacity.capacityEvaluable,false);
 assert.equal(r.checks.capacity,null);
 assert.match(r.conclusion,/NO EVALUABLE/);
});

test("catalog capacity compares design power, not ultimate tensile strength",()=>{
 const r=calculateRollerChainDrive({...base,ratedPowerKW:3,ratingSource:"Tsubaki RS08B table, 19T, 1450 rpm, lubrication B, single strand"});
 assert.equal(r.capacity.capacityEvaluable,true);
 assert.ok(Math.abs(r.loads.designPowerKW-2.86)<1e-12);
 assert.equal(r.capacity.passes,true);
 const fail=calculateRollerChainDrive({...base,ratedPowerKW:2.5,ratingSource:"Manufacturer table reference"});
 assert.equal(fail.capacity.passes,false);
});

test("manual even chain length calculates center distance",()=>{
 const r=calculateRollerChainDrive({...base,centerDistanceMm:"",chainLinks:118});
 assert.ok(Math.abs(r.geometry.actualCenterDistance-502.1254764940595)<1e-9);
});

test("rejects odd link count instead of silently assuming an offset link",()=>{
 assert.throws(()=>calculateRollerChainDrive({...base,centerDistanceMm:"",chainLinks:117}),/número par/);
});

test("rejects invalid teeth, pitch, power and center distance",()=>{
 assert.throws(()=>calculateRollerChainDrive({...base,smallTeeth:4}),/entero mayor o igual a 5/);
 assert.throws(()=>calculateRollerChainDrive({...base,pitchMm:0}),/mayor que cero/);
 assert.throws(()=>calculateRollerChainDrive({...base,powerKW:-1}),/mayor que cero/);
 assert.throws(()=>calculateRollerChainDrive({...base,centerDistanceMm:0}),/mayor que cero/);
});

test("measured elongation is reported but not assigned a generic pass/fail criterion",()=>{
 const r=calculateRollerChainDrive({...base,measuredLengthMm:1278,measuredLinks:100});
 assert.ok(Math.abs(r.wear.elongationPercent-0.6299212598425)<1e-10);
 assert.equal(r.checks.wear,null);
});

// CI trigger: keep roller-chain engine regression suite active.

// Regression rerun after exposing the catalog-capacity field in results.

// Final regression trigger after preserving values across Guiado/Avanzado.

test("Tsubaki RS08B catalog returns the official 19-tooth, 1450 rpm, lubrication-B rating",()=>{
 const model=getTsubakiChainModel("RS08B","bs-din");
 assert.equal(model.pitchMm,12.7);
 const rating=lookupTsubakiChainPower({model:"RS08B",smallTeeth:19,inputRPM:1450,lubrication:"B",strands:1});
 assert.equal(rating.tableRPM,1400);
 assert.equal(rating.ratedPowerKW,9.43);
 assert.match(rating.source,/Tsubaki/);
});
test("Tsubaki multi-strand factors follow the published table and unsupported combinations stay unevaluable",()=>{
 const two=lookupTsubakiChainPower({model:"RS08B",smallTeeth:19,inputRPM:1450,lubrication:"B",strands:2});
 assert.ok(Math.abs(two.ratedPowerKW-16.031)<1e-12);
 assert.equal(lookupTsubakiChainPower({model:"RS08B",smallTeeth:20,inputRPM:1450,lubrication:"B",strands:1}),null);
 assert.equal(lookupTsubakiChainPower({model:"RS08B",smallTeeth:19,inputRPM:1450,lubrication:"AII",strands:1}),null);
 assert.equal(lookupTsubakiChainPower({model:"RS08B",smallTeeth:19,inputRPM:500,lubrication:"B",strands:1}),null);
 assert.equal(lookupTsubakiChainPower({model:"RS10B",smallTeeth:19,inputRPM:1450,lubrication:"B",strands:1}),null);
});

test("catalog lookup feeds the engine and verifies capacity with its traceable source",()=>{
 const rating=lookupTsubakiChainPower({model:"RS08B",smallTeeth:19,inputRPM:1450,lubrication:"B",strands:1});
 const r=calculateRollerChainDrive({...base,ratedPowerKW:rating.ratedPowerKW,ratingSource:rating.source});
 assert.equal(r.capacity.capacityEvaluable,true);
 assert.equal(r.capacity.ratedPowerKW,9.43);
 assert.equal(r.capacity.passes,true);
});

test("catalog exposes the verified Tsubaki ANSI RS25 pitch and keeps its rating unevaluable",()=>{
 const model=getTsubakiChainModel("RS25","ansi");
 assert.equal(model.pitchMm,6.35);
 assert.equal(lookupTsubakiChainPower({model:"RS25",smallTeeth:19,inputRPM:1450,lubrication:"B",strands:1}),null);
});

test("chain wear passes only with measured elongation, manufacturer limit and source",()=>{
 const baseInput={powerKW:2.2,inputRPM:1450,pitchMm:12.7,smallTeeth:19,largeTeeth:57,centerDistanceMm:500,serviceFactor:1.3};
 const length=100*12.7*1.01;
 const missingSource=calculateRollerChainDrive({...baseInput,measuredLengthMm:length,measuredLinks:100,maxElongationPercent:1.5,wearSource:""});
 assert.equal(missingSource.wear.evaluable,false);assert.equal(missingSource.checks.wear,null);
 const good=calculateRollerChainDrive({...baseInput,measuredLengthMm:length,measuredLinks:100,maxElongationPercent:1.5,wearSource:"Tsubaki specified application reference"});
 assert.ok(Math.abs(good.wear.elongationPercent-1)<1e-10);
 assert.equal(good.wear.passes,true);
 const worn=calculateRollerChainDrive({...baseInput,measuredLengthMm:length,measuredLinks:100,maxElongationPercent:.5,wearSource:"Tsubaki application limit"});
 assert.equal(worn.wear.passes,false);
 assert.match(worn.conclusion,/NO CUMPLE · DESGASTE/);
});
test("chain wear is not automatically certified from rated power",()=>{
 const baseInput={powerKW:2.2,inputRPM:1450,pitchMm:12.7,smallTeeth:19,largeTeeth:57,centerDistanceMm:500,serviceFactor:1.3,ratedPowerKW:5,ratingSource:"Documented source"};
 const r=calculateRollerChainDrive({...baseInput,measuredLengthMm:1280,measuredLinks:100});
 assert.equal(r.capacity.passes,true);
 assert.equal(r.checks.wear,null);
});
