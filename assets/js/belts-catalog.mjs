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
export function getVerifiedVBeltProducts(manufacturer,seriesId,profile){
 if(manufacturer!=="gates"||seriesId!=="hi-power-ii"||profile!=="A")return [];
 return [
  {part:"A51",productNumber:"90022051",insideLengthMm:1295,datumLengthMm:1328.42,effectiveLengthMm:1344,lengthCorrectionFactor:.92,outsideLengthMm:1346,datumSource:"Gates Heavy Duty V-Belt Drive Design Manual 14995-A, tabla de tamaños Hi-Power II, sección A: A51 = 52.3 in datum; factor de longitud .92, tabla 50",url:"https://www.gates.com/us/en/power-transmission/v-belts/banded-v-belt.p.9002-000000-000000.v.9002-02051.html"},
  {part:"A52",productNumber:"90022052",insideLengthMm:1321,datumLengthMm:1353.82,effectiveLengthMm:1369,lengthCorrectionFactor:.92,outsideLengthMm:1372,datumSource:"Gates Heavy Duty V-Belt Drive Design Manual 14995-A, tabla de tamaños Hi-Power II, sección A: A52 = 53.3 in datum; factor de longitud .92, tabla 50",url:"https://www.gates.com/us/en/power-transmission/v-belts/banded-v-belt.p.9002-000000-000000.v.9002-02052.html"}
 ];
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
