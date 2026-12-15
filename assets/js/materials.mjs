import {polymerCatalog} from "./polymer-catalog.mjs";
// Materiales de referencia para predimensionamiento. NO sustituyen certificado, norma de producto ni ficha de lote.
// Fy/Fu de aceros estructurales: mínimos indicativos dependientes de producto/espesor;
// propiedades del aluminio y aceros inoxidables: condiciones orientativas declaradas.
export const materialCatalog = Object.freeze([
 {id:"a36",name:"Acero ASTM A36",family:"Acero al carbono",condition:"Estructural · espesor y producto por confirmar",E:200000,Fy:250,Fu:400,nu:.30,rho:7850,alpha:12,kind:"mínimo Fy orientativo; Fu mínimo de referencia",sourceName:"AISC · especificación de materiales estructurales",sourceUrl:"https://www.aisc.org/aisc/solutions-center/engineering-faqs/"},
 {id:"a572",name:"Acero ASTM A572 Gr. 50",family:"Acero al carbono",condition:"Estructural · Grado 50; comprobar espesor",E:200000,Fy:345,Fu:450,nu:.30,rho:7850,alpha:12,kind:"valores nominales mínimos sujetos a norma de producto",sourceName:"AISC · FAQ de grados A572 y A992",sourceUrl:"https://www.aisc.org/aisc/solutions-center/engineering-faqs/1-mill-production-and-tolerances/"},
 {id:"a992",name:"Acero ASTM A992",family:"Acero al carbono",condition:"Perfil estructural W · confirmar certificado",E:200000,Fy:345,Fu:450,nu:.30,rho:7850,alpha:12,kind:"valores mínimos de referencia según forma de producto",sourceName:"AISC · FAQ de grados estructurales",sourceUrl:"https://www.aisc.org/aisc/solutions-center/engineering-faqs/1-mill-production-and-tolerances/"},
 {id:"304",name:"Acero inoxidable 304",family:"Acero inoxidable",condition:"Recocido · chapa o placa de referencia",E:193000,Fy:205,Fu:515,nu:.30,rho:8000,alpha:17.2,kind:"valores típicos, NO mínimos garantizados del lote",sourceName:"Outokumpu · familias Core 304/4301; confirmar forma y condición",sourceUrl:"https://www.outokumpu.com/en/products/product-ranges/core"},
 {id:"316",name:"Acero inoxidable 316",family:"Acero inoxidable",condition:"Recocido · chapa o placa de referencia",E:193000,Fy:205,Fu:515,nu:.30,rho:8000,alpha:16,kind:"valores típicos, NO mínimos garantizados del lote",sourceName:"Outokumpu · familia Core 316/4401; confirmar forma y condición",sourceUrl:"https://www.outokumpu.com/en/products/product-ranges/core"},
 {id:"6061t6",name:"Aluminio 6061-T6",family:"Aluminio",condition:"Temple T6 · producto y espesor por confirmar",E:68900,Fy:276,Fu:310,nu:.33,rho:2700,alpha:23.6,kind:"valores típicos de referencia, NO mínimos garantizados",sourceName:"ASM/MatWeb · 6061-T6, valores típicos AA",sourceUrl:"https://asm.matweb.com/search/SpecificMaterial.asp?bassnum=MA6061T6"},
 ...polymerCatalog
]);
export const materialFamilies=["Todas","Acero al carbono","Acero inoxidable","Aluminio","Polímeros de ingeniería","Personalizado"];
const required=(v,key)=>{if(v===null||v===undefined||v===""||!Number.isFinite(Number(v)))throw Error("Introduce un valor válido para "+key+".");return Number(v);};
export function validateMaterial(item){
 if(!item||typeof item!=="object")throw Error("Selecciona un material válido.");
 const out={...item};
 for(const [k,n] of [["E","Módulo E"],["Fy","Límite de fluencia Fy"],["Fu","Resistencia última Fu"],["rho","Densidad ρ"],["nu","Poisson ν"],["alpha","Expansión térmica α"]])out[k]=required(out[k],n);
 if(out.E<=0||out.Fy<=0||out.Fu<=0||out.rho<=0)throw Error("E, Fy, Fu y densidad deben ser mayores que cero.");
 if(out.Fu<out.Fy)throw Error("La resistencia última Fu no puede ser menor que Fy.");
 if(out.nu<0||out.nu>=.5)throw Error("Poisson ν debe estar entre 0 y 0.5 (sin incluir 0.5).");
 if(out.alpha<0||out.alpha>150)throw Error("Coeficiente de expansión α fuera de rango (0 a 150 µm/m·°C).");
 if(out.E>1e7||out.Fu>1e7||out.rho>1e6)throw Error("Propiedades fuera del rango de referencia.");
 return out;
}
export function materialMetrics(item,volumeCm3=1000,deltaTC=30,referenceLengthMm=1000){
 const m=validateMaterial(item),volume=required(volumeCm3,"volumen"),temperature=required(deltaTC,"diferencia de temperatura"),length=required(referenceLengthMm,"longitud");
 if(volume<=0||volume>1e12||length<=0||length>1e9)throw Error("Volumen y longitud deben ser positivos y físicamente razonables.");
 const G=m.E/(2*(1+m.nu)),K=m.E/(3*(1-2*m.nu));
 const massKg=m.rho*volume*1e-6;
 const specificYield=m.Fy/(m.rho/1000); // MPa / (g/cm³); índice comparativo
 const elongationMm=m.alpha*1e-6*length*temperature;
 return {material:m,G,bulk:K,massKg,volumeCm3:volume,deltaTC:temperature,lengthMm:length,specificYield,elongationMm,strengthRatio:m.Fu/m.Fy,elasticStrainAtYield:m.Fy/m.E};
}
export function compareMaterials(a,b,volumeCm3=1000,deltaTC=30,lengthMm=1000){
 const A=materialMetrics(a,volumeCm3,deltaTC,lengthMm),B=materialMetrics(b,volumeCm3,deltaTC,lengthMm);
 return {A,B,massRatio:A.massKg/B.massKg,massChangePct:(A.massKg/B.massKg-1)*100,stiffnessRatio:A.material.E/B.material.E,yieldRatio:A.material.Fy/B.material.Fy,specificYieldRatio:A.specificYield/B.specificYield,thermalRatio:A.material.alpha/B.material.alpha};
}
// Conversión reversible de PRESENTACIÓN; el motor utiliza siempre SI.
export const materialUnits=Object.freeze({MPaToKsi:1/6.894757293168361,GPaToMsi:1/6.894757293168361,kgm3ToLbIn3:0.000036127292});
export function exportMaterialRecord(item){
 const m=validateMaterial(item);
 return {schema:"calingsuite.material.v1",id:m.id||"custom",name:m.name||"Material personalizado",family:m.family||"Personalizado",condition:m.condition||"Ficha por confirmar",EMPa:m.E,FyMPa:m.Fy,FuMPa:m.Fu,nu:m.nu,rhoKgm3:m.rho,alphaMicromPerMC:m.alpha,sourceName:m.sourceName||"",sourceUrl:m.sourceUrl||"",kind:m.kind||"Pendiente de validar"};
}
