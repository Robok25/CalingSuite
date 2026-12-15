import test from "node:test";
import assert from "node:assert/strict";
import {boltPropertyClasses,boltClass,specializedEntry} from "../assets/js/specialized-materials.mjs";
import {springMaterialCatalog} from "../assets/js/springs.mjs";
import {GEAR_MATERIALS} from "../assets/js/gear-materials.js";
test("ISO fastener classes share required data between screw and joint stages",()=>{
 assert.deepEqual(Object.keys(boltPropertyClasses),["4.6","5.8","8.8","10.9","12.9"]);
 assert.deepEqual(boltClass("8.8"),{rm:800,ry:640,proof:580,id:"8.8",standard:"ISO 898-1"});
 for(const [id,g] of Object.entries(boltPropertyClasses)){assert.ok(g.rm>=g.ry&&g.ry>=g.proof,id);assert.equal(specializedEntry("bolt",id).proof,g.proof);}
 assert.throws(()=>boltClass("unknown"),/no incluida/);
});
test("spring catalog lookup retains correlation ranges and does not invent fatigue allowables",()=>{
 assert.ok(springMaterialCatalog.length>=5);
 for(const m of springMaterialCatalog){const x=specializedEntry("spring",m.id,{springs:springMaterialCatalog});assert.equal(x.A,m.A);assert.equal(x.m,m.m);assert.ok(x.minWireMm<x.maxWireMm);assert.ok(!("Sse" in x));}
 assert.throws(()=>specializedEntry("spring","invalid",{springs:springMaterialCatalog}),/no catalogado/);
});
test("gear catalog lookup must preserve catalog caveats and not fabricate contact fatigue limits",()=>{
 const ids=Object.keys(GEAR_MATERIALS);assert.ok(ids.length>=7);
 for(const id of ids){const m=specializedEntry("gear",id,{gears:GEAR_MATERIALS});assert.equal(m.elasticModulusMPa,GEAR_MATERIALS[id].elasticModulusMPa);assert.equal(m.poisson,GEAR_MATERIALS[id].poisson);assert.equal(m.contactAllowMPa,undefined);assert.equal(m.bendingAllowMPa,undefined);}
 assert.throws(()=>specializedEntry("gear","invalid",{gears:GEAR_MATERIALS}),/no catalogado/);
});
