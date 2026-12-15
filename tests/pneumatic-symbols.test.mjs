import test from "node:test";
import assert from "node:assert/strict";
import {pneumaticSchematicSvg,PNEUMATIC_PORTS,PNEUMATIC_ACTUATIONS} from "../assets/js/pneumatic-symbols.mjs";
test("5/2 pneumatic symbol describes five numbered ports and both valve positions",()=>{
 assert.deepEqual(PNEUMATIC_PORTS.map(p=>p.id),["1","2","4","3","5"]);
 assert.equal(PNEUMATIC_ACTUATIONS.length,2);
 for(const mode of PNEUMATIC_ACTUATIONS){
  const svg=pneumaticSchematicSvg(mode.id);
  assert.match(svg,/viewBox="0 0 760 298"/);
  assert.match(svg,/role="img"/);
  assert.match(svg,/id="pvSchematicTitle"/);
  assert.match(svg,/id="pvSchematicDesc"/);
  assert.match(svg,/Válvula direccional 5\/2/);
  assert.match(svg,/Dos cuadrados contiguos/);
  assert.equal((svg.match(/<rect x="245" y="120" width="80" height="75"/g)||[]).length,1);
  assert.equal((svg.match(/<rect x="325" y="120" width="80" height="75"/g)||[]).length,1);
  for(const port of ["1 (P)","2 (A)","4 (B)","3 (R)","5 (S)"])assert.ok(svg.includes(port),port);
  assert.ok(svg.includes("Cilindro de doble efecto"));
  assert.ok(!svg.includes("__RIGHT_OPERATOR__"));
  assert.ok(!svg.includes("Válvula 5/2 ideal"));
 }
});
test("Default valve is monostable spring return; bistable is distinct dual solenoid",()=>{
 const mono=pneumaticSchematicSvg();
 const bi=pneumaticSchematicSvg("bistable");
 assert.match(mono,/Resorte/);
 assert.match(mono,/Reposo/);
 assert.ok(!mono.includes(">Y2</text>"));
 assert.ok(bi.includes(">Y1</text>")&&bi.includes(">Y2</text>"));
 assert.ok(!bi.includes(">Resorte</text>"));
 assert.ok(!bi.includes(">Reposo</text>"));
 assert.throws(()=>pneumaticSchematicSvg("unknown"),/desconocido/);
});
