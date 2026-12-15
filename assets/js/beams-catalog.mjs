import {extraAiscWProfiles,extraPTRProfiles} from "./beams-profiles-extra.mjs";
import {uniqueCatalog,profileGeometryKey} from "./catalog-unique.mjs";
// AISC Shapes Database v16.0 (2023), W-shapes.
// SI values transcribed from the AISC v16.0 property tables; verify against the current supplier/catalog.
export const aiscWProfiles=[
 {id:"W8X18",designation:"W8X18 / W200X26.6",massKgPerM:26.6,areaMm2:3390,depthMm:207,inertiaXmm4:25.8e6,sectionModulusXmm3:249e3,sourceUrl:"https://labeelabs.com/SteelSections/shapes/w8x18/"},
 {id:"W10X22",designation:"W10X22 / W250X32.7",massKgPerM:32.7,areaMm2:4190,depthMm:259,inertiaXmm4:49.1e6,sectionModulusXmm3:380e3,sourceUrl:"https://labeelabs.com/SteelSections/?shape=W10X22"},
 {id:"W12X26",designation:"W12X26 / W310X38.7",massKgPerM:38.7,areaMm2:4940,depthMm:310,inertiaXmm4:84.9e6,sectionModulusXmm3:547e3,sourceUrl:"https://labeelabs.com/SteelSections/shapes/w12x26/"}
];

export const ptrProfiles=[
 {id:"R-200-14",label:"PTR 2 × 1 in · 50.8 × 25.4 · cal 14 · 1.90 mm",widthMm:50.8,depthMm:25.4,thicknessMm:1.9,massKgPerM:2.24},
 {id:"R-200-11",label:"PTR 2 × 1 in · 50.8 × 25.4 · cal 11 · 3.04 mm",widthMm:50.8,depthMm:25.4,thicknessMm:3.04,massKgPerM:3.16},
 {id:"R-250-14",label:"PTR 2 1/2 × 1 1/2 in · 63.5 × 38.1 · cal 14 · 1.90 mm",widthMm:63.5,depthMm:38.1,thicknessMm:1.9,massKgPerM:3.03},
 {id:"R-300-14",label:"PTR 3 × 1 1/2 in · 76.2 × 38.1 · cal 14 · 1.90 mm",widthMm:76.2,depthMm:38.1,thicknessMm:1.9,massKgPerM:3.43},
 {id:"R-300-2-14",label:"PTR 3 × 2 in · 76.2 × 50.8 · cal 14 · 1.90 mm",widthMm:76.2,depthMm:50.8,thicknessMm:1.9,massKgPerM:3.82},
 {id:"R-300-2-11",label:"PTR 3 × 2 in · 76.2 × 50.8 · cal 11 · 3.04 mm",widthMm:76.2,depthMm:50.8,thicknessMm:3.04,massKgPerM:5.59},
 {id:"R-400-2-14",label:"PTR 4 × 2 in · 101.6 × 50.8 · cal 14 · 1.90 mm",widthMm:101.6,depthMm:50.8,thicknessMm:1.9,massKgPerM:4.61}
];
export const ptrCatalogSource="https://www.acerosyperfiles.mx/perfiles-comerciales/ptr/";

// Selector ampliado: conservar el subconjunto AISC inicial para las regresiones existentes.
export const allAiscWProfiles=[...aiscWProfiles,...extraAiscWProfiles].sort((a,b)=>{const m=x=>x.id.match(/^W(\d+)X(\d+)$/).slice(1).map(Number);const [ha,wa]=m(a),[hb,wb]=m(b);return ha-hb||wa-wb;});

// Un solo SKU dimensional por combinación B×H y calibre, aunque dos fuentes
// lo nombren 2×3 / 3×2 o redondeen el cal 11 a 3.04 / 3.05 mm.
// Se conserva primero la referencia ya validada por pruebas anteriores.
export const ptrCatalogAudit=uniqueCatalog([...ptrProfiles,...extraPTRProfiles],p=>profileGeometryKey(p,"ptr"));
export const allPTRProfiles=ptrCatalogAudit.unique;
export const rectangularPTRProfiles=allPTRProfiles.filter(p=>p.family!=="square");
export const squarePTRProfiles=allPTRProfiles.filter(p=>p.family==="square");
