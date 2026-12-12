import test from 'node:test';
import assert from 'node:assert/strict';
import {deriveGuidedGearPair} from '../assets/js/gear-guided.mjs';
test('proposes exact integer tooth pair for a 3:1 ratio',()=>{
 const r=deriveGuidedGearPair({targetRatio:3,pinionTeeth:20});
 assert.equal(r.gearTeeth,60);assert.equal(r.actualRatio,3);assert.equal(r.deviationPercent,0);
});
test('rounds the driven gear to an integer and reports ratio deviation',()=>{
 const r=deriveGuidedGearPair({targetRatio:2.53,pinionTeeth:20});
 assert.equal(r.gearTeeth,51);assert.equal(r.actualRatio,2.55);assert.ok(r.deviationPercent>0);
});
test('rejects invalid ratio and pinion tooth count',()=>{
 assert.throws(()=>deriveGuidedGearPair({targetRatio:0,pinionTeeth:20}));
 assert.throws(()=>deriveGuidedGearPair({targetRatio:3,pinionTeeth:10}));
});
