import test from 'node:test';
import assert from 'node:assert/strict';
import {GEAR_MATERIALS} from '../assets/js/gear-materials.js';

test('gear material catalog contains independently selectable steel conditions',()=>{
  for(const id of ['generic','1020-normalized','1045-normalized','1045-qt','4140-qt','8620-carburized','9310-carburized','4140-nitrided']){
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

test('case-hardened and nitrided steels are classified by process without invented AGMA allowables',()=>{
  assert.equal(GEAR_MATERIALS['8620-carburized'].process,'Cementación + temple + revenido');
  assert.equal(GEAR_MATERIALS['9310-carburized'].process,'Cementación + temple + revenido');
  assert.equal(GEAR_MATERIALS['4140-nitrided'].process,'Temple y revenido previo + nitruración');
  for(const id of ['8620-carburized','9310-carburized','4140-nitrided']){
    assert.equal('allowableContactMPa' in GEAR_MATERIALS[id],false);
    assert.match(GEAR_MATERIALS[id].note,/certificado|dureza|profundidad/i);
  }
});
