// Profile families and nominal sections used to organize selection.
 // Dimensions and pulley groove compatibility must be checked against the current standard and manufacturer.
const profiles=[
 {id:"Y",label:"Y · clásica ligera",family:"classical",standard:"ISO 4184 / ISO 4183"},
 {id:"Z",label:"Z · clásica",family:"classical",standard:"ISO 4184 / ISO 4183"},
 {id:"A",label:"A · clásica",family:"classical",standard:"ISO 4184 / ISO 4183"},
 {id:"B",label:"B · clásica",family:"classical",standard:"ISO 4184 / ISO 4183"},
 {id:"C",label:"C · clásica",family:"classical",standard:"ISO 4184 / ISO 4183"},
 {id:"D",label:"D · clásica pesada",family:"classical",standard:"ISO 4184 / ISO 4183"},
 {id:"E",label:"E · clásica pesada",family:"classical",standard:"ISO 4184 / ISO 4183"},
 {id:"SPZ",label:"SPZ · estrecha",family:"narrow",standard:"ISO 4184 / ISO 4183"},
 {id:"SPA",label:"SPA · estrecha",family:"narrow",standard:"ISO 4184 / ISO 4183"},
 {id:"SPB",label:"SPB · estrecha",family:"narrow",standard:"ISO 4184 / ISO 4183"},
 {id:"SPC",label:"SPC · estrecha",family:"narrow",standard:"ISO 4184 / ISO 4183"}
];
export function getVBeltProfiles(family="all"){return profiles.filter(p=>family==="all"||p.family===family);}
export function getVBeltProfile(id){return profiles.find(p=>p.id===id)??null;}
export const vBeltCatalogMetadata={
 manufacturers:["Gates","Optibelt","Manual / otro fabricante"],
 standards:["ISO 4184:2025","ISO 4183:2026"],
 gatesManual:"https://www.gates.com/content/dam/documents-library/catalogs/heavy-duty-vbelt-drive-design-manual-en.pdf",
 optibeltManual:"https://pdf.directindustry.com/pdf/optibelt/technical-manual-v-belts/14255-469045.html"
};
