// Selección temporal compartida entre módulos (sin almacenamiento persistente).
// Las propiedades transferidas utilizan unidades canónicas SI: E/Fy/Fu MPa, rho kg/m³.
import {materialCatalog,validateMaterial} from "./materials.mjs";
let active=null;
export const linkedPrefix="lib:";
export const materialInputNumber=(value,places=6)=>Number.isFinite(Number(value))?String(Number(Number(value).toFixed(places))):"";
const structuralIds=new Set(["a36","a572","a992"]);
export function isStructuralCatalogMaterial(m){return !!m&&structuralIds.has(m.id);}
export function isTransferableMaterial(m){return !!m && m.family!=="Polímeros de ingeniería" && !m.polymer;}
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
 return materialCatalog.find(m=>m.id===id && isTransferableMaterial(m))||null;
}
export function linkableOptions(onlyStructural=false){
 const items=onlyStructural?materialCatalog.filter(isStructuralCatalogMaterial):materialCatalog.filter(isTransferableMaterial);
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
 if(!active||!isTransferableMaterial(active))return null;
 if(onlyStructural&&!isStructuralCatalogMaterial(active))return null;
 return linkedPrefix+active.id;
}
// Contrato explícito: no transferir propiedades genéricas a modelos que requieren
// datos de tratamiento, fatiga, aporte o catálogos de fabricante.
export const materialModuleCoverage=Object.freeze([
 {id:"01",module:"Ejes",status:"linked",properties:["E","Fy"]},
 {id:"02",module:"Rodamientos",status:"specialized",reason:"Capacidades dinámicas y estáticas, factores y vida de catálogo ISO 281."},
 {id:"03",module:"Tornillería y uniones",status:"specialized",reason:"Clase resistente, Sp, Rp0.2, precarga y propiedades de la unión."},
 {id:"04",module:"Engranes",status:"specialized",reason:"Resistencia a flexión/contacto, tratamiento y factores AGMA."},
 {id:"05",module:"Cadenas",status:"specialized",reason:"Potencia admisible y condiciones de servicio del fabricante."},
 {id:"06",module:"Bandas y poleas",status:"specialized",reason:"Potencia admisible, factores y geometría de catálogo."},
 {id:"07",module:"Resortes",status:"specialized",reason:"Resistencia del alambre por diámetro, fatiga, temperatura y tratamiento."},
 {id:"08",module:"Vigas",status:"linked",properties:["E","Fy"]},
 {id:"09",module:"Soldaduras",status:"specialized",reason:"Clasificación del aporte, proceso, metal base y detalle de unión."},
 {id:"10",module:"Mecanismos",status:"not-applicable",reason:"La cinemática actual no requiere propiedades mecánicas de material."},
 {id:"11",module:"Columnas",status:"structural-only",properties:["E","Fy"],reason:"AISC E3: solo A36, A572 Gr.50 y A992."},
 {id:"12",module:"Placas",status:"linked",properties:["E","Fy","nu"]},
 {id:"13",module:"Materiales",status:"source",properties:["E","Fy","Fu","nu","rho","alpha"]}
]);
export function materialCompatibility(id,item){
 const entry=materialModuleCoverage.find(x=>x.id===String(id).padStart(2,"0"));
 if(!entry)return {status:"unknown",allowed:false,properties:[],reason:"Módulo no registrado."};
 const allowed=(entry.status==="linked"&&isTransferableMaterial(item))||(entry.status==="structural-only"&&isStructuralCatalogMaterial(item));
 return {status:entry.status,allowed,properties:allowed?[...entry.properties]:[],reason:allowed?"Transferencia de referencia; confirmar ficha, condición y estados límite.":item?.polymer?"Los polímeros requieren verificaciones viscoelásticas, fluencia lenta, humedad y temperatura; no están habilitados en los modelos metálicos.":entry.reason||"No se publica automáticamente."};
}
export function linkedTrace(m){
 if(!m)return "";
 return "Biblioteca central · "+m.name+" · "+(m.kind||"Referencia")+" · "+(m.sourceName||"Fuente por confirmar")+". Verifica ficha, condición y dimensiones reales.";
}
