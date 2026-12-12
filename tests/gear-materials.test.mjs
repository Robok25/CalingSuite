import test from 'node:test';
import assert from 'node:assert/strict';
import {GEAR_MATERIALS} from '../assets/js/gear-materials.js';

test('gear material catalog contains independently selectable steel conditions',()=>{
  for(const id of ['generic','1020-normalized','1045-normalized','1045-qt','4140-qt']){
    const m=GEAR_MATERIALS[id];
    assert.ok(m, id+' must exist');
    assert.ok(m.elasticModulusMPa>0);
    assert.ok(m.poisson>0&&m.poisson<0.5);
    assert.ok(m.label);
    assert.ok(m.note);
    assert.equal('allowableContactMPa' in m,false);
    assert.equal('allowableBendingMPa' in m,false);
  }
});
test('catalog differentiates material conditions instead of using grade name alone',()=>{
  assert.notEqual(GEAR_MATERIALS['1045-normalized'].hardness,GEAR_MATERIALS['1045-qt'].hardness);
  assert.equal(GEAR_MATERIALS['4140-qt'].yieldMPa,'≥758');
});
