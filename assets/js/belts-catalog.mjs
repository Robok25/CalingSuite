// Commercial V-belt product families and section designations.
// Section availability is manufacturer/product-family specific. A section is not a complete orderable belt reference.
const catalog = {
  gates: {name:"Gates",series:[
    {id:"hi-power-ii",label:"Hi-Power II · clásica industrial",family:"classical",profiles:["A","B","C","D","E"]},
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
const minimumSheaveMm = {
 gates: {"hi-power-ii":{A:76.2,B:137.16,C:228.6,D:330.2,E:533.4}},
 optibelt: {"vb-sc":{"Y/6":28,"Z/10":50,"A/13":71,"B/17":112,"C/22":180,"D/32":355,"E/40":500}}
};
export function getVBeltMinimumSheave(manufacturer,seriesId,profile){
 const value=minimumSheaveMm[manufacturer]?.[seriesId]?.[profile];
 if(!value)return null;
 return {diameterMm:value,basis:"datum",source:manufacturer==="gates"?"Gates Heavy Duty V-Belt Drive Design Manual, Table 8":"Optibelt VB S=C PLUS product range"};
}
const gatesASectionLengthFactors={
 A43:.88,A44:.88,A45:.89,A46:.90,A47:.90,A48:.91,A49:.91,A50:.91,A51:.92,A52:.92,A53:.93,A54:.93,A55:.94,A56:.94,A57:.95,A58:.96,A59:.97,A60:.97,A61:.97,A62:.98,A63:.98,A64:.99,A65:.99,A66:.99,A67:1.00,A68:1.00,A69:1.00,A70:1.01,A71:1.01,A72:1.01,A73:1.02,A74:1.02,A75:1.03,A76:1.03,A77:1.03,A78:1.04,A79:1.04,A80:1.05,A81:1.05,A82:1.05,A83:1.05,A84:1.06,A85:1.06,A86:1.06,A87:1.06,A88:1.07,A89:1.07,A90:1.08,A91:1.08,A92:1.08,A93:1.08,A94:1.09,A95:1.09,A96:1.09,A97:1.10,A98:1.10,A100:1.10,A103:1.11,A105:1.12,A110:1.12,A112:1.13,A115:1.14,A120:1.15,A124:1.16,A128:1.17,A133:1.17,A136:1.17,A144:1.18,A158:1.18,A173:1.19,A180:1.19
};
export function getVerifiedVBeltProducts(manufacturer,seriesId,profile){
 if(manufacturer!=="gates"||seriesId!=="hi-power-ii"||profile!=="A")return [];
 return Object.entries(gatesASectionLengthFactors).map(([part,lengthCorrectionFactor])=>{
  const datumLengthMm=(Number(part.slice(1))+1.3)*25.4;
  const isA51=part==="A51",isA52=part==="A52";
  return {
   part,productNumber:isA51?"90022051":isA52?"90022052":null,
   datumLengthMm,lengthCorrectionFactor,
   catalogLengthToleranceMm:datumLengthMm>=35*25.4&&datumLengthMm<=85*25.4?8.89:null,
   insideLengthMm:isA51?1295:isA52?1321:null,
   effectiveLengthMm:isA51?1344:isA52?1369:null,
   outsideLengthMm:isA51?1346:isA52?1372:null,
   datumSource:"Gates Heavy Duty V-Belt Drive Design Manual 14995-A, tabla de tamaños Hi-Power II sección A y tabla 50 (factor de longitud).",
   url:isA51?"https://www.gates.com/us/en/power-transmission/v-belts/banded-v-belt.p.9002-000000-000000.v.9002-02051.html":isA52?"https://www.gates.com/us/en/power-transmission/v-belts/banded-v-belt.p.9002-000000-000000.v.9002-02052.html":null
  };
 });
}
export const vBeltCatalogMetadata={
 manufacturers:["Gates","Optibelt","Manual / otro fabricante"],
 standards:["ISO 4184:2025","ISO 4183:2026"],
 gatesManual:"https://www.gates.com/content/dam/documents-library/catalogs/heavy-duty-vbelt-drive-design-manual-en.pdf",
 gatesCatalog:"https://www.gates.com/content/dam/documents-library/catalogs/power-transmission-catalog.pdf",
 gatesIdentification:"https://www.gates.com/content/dam/documents-library/operating-manuals/preventive-maintenance-manual-en.pdf",
 optibeltManual:"https://pdf.directindustry.com/pdf/optibelt/technical-manual-v-belts/14255-469045.html",
 optibeltProductData:"https://media-pim.rubix.com/medias/technical_datasheet/96/53/1300000135396/Optibelt_V_Belt_2.pdf?attachment=true&v=230512223902+0200"
};
