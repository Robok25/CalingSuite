import test from "node:test";
import assert from "node:assert/strict";
import { recommendWeld } from "../assets/js/weld-symbols.mjs";

test("tee joint suggests fillet symbol on both sides by default",()=>{
 const r=recommendWeld({joint:"tee"});
 assert.equal(r.joint,"En T");
 assert.equal(r.symbol,"fillet");
 assert.equal(r.side,"both");
 assert.match(r.type,/Filete/);
});
test("single-side lap joint places symbol on arrow side",()=>{
 const r=recommendWeld({joint:"lap",access:"one"});
 assert.equal(r.symbol,"fillet");
 assert.equal(r.side,"arrow");
});
test("butt joint does not assume full penetration",()=>{
 const r=recommendWeld({joint:"butt",thicknessMm:10,penetration:"unknown",access:"both"});
 assert.equal(r.symbol,"double-v");
 assert.match(r.status,/REVISAR/);
 assert.ok(r.notes.some(n=>n.includes("no se infiere")));
});
test("butt joint reflects explicitly selected penetration",()=>{
 const full=recommendWeld({joint:"butt",penetration:"full"});
 const partial=recommendWeld({joint:"butt",penetration:"partial"});
 assert.match(full.type,/completa especificada/);
 assert.match(partial.type,/parcial especificada/);
});
test("cyclic load, aluminum, and sealed corner carry special review notes",()=>{
 const r=recommendWeld({joint:"corner",loading:"cyclic",material:"aluminum",sealed:true});
 assert.ok(r.notes.some(n=>n.includes("fatiga")));
 assert.ok(r.notes.some(n=>n.includes("aleación")));
 assert.ok(r.notes.some(n=>n.includes("hermeticidad")));
});
test("edge joint is flagged and unsuitable as automatic load-bearing recommendation",()=>{
 const r=recommendWeld({joint:"edge"});
 assert.match(r.status,/REVISAR/);
 assert.ok(r.notes.some(n=>n.includes("rediseñar")));
});
test("invalid thickness is rejected",()=>{
 assert.throws(()=>recommendWeld({thicknessMm:0}),/espesor/);
 assert.throws(()=>recommendWeld({thicknessMm:501}),/espesor/);
});

test("piece type, base material and service labels are returned for live symbol details",()=>{
 const r=recommendWeld({joint:"tee",partType:"plate-hollow",material:"stainless",loading:"cyclic",thicknessMm:2.5});
 assert.equal(r.partLabel,"Placa con tubo o perfil hueco");
 assert.equal(r.materialLabel,"Acero inoxidable");
 assert.equal(r.loadingLabel,"Repetitiva / vibración");
 assert.ok(r.notes.some(n=>n.includes("espesor de pared")));
 assert.ok(r.notes.some(n=>n.includes("resistencia a la corrosión")));
});
test("symbol callouts include size, length, pitch, contour and process",()=>{
 const r=recommendWeld({sizeMm:6,lengthMm:80,pitchMm:160,contour:"flat",process:"gmaw"});
 assert.equal(r.sizeMm,6);
 assert.equal(r.lengthMm,80);
 assert.equal(r.pitchMm,160);
 assert.equal(r.contourLabel,"Plano");
 assert.equal(r.processLabel,"GMAW · MIG/MAG");
});
test("symbol dimensions reject incomplete or impossible pitch",()=>{
 assert.throws(()=>recommendWeld({pitchMm:100}),/Indica la longitud/);
 assert.throws(()=>recommendWeld({lengthMm:80,pitchMm:60}),/no puede ser menor/);
 assert.throws(()=>recommendWeld({sizeMm:-1}),/mayor que cero/);
});
