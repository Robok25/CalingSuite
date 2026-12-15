import test from "node:test";
import assert from "node:assert/strict";
import {commercialComponentCatalog,componentCategories,findCommercialComponents} from "../assets/js/component-catalogs.mjs";
test("commercial catalog indexes the five existing engineering component families with sources",()=>{
 assert.deepEqual(componentCategories.map(x=>x.id),["bearings","chains","belts","profiles","welds"]);
 assert.ok(commercialComponentCatalog.length>=60);
 for(const x of commercialComponentCatalog){assert.ok(x.id&&x.label&&x.description&&x.moduleId);assert.ok(x.sourceUrl.startsWith("https://"),x.label);assert.ok(x.capacityStatus.length>10);assert.ok(componentCategories.some(c=>c.id===x.category&&c.moduleId===x.moduleId));}
 assert.equal(new Set(commercialComponentCatalog.map(x=>x.id)).size,commercialComponentCatalog.length);
});
test("bearing, belt, chain, W and electrode references can be found using their catalog designations",()=>{
 const cases=[["bearings","6205","bearings"],["chains","RS08B","chains"],["belts","A51","belts"],["profiles","W12X26","beam"],["welds","E70XX","welds"]];
 for(const [category,query,moduleId] of cases){const matches=findCommercialComponents({category,query});assert.ok(matches.length>0,query);assert.ok(matches.every(m=>m.moduleId===moduleId));}
 const search=findCommercialComponents({category:"bearings",query:"25×52"});
 assert.equal(search.length,0,"do not normalize undocumented geometries");
});
test("component index is not a blanket capacity approval",()=>{
 const chain=findCommercialComponents({category:"chains",query:"RS08B"})[0];assert.match(chain.capacityStatus,/tabla/);
 const belt=findCommercialComponents({category:"belts",query:"A51"})[0];assert.match(belt.capacityStatus,/Potencia/);
 const weld=findCommercialComponents({category:"welds",query:"E70XX"})[0];assert.match(weld.capacityStatus,/No representa/);
});
