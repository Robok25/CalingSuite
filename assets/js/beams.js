import {addLibraryOptions,linkedMaterial,sharedSelectionFor,setSharedMaterial,linkedTrace,materialInputNumber} from "./material-link.mjs";
import {analyzeBeam} from "./beams.mjs";
import {aiscWProfiles,allAiscWProfiles,ptrProfiles,rectangularPTRProfiles,squarePTRProfiles,ptrCatalogSource} from "./beams-catalog.mjs";
import {extraPTRProfiles,angleProfiles,channelProfiles,roundPipeProfiles,flatBarProfiles,extendedSource} from "./beams-profiles-extra.mjs";
import {selectedCommercialComponent} from "./component-catalogs.mjs";
import {sortCatalog,formatProfileOption,normalizeCatalogSearch} from "./catalog-presentation.mjs";
import {installFieldHelp} from "./field-help.js";
const fmt=(v,d=2)=>Number(v).toLocaleString("es-MX",{minimumFractionDigits:d,maximumFractionDigits:d});
// Los input[type=number] requieren punto decimal y nunca separadores de miles.
const inputNum=(v,d=4)=>Number.isFinite(Number(v))?String(Number(Number(v).toFixed(d))):"";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function mountBeams(root,notify=()=>{}){
 root._beamsController?.abort();const controller=new AbortController(),signal=controller.signal;root._beamsController=controller;
 let mode="guided",unit="mm",lastResult=null,lastMaterialSelection="a36",lengthMmExact=3000;
 let supports=[{x:0,type:"simple"},{x:3000,type:"simple"}],points=[{x:1500,forceKN:10}],distributed=[];
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / ESTRUCTURAS</div><h1 class="view-title">Vigas y perfiles estructurales</h1><p class="view-copy">Análisis de vigas mediante elementos finitos de Euler–Bernoulli, con cargas puntuales, distribuidas y apoyos simples o empotrados.</p></div><span class="banner-tag">MÓDULO 08</span></div>
 <div class="mechanical-banner"><div><b>Alcance de esta etapa</b><p>Modelo elástico lineal de vigas prismáticas, con sección constante y material homogéneo. Incluye reacciones, diagramas, esfuerzo normal de flexión y deflexión; no representa todavía el diseño normativo completo de perfiles.</p></div><span class="banner-tag">PREDIMENSIONAMIENTO</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" class="unit-option active" id="bmGuided">Guiado</button><button type="button" class="unit-option" id="bmAdvanced">Avanzado</button></div><span>Unidades</span><div class="unit-switch"><button type="button" class="unit-option active" id="bmMM">mm</button><button type="button" class="unit-option" id="bmIN">in</button></div><small>Fuerzas en kN · carga distribuida en kN/m · esfuerzos en MPa</small></div>
 <div class="beam-layout">
 <section class="panel shaft-inputs"><div class="section-head"><h2>01 · Geometría, sección y material</h2><small>ENTRADAS</small></div>
 <div class="field-grid bearing-fields">
  <label>Longitud total de la viga <span class="beam-unit">mm</span><input id="bmLength" data-length type="number" min=".1" step="any" value="3000"></label>
  <label>Tipo de sección <span>GEOMETRÍA</span><select id="bmSection"><option value="rectangle" selected>Rectangular maciza</option><option value="ibeam">Sección I idealizada</option><option value="tube">PTR rectangular · catálogo ampliado</option><option value="squaretube">PTR cuadrado · catálogo comercial</option><option value="roundtube">Tubo redondo · cédula 40 / 80</option><option value="angle">Ángulo L · lados iguales y desiguales</option><option value="channel">Canal U / CPS · perfil comercial</option><option value="circle">Barra redonda maciza</option><option value="catalog">Perfil AISC W · catálogo inicial</option><option value="custom">Perfil comercial · propiedades manuales</option></select></label>
  <label>Material <span>CATÁLOGO DE REFERENCIA</span><select id="bmMaterial"><option value="a36" selected>Acero estructural ASTM A36</option><option value="a572">Acero ASTM A572 Grado 50</option><option value="a992">Acero ASTM A992 (Fy 345 MPa)</option><option value="custom">Personalizado / ficha técnica</option></select></label>
 </div>
 <div id="bmSectionFields" class="field-grid bearing-fields"></div>
 <p class="hint">El material seleccionado propone las propiedades elásticas y de resistencia. Si tienes una ficha técnica distinta, puedes ajustar E y Fy en Avanzado. Criterios propuestos: FS = 1.5 y deflexión máxima L/360.</p>
 <div class="beam-advanced" id="bmAdvancedFields" hidden>
  <div class="section-head"><h2>02 · Propiedades y criterios de verificación</h2><small>AVANZADO</small></div>
  <div class="field-grid bearing-fields">
   <label>Módulo de elasticidad E <span>GPa</span><input id="bmE" type="number" min="1" step="any" value="200"></label>
   <label>Fluencia del material Fy <span>MPa</span><input id="bmFy" type="number" min="1" step="any" value="250"></label>
   <label>Factor de seguridad objetivo <span>PROPUESTO · EDITABLE</span><input id="bmFS" type="number" min=".1" step=".1" value="1.5"></label>
   <label>Límite de deflexión <span>RELACIÓN L/n</span><select id="bmLimit"><option value="240">L/240 · uso general</option><option value="360" selected>L/360 · referencia usual</option><option value="480">L/480 · control más estricto</option><option value="600">L/600 · control muy estricto</option></select></label>
  </div>
  <p class="hint">El límite de deflexión es un criterio de servicio propuesto para predimensionamiento. Debe ajustarse al uso, acabados, equipos y especificación del proyecto.</p>
 </div>
 <p class="hint">En Guiado selecciona medidas comerciales ordenadas de menor a mayor, con el mismo formato de dimensiones, calibre y espesor. En Avanzado puedes ajustar propiedades según tu ficha técnica. En Avanzado puedes ajustar las dimensiones y propiedades. Confirma siempre la medida, espesor, masa y ficha del producto que realmente suministrará el proveedor.</p>
 </section>
 <section class="panel"><div class="section-head"><h2>02 · Apoyos y condiciones</h2><small>MODELO ESTÁTICO</small></div><p class="hint">Las posiciones se miden desde el extremo izquierdo. Usa dos apoyos simples para una viga biapoyada o un empotramiento para un voladizo.</p><div id="bmSupports"></div><button type="button" class="subtle-btn" id="bmAddSupport">＋ Agregar apoyo</button></section>
 <section class="panel"><div class="section-head"><h2>03 · Cargas aplicadas</h2><small>ENTRADAS</small></div><label class="beam-selfweight">Peso propio lineal de la viga <span>kg/m · 0 SI SE EXCLUYE</span><input id="bmSelfWeight" type="number" min="0" step="any" value="0"></label><div class="beam-load-group"><b>Cargas puntuales</b><div id="bmPoints"></div><button type="button" class="subtle-btn" id="bmAddPoint">＋ Agregar carga puntual</button></div><div class="beam-load-group"><b>Cargas distribuidas uniformes</b><div id="bmDistributed"></div><button type="button" class="subtle-btn" id="bmAddDistributed">＋ Agregar carga distribuida</button></div><p class="hint">Convención: las cargas verticales positivas actúan hacia abajo. La carga distribuida se introduce en kN/m. Los valores iniciales son un ejemplo editable; sustitúyelos por las condiciones reales de tu proyecto.</p></section>
 <section class="panel beam-action"><div><b>Modelo de análisis</b><p>Viga Euler–Bernoulli con rigidez constante EI. Se resuelven los desplazamientos nodales y las reacciones de apoyo mediante el método de rigidez matricial.</p></div><button class="primary-btn" id="bmCalculate">CALCULAR Y VERIFICAR ↗</button><div id="bmError" class="chain-error" hidden></div></section>
 <section class="panel chain-visual-panel beam-visual"><div class="section-head"><h2>04 · Esquema de la viga</h2><small>GEOMETRÍA IDEALIZADA</small></div><div id="bmDiagram" class="beam-diagram" role="img" aria-label="Esquema de viga, apoyos, cargas y cotas"></div><div class="chain-visual-legend"><span><i class="chain-dot"></i>Viga / cargas</span><span><i class="chain-dot chain-dot-metal"></i>Apoyos</span></div></section>
 </div>
 <section class="panel beam-results result-panel" id="bmResults"><div class="section-head"><h2>05 · Resultados del análisis</h2><small>VERIFICACIÓN</small></div><div id="bmResult"><div class="chain-result-empty">Introduce las condiciones de apoyo y las cargas; después pulsa <b>Calcular y verificar</b>.</div></div></section>
 <section class="panel chain-method-panel beam-method"><div class="section-head"><h2>06 · Método, hipótesis y referencias</h2><small>TRAZABILIDAD</small></div>
 <p><b>Análisis:</b> método de rigidez matricial para elementos de viga Euler–Bernoulli, con interpolación cúbica y carga distribuida uniforme mediante fuerzas nodales consistentes.</p>
 <p><b>Flexión:</b> esfuerzo elástico máximo de referencia σ = Mmáx / Sx. Se compara contra Fy / FS introducido. Esta comparación es un cribado elástico de fluencia, no la resistencia de diseño de AISC.</p>
 <p><b>Deflexión:</b> se obtiene del campo de desplazamientos del modelo y se compara contra el límite L/n seleccionado. El criterio es editable y no es universal.</p>
 <ul class="chain-ref-list">
  <li><a href="https://www.aisc.org/aisc/publications/steel-construction-manual/shapes-database-v160/" target="_blank" rel="noopener">AISC Shapes Database v16.0</a> — dimensiones y propiedades geométricas de perfiles estructurales; los perfiles comerciales deben introducirse desde una ficha o catálogo trazable.</li>
  <li><a href="https://www.aisc.org/globalassets/aisc/publications/standards/a360-22-spec-and-commentary.pdf" target="_blank" rel="noopener">ANSI/AISC 360-22</a> — especificación para edificios de acero. El módulo no implementa todavía las verificaciones completas de su Capítulo F.</li>
  <li><a href="https://www.engineeringtoolbox.com/beam-stress-deflection-d_1312.html" target="_blank" rel="noopener">Engineering ToolBox · Beam Stress & Deflection</a> — relaciones de referencia para comprobar casos clásicos de vigas.</li>
 </ul>
 <p class="hint">Hipótesis: material homogéneo, elástico lineal e isotrópico; sección prismática constante; pequeñas deformaciones y flexión en un plano. El esfuerzo cortante es preliminar solamente donde se dispone de una formulación de sección válida; en perfiles abiertos L/U, tubo redondo y W tabulado se mantiene NO EVALUABLE. No se evalúan pandeo lateral-torsional, pandeo local, conexiones, aplastamiento, vibración, fatiga, cargas dinámicas, torsión ni interacción biaxial. No sustituye el análisis estructural completo ni la revisión de un ingeniero responsable.</p></section>`;
 const $=s=>root.querySelector(s),toMM=v=>Number(v)*(unit==="in"?25.4:1),fromMM=v=>Number(v)/(unit==="in"?25.4:1),unitText=()=>unit;
 const sectionDefaults={
  rectangle:{widthMm:100,depthMm:150,measureId:"100x150"},ibeam:{depthMm:200,flangeWidthMm:100,webThicknessMm:6,flangeThicknessMm:10},tube:{widthMm:50.8,depthMm:25.4,thicknessMm:1.9,measureId:"R-200-14"},
  squaretube:{widthMm:50.8,depthMm:50.8,thicknessMm:1.9,measureId:extraPTRProfiles.find(p=>p.family==="square"&&p.widthMm===50.8&&p.thicknessMm===1.9)?.id||extraPTRProfiles.find(p=>p.family==="square")?.id},
  roundtube:{diameterMm:60.33,thicknessMm:3.91,measureId:roundPipeProfiles.find(p=>p.diameterMm===60.33&&p.thicknessMm===3.91)?.id},
  angle:{widthMm:50.8,depthMm:50.8,thicknessMm:angleProfiles.find(p=>p.widthMm===50.8&&p.thicknessMm<3.3)?.thicknessMm||3.18,measureId:angleProfiles.find(p=>p.widthMm===50.8&&p.thicknessMm<3.3)?.id},
  channel:{depthMm:101.6,flangeWidthMm:40,webThicknessMm:5,flangeThicknessMm:8,measureId:channelProfiles.find(p=>p.depthMm===101.6)?.id},
  circle:{diameterMm:100,measureId:"100"},custom:{depthMm:200,inertiaMm4:1e7,sectionModulusMm3:1e5,areaMm2:5000,customLabel:"Perfil personalizado"},catalog:{depthMm:207,inertiaMm4:25.8e6,sectionModulusMm3:249e3,areaMm2:3390,customLabel:"W8X18",profileId:"W8X18",source:"AISC Shapes Database v16.0"}
 };
 const sectionState={rectangle:{...sectionDefaults.rectangle}};
 let activeSectionType="rectangle",autoSelfWeightKgPerM=null;
 const guidedMeasures={
  rectangle:[{id:"50x100",label:"50 × 100 mm",values:{widthMm:50,depthMm:100}},{id:"50x150",label:"50 × 150 mm",values:{widthMm:50,depthMm:150}},{id:"100x150",label:"100 × 150 mm",values:{widthMm:100,depthMm:150}},{id:"100x200",label:"100 × 200 mm",values:{widthMm:100,depthMm:200}},{id:"150x200",label:"150 × 200 mm",values:{widthMm:150,depthMm:200}},...sortCatalog(flatBarProfiles,"flat").map(p=>({id:p.id,label:formatProfileOption(p,"flat"),rawLabel:p.label,values:{widthMm:p.widthMm,depthMm:p.depthMm},massKgPerM:p.massKgPerM,sourceUrl:p.sourceUrl,sourceLabel:p.sourceLabel}))],
  tube:sortCatalog(rectangularPTRProfiles,"ptr").map(p=>({id:p.id,label:formatProfileOption(p,"tube"),rawLabel:p.label,values:{widthMm:p.widthMm,depthMm:p.depthMm,thicknessMm:p.thicknessMm},massKgPerM:p.massKgPerM,sourceUrl:p.sourceUrl||ptrCatalogSource,sourceLabel:p.sourceLabel||"PTR de referencia"})),
  squaretube:sortCatalog(squarePTRProfiles,"ptr").map(p=>({id:p.id,label:formatProfileOption(p,"squaretube"),rawLabel:p.label,values:{widthMm:p.widthMm,depthMm:p.depthMm,thicknessMm:p.thicknessMm},massKgPerM:p.massKgPerM,sourceUrl:p.sourceUrl,sourceLabel:p.sourceLabel})),
  roundtube:sortCatalog(roundPipeProfiles,"pipe").map(p=>({id:p.id,label:formatProfileOption(p,"roundtube"),rawLabel:p.label,values:{diameterMm:p.diameterMm,thicknessMm:p.thicknessMm},massKgPerM:p.massKgPerM,sourceUrl:p.sourceUrl,sourceLabel:p.sourceLabel})),
  angle:sortCatalog(angleProfiles,"angle").map(p=>({id:p.id,label:formatProfileOption(p,"angle"),rawLabel:p.label,values:{widthMm:p.widthMm,depthMm:p.depthMm,thicknessMm:p.thicknessMm},massKgPerM:p.massKgPerM,sourceUrl:p.sourceUrl,sourceLabel:p.sourceLabel})),
  channel:sortCatalog(channelProfiles,"channel").map(p=>({id:p.id,label:formatProfileOption(p,"channel"),rawLabel:p.label,values:{depthMm:p.depthMm,flangeWidthMm:p.flangeWidthMm,webThicknessMm:p.webThicknessMm,flangeThicknessMm:p.flangeThicknessMm},massKgPerM:p.massKgPerM,sourceUrl:p.sourceUrl,sourceLabel:p.sourceLabel})),
  circle:[{id:"25",label:"Ø 25 mm",values:{diameterMm:25}},{id:"32",label:"Ø 32 mm",values:{diameterMm:32}},{id:"38",label:"Ø 38 mm",values:{diameterMm:38}},{id:"50",label:"Ø 50 mm",values:{diameterMm:50}},{id:"63",label:"Ø 63 mm",values:{diameterMm:63}},{id:"75",label:"Ø 75 mm",values:{diameterMm:75}},{id:"100",label:"Ø 100 mm",values:{diameterMm:100}}]
 };
 function renderSectionFields(){
  const type=$("#bmSection").value,fields={
   rectangle:[["Ancho b","widthMm"],["Peralte h","depthMm"]],
   ibeam:[["Peralte total h","depthMm"],["Ancho de ala bf","flangeWidthMm"],["Espesor del alma tw","webThicknessMm"],["Espesor del ala tf","flangeThicknessMm"]],
   tube:[["Ancho exterior B","widthMm"],["Peralte exterior H","depthMm"],["Espesor t","thicknessMm"]],
   squaretube:[["Ancho exterior B","widthMm"],["Peralte exterior H","depthMm"],["Espesor t","thicknessMm"]],
   roundtube:[["Diámetro exterior D","diameterMm"],["Espesor nominal t","thicknessMm"]],
   angle:[["Ala horizontal b","widthMm"],["Ala vertical h","depthMm"],["Espesor t","thicknessMm"]],
   channel:[["Peralte total h","depthMm"],["Ancho patín b","flangeWidthMm"],["Espesor alma tw","webThicknessMm"],["Espesor patín tf","flangeThicknessMm"]],
   circle:[["Diámetro d","diameterMm"]],
   custom:[["Peralte total h","depthMm"],["Inercia Ix","inertiaMm4","mm⁴"],["Módulo Sx","sectionModulusMm3","mm³"],["Área A (opcional)","areaMm2","mm²"],["Referencia del perfil","customLabel","REFERENCIA"]],
   catalog:[["Peralte total h","depthMm"],["Inercia Ix","inertiaMm4","mm⁴"],["Módulo Sx","sectionModulusMm3","mm³"],["Área A","areaMm2","mm²"],["Referencia","customLabel","REFERENCIA"]]
  }[type];
  sectionState[type]??={...sectionDefaults[type]};
  const lengthKeys=["depthMm","widthMm","diameterMm","flangeWidthMm","webThicknessMm","flangeThicknessMm","thicknessMm"];
  const measureOptions=guidedMeasures[type]||[];
  const commercialSize=["tube","squaretube","roundtube","angle","channel","rectangle"].includes(type);
  const searchMeasure=measureOptions.length>10&&mode==="guided"?'<label>Buscar medida comercial <span>FILTRO POR DIMENSIÓN / CALIBRE</span><input id="bmMeasureSearch" type="search" placeholder="Ej. 2 × 2, cal 14, cédula 40..."></label>':"";
  const measureSelect=measureOptions.length&&mode==="guided"?'<label>'+(["tube","squaretube","roundtube","angle","channel"].includes(type)?"Perfil comercial · medida y espesor":"Medida de referencia")+' <span>SELECCIONA UNA DIMENSIÓN</span><select id="bmMeasure">'+measureOptions.map(p=>'<option value="'+p.id+'" '+(p.id===sectionState[type].measureId?"selected":"")+'>'+p.label+'</option>').join("")+'</select></label>':"";
  const tubeOrientation=type==="tube"&&mode==="guided"?'<label>Orientación del PTR <span>DEFINE EL PERALTE DE FLEXIÓN</span><select id="bmPTRRotation"><option value="normal" '+(sectionState.tube.rotation==="rotated"?"":"selected") +'>Medida original del catálogo</option><option value="rotated" '+(sectionState.tube.rotation==="rotated"?"selected":"")+'>Girar perfil 90° · intercambiar B/H</option></select></label>':"";
  const profileSearch=type==="catalog"?'<label>Buscar perfil W <span>DESIGNACIÓN</span><input id="bmProfileSearch" type="search" placeholder="W12, W18X..."></label>':"";
  const profileSelect=type==="catalog"?'<label>Perfil comercial AISC W <span>SELECCIÓN DE CATÁLOGO</span><select id="bmProfile">'+allAiscWProfiles.map(p=>'<option value="'+p.id+'" '+(p.id===sectionState.catalog.profileId?"selected":"")+'>'+formatProfileOption(p,"catalog")+'</option>').join("")+'</select></label>':"";
  const fieldsHtml=fields.map(([label,key,unitLabel])=>{
   const lengthKey=lengthKeys.includes(key),isText=key==="customLabel",value=lengthKey?fromMM(sectionState[type][key]??0):sectionState[type][key];
   const suffix=unitLabel==="REFERENCIA"?"NOMBRE / IDENTIFICADOR":unitLabel||(lengthKey?unit:"PROPIEDAD DE CATÁLOGO");
   return '<label>'+label+' <span class="'+(lengthKey?"beam-unit":"")+'">'+suffix+'</span><input '+(isText?'type="text"':'type="number"')+' id="bmSec_'+key+'" '+(lengthKey?"data-length ":"")+(type==="catalog"?"readonly ":"")+'value="'+esc(value??"")+'" '+(isText?"":"min=0 step=any")+'></label>';
  }).join("");
  $("#bmSectionFields").innerHTML=profileSearch+profileSelect+searchMeasure+measureSelect+tubeOrientation+fieldsHtml;
  if(measureOptions.length&&mode==="guided")$("#bmSectionFields").insertAdjacentHTML("beforeend",["tube","squaretube","roundtube","angle","channel"].includes(type)?'<p class="hint beam-field-note">Medidas comerciales de referencia: propiedades Ix/Sx calculadas con geometría idealizada sin radios ni tolerancias. Peso lineal según tabla de origen, no necesariamente igual al área idealizada. Confirma ficha, norma, orientación y disponibilidad.</p>':'<p class="hint beam-field-note">Dimensiones de barra de referencia para predimensionamiento; no representan un catálogo universal. Confirma disponibilidad, tolerancias y masa con tu proveedor.</p>');
  if(commercialSize&&mode==="guided"){
   const selected=measureOptions.find(p=>p.id===sectionState[type].measureId);
   if(selected&&selected.sourceUrl&&Number.isFinite(selected.massKgPerM)){$("#bmSectionFields").insertAdjacentHTML("beforeend",'<p class="hint beam-field-note"><b>Peso de referencia: '+fmt(selected.massKgPerM,3)+' kg/m.</b> Fuente: <a href="'+esc(selected.sourceUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(selected.sourceLabel)+'</a>. Ix/Sx se calculan con geometría simplificada, no de la tabla comercial.</p>');}
  }
  if(type==="custom")$("#bmSectionFields").insertAdjacentHTML("beforeend",'<p class="hint beam-field-note">Ix y Sx deben corresponder al eje fuerte o débil que realmente trabaja. Las propiedades no se deducen del nombre del perfil.</p>');
  if(type==="catalog"){
   const p=allAiscWProfiles.find(x=>x.id===sectionState.catalog.profileId)||aiscWProfiles[0];
   $("#bmSectionFields").insertAdjacentHTML("beforeend",'<p class="hint beam-field-note">Masa lineal tabulada: <b>'+p.massKgPerM+' kg/m</b>. Fuente: <a href="'+p.sourceUrl+'" target="_blank" rel="noopener">Ficha de referencia · '+p.id+'</a>. '+(p.areaEstimated?'Área estimada por masa; verificar área e inercias con AISC. ':'')+'Verifica disponibilidad y equivalencia con proveedor local.</p>');
  }
 }
 function renderSupports(){
  $("#bmSupports").innerHTML=supports.map((s,i)=>`<div class="beam-row"><label>Apoyo ${i+1} · X (${unit})<input type="number" min="0" step="any" data-bmsupport="${i}" value="${inputNum(fromMM(s.x))}"></label><label>Condición<select data-bmstype="${i}"><option value="simple" ${s.type==="simple"?"selected":""}>Simple · giro libre</option><option value="fixed" ${s.type==="fixed"?"selected":""}>Empotrado · giro restringido</option></select></label><button type="button" class="remove-btn" data-bmremove-support="${i}">×</button></div>`).join("");
 }
 function renderPoints(){
  $("#bmPoints").innerHTML=points.map((p,i)=>`<div class="beam-row beam-load-row"><label>Posición X (${unit})<input type="number" min="0" step="any" data-bmpoint-x="${i}" value="${inputNum(fromMM(p.x))}"></label><label>Fuerza hacia abajo (kN)<input type="number" step="any" data-bmpoint-f="${i}" value="${p.forceKN}"></label><button type="button" class="remove-btn" data-bmremove-point="${i}">×</button></div>`).join("");
 }
 function renderDistributed(){
  $("#bmDistributed").innerHTML=distributed.map((q,i)=>`<div class="beam-row beam-dist-row"><label>Desde X (${unit})<input type="number" min="0" step="any" data-bmdist-start="${i}" value="${inputNum(fromMM(q.start))}"></label><label>Hasta X (${unit})<input type="number" min="0" step="any" data-bmdist-end="${i}" value="${inputNum(fromMM(q.end))}"></label><label>Intensidad (kN/m)<input type="number" step="any" data-bmdist-q="${i}" value="${q.intensityKNm}"></label><button type="button" class="remove-btn" data-bmremove-dist="${i}">×</button></div>`).join("");
 }
 // Un campo redondeado solo para visualizar no debe reemplazar el valor exacto almacenado.
 function preservedMm(el,previous){return el.value===""?NaN:(el.value===inputNum(fromMM(previous))?previous:toMM(el.value));}
 function syncRows(){
  root.querySelectorAll("[data-bmsupport]").forEach(el=>supports[+el.dataset.bmsupport].x=preservedMm(el,supports[+el.dataset.bmsupport].x));
  root.querySelectorAll("[data-bmstype]").forEach(el=>supports[+el.dataset.bmstype].type=el.value);
  root.querySelectorAll("[data-bmpoint-x]").forEach(el=>points[+el.dataset.bmpointX].x=preservedMm(el,points[+el.dataset.bmpointX].x));
  root.querySelectorAll("[data-bmpoint-f]").forEach(el=>points[+el.dataset.bmpointF].forceKN=el.value===""?NaN:Number(el.value));
  root.querySelectorAll("[data-bmdist-start]").forEach(el=>distributed[+el.dataset.bmdistStart].start=preservedMm(el,distributed[+el.dataset.bmdistStart].start));
  root.querySelectorAll("[data-bmdist-end]").forEach(el=>distributed[+el.dataset.bmdistEnd].end=preservedMm(el,distributed[+el.dataset.bmdistEnd].end));
  root.querySelectorAll("[data-bmdist-q]").forEach(el=>distributed[+el.dataset.bmdistQ].intensityKNm=el.value===""?NaN:Number(el.value));
 }
 function saveSection(type){
  sectionState[type]??={...sectionDefaults[type]};
  Object.keys(sectionDefaults[type]).forEach(key=>{
   if(["profileId","source","measureId"].includes(key))return;
   const el=$("#bmSec_"+key);
   if(el)sectionState[type][key]=key==="customLabel"?el.value:key.endsWith("Mm")?preservedMm(el,sectionState[type][key]):Number(el.value);
  });
 }
 function readSection(){
  const type=$("#bmSection").value;saveSection(type);
  const source=type==="catalog"?(sectionState.catalog.source||"AISC Shapes Database v16.0"):"manual";
  return {type:type==="catalog"?"custom":type==="squaretube"?"tube":type,...sectionState[type],customLabel:sectionState[type].customLabel,source};
 }
 function syncMaterialSelection(){
  const selected=$("#bmMaterial").value;
  if(selected!==lastMaterialSelection){
   const defaults={a36:{E:200,Fy:250},a572:{E:200,Fy:345},a992:{E:200,Fy:345}};
   const linked=linkedMaterial(selected);
   if(linked){$("#bmE").value=materialInputNumber(linked.E/1000);$("#bmFy").value=materialInputNumber(linked.Fy);setSharedMaterial(linked);
     let note=$("#bmLibraryNote");if(!note){note=document.createElement("p");note.id="bmLibraryNote";note.className="hint";$("#bmMaterial").closest("label").after(note);}note.textContent=linkedTrace(linked);
   }else if(defaults[selected]){$("#bmE").value=defaults[selected].E;$("#bmFy").value=defaults[selected].Fy;}
   else{$("#bmE").value="";$("#bmFy").value="";}
   if(!linked&&$("#bmLibraryNote"))$("#bmLibraryNote").remove();
   lastMaterialSelection=selected;
  }
 }
 function readInput(){
  syncMaterialSelection();syncRows();const sec=readSection();
  return {lengthMm:lengthMmExact,elasticModulusMPa:Number($("#bmE").value)*1000,yieldStrengthMPa:Number($("#bmFy").value),targetSafetyFactor:Number($("#bmFS").value||1.5),deflectionLimit:Number($("#bmLimit").value||360),section:sec,supports,pointLoads:points,distributedLoads:distributed,selfWeightKgPerM:Number($("#bmSelfWeight").value||0)};
 }
 function renderDiagram(){
  const L=Math.max(1,lengthMmExact||3000),left=90,right=910,px=x=>left+Math.max(0,Math.min(L,x))/L*(right-left),cy=140;
  let svg='<svg viewBox="0 0 1000 270" role="img" aria-label="Viga con apoyos y cargas"><defs><marker id="bmArrow" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#ff985d"/></marker></defs><text x="90" y="28" class="beam-svg-label">VISTA LATERAL · EJE DE LA VIGA</text><line x1="'+left+'" y1="'+cy+'" x2="'+right+'" y2="'+cy+'" class="beam-body"/>';
  supports.forEach((s,i)=>{if(!Number.isFinite(s.x))return;const x=px(s.x);if(s.type==="fixed")svg+='<rect x="'+(x-5)+'" y="94" width="10" height="86" class="beam-fixed"/><path d="M '+(x-16)+' 100 l 11 -10 M '+(x-16)+' 116 l 11 -10 M '+(x-16)+' 132 l 11 -10 M '+(x-16)+' 148 l 11 -10 M '+(x-16)+' 164 l 11 -10" class="beam-hatch"/>';else svg+='<path d="M '+(x-18)+' 145 L '+(x+18)+' 145 L '+x+' 174 Z" class="beam-support"/><line x1="'+(x-25)+'" y1="176" x2="'+(x+25)+'" y2="176" class="beam-base"/>';svg+='<text x="'+(x+8)+'" y="195" class="beam-svg-small">A'+(i+1)+'</text>';});
  points.forEach((p,i)=>{if(!Number.isFinite(p.x))return;const x=px(p.x),y=75;svg+='<line x1="'+x+'" y1="'+y+'" x2="'+x+'" y2="'+(cy-7)+'" class="beam-load-arrow" marker-end="url(#bmArrow)"/><text x="'+(x+8)+'" y="'+(y-8)+'" class="beam-svg-small">'+fmt(p.forceKN,2)+' kN</text>';});
  const drawnLoads=[...distributed];const selfMass=Number($("#bmSelfWeight").value||0);if(selfMass>0)drawnLoads.push({start:0,end:L,intensityKNm:selfMass*9.80665/1000});drawnLoads.forEach(q=>{if(!Number.isFinite(q.start)||!Number.isFinite(q.end)||q.end<=q.start)return;const x1=px(q.start),x2=px(q.end);svg+='<path d="M '+x1+' 72 V 88 M '+x2+' 72 V 88 M '+x1+' 72 H '+x2+'" class="beam-dist-line"/>';const n=Math.max(2,Math.floor((x2-x1)/34));for(let i=0;i<=n;i++){const x=x1+(x2-x1)*i/n;svg+='<line x1="'+x+'" y1="88" x2="'+x+'" y2="'+(cy-7)+'" class="beam-load-arrow" marker-end="url(#bmArrow)"/>';}svg+='<text x="'+((x1+x2)/2)+'" y="57" text-anchor="middle" class="beam-svg-small">'+fmt(q.intensityKNm,2)+' kN/m</text>';});
  svg+='<line x1="'+left+'" y1="224" x2="'+right+'" y2="224" class="beam-dim"/><path d="M '+left+' 218 v 12 M '+right+' 218 v 12" class="beam-dim"/><text x="500" y="215" text-anchor="middle" class="beam-svg-label">L = '+fmt(fromMM(L),2)+' '+unit+'</text><text x="500" y="254" text-anchor="middle" class="beam-svg-small">Esquema longitudinal proporcional · deflexión no a escala</text></svg>';
  $("#bmDiagram").innerHTML=svg;
 }
 function invalidate(){lastResult=null;$("#bmResult").innerHTML='<div class="chain-result-empty">Los datos cambiaron. Pulsa <b>Calcular y verificar</b> para actualizar los resultados.</div>';}
 function renderPlot(title,series,key,divisor,unitLabel){
  const W=900,H=190,pad=42,vals=series.map(x=>x[key]/divisor),max=Math.max(1,...vals.map(Math.abs)),x0=series[0].x,x1=series[series.length-1].x;
  const pointsPath=series.map((p,i)=>{const x=pad+(p.x-x0)/(x1-x0||1)*(W-2*pad),y=H/2-((p[key]/divisor)/max)*(H*.38);return (i?"L":"M")+x.toFixed(2)+" "+y.toFixed(2)}).join(" ");
  return '<div class="beam-plot"><b>'+title+'</b><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+title+'"><line x1="'+pad+'" y1="'+H/2+'" x2="'+(W-pad)+'" y2="'+H/2+'" class="beam-plot-axis"/><path d="'+pointsPath+'" class="beam-plot-line"/><text x="'+pad+'" y="'+(H-9)+'" class="beam-plot-label">0</text><text x="'+(W-pad)+'" y="'+(H-9)+'" text-anchor="end" class="beam-plot-label">'+fmt(fromMM(x1),0)+' '+unit+'</text><text x="'+pad+'" y="17" class="beam-plot-label">Escala ±'+fmt(max,2)+' '+unitLabel+'</text></svg></div>';
 }
 function renderResult(r){
  const p=r.performance,details=(title,rows)=>'<h3>'+title+'</h3><div class="beam-detail-grid">'+rows.map(([a,b])=>'<div><span>'+a+'</span><b>'+b+'</b></div>').join("")+'</div>';
  const reactions=r.reactions.map((v,i)=>'Apoyo '+(i+1)+' · '+fmt(fromMM(v.x),2)+' '+unit+': '+fmt(v.verticalN/1000,3)+' kN'+(v.type==="fixed"?' · M '+fmt(v.momentNmm/1e6,3)+' kN·m':'')).join("<br>");
  $("#bmResult").innerHTML='<div class="result-title"><span class="eyebrow">ESTADO DE LA VERIFICACIÓN</span><h2 class="'+(r.checks.overallPass?'pass':'warn')+'">'+r.status+'</h2></div><div class="result-metrics"><div><span>Momento máximo</span><b>'+fmt(p.maxMomentKNm,3)+' kN·m</b></div><div><span>Deflexión máxima</span><b>'+fmt(p.maxDeflectionMm/(unit==="in"?25.4:1),3)+' '+unit+'</b></div><div><span>Esfuerzo de flexión</span><b>'+fmt(p.bendingStressMPa,2)+' MPa</b></div><div><span>FS respecto a fluencia</span><b>'+fmt(p.stressSafetyFactor,2)+'</b></div></div>'+renderPlot("Diagrama de fuerza cortante V(x)",r.diagram,"shearN",1000,"kN")+renderPlot("Diagrama de momento flector M(x)",r.diagram,"momentNmm",1e6,"kN·m")+'<h3>Reacciones de los apoyos</h3><div class="beam-reactions">'+reactions+'</div>'+details("Geometría y propiedades de la sección",[["Sección",esc(r.section.label)],["Inercia Ix",fmt(r.section.inertiaMm4,0)+" mm⁴"],["Módulo resistente Sx",fmt(r.section.sectionModulusMm3,0)+" mm³"],["Peralte",fmt(r.section.depthMm/(unit==="in"?25.4:1),2)+" "+unit],["Área",r.section.areaMm2?fmt(r.section.areaMm2,1)+" mm²":"No definida"],["Material","E "+fmt(r.geometry.elasticModulusMPa/1000,1)+" GPa · Fy "+fmt(r.geometry.yieldStrengthMPa,0)+" MPa"]])+details("Verificación de resistencia y servicio",[["Esfuerzo admisible Fy/FS",fmt(p.allowableStressMPa,2)+" MPa"],["Factor de seguridad objetivo",fmt(r.geometry.targetSafetyFactor,2)],["Deflexión admisible",fmt(r.geometry.allowableDeflectionMm/(unit==="in"?25.4:1),3)+" "+unit],["Posición M máximo",fmt(fromMM(p.maxMomentPositionMm),2)+" "+unit],["Posición deflexión máxima",fmt(fromMM(p.maxDeflectionPositionMm),2)+" "+unit],["Cortante máximo",fmt(p.maxShearN/1000,3)+" kN"],["Esfuerzo cortante transversal",p.shearStressMPa===null?"NO EVALUABLE":fmt(p.shearStressMPa,3)+" MPa"],["Límite preliminar de cortante",fmt(p.allowableShearMPa,3)+" MPa"],["Criterio de cortante",r.checks.shearPass===null?"NO EVALUABLE":r.checks.shearPass?"CUMPLE · PRELIMINAR":"NO CUMPLE"],["Método de cortante",r.section.shearMethod]])+details("Equilibrio global",[["Carga total aplicada",fmt(r.loads.totalAppliedN/1000,3)+" kN"],["Reacción vertical total",fmt(r.loads.totalReactionN/1000,3)+" kN"],["Error de equilibrio",fmt(r.loads.equilibriumErrorN,6)+" N"]])+'<div class="chain-warnings">'+r.warnings.map(w=>'<p>• '+w+'</p>').join("")+'</div>';
 }
 function calculate(){
  try{const r=analyzeBeam(readInput());lastResult=r;$("#bmError").hidden=true;renderResult(r);notify("Análisis de viga actualizado.");}
  catch(e){$("#bmError").textContent=e.message;$("#bmError").hidden=false;$("#bmResult").innerHTML='<div class="chain-result-empty">No se pudo resolver el modelo. Corrige los datos indicados.</div>';lastResult=null;}
 }
 installFieldHelp(root,{
  bmLength:{title:"Longitud de la viga",body:"Longitud total entre los extremos del modelo. Las posiciones de apoyos y cargas se miden desde el extremo izquierdo."},
  bmSection:{title:"Tipo de sección",body:"Incluye PTR cuadrado o rectangular, tubo redondo, ángulo L, canal U/CPS, AISC W, barras y perfiles manuales. Las medidas de catálogo no sustituyen propiedades certificadas; para ángulos y canales abiertos debe comprobarse torsión y pandeo."},
  bmMaterial:{title:"Material",body:"La selección propone valores típicos de módulo elástico y fluencia. Confirma grado, condición de suministro y certificado del material real."},
  bmE:{title:"Módulo de elasticidad",body:"Rigidez del material usada para calcular la deflexión. Para acero estructural se propone 200 GPa como valor de referencia; utiliza el valor de la ficha cuando esté disponible."},
  bmFy:{title:"Fluencia Fy",body:"Esfuerzo de inicio de deformación permanente usado en la comparación elástica preliminar. Debe corresponder al grado y espesor real del acero."},
  bmFS:{title:"Factor de seguridad",body:"Margen aplicado a la fluencia para una comparación elástica preliminar. No cubre inestabilidad ni otros estados límite."},
  bmLimit:{title:"Límite de deflexión",body:"Relación entre la luz y la deflexión permitida. El valor adecuado depende del uso, acabados, equipos y especificación del proyecto."}
 });
 addLibraryOptions($("#bmMaterial"));
 const linkedChoice=sharedSelectionFor();
 if(linkedChoice){
   const material=linkedMaterial(linkedChoice);
   if(material&&[...$("#bmMaterial").options].some(o=>o.value===linkedChoice)){
     $("#bmMaterial").value=linkedChoice;$("#bmE").value=materialInputNumber(material.E/1000);$("#bmFy").value=materialInputNumber(material.Fy);lastMaterialSelection=linkedChoice;
     const note=document.createElement("p");note.className="hint";note.id="bmLibraryNote";note.textContent=linkedTrace(material);$("#bmMaterial").closest("label").after(note);
   }
 }
 renderSectionFields();renderSupports();renderPoints();renderDistributed();renderDiagram();
 $("#bmMaterial").addEventListener("change",()=>{lastMaterialSelection="";syncMaterialSelection();invalidate();});
 $("#bmSelfWeight").addEventListener("input",()=>{if(autoSelfWeightKgPerM!==null&&Number($("#bmSelfWeight").value)!==autoSelfWeightKgPerM)autoSelfWeightKgPerM=null;});
 $("#bmSection").addEventListener("change",()=>{
  saveSection(activeSectionType);
  if(autoSelfWeightKgPerM!==null&&Number($("#bmSelfWeight").value)===autoSelfWeightKgPerM)$("#bmSelfWeight").value=0;
  autoSelfWeightKgPerM=null;
  const type=$("#bmSection").value;activeSectionType=type;
  sectionState[type]??={...sectionDefaults[type]};
  if(type==="catalog")applyWProfile(sectionState.catalog.profileId||"W8X18");
  renderSectionFields();
  if(["tube","squaretube","roundtube","angle","channel","rectangle"].includes(type)){
   const selected=(guidedMeasures[type]||[]).find(p=>p.id===sectionState[type].measureId);
   if(selected&&Number.isFinite(selected.massKgPerM)){autoSelfWeightKgPerM=selected.massKgPerM;$("#bmSelfWeight").value=selected.massKgPerM.toFixed(3);}
  }
  invalidate();renderDiagram();
 });
 function applyWProfile(id){
  const p=allAiscWProfiles.find(x=>x.id===id)||aiscWProfiles[0];
  sectionState.catalog={depthMm:p.depthMm,inertiaMm4:p.inertiaXmm4,sectionModulusMm3:p.sectionModulusXmm3,areaMm2:p.areaMm2,customLabel:p.id,profileId:p.id,source:p.sourceLabel||"AISC Shapes Database v16.0"};
  $("#bmSelfWeight").value=p.massKgPerM;autoSelfWeightKgPerM=p.massKgPerM;
  // Conservar el material explícitamente seleccionado desde la biblioteca central.
  if(!$("#bmMaterial").value.startsWith("lib:")){$("#bmMaterial").value="a992";$("#bmE").value=200;$("#bmFy").value=345;lastMaterialSelection="a992";}
 }
 $("#bmSectionFields").addEventListener("input",e=>{if(e.target.id!=="bmProfileSearch")return;const term=e.target.value.toUpperCase().replace(/\s/g,""),target=$("#bmProfile"),chosen=sectionState.catalog.profileId;target.innerHTML=allAiscWProfiles.filter(p=>p.id.includes(term)).map(p=>'<option value="'+esc(p.id)+'">'+esc(formatProfileOption(p,"catalog"))+'</option>').join("");if([...target.options].some(o=>o.value===chosen))target.value=chosen;},{signal});
 $("#bmSectionFields").addEventListener("input",e=>{
  if(e.target.id!=="bmMeasureSearch")return;
  const type=$("#bmSection").value,items=guidedMeasures[type]||[],search=normalizeCatalogSearch(e.target.value),choice=$("#bmMeasure"),selected=sectionState[type]?.measureId;
  if(!choice)return;
  choice.innerHTML=items.filter(p=>!search||normalizeCatalogSearch([p.label,p.rawLabel,p.id,String(p.massKgPerM)].join(" ")).includes(search)).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.label)+'</option>').join("");
  if(items.some(p=>p.id===selected)&&[...choice.options].some(o=>o.value===selected))choice.value=selected;
 },{signal});
 $("#bmSectionFields").addEventListener("change",e=>{
  if(e.target.id==="bmProfile"){applyWProfile(e.target.value);renderSectionFields();invalidate();renderDiagram();}
  if(e.target.id==="bmPTRRotation"){
   const p=guidedMeasures.tube.find(x=>x.id===sectionState.tube.measureId);
   if(!p)return;
   sectionState.tube.rotation=e.target.value;
   sectionState.tube.widthMm=e.target.value==="rotated"?p.values.depthMm:p.values.widthMm;
   sectionState.tube.depthMm=e.target.value==="rotated"?p.values.widthMm:p.values.depthMm;
   renderSectionFields();invalidate();renderDiagram();
  }
  if(e.target.id==="bmMeasure"){
   const type=$("#bmSection").value,p=(guidedMeasures[type]||[]).find(x=>x.id===e.target.value);
   if(p){
    sectionState[type]={...sectionState[type],...p.values,measureId:p.id,...(type==="tube"?{rotation:"normal"}:{})};
    if(Number.isFinite(p.massKgPerM)){autoSelfWeightKgPerM=p.massKgPerM;$("#bmSelfWeight").value=autoSelfWeightKgPerM.toFixed(3);}
    else if(autoSelfWeightKgPerM!==null){autoSelfWeightKgPerM=null;$("#bmSelfWeight").value="0";}
    renderSectionFields();invalidate();renderDiagram();
   }
  }
 });
 $("#bmGuided").addEventListener("click",()=>{readSection();mode="guided";$("#bmGuided").classList.add("active");$("#bmAdvanced").classList.remove("active");$("#bmAdvancedFields").hidden=true;renderSectionFields();});
 $("#bmAdvanced").addEventListener("click",()=>{readSection();mode="advanced";$("#bmAdvanced").classList.add("active");$("#bmGuided").classList.remove("active");$("#bmAdvancedFields").hidden=false;renderSectionFields();});
 $("#bmMM").addEventListener("click",()=>changeUnit("mm"));$("#bmIN").addEventListener("click",()=>changeUnit("in"));
 function changeUnit(next){
  if(next===unit)return;
  // Conserva los valores físicos internos sin redondearlos cada vez que cambia la presentación.
  // Los cambios del usuario ya se sincronizan en los eventos de entrada.
  unit=next;
  const lengthInput=$("#bmLength");lengthInput.value=inputNum(fromMM(lengthMmExact));
  renderSectionFields();
  root.querySelectorAll(".beam-unit").forEach(el=>el.textContent=unit);
  $("#bmMM").classList.toggle("active",unit==="mm");$("#bmIN").classList.toggle("active",unit==="in");
  renderSupports();renderPoints();renderDistributed();renderDiagram();invalidate();
 }
 root.addEventListener("click",e=>{
  const t=e.target;
  if(t.closest("#bmAddSupport")){syncRows();supports.push({x:lengthMmExact/2,type:"simple"});renderSupports();renderDiagram();invalidate();}
  if(t.closest("#bmAddPoint")){syncRows();points.push({x:lengthMmExact/2,forceKN:0});renderPoints();renderDiagram();invalidate();}
  if(t.closest("#bmAddDistributed")){syncRows();const L=lengthMmExact;distributed.push({start:0,end:L,intensityKNm:0});renderDistributed();renderDiagram();invalidate();}
  if(t.dataset.bmremoveSupport!==undefined){syncRows();supports.splice(+t.dataset.bmremoveSupport,1);renderSupports();renderDiagram();invalidate();}
  if(t.dataset.bmremovePoint!==undefined){syncRows();points.splice(+t.dataset.bmremovePoint,1);renderPoints();renderDiagram();invalidate();}
  if(t.dataset.bmremoveDist!==undefined){syncRows();distributed.splice(+t.dataset.bmremoveDist,1);renderDistributed();renderDiagram();invalidate();}
  if(t.closest("#bmCalculate"))calculate();
 },{signal});
 root.addEventListener("input",e=>{
  if(e.target.id==="bmLength"){lengthMmExact=e.target.value===""?NaN:toMM(e.target.value);renderDiagram();invalidate();}
  if(e.target.matches("[data-bmsupport],[data-bmpoint-x],[data-bmpoint-f],[data-bmdist-start],[data-bmdist-end],[data-bmdist-q]")){syncRows();renderDiagram();invalidate();}
    if(e.target.id.startsWith("bmSec_")){const key=e.target.id.slice(6),type=$("#bmSection").value;sectionState[type][key]=key==="customLabel"?e.target.value:key.endsWith("Mm")?toMM(e.target.value):Number(e.target.value);invalidate();}
  if(["bmE","bmFy","bmFS","bmLimit","bmSelfWeight"].includes(e.target.id)){invalidate();if(e.target.id==="bmSelfWeight")renderDiagram();}
 },{signal});
 const chosenProfile=selectedCommercialComponent("profiles");
 if(chosenProfile){
  const id=chosenProfile.id;
  const sectionType=allAiscWProfiles.some(p=>p.id===id)?"catalog":
   ptrProfiles.some(p=>p.id===id)||extraPTRProfiles.some(p=>p.id===id&&p.family==="rectangular")?"tube":
   extraPTRProfiles.some(p=>p.id===id&&p.family==="square")?"squaretube":
   roundPipeProfiles.some(p=>p.id===id)?"roundtube":
   angleProfiles.some(p=>p.id===id)?"angle":
   channelProfiles.some(p=>p.id===id)?"channel":flatBarProfiles.some(p=>p.id===id)?"rectangle":null;
  if(sectionType){$("#bmSection").value=sectionType;$("#bmSection").dispatchEvent(new Event("change"));
   const select=$("#bmSectionFields").querySelector(sectionType==="catalog"?"#bmProfile":"#bmMeasure");
   if(select&&[...select.options].some(o=>o.value===id)){select.value=id;select.dispatchEvent(new Event("change",{bubbles:true}));}
  }
 }
 root.addEventListener("change",e=>{
  if(e.target.matches("[data-bmstype]")){syncRows();invalidate();renderDiagram();}
  if(e.target.id==="bmMaterial")invalidate();
 },{signal});
}
