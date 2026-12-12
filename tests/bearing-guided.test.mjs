import test from 'node:test';
import assert from 'node:assert/strict';
import {isGuidedBearingLifeEvaluable} from '../assets/js/bearing-guided.mjs';

test('carga radial pura no requiere factores axiales automáticos',()=>{
  assert.equal(isGuidedBearingLifeEvaluable({radialLoad:2500,axialLoad:0,mode:'guided',factorMode:'manual'}),true);
});
test('SKF rígido de bolas con factores automáticos documentados permite vida guiada',()=>{
  assert.equal(isGuidedBearingLifeEvaluable({radialLoad:2500,axialLoad:500,mode:'guided',factorMode:'auto',manufacturer:'SKF',family:'ball',f0:14}),true);
});
test('FAG/NTN con carga axial no se evalúan automáticamente en Guiado',()=>{
  for(const manufacturer of ['FAG','NTN']) assert.equal(isGuidedBearingLifeEvaluable({radialLoad:2500,axialLoad:500,mode:'guided',factorMode:'manual',manufacturer,family:'ball',f0:14}),false);
});
test('SKF sin factor f0 o sin tabla automática no se evalúa en Guiado',()=>{
  assert.equal(isGuidedBearingLifeEvaluable({axialLoad:500,mode:'guided',factorMode:'auto',manufacturer:'SKF',family:'ball',f0:0}),false);
});
test('Avanzado permite captura manual de factores del fabricante',()=>{
  assert.equal(isGuidedBearingLifeEvaluable({axialLoad:500,mode:'advanced',factorMode:'manual',manufacturer:'NTN',factorSource:'Catálogo NTN, tabla 3, pág. 45'}),true);
});

test('Avanzado no evalúa factores manuales sin fuente',()=>{
  assert.equal(isGuidedBearingLifeEvaluable({axialLoad:500,mode:'advanced',factorMode:'manual',manufacturer:'NTN',factorSource:''}),false);
});
