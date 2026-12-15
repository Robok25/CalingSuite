import test from "node:test";
import assert from "node:assert/strict";
import {setSharedMaterial,getSharedMaterial,linkedMaterial,linkedPrefix,linkableOptions,isStructuralCatalogMaterial,sharedSelectionFor,materialCompatibility,materialModuleCoverage} from "../assets/js/material-link.mjs";
import {materialCatalog} from "../assets/js/materials.mjs";
const get=id=>materialCatalog.find(m=>m.id===id);
test("library transfer retains SI units and provenance, creates safe copies",()=>{
 setSharedMaterial(get("6061t6"));
 const a=getSharedMaterial();
 assert.equal(a.E,68900);assert.equal(a.Fy,276);assert.equal(a.rho,2700);
 a.E=1;assert.equal(getSharedMaterial().E,68900);
 assert.equal(linkedMaterial("lib:6061t6").E,68900);
 assert.equal(sharedSelectionFor(),"lib:6061t6");
 assert.equal(sharedSelectionFor(true),null);
});
test("only qualified structural steel IDs are offered for AISC E3",()=>{
 for(const id of ["a36","a572","a992"])assert.ok(isStructuralCatalogMaterial(get(id)));
 for(const id of ["304","316","6061t6"])assert.equal(isStructuralCatalogMaterial(get(id)),false);
 const values=linkableOptions(true).map(x=>x.value);
 assert.deepEqual(values,["lib:a36","lib:a572","lib:a992"]);
 setSharedMaterial(get("a992"));assert.equal(sharedSelectionFor(true),"lib:a992");
});
test("custom material requires traceable technical source before transfer",()=>{
 assert.throws(()=>setSharedMaterial({...get("a36"),id:"custom",name:"Mi material",sourceName:""}),/requiere una fuente/);
 assert.equal(getSharedMaterial().id,"a992","rejected input must never overwrite previous valid selection");
 setSharedMaterial({...get("a36"),id:"custom",name:"Mi material",sourceName:"Fabricante/ficha/edición/página"});
 assert.equal(linkedMaterial("lib:custom").name,"Mi material");
 assert.equal(sharedSelectionFor(true),null);
 assert.ok(linkableOptions(false).some(x=>x.value==="lib:custom"));
});
test("unlinked options are not interpreted as centralized material",()=>{
 assert.equal(linkedMaterial("a36"),null);
 assert.equal(linkedMaterial("custom"),null);
 assert.equal(linkedMaterial(linkedPrefix+"unknown"),null);
});

test("material coverage registers all thirteen modules exactly once",()=>{
 assert.deepEqual(materialModuleCoverage.map(m=>m.id),Array.from({length:13},(_,i)=>String(i+1).padStart(2,"0")));
 assert.deepEqual(materialCompatibility("01",get("a36")).properties,["E","Fy"]);
 assert.deepEqual(materialCompatibility("12",get("6061t6")).properties,["E","Fy","nu"]);
 assert.equal(materialCompatibility("11",get("a992")).allowed,true);
 assert.equal(materialCompatibility("11",get("304")).allowed,false);
 assert.equal(materialCompatibility("11",get("6061t6")).allowed,false);
 assert.equal(materialCompatibility("11",{...get("a36"),id:"custom"}).allowed,false);
 assert.equal(materialCompatibility("10",get("a36")).allowed,false);
 assert.equal(materialCompatibility("99",get("a36")).allowed,false);
 for(const id of ["02","03","04","05","06","07","09"]){
  const result=materialCompatibility(id,get("a36"));
  assert.equal(result.allowed,false,`module ${id} must never silently inherit generic yield strength`);
  assert.deepEqual(result.properties,[]);
  assert.ok(result.reason.length>10);
 }
});
