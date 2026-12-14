import {addLibraryOptions,linkedMaterial,sharedSelectionFor,setSharedMaterial,linkedTrace,materialInputNumber} from "./material-link.mjs";
import {analyzePlate,plateMaterials} from "./plates.mjs";
import {installFieldHelp} from "./field-help.js";
const fmt=(v,d=2)=>{const n=Number(Number(v).toFixed(d));return(n===0?0:n).toLocaleString("es-MX",{minimumFractionDigits:d,maximumFractionDigits:d});};
const inputNum=v=>Number.isFinite(v)?String(Number(v.toFixed(4))):"";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function mountPlates(root,notify=()=>{}){
 root._platesController?.abort();root._platesController=new AbortController();
 let mode="guided",unit="mm",last=null;
 const exact={length:500,width:300,thickness:8,patchX1:125,patchX2:375,patchY1:75,patchY2:225};
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / ESTRUCTURAS</div><h1 class="view-title">Placas y soportes</h1><p class="view-copy">Placa rectangular delgada con cuatro bordes simplemente apoyados y presión uniforme total o localizada en un rectángulo. Flecha y esfuerzos en dos direcciones.</p></div><span class="banner-tag">MÓDULO 12</span></div>
 <div class="mechanical-banner"><div><b>Primera calculadora · placa apoyada</b><p>Solución de Kirchhoff–Love por series de Navier para placas delgadas, isotrópicas y con pequeñas deflexiones. Las ménsulas, empotramientos y cargas concentradas requieren modelos independientes; NO se incluyen en este caso.</p></div><span class="banner-tag">VERIFICACIÓN PARCIAL</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" class="unit-option active" id="plGuided">Guiado</button><button type="button" class="unit-option" id="plAdvanced">Avanzado</button></div><span>Unidades</span><div class="unit-switch"><button type="button" class="unit-option active" id="plMM">mm</button><button type="button" class="unit-option" id="plIN">in</button></div><small>Presión kPa · esfuerzos MPa · desplazamientos mm/in</small></div>
 <div class="beam-layout">
  <section class="panel"><div class="section-head"><h2>01 · Geometría y material</h2><small>ENTRADAS</small></div>
   <div class="field-grid bearing-fields">
    <label>Longitud de placa a <span class="pl-unit">mm</span><input type="number" min="0.0001" step="any" id="plLength" value="500"></label>
    <label>Ancho de placa b <span class="pl-unit">mm</span><input type="number" min="0.0001" step="any" id="plWidth" value="300"></label>
    <label>Espesor t <span class="pl-unit">mm</span><input type="number" min="0.0001" step="any" id="plThickness" value="8"></label>
    <label>Material <span>REFERENCIA · CONFIRMAR</span><select id="plMaterial">${plateMaterials.map(m=>'<option value="'+m.id+'">'+esc(m.label)+'</option>').join("")}</select></label>
   </div>
   <p class="hint">Geometría rectangular de espesor constante. Los cuatro bordes están simplemente apoyados a lo largo de toda su longitud: no es una placa con solo cuatro apoyos puntuales.</p>
  </section>
  <section class="panel"><div class="section-head"><h2>02 · Presión y criterios</h2><small>ENTRADAS</small></div>
   <div class="field-grid bearing-fields">
    <label>Presión superficial uniforme p <span>kPa · POSITIVA</span><input type="number" min="0" step="any" id="plPressure" value="3"></label>
    <label>Condición de bordes <span>MODELO DISPONIBLE</span><select id="plSupport"><option value="simple">Cuatro bordes simplemente apoyados</option></select></label>
    <label>Distribución de presión <span>SELECCIONA TIPO DE CARGA</span><select id="plLoadRegion"><option value="full">Presión uniforme en toda la placa</option><option value="patch">Presión sobre zona rectangular · activa Avanzado</option></select></label>
   </div>
   <p class="hint">Selecciona el tipo de carga aquí. Si eliges una zona rectangular, se activa Avanzado automáticamente y aparecen sus coordenadas X1, X2, Y1, Y2. No se consideran cargas puntuales, apoyos empotrados ni bordes libres.</p>
   <div class="beam-advanced" id="plAdvancedFields" hidden><div class="section-head"><h2>03 · Propiedades y criterios</h2><small>AVANZADO</small></div>
   
   <div id="plPatchFields" hidden><p class="hint">Coordenadas de los límites de la zona cargada desde la esquina de origen (X=0, Y=0). Debe quedar completamente dentro de la placa.</p><div class="field-grid bearing-fields">
    <label>Inicio zona X1 <span class="pl-unit">mm</span><input type="number" step="any" id="plPatchX1" value="125"></label>
    <label>Fin zona X2 <span class="pl-unit">mm</span><input type="number" step="any" id="plPatchX2" value="375"></label>
    <label>Inicio zona Y1 <span class="pl-unit">mm</span><input type="number" step="any" id="plPatchY1" value="75"></label>
    <label>Fin zona Y2 <span class="pl-unit">mm</span><input type="number" step="any" id="plPatchY2" value="225"></label>
   </div></div>
    <div class="field-grid bearing-fields">
     <label>Módulo elástico E <span>MPa</span><input type="number" min=".001" step="any" id="plE" value="200000"></label>
     <label>Fluencia Fy <span>MPa</span><input type="number" min=".001" step="any" id="plFy" value="250"></label>
     <label>Coeficiente Poisson ν <span>ADIMENSIONAL</span><input type="number" min="0" max=".4999" step="any" id="plNu" value=".3"></label>
     <label>Factor de seguridad FS <span>PROPUESTO · EDITABLE</span><input type="number" min=".001" step="any" id="plFS" value="1.5"></label>
     <label>Límite de flecha <span>L/n · DIMENSIÓN MENOR</span><select id="plLimit"><option value="150">L/150</option><option value="200" selected>L/200</option><option value="240">L/240</option><option value="360">L/360</option></select></label>
     <label>Armónico máximo impar <span>SERIE NAVIER</span><select id="plTerms"><option value="11">11 · rápido</option><option value="21" selected>21 · recomendado</option><option value="31">31 · detallado</option><option value="41">41 · comprobación</option></select></label>
    </div><p class="hint">Los criterios Fy/FS y L/n son propuestas de predimensionamiento, no límites normativos universales. Aumentar los armónicos permite estimar el efecto de truncamiento.</p>
   </div>
  </section>
  <section class="panel beam-action"><div><b>Modelo de flexión de placas</b><p>Rigidez D = Et³/[12(1−ν²)]; serie doble de Navier. Se calculan momento Mx, My, Mxy, esfuerzos superficiales, von Mises y flecha.</p></div><button id="plCalculate" type="button" class="primary-btn">CALCULAR Y VERIFICAR ↗</button><div id="plError" class="chain-error" role="alert" hidden></div></section>
  <section class="panel beam-visual"><div class="section-head"><h2>04 · Esquema y cotas</h2><small>VISTA SUPERIOR</small></div><div class="beam-diagram" id="plDrawing"></div><p class="hint">Bordes apoyados continuamente (líneas azules). Flechas naranjas: presión perpendicular a la placa. No se dibuja la deformación real a escala.</p></section>
 </div>
 <section class="panel beam-results" id="plResults"><div class="section-head"><h2>05 · Resultados del análisis</h2><small>VERIFICACIÓN PARCIAL</small></div><div id="plResult"><div class="chain-result-empty">Introduce los datos y pulsa <b>Calcular y verificar</b>.</div></div></section>
 <section class="panel beam-method"><div class="section-head"><h2>06 · Método, hipótesis y bibliografía</h2><small>TRAZABILIDAD</small></div>
 <p><b>Rigidez:</b> D = Et³/[12(1−ν²)]. <b>Solución Navier:</b> w(x,y) = Σ Σ Wmn sen(mπx/a) sen(nπy/b); Wmn = qmn / [D((mπ/a)²+(nπ/b)²)²]. <b>Presión uniforme sobre toda la placa:</b> qmn = 16p/(π²mn), únicamente para m,n impares (cero para los pares). <b>Presión uniforme sobre región rectangular x₁…x₂, y₁…y₂:</b> qmn = [4p/(ab·kx·ky)] [cos(kx·x₁)−cos(kx·x₂)] [cos(ky·y₁)−cos(ky·y₂)], donde kx=mπ/a, ky=nπ/b y m,n recorren todos los enteros positivos. El cálculo trunca ambas series según el armónico elegido.</p>
 <p><b>Momentos de placa:</b> Mx = −D(wxx + νwyy), My = −D(wyy + νwxx), Mxy = −D(1−ν)wxy. <b>Esfuerzos superficiales:</b> σx = 6Mx/t², σy = 6My/t², τxy = 6Mxy/t². Von Mises = √(σx²−σxσy+σy²+3τxy²).</p>
 <p><b>Fuentes metodológicas:</b> Timoshenko y Woinowsky-Krieger, <i>Theory of Plates and Shells</i>, solución de Navier para placas simplemente apoyadas; Young y Budynas, <i>Roark's Formulas for Stress and Strain</i>, flexión de placas rectangulares.</p>
 <p class="hint">El resultado solo corresponde a una placa isotrópica lineal con pequeña deformación. No verificar como soporte real sin revisar condiciones de borde, pandeo, tornillos, soldaduras, tensiones concentradas, cargas locales, cortante, fatiga y fabricación.</p></section>`;
 const $=id=>root.querySelector(id),fromMM=v=>unit==="mm"?v:v/25.4,toMM=v=>unit==="mm"?Number(v):Number(v)*25.4;
 const pairs=[["plLength","length"],["plWidth","width"],["plThickness","thickness"],["plPatchX1","patchX1"],["plPatchX2","patchX2"],["plPatchY1","patchY1"],["plPatchY2","patchY2"]];
 const display=k=>inputNum(fromMM(exact[k]));
 function read(k,id){const value=$("#"+id).value;if(value===""){exact[k]=NaN;return;}if(value!==display(k))exact[k]=toMM(value);}
 function input(){return {lengthMm:exact.length,widthMm:exact.width,thicknessMm:exact.thickness,pressureKPa:$("#plPressure").value,EMPa:$("#plE").value,FyMPa:$("#plFy").value,poisson:$("#plNu").value,safetyFactor:$("#plFS").value,deflectionRatio:$("#plLimit").value,terms:Number($("#plTerms").value),loadRegion:mode==="advanced"?$("#plLoadRegion").value:"full",patchX1Mm:exact.patchX1,patchX2Mm:exact.patchX2,patchY1Mm:exact.patchY1,patchY2Mm:exact.patchY2};}
 function drawing(){
  const a=exact.length,b=exact.width,p=Number($("#plPressure").value),t=exact.thickness;
  if(![a,b,p,t].every(Number.isFinite)||a<=0||b<=0||t<=0){$("#plDrawing").innerHTML='<div class="chain-result-empty">Introduce geometría válida para visualizar la placa.</div>';return;}
  const scale=Math.min(570/a,190/b),w=a*scale,h=b*scale,x=132+(570-w)/2,y=65+(190-h)/2;
  const corners=[x,y,x+w,y+h];
  const activePatch=mode==="advanced"&&$("#plLoadRegion").value==="patch";
  const validPatch=activePatch&&exact.patchX1>=0&&exact.patchY1>=0&&exact.patchX2<=a&&exact.patchY2<=b&&exact.patchX2>exact.patchX1&&exact.patchY2>exact.patchY1;
  const wx1=validPatch?exact.patchX1/a:0,wx2=validPatch?exact.patchX2/a:1,wy1=validPatch?exact.patchY1/b:0,wy2=validPatch?exact.patchY2/b:1;
  const overlay=validPatch ? '<rect x="'+fmt(x+wx1*w,3)+'" y="'+fmt(y+wy1*h,3)+'" width="'+fmt((wx2-wx1)*w,3)+'" height="'+fmt((wy2-wy1)*h,3)+'" fill="#f49b64" fill-opacity=".17" stroke="#f49b64" stroke-dasharray="5 3" stroke-width="2"/>' : "";
  $("#plDrawing").innerHTML='<svg viewBox="0 0 840 350" role="img" aria-label="Placa rectangular con cuatro bordes apoyados y presión uniforme"><defs><marker id="plArrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#f49b64"/></marker></defs><rect x="'+fmt(x,3)+'" y="'+fmt(y,3)+'" width="'+fmt(w,3)+'" height="'+fmt(h,3)+'" fill="#203847" stroke="#85b8d7" stroke-width="7"/><rect x="'+fmt(x+5,3)+'" y="'+fmt(y+5,3)+'" width="'+fmt(Math.max(0,w-10),3)+'" height="'+fmt(Math.max(0,h-10),3)+'" fill="none" stroke="#4c7189" stroke-dasharray="5 5"/>'+overlay+Array.from({length:3},(_,i)=>Array.from({length:2},(_,j)=>{const xx=x+w*(wx1+(wx2-wx1)*(i+1)/4),yy=y+h*(wy1+(wy2-wy1)*(j+1)/3);return '<circle cx="'+fmt(xx,2)+'" cy="'+fmt(yy,2)+'" r="4" fill="#f49b64"/><path d="M'+fmt(xx,2)+' '+fmt(yy-21,2)+' v12" stroke="#f49b64" stroke-width="2" marker-end="url(#plArrow)"/>';}).join("")).join("")+'<path d="M'+fmt(x,2)+' '+fmt(y+h+25,2)+' H'+fmt(x+w,2)+' M'+fmt(x,2)+' '+fmt(y+h+18,2)+' v14 M'+fmt(x+w,2)+' '+fmt(y+h+18,2)+' v14" stroke="#97aab9" fill="none"/><text x="'+fmt(x+w/2,2)+'" y="'+fmt(y+h+46,2)+'" text-anchor="middle" class="beam-svg-label">a = '+fmt(fromMM(a),3)+' '+unit+'</text><text x="'+fmt(x-23,2)+'" y="'+fmt(y+h/2,2)+'" text-anchor="middle" class="beam-svg-label" transform="rotate(-90 '+fmt(x-23,2)+' '+fmt(y+h/2,2)+')">b = '+fmt(fromMM(b),3)+' '+unit+'</text><text x="100" y="35" class="beam-svg-small">ESPESOR t = '+fmt(fromMM(t),3)+' '+unit+' · PRESIÓN p = '+fmt(p,3)+' kPa</text><text x="110" y="328" class="beam-svg-small">Eje +X → · Eje +Y ↓ en planta · Bordes de color azul = apoyos continuos</text></svg>';
 }
 const details=(name,rows)=>'<h3>'+name+'</h3><div class="beam-detail-grid">'+rows.map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join("")+'</div>';
 function graph(r){
  const pts=r.deflectionProfile,max=Math.max(1e-12,...pts.map(p=>Math.abs(p.deflectionMm))),path=pts.map((p,i)=>(i?"L":"M")+(35+820*i/40).toFixed(2)+" "+(95-70*p.deflectionMm/max).toFixed(2)).join(" ");
  return '<div class="beam-plot"><b>Flecha sobre línea central · y = b/2</b><svg viewBox="0 0 900 185" aria-label="Perfil de deflexión de la placa"><line x1="35" y1="95" x2="855" y2="95" class="beam-plot-axis"/><path d="'+path+'" class="beam-plot-line"/><text x="35" y="16" class="beam-plot-label">Flecha máxima: '+fmt(fromMM(r.maxDeflection.deflectionMm),4)+' '+unit+'</text><text x="35" y="177" class="beam-plot-label">x = 0</text><text x="855" y="177" text-anchor="end" class="beam-plot-label">x = a</text></svg></div>';
 }
 function render(r){
  const g=r.geometry,v=r.result,s=r.maxStress,c=r.center,w=r.maxDeflection,lengthScale=unit==="mm"?1:25.4;
  const resultText=r.result.withinTheory?(v.stressPass&&v.deflectionPass?"pass":"warn"):"warn";
  const metric=(name,value)=>'<div><span>'+name+'</span><b>'+value+'</b></div>';
  $("#plResult").innerHTML='<div class="result-title"><span class="eyebrow">PLACA DELGADA · '+(r.input.loadRegion==="patch"?"CARGA RECTANGULAR PARCIAL":"PRESIÓN EN TODA LA PLACA")+' · CUATRO BORDES APOYADOS</span><h2 class="'+resultText+'">'+v.status+'</h2></div><p class="hint">Este resultado NO evalúa la resistencia de los apoyos ni una unión real. Los máximos de esfuerzo son valores muestreados en una malla.</p><div class="result-metrics">'+metric("Flecha máxima",fmt(fromMM(w.deflectionMm),4)+" "+unit)+metric("Von Mises máximo muestreado",fmt(s.vonMisesMPa,3)+" MPa")+metric("Utilización por esfuerzo",fmt(v.stressUtilization,1)+" %")+metric("Utilización por flecha",fmt(v.deflectionUtilization,1)+" %")+'</div>'+details("Geometría y carga",[["Longitud a",fmt(fromMM(r.input.lengthMm),3)+" "+unit],["Ancho b",fmt(fromMM(r.input.widthMm),3)+" "+unit],["Espesor t",fmt(fromMM(r.input.thicknessMm),3)+" "+unit],["Área",fmt(g.areaMm2/(lengthScale**2),3)+" "+unit+"²"],["Área cargada",fmt(g.loadedAreaMm2/(lengthScale**2),3)+" "+unit+"²"],["Carga total equivalente",fmt(g.totalLoadN,3)+" N"],["Región de carga",r.input.loadRegion==="patch"?"X "+fmt(fromMM(r.input.patch.x1),2)+"–"+fmt(fromMM(r.input.patch.x2),2)+" "+unit+" · Y "+fmt(fromMM(r.input.patch.y1),2)+"–"+fmt(fromMM(r.input.patch.y2),2)+" "+unit:"Toda la placa"],["Rigidez a flexión D",fmt(g.rigidityNmm,3)+" N·mm"],["Relación lado menor / t",fmt(g.thinness,3)],["Coeficiente de Poisson",fmt(r.input.poisson,4)]])+details("Momentos y esfuerzos",[["Momento Mx al centro",fmt(c.momentX_N,3)+" N"],["Momento My al centro",fmt(c.momentY_N,3)+" N"],["Momento Mxy al centro",fmt(c.twistingMoment_N,3)+" N"],["Esfuerzo σx al centro",fmt(c.sigmaXMPa,3)+" MPa"],["Esfuerzo σy al centro",fmt(c.sigmaYMPa,3)+" MPa"],["Von Mises máximo muestreado",fmt(s.vonMisesMPa,3)+" MPa"],["Ubicación esfuerzo máximo · x",fmt(fromMM(s.x),3)+" "+unit],["Ubicación esfuerzo máximo · y",fmt(fromMM(s.y),3)+" "+unit]])+details("Criterios y límites",[["Esfuerzo admisible Fy/FS",fmt(v.allowableStressMPa,3)+" MPa"],["Flecha admisible L/n",fmt(fromMM(v.allowableDeflectionMm),4)+" "+unit],["Esfuerzo",v.stressPass?"CUMPLE":"NO CUMPLE"],["Flecha",v.deflectionPass?"CUMPLE":"NO CUMPLE"],["Teoría de placa delgada",v.thinPlateValid?"APLICABLE · lado menor/t ≥ 20":"FUERA DE ALCANCE"],["Pequeñas deflexiones",v.smallDeflectionValid?"APLICABLE · w/t ≤ 0.5":"FUERA DE ALCANCE"]])+graph(r)+'<h3>Limitaciones y advertencias</h3><div class="chain-warnings">'+r.warnings.map(item=>'<p>• '+esc(item)+'</p>').join("")+'</div>';
 }
 function invalidate(){last=null;$("#plError").hidden=true;$("#plResult").innerHTML='<div class="chain-result-empty">RESULTADOS DESACTUALIZADOS. Los datos cambiaron; pulsa <b>Calcular y verificar</b>.</div>';}
 function calculate(){try{last=analyzePlate(input());$("#plError").hidden=true;render(last);notify("Cálculo de placa rectangular actualizado.");}catch(e){last=null;$("#plError").hidden=false;$("#plError").textContent=e.message;$("#plResult").innerHTML='<div class="chain-result-empty">Cálculo NO EVALUABLE. Revisa geometría, presión y propiedades.</div>';}}
 function changeUnit(next){if(next===unit)return;unit=next;pairs.forEach(([id,k])=>$("#"+id).value=display(k));root.querySelectorAll(".pl-unit").forEach(el=>el.textContent=unit);$("#plMM").classList.toggle("active",unit==="mm");$("#plIN").classList.toggle("active",unit==="in");drawing();if(last)render(last);}
 function changeMode(next){if(mode===next)return;mode=next;if(mode==="guided"){$("#plLoadRegion").value="full";$("#plPatchFields").hidden=true;}$("#plAdvancedFields").hidden=mode!=="advanced";$("#plGuided").classList.toggle("active",mode==="guided");$("#plAdvanced").classList.toggle("active",mode==="advanced");invalidate();drawing();}
 pairs.forEach(([id,k])=>$("#"+id).addEventListener("input",()=>{read(k,id);invalidate();drawing();}));
 ["plPressure","plE","plFy","plNu","plFS"].forEach(id=>$("#"+id).addEventListener("input",()=>{invalidate();drawing();}));
 $("#plLoadRegion").addEventListener("change",()=>{if($("#plLoadRegion").value==="patch"&&mode!=="advanced")changeMode("advanced");$("#plPatchFields").hidden=$("#plLoadRegion").value!=="patch";invalidate();drawing();});
 ["plLimit","plTerms"].forEach(id=>$("#"+id).addEventListener("change",()=>invalidate()));
 addLibraryOptions($("#plMaterial"));
 const linkedChoice=sharedSelectionFor();
 if(linkedChoice){
   const m=linkedMaterial(linkedChoice);
   if(m&&[...$("#plMaterial").options].some(o=>o.value===linkedChoice)){
     $("#plMaterial").value=linkedChoice;$("#plE").value=materialInputNumber(m.E,3);$("#plFy").value=materialInputNumber(m.Fy,3);$("#plNu").value=materialInputNumber(m.nu);
     const note=document.createElement("p");note.id="plLibraryNote";note.className="hint";note.textContent=linkedTrace(m);$("#plMaterial").closest("label").after(note);
   }
 }
 $("#plMaterial").addEventListener("change",()=>{
   const linked=linkedMaterial($("#plMaterial").value),m=linked||plateMaterials.find(e=>e.id===$("#plMaterial").value);
   if(linked){setSharedMaterial(linked);$("#plE").value=materialInputNumber(linked.E,3);$("#plFy").value=materialInputNumber(linked.Fy,3);$("#plNu").value=materialInputNumber(linked.nu);}
   else if(m&&m.id!=="custom"){$("#plE").value=m.EMPa;$("#plFy").value=m.FyMPa;$("#plNu").value=m.nu;}
   $("#plLibraryNote")?.remove();
   if(linked){const note=document.createElement("p");note.id="plLibraryNote";note.className="hint";note.textContent=linkedTrace(linked);$("#plMaterial").closest("label").after(note);}
   invalidate();drawing();
 });
 $("#plMM").addEventListener("click",()=>changeUnit("mm"));$("#plIN").addEventListener("click",()=>changeUnit("in"));$("#plGuided").addEventListener("click",()=>changeMode("guided"));$("#plAdvanced").addEventListener("click",()=>changeMode("advanced"));$("#plCalculate").addEventListener("click",calculate);
 installFieldHelp(root,{
  plLength:{title:"Longitud a",body:"Dimensión de la placa en dirección X. Los cuatro bordes completos están simplemente apoyados."},
  plWidth:{title:"Ancho b",body:"Dimensión de la placa en dirección Y."},
  plThickness:{title:"Espesor t",body:"Espesor constante. El modelo delgado requiere que el lado menor dividido entre t sea al menos 20."},
  plMaterial:{title:"Material",body:"Elige las constantes E, Fy y ν de referencia o captura una ficha técnica en Avanzado."},
  plPressure:{title:"Presión superficial",body:"Presión normal uniforme en kPa aplicada a toda la superficie en Guiado o a un parche rectangular en Avanzado. 1 kPa = 0.001 N/mm²."},
  plLoadRegion:{title:"Zona de aplicación de presión",body:"En Avanzado puedes aplicar una presión constante a un rectángulo dentro de la placa. La solución Navier usa todos los armónicos necesarios de la serie doble."},plPatchX1:{title:"Inicio X de presión",body:"Coordenada X de inicio de la zona cargada; debe estar dentro de la placa."},plPatchX2:{title:"Fin X de presión",body:"Coordenada X final mayor que X1 y menor o igual que a."},plPatchY1:{title:"Inicio Y de presión",body:"Coordenada Y de inicio de la zona cargada."},plPatchY2:{title:"Fin Y de presión",body:"Coordenada Y final mayor que Y1 y menor o igual que b."},plSupport:{title:"Bordes simplemente apoyados",body:"Todos los puntos de los cuatro bordes tienen desplazamiento transversal w=0 y permiten giro. No es un apoyo en cuatro esquinas."},
  plE:{title:"Módulo de Young E",body:"Rigidez elástica en MPa utilizada en D = Et³/(12(1−ν²))."},
  plFy:{title:"Fluencia Fy",body:"Límite de fluencia en MPa para un criterio orientativo de esfuerzo admisible Fy/FS."},
  plNu:{title:"Poisson ν",body:"Coeficiente de Poisson para material isótropo. Debe estar entre 0 y 0.5, sin incluir 0.5."},
  plFS:{title:"Factor FS",body:"FS de esfuerzo de fluencia para evaluación preliminar, sin equivalencia automática a normativas."},
  plLimit:{title:"Límite de flecha",body:"Usa el lado menor dividido entre n, como criterio de servicio propuesto."},
  plTerms:{title:"Armónicos",body:"Armónico máximo de la serie Navier: para presión sobre toda la placa intervienen solamente índices impares, mientras que una zona rectangular requiere también índices pares. Aumenta el valor para comprobar convergencia."}
 });
 drawing();
}
