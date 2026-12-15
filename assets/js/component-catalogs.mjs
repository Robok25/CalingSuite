// Vista única de referencias comerciales YA documentadas en los motores existentes.
// No inventa ratings ni amplía automáticamente los rangos admisibles.
import {bearingCatalog} from "./bearing-catalog.js";
import {getTsubakiChainModels,chainCatalogMetadata} from "./chains-catalog.mjs";
import {getVerifiedVBeltProducts,vBeltCatalogMetadata} from "./belts-catalog.mjs";
import {aiscWProfiles,allAiscWProfiles,ptrProfiles,ptrCatalogSource} from "./beams-catalog.mjs";
import {extraPTRProfiles,angleProfiles,channelProfiles,roundPipeProfiles,flatBarProfiles} from "./beams-profiles-extra.mjs";
import {electrodes} from "./welds.mjs";
const item=(id,category,label,description,sourceName,sourceUrl,moduleId,capacityStatus="NO EVALUABLE sin condiciones de diseño")=>({id,category,label,description,sourceName,sourceUrl,moduleId,capacityStatus});
export const componentCategories=Object.freeze([
 {id:"bearings",label:"Rodamientos · SKF / FAG / NTN",moduleId:"bearings"},
 {id:"chains",label:"Cadenas · Tsubaki",moduleId:"chains"},
 {id:"belts",label:"Bandas · Gates Hi-Power II A",moduleId:"belts"},
 {id:"profiles",label:"Perfiles · W / PTR / Ángulos / Canales / Tubos",moduleId:"beam"},
 {id:"welds",label:"Consumibles para soldadura · clasificación",moduleId:"welds"}
]);
export const commercialComponentCatalog=Object.freeze([
 ...bearingCatalog.map(m=>item(m.id,"bearings",m.brand+" "+m.designation,`d ${m.d} × D ${m.D} × B ${m.B} mm · C ${m.C} kN · C₀ ${m.C0} kN · límite ${m.limitSpeed} rpm`,m.sourceLabel,m.source,"bearings","Vida L10: requiere cargas, velocidad y factores específicos")),
 ...["bs-din","ansi"].flatMap(f=>getTsubakiChainModels(f).map(m=>item("chain-"+m.model,"chains",m.manufacturer+" "+m.model,`Paso ${m.pitchMm} mm · ${m.standard} · ${m.availability||"Referencia de dimensiones"}`,"Tsubaki · catálogo de cadena de transmisión",m.family==="ansi"?chainCatalogMetadata.ansiSource:chainCatalogMetadata.dimensionsSource,"chains","Capacidad solo si existe tabla válida de potencia, dientes, RPM y lubricación"))),
 ...getVerifiedVBeltProducts("gates","hi-power-ii","A").map(m=>item("belt-"+m.part,"belts","Gates Hi-Power II "+m.part,`Sección A · longitud datum ${m.datumLengthMm.toFixed(2)} mm · factor KL ${m.lengthCorrectionFactor.toFixed(2)}`,m.datumSource,m.url||vBeltCatalogMetadata.gatesManual,"belts","Potencia admisible depende de diámetro, RPM, contacto, longitud y servicio")),
 ...allAiscWProfiles.map(m=>item(m.id,"profiles","AISC "+m.designation,`Área ${m.areaMm2} mm² · Ix ${m.inertiaXmm4} mm⁴ · Sx ${m.sectionModulusXmm3} mm³`,"AISC Shapes Database v16.0 / ficha de perfil",m.sourceUrl,"beam","Verificación completa estructural NO EVALUADA")),
 ...ptrProfiles.map(m=>item(m.id,"profiles",m.label,`Espesor ${m.thicknessMm} mm · masa de referencia ${m.massKgPerM} kg/m`,"PTR · dimensiones comerciales de referencia; confirmar proveedor",ptrCatalogSource,"beam","Tolerancias y propiedades exactas del producto pendientes de ficha")),
 ...extraPTRProfiles.map(m=>item(m.id,"profiles",m.label,`Ancho ${m.widthMm} mm · peralte ${m.depthMm} mm · t ${m.thicknessMm} mm · peso publicado ${m.massKgPerM} kg/m`,m.sourceLabel,m.sourceUrl,"beam","Ix/Sx idealizados; verificar radios y espesor real de suministro")),
 ...angleProfiles.map(m=>item(m.id,"profiles",m.label,`Lados ${m.widthMm} × ${m.depthMm} mm · espesor ${m.thicknessMm} mm · peso ${m.massKgPerM} kg/m`,m.sourceLabel,m.sourceUrl,"beam","Flexión-torsión y cortante NO EVALUABLES en modelo simplificado")),
 ...channelProfiles.map(m=>item(m.id,"profiles",m.label,`h ${m.depthMm} mm · patín ${m.flangeWidthMm} mm · espesores alma/patín ${m.webThicknessMm}/${m.flangeThicknessMm} mm`,m.sourceLabel,m.sourceUrl,"beam","Torsión y cortante NO EVALUABLES; confirmar norma/ficha real")),
 ...roundPipeProfiles.map(m=>item(m.id,"profiles",m.label,`Diámetro ${m.diameterMm} mm · pared ${m.thicknessMm} mm · masa teórica ${m.massKgPerM} kg/m`,m.sourceLabel,m.sourceUrl,"beam","Masa/área teórica con espesor nominal, no certificado")),
 ...flatBarProfiles.map(m=>item(m.id,"profiles",m.label,`Ancho ${m.widthMm} mm · peralte ${m.depthMm} mm · peso ${m.massKgPerM} kg/m`,m.sourceLabel,m.sourceUrl,"beam","Barra plana de canto idealizada; confirmar orientación, disponibilidad y material")),
 ...electrodes.map(m=>item("weld-"+m.id,"welds",m.label,`FEXX nominal ${m.fexxMPa} MPa · clasificación de resistencia, NO SKU de consumible`,"ANSI/AISC 360-22 J2 · clase de resistencia de aporte","https://www.aisc.org/globalassets/aisc/publications/standards/a360-22-spec-and-commentary.pdf","welds","No representa un producto comercial o procedimiento soldado aprobado"))
]);
export function findCommercialComponents({category="",query=""}={}){
 const q=String(query).trim().toLocaleLowerCase("es");
 return commercialComponentCatalog.filter(m=>(!category||m.category===category)&&(!q||[m.label,m.description,m.sourceName].join(" ").toLocaleLowerCase("es").includes(q)));
}

let selectedCommercialId=null;
export function chooseCommercialComponent(id){
 const item=commercialComponentCatalog.find(m=>m.id===id);
 if(!item)throw Error("Referencia comercial no registrada.");
 selectedCommercialId=id;return {...item};
}
export function selectedCommercialComponent(category){
 const item=commercialComponentCatalog.find(m=>m.id===selectedCommercialId);
 return item&&(!category||item.category===category)?{...item}:null;
}
