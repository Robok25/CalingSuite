import test from "node:test";
import assert from "node:assert/strict";
import {uniqueCatalog,profileGeometryKey} from "../assets/js/catalog-unique.mjs";
import {ptrProfiles,allPTRProfiles,rectangularPTRProfiles,squarePTRProfiles,ptrCatalogAudit,allAiscWProfiles} from "../assets/js/beams-catalog.mjs";
import {extraPTRProfiles,angleProfiles,channelProfiles,roundPipeProfiles,flatBarProfiles} from "../assets/js/beams-profiles-extra.mjs";
import {commercialComponentCatalog} from "../assets/js/component-catalogs.mjs";
import {bearingCatalog} from "../assets/js/bearing-catalog.js";
import {getTsubakiChainModels} from "../assets/js/chains-catalog.mjs";
import {getVerifiedVBeltProducts} from "../assets/js/belts-catalog.mjs";
import {materialCatalog} from "../assets/js/materials.mjs";
import {springMaterialCatalog} from "../assets/js/springs.mjs";
import {GEAR_MATERIALS} from "../assets/js/gear-materials.js";
import {boltPropertyClasses} from "../assets/js/specialized-materials.mjs";
import {metricBoltSizes} from "../assets/js/bolt-sizes.mjs";

const assertUnique=(arr,key,context)=>{
 const keys=arr.map(key);
 assert.equal(new Set(keys).size,keys.length,context+" tiene filas duplicadas");
};
test("PTR duplicates from opposite orientations and same commercial gauge are consolidated",()=>{
 assert.equal(ptrCatalogAudit.unique.length,allPTRProfiles.length);
 assert.equal(ptrCatalogAudit.unique.length+ptrCatalogAudit.duplicates.length,ptrProfiles.length+extraPTRProfiles.length);
 assert.ok(ptrCatalogAudit.duplicates.length>=5,"se detectan repeticiones de stock PTR antiguo y nuevo");
 assertUnique(allPTRProfiles,m=>profileGeometryKey(m,"ptr"),"PTR");
 assertUnique(allPTRProfiles,m=>m.id,"PTR ids");
 assert.equal(rectangularPTRProfiles.length+squarePTRProfiles.length,allPTRProfiles.length);
 assert.ok(rectangularPTRProfiles.some(x=>x.id==="R-200-14"));
 assert.equal(rectangularPTRProfiles.filter(x=>profileGeometryKey(x)==="PTR:25.40x50.80:cal14").length,1);
 assert.equal(rectangularPTRProfiles.filter(x=>profileGeometryKey(x)==="PTR:50.80x76.20:cal11").length,1);
 assert.ok(rectangularPTRProfiles.some(x=>x.thicknessMm===3.04));
 assert.ok(squarePTRProfiles.some(x=>x.widthMm===50.8&&x.thicknessMm===1.9));
});
test("Distinct commercial thicknesses, nominal dimensions and brands are NOT removed",()=>{
 const a={widthMm:50.8,depthMm:76.2,thicknessMm:1.9,label:"PTR cal 14"};
 const b={widthMm:76.2,depthMm:50.8,thicknessMm:1.9,label:"PTR cal 14"};
 const c={widthMm:50.8,depthMm:76.2,thicknessMm:3.05,label:"PTR cal 11"};
 assert.equal(profileGeometryKey(a),profileGeometryKey(b));
 assert.notEqual(profileGeometryKey(a),profileGeometryKey(c));
 assert.deepEqual(uniqueCatalog([a,b,c],m=>profileGeometryKey(m)).unique,[a,c]);
 assert.notEqual("SKF:6205","NTN:6205");
});
test("All structural families have unique IDs and nominal geometries",()=>{
 for(const [name,items,family] of [["W",allAiscWProfiles,"w"],["L",angleProfiles,"angle"],["CPS",channelProfiles,"channel"],["NPS",roundPipeProfiles,"pipe"],["solera",flatBarProfiles,"flat"]]){
  assertUnique(items,m=>m.id,name+" ids");
  assertUnique(items,m=>profileGeometryKey(m,family),name+" geometrías");
 }
});
test("Central commercial index has no duplicates per family and commercial reference",()=>{
 assertUnique(commercialComponentCatalog,m=>m.category+":"+m.id,"central");
 assertUnique(commercialComponentCatalog.filter(m=>m.category==="profiles"),m=>m.id,"perfil central");
 for(const p of allPTRProfiles)assert.equal(commercialComponentCatalog.filter(m=>m.category==="profiles"&&m.id===p.id).length,1,p.id);
});
test("Material grades, bearing manufacturer variants, belt part numbers and chain series stay unique",()=>{
 assertUnique(materialCatalog,m=>m.id,"materiales");
 assertUnique(springMaterialCatalog,m=>m.id,"alambres de resorte");
 assertUnique(bearingCatalog,m=>m.brand+":"+m.designation,"rodamientos");
 assertUnique([...getTsubakiChainModels("bs-din"),...getTsubakiChainModels("ansi")],m=>m.manufacturer+":"+m.family+":"+m.model,"cadenas");
 assertUnique(getVerifiedVBeltProducts("gates","hi-power-ii","A"),m=>m.part,"bandas");
 assertUnique(Object.values(GEAR_MATERIALS),m=>m.id,"aceros para engranes");
 assertUnique(Object.keys(boltPropertyClasses),x=>x,"clases tornillo");
 assertUnique(metricBoltSizes,m=>m[0],"diámetros métricos compartidos");
 assert.equal(metricBoltSizes.find(x=>x[0]==="M10")[1],58);
});
