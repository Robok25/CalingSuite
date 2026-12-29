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
