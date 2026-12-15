import test from "node:test";
import assert from "node:assert/strict";
import {sortCatalog,formatProfileOption,normalizeCatalogSearch,sortedCommercialEntries} from "../assets/js/catalog-presentation.mjs";
import {rectangularPTRProfiles,squarePTRProfiles,allAiscWProfiles} from "../assets/js/beams-catalog.mjs";
import {angleProfiles,channelProfiles,roundPipeProfiles,flatBarProfiles} from "../assets/js/beams-profiles-extra.mjs";
import {commercialComponentCatalog,findCommercialComponents} from "../assets/js/component-catalogs.mjs";
import {materialCatalog} from "../assets/js/materials.mjs";
import {bearingCatalog} from "../assets/js/bearing-catalog.js";
import {getTsubakiChainModels} from "../assets/js/chains-catalog.mjs";
const nonDecreasing=(items,key)=>{for(let i=1;i<items.length;i++)assert.ok(key(items[i-1])<=key(items[i]),`incorrect sort near ${i}`);};
test("PTR labels are uniform and sorted by short side, long side and thickness",()=>{
 for(const [arr,type] of [[rectangularPTRProfiles,"tube"],[squarePTRProfiles,"squaretube"]]){
  const sorted=sortCatalog(arr,"ptr");
  assert.equal(sorted.length,arr.length);
  nonDecreasing(sorted,x=>Math.min(x.widthMm,x.depthMm));
  for(const p of sorted){
   const label=formatProfileOption(p,type);
   assert.match(label,/^PTR (rectangular|cuadrado) · /);
   assert.match(label,/ in · /);
   assert.match(label,/ mm · cal \d+ · t /);
   assert.ok(label.includes(" × "));
   assert.ok(label.includes(" mm"));
  }
 }
 assert.match(formatProfileOption(rectangularPTRProfiles.find(x=>x.id==="R-200-14"),"tube"),/^PTR rectangular · 1 × 2 in · 25\.4 × 50\.8 mm · cal 14 · t 1\.9 mm/);
});
test("Square, rectangular, angle, channel, pipe, flat and W keep a coherent category-first description",()=>{
 for(const [arr,type,sortFamily] of [[angleProfiles,"angle","angle"],[channelProfiles,"channel","channel"],[roundPipeProfiles,"roundtube","pipe"],[flatBarProfiles,"flat","flat"],[allAiscWProfiles,"catalog","name"]]){
  const rows=type==="catalog"?arr:sortCatalog(arr,sortFamily);
  const labels=rows.map(x=>formatProfileOption(x,type));
  assert.equal(new Set(labels).size,labels.length,type);
  assert.ok(labels.every(x=>!x.includes("undefined")),type);
  if(type==="roundtube")assert.ok(labels.every(x=>x.startsWith("Tubo NPS ")));
  if(type==="channel")assert.ok(labels.every(x=>x.startsWith("Canal CPS / U · ")));
 }
});
test("Natural search treats fractional-inch labels and multiplication symbols consistently",()=>{
 assert.equal(normalizeCatalogSearch("2 × 3"),normalizeCatalogSearch("2x3"));
 assert.equal(normalizeCatalogSearch("2 ½ × 1 ½"),normalizeCatalogSearch("2 1/2 x 1 1/2"));
 assert.equal(normalizeCatalogSearch("CÉDULA 40"),"cedula 40");
});
test("Central index retains all commercial references while ordered and searchable",()=>{
 const sorted=sortedCommercialEntries(commercialComponentCatalog);
 assert.equal(sorted.length,commercialComponentCatalog.length);
 for(const term of ["PTR rectangular","PTR cuadrado","Canal CPS","Tubo NPS","Solera","W12X26"]){
  assert.ok(findCommercialComponents({category:"profiles",query:term}).length>0,term);
 }
 assert.ok(findCommercialComponents({category:"profiles",query:"PTR"}).every(x=>x.label.startsWith("PTR")));
 const bs=sortCatalog(bearingCatalog,"bearing");
 nonDecreasing(bs,x=>x.d);
 const ch=sortCatalog(getTsubakiChainModels("bs-din"),"chain");
 nonDecreasing(ch,x=>x.pitchMm);
 assert.equal(sortCatalog(materialCatalog,"materials").length,materialCatalog.length);
});
