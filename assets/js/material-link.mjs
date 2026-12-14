// Selección temporal compartida entre módulos (sin almacenamiento persistente).
// Las propiedades transferidas utilizan unidades canónicas SI: E/Fy/Fu MPa, rho kg/m³.
import {materialCatalog,validateMaterial} from "./materials.mjs";
let active=null;
export const linkedPrefix="lib:";
export const materialInputNumber=(value,places=6)=>Number.isFinite(Number(value))?String(Number(Number(value).toFixed(places))):"";
const structuralIds=new Set(["a36","a572","a992"]);
export function isStructuralCatalogMaterial(m){return !!m&&structuralIds.has(m.id);}
export function getSharedMaterial(){return active?{...active}:null;}
export function setSharedMaterial(item){
 const m=validateMaterial(item);
 if(m.id==="custom"&&!String(m.sourceName||"").trim())throw Error("El material personalizado requiere una fuente técnica para compartirlo con otras calculadoras.");
 active={...m,sharedAt:"session"};
 return getSharedMaterial();
}
export function linkedMaterial(value){
 if(!String(value).startsWith(linkedPrefix))return null;
 const id=String(value).slice(linkedPrefix.length);
 if(id==="custom")return active?.id==="custom"?getSharedMaterial():null;
 return materialCatalog.find(m=>m.id===id)||null;
}
export function linkableOptions(onlyStructural=false){
 const items=onlyStructural?materialCatalog.filter(isStructuralCatalogMaterial):materialCatalog;
 const names=items.map(m=>({value:linkedPrefix+m.id,name:m.name,source:m.sourceName}));
 if(!onlyStructural&&active?.id==="custom")names.push({value:linkedPrefix+"custom",name:active.name,source:active.sourceName});
 return names;
}
export function addLibraryOptions(select,{onlyStructural=false}={}){
 if(!select||select.querySelector('optgroup[data-shared-materials]'))return;
 const group=document.createElement("optgroup");
 group.label=onlyStructural?"Biblioteca central · aceros estructurales":"Biblioteca central · materiales de referencia";
 group.dataset.sharedMaterials="true";
 for(const entry of linkableOptions(onlyStructural)){
  const option=document.createElement("option");
  option.value=entry.value;option.textContent=entry.name+" · biblioteca";
  group.append(option);
 }
 select.append(group);
}
export function sharedSelectionFor(onlyStructural=false){
 if(!active)return null;
 if(onlyStructural&&!isStructuralCatalogMaterial(active))return null;
 return linkedPrefix+active.id;
}
export function linkedTrace(m){
 if(!m)return "";
 return "Biblioteca central · "+m.name+" · "+(m.kind||"Referencia")+" · "+(m.sourceName||"Fuente por confirmar")+". Verifica ficha, condición y dimensiones reales.";
}
