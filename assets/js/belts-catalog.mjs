// Commercial V-belt product families and section designations.
// Section availability is manufacturer/product-family specific. A section is not a complete orderable belt reference.
const catalog = {
  gates: {name:"Gates",series:[
    {id:"hi-power-ii",label:"Hi-Power II · clásica industrial",family:"classical",profiles:["Z","A","B","C","D","E"]},
    {id:"super-hc",label:"Super HC · estrecha industrial",family:"narrow",profiles:["SPZ","SPA","SPB","SPC","3V","5V","8V"]},
    {id:"truflex",label:"Truflex · ligera",family:"light",profiles:["2L","3L","4L","5L"]}
  ]},
  optibelt: {name:"Optibelt",series:[
    {id:"vb-sc",label:"VB S=C PLUS · clásica",family:"classical",profiles:["Y/6","Z/10","A/13","B/17","C/22","D/32","E/40"]},
    {id:"sk-sc",label:"SK S=C PLUS · estrecha",family:"narrow",profiles:["SPZ","SPA","SPB","SPC","3V","5V","8V"]},
    {id:"red-power-ii",label:"RED POWER II · estrecha alto rendimiento",family:"narrow",profiles:["SPZ","SPA","SPB","SPC"]}
  ]},
  manual: {name:"Manual / otro fabricante",series:[
    {id:"manual-classical",label:"Clásica · según fabricante",family:"classical",profiles:["Y/6","Z/10","A/13","B/17","C/22","D/32","E/40"]},
    {id:"manual-narrow",label:"Estrecha · según fabricante",family:"narrow",profiles:["SPZ","SPA","SPB","SPC","3V","5V","8V"]},
    {id:"manual-light",label:"Ligera · según fabricante",family:"light",profiles:["2L","3L","4L","5L"]}
  ]}
};
export function getVBeltSeries(manufacturer="gates"){return catalog[manufacturer]??catalog.manual;}
export function getVBeltProfiles(manufacturer="gates",family="all",seriesId=null){
 const series=getVBeltSeries(manufacturer).series.filter(s=>(family==="all"||s.family===family)&&(!seriesId||s.id===seriesId));
 return [...new Set(series.flatMap(s=>s.profiles))].map(id=>({id,label:id,family:series.find(s=>s.profiles.includes(id)).family}));
}
export function getVBeltProfile(id,manufacturer="gates",seriesId=null){return getVBeltProfiles(manufacturer,"all",seriesId).find(p=>p.id===id)??null;}
export const vBeltCatalogMetadata={
 manufacturers:["Gates","Optibelt","Manual / otro fabricante"],
 standards:["ISO 4184:2025","ISO 4183:2026"],
 gatesManual:"https://www.gates.com/content/dam/documents-library/catalogs/heavy-duty-vbelt-drive-design-manual-en.pdf",
 gatesCatalog:"https://www.gates.com/content/dam/documents-library/catalogs/power-transmission-catalog.pdf",
 gatesIdentification:"https://www.gates.com/content/dam/documents-library/operating-manuals/preventive-maintenance-manual-en.pdf",
 optibeltManual:"https://pdf.directindustry.com/pdf/optibelt/technical-manual-v-belts/14255-469045.html",
 optibeltProductData:"https://media-pim.rubix.com/medias/technical_datasheet/96/53/1300000135396/Optibelt_V_Belt_2.pdf?attachment=true&v=230512223902+0200"
};
