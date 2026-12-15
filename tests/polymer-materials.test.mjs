import test from "node:test";
import assert from "node:assert/strict";
import {polymerCatalog,polymerSupplemental,polymerEligibleForSimplifiedComparison} from "../assets/js/polymer-catalog.mjs";
import {materialCatalog,materialFamilies,validateMaterial,compareMaterials,exportMaterialRecord} from "../assets/js/materials.mjs";
import {linkableOptions,linkedMaterial,setSharedMaterial,sharedSelectionFor,materialCompatibility,isTransferableMaterial} from "../assets/js/material-link.mjs";
test("polymer family is shown with nylon Nylamid-type, acetal, PET and PEEK catalog references",()=>{
 assert.ok(materialFamilies.includes("Polímeros de ingeniería"));
 const ids=["pa6","pa6cast","pa6mos2","pomc","pet","peek","pc","abs"];
 assert.deepEqual(polymerCatalog.map(m=>m.id),ids);
 for(const m of polymerCatalog){assert.equal(materialCatalog.find(x=>x.id===m.id),m);assert.equal(validateMaterial(m).E,m.E);assert.equal(polymerEligibleForSimplifiedComparison(m),true);assert.ok(m.sourceUrl.startsWith("https://"));assert.match(m.kind,/estimad|estimaci|orientativ|comparable|referencia|ficha|ensayo/i);const rec=exportMaterialRecord(m);assert.equal(rec.EMPa,m.E);}
 assert.ok(polymerCatalog.some(m=>/nylamid/i.test(m.name)));
});
test("polymer comparison is dimensional, not proof of strength nor transfer approval",()=>{
 const a=polymerCatalog[0],b=materialCatalog.find(m=>m.id==="a36");
 const result=compareMaterials(a,b,1000,30,1000);
 assert.equal(result.A.massKg,1.14);
 assert.equal(result.B.massKg,7.85);
 assert.equal(isTransferableMaterial(a),false);
 for(const module of ["01","08","11","12"]){assert.equal(materialCompatibility(module,a).allowed,false);assert.deepEqual(materialCompatibility(module,a).properties,[]);}
 assert.ok(!linkableOptions().some(x=>x.value==="lib:pa6"));
 assert.equal(linkedMaterial("lib:pa6"),null);
 setSharedMaterial(a);
 assert.equal(sharedSelectionFor(),null);
 assert.equal(sharedSelectionFor(true),null);
 assert.equal(linkedMaterial("lib:pa6cast"),null);
});
test("UHMW and PTFE show explicit missing technical data without fake tensile modulus or ultimate",()=>{
 assert.deepEqual(polymerSupplemental.map(x=>x.id),["uhmw","pp","hdpe","ptfe"]);
 const u=polymerSupplemental[0],p=polymerSupplemental[3];
 assert.equal(u.Fu,null);assert.equal(u.nu,null);
 assert.equal(p.E,null);assert.equal(p.Fy,null);
 assert.equal(polymerEligibleForSimplifiedComparison(u),false);
 assert.equal(polymerEligibleForSimplifiedComparison(p),false);
 assert.ok(!materialCatalog.some(m=>m.id==="uhmw"||m.id==="ptfe"));
});
