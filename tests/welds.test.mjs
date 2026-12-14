import test from "node:test";
import assert from "node:assert/strict";
import {analyzeFilletWeld,electrodes} from "../assets/js/welds.mjs";
const base={legMm:5,lengthPerWeldMm:100,weldCount:2,forceParallelKN:10,forceTransverseKN:0,fexxMPa:482.6,omega:2};
test("E70XX two 5mm fillets: effective throat, ASD capacity and PASS",()=>{
 const r=analyzeFilletWeld(base);
 assert.ok(Math.abs(r.geometry.throatMm-5/Math.sqrt(2))<1e-9);
 assert.ok(Math.abs(r.geometry.effectiveAreaMm2-707.1067811865)<1e-7);
 assert.ok(Math.abs(r.performance.stressMPa-14.1421356237)<1e-7);
 assert.ok(Math.abs(r.performance.allowableStressMPa-144.78)<1e-8);
 assert.ok(Math.abs(r.performance.capacityKN-102.3747)<.005);
 assert.equal(r.checks.metalPass,true);
});
test("Excess direct force yields NO CUMPLE",()=>{
 const r=analyzeFilletWeld({...base,forceParallelKN:150});
 assert.equal(r.checks.metalPass,false);
 assert.ok(r.performance.utilization>1);
});
test("Combined direct force uses vector resultant and signs correctly",()=>{
 const r=analyzeFilletWeld({...base,forceParallelKN:3,forceTransverseKN:-4});
 assert.equal(r.performance.resultantKN,5);
});
test("Short welds below four times leg size are invalid",()=>{
 assert.throws(()=>analyzeFilletWeld({...base,lengthPerWeldMm:19}),/longitud mínima/);
});
test("Long weld length reduction is conservative and limited",()=>{
 const a=analyzeFilletWeld({...base,lengthPerWeldMm:750});
 assert.ok(Math.abs(a.geometry.beta-.9)<1e-12);
 const b=analyzeFilletWeld({...base,lengthPerWeldMm:1750});
 assert.ok(Math.abs(b.geometry.beta-.6)<1e-12);
});
test("Invalid and missing load or geometry are rejected",()=>{
 assert.throws(()=>analyzeFilletWeld({...base,forceParallelKN:0}),/fuerza no nula/);
 assert.throws(()=>analyzeFilletWeld({...base,forceParallelKN:""}),/fuerza paralela/);
 assert.throws(()=>analyzeFilletWeld({...base,legMm:-2}),/filete/);
 assert.throws(()=>analyzeFilletWeld({...base,weldCount:1.5}),/número entero/);
 assert.throws(()=>analyzeFilletWeld({...base,fexxMPa:NaN}),/FEXX/);
});
test("Cataloged consumables are ordered and have physical strengths",()=>{
 assert.deepEqual(electrodes.map(e=>e.id),["e60","e70","e80"]);
 assert.ok(electrodes.every(e=>e.fexxMPa>400&&e.fexxMPa<600));
});
test("A partial metal pass does not imply complete weld connection certification",()=>{
 const r=analyzeFilletWeld(base);
 assert.ok(r.warnings.some(w=>w.includes("metal base")));
});
