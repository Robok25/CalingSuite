import {addLibraryOptions,linkedMaterial,sharedSelectionFor,setSharedMaterial,linkedTrace,getSharedMaterial,materialInputNumber} from "./material-link.mjs";
import {analyzeColumn,columnSupportTypes,columnMaterials} from "./columns.mjs";
import {installFieldHelp} from "./field-help.js";
const fmt=(v,d=2)=>{const n=Number(Number(v).toFixed(d));return(n===0?0:n).toLocaleString("es-MX",{minimumFractionDigits:d,maximumFractionDigits:d});};
const inp=v=>Number.isFinite(v)?String(Number(v.toFixed(4))):"";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function mountColumns(root,notify=()=>{}){
 root._columnsController?.abort();root._columnsController=new AbortController();
 let unit="mm",mode="guided",last=null,exact={length:2000,width:50,height:50,diameter:50,thickness:3,area:2500,ix:520833.3333333333,iy:520833.3333333333};
 const defaults={rectangle:["width","height"],circle:["diameter"],tube:["width","height","thickness"],manual:["area","ix","iy"]};
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / ESTRUCTURAS</div><h1 class="view-title">Columnas y pandeo</h1><p class="view-copy">Predimensionamiento de elementos rectos en compresión axial centrada: esbeltez, Euler y resistencia preliminar a pandeo flexional global.</p></div><span class="banner-tag">MÓDULO 11</span></div>
 <div class="mechanical-banner"><div><b>Alcance · verificación parcial</b><p>Revisión de pandeo flexional global en ambos ejes con carga axial concéntrica y curvas de resistencia AISC E3 en ASD. No reemplaza el diseño estructural completo, ni evalúa pandeo local ni momentos.</p></div><span class="banner-tag">NO ES DISEÑO COMPLETO</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button id="clGuided" class="unit-option active" type="button">Guiado</button><button id="clAdvanced" class="unit-option" type="button">Avanzado</button></div><span>Unidades de longitud</span><div class="unit-switch"><button id="clMM" class="unit-option active" type="button">mm</button><button id="clIN" class="unit-option" type="button">in</button></div><small>Carga en kN · esfuerzos en MPa · hasta 4 decimales de captura</small></div>
 <div class="beam-layout">
 <section class="panel"><div class="section-head"><h2>01 · Geometría y material</h2><small>ENTRADAS</small></div>
 <div class="field-grid bearing-fields cl-fields cl-main-fields">
  <label>Longitud no arriostrada L <span class="cl-length-unit">mm</span><input id="clLength" type="number" min=".0001" step="any" value="2000"></label>
  <label>Tipo de sección <span>GEOMETRÍA</span><select id="clSection"><option value="rectangle">Rectangular maciza</option><option value="circle">Redonda maciza</option><option value="tube">PTR rectangular · idealizado</option><option value="manual">Perfil comercial · propiedades manuales</option></select></label>
  <label>Material <span>REFERENCIA · CONFIRMAR</span><select id="clMaterial">${columnMaterials.map(m=>'<option value="'+m.id+'">'+esc(m.label)+'</option>').join("")}</select></label>
 </div>
 <div class="field-grid bearing-fields cl-fields" id="clSectionFields"></div>
 <p class="hint">La geometría define el área, las inercias Ix/Iy y los radios de giro. En secciones no macizas se requiere comprobar también pandeo local; aquí NO se realiza esa comprobación.</p>
 <div class="beam-advanced" id="clAdvancedFields" hidden><div class="section-head"><h2>02 · Propiedades y resistencia</h2><small>AVANZADO</small></div>
 <div class="field-grid bearing-fields cl-fields cl-advanced-fields">
  <label>Módulo de elasticidad E <span>MPa · EDITABLE</span><input id="clE" type="number" min=".01" step="any" value="200000"></label>
  <label>Fluencia Fy <span>MPa · EDITABLE</span><input id="clFy" type="number" min=".01" step="any" value="250"></label>
  <label>Factor ASD Ωc <span>AISC E1 · EDITABLE</span><input id="clOmega" type="number" min="1" step="any" value="1.67"></label>
  <label>Factor efectivo Kx <span>PANDEO EN EJE X</span><input id="clKx" type="number" min=".01" step="any" value="1"></label>
  <label>Factor efectivo Ky <span>PANDEO EN EJE Y</span><input id="clKy" type="number" min=".01" step="any" value="1"></label>
 </div><p class="hint">E, Fy, Kx, Ky y Ωc deben justificarse con ficha técnica, arriostramiento y norma del proyecto. K de apoyos clásicos es idealizado y no se calcula automáticamente de la rigidez de marco.</p></div>
 </section>
 <section class="panel"><div class="section-head"><h2>03 · Apoyos y carga axial</h2><small>COMPRESIÓN</small></div>
 <div class="field-grid bearing-fields cl-fields cl-support-fields">
  <label>Condiciones en extremos <span>TIPO DE APOYO</span><select id="clSupport">${columnSupportTypes.map(t=>'<option value="'+t.id+'">'+esc(t.label)+'</option>').join("")}</select></label>
  <label>Carga axial de compresión P <span>kN · SIN MOMENTOS</span><input id="clLoad" type="number" step="any" min="0" value="50"></label>
 </div>
 <p id="clSupportNote" class="hint"></p>
 <p class="hint">La carga se aplica por el centroide, sin flexión ni excentricidad. No uses esta calculadora para un puntal con carga lateral, desplazamiento de marco o interacción de fuerza axial y momento.</p>
 </section>
 <section class="panel beam-action"><div><b>Modelo de cálculo</b><p>Pcr = π²EI/(KL)²; se compara por ambos ejes y se calcula además Fcr con la curva AISC E3. La capacidad ASD se determina con Ωc.</p></div><button id="clCalculate" type="button" class="primary-btn">CALCULAR Y VERIFICAR ↗</button><div id="clError" class="chain-error" role="alert" hidden></div></section>
 <section class="panel beam-visual"><div class="section-head"><h2>04 · Esquema de la columna</h2><small>IDEALIZADO · CON COTAS</small></div><div id="clDrawing" class="beam-diagram"></div><p class="hint">Esquema idealizado de compresión axial, longitud L y condición de extremo. La deformada esquemática no es una predicción de desplazamiento ni representa la forma exacta de cada apoyo.</p></section>
 </div>
 <section class="panel beam-results" id="clResults"><div class="section-head"><h2>05 · Resultados del análisis</h2><small>VERIFICACIÓN PARCIAL</small></div><div id="clResult"><div class="chain-result-empty">Introduce los datos y pulsa <b>Calcular y verificar</b>.</div></div></section>
 <section class="panel beam-method"><div class="section-head"><h2>06 · Método, hipótesis y referencias</h2><small>TRAZABILIDAD</small></div>
 <p><b>Geometría:</b> rₓ = √(Iₓ/A), rᵧ = √(Iᵧ/A); esbeltez λ = KL/r. <b>Euler:</b> Fe = π²E/λ²; Pcr = Fe·A.</p>
 <p><b>Resistencia axial aproximada AISC E3:</b> para Fy/Fe ≤ 2.25, Fcr = 0.658^(Fy/Fe)·Fy; de lo contrario Fcr = 0.877·Fe. <b>ASD:</b> Pa = Fcr·A/Ωc, Ωc = 1.67 de referencia. Se evalúan ambos ejes y gobierna la capacidad menor.</p>
 <p><b>Fuentes:</b> <a href="https://www.aisc.org/globalassets/aisc/publications/standards/a360-22-spec-and-commentary.pdf" target="_blank" rel="noopener noreferrer">ANSI/AISC 360-22 · Capítulos E1 y E3</a> — miembros a compresión y pandeo flexional. La condición de apoyo se introduce mediante K, basado en hipótesis ideales; revisar las conexiones y los arriostramientos reales.</p>
 <p class="hint">No incluye elementos delgados esbeltos/pandeo local (AISC E7), torsión y flexotorsión (AISC E4), esfuerzo combinado (capítulo H), segundo orden, pandeo lateral del marco, imperfecciones, uniones, corrosión ni cargas dinámicas. No considerar el resultado CUMPLE como aprobación de la columna completa.</p></section>`;
 const $=id=>root.querySelector(id),fromMM=n=>unit==="mm"?n:n/25.4,toMM=n=>unit==="mm"?Number(n):Number(n)*25.4;
 const geomFields={
  rectangle:[["width","Ancho b"],["height","Alto h"]],
  circle:[["diameter","Diámetro d"]],
  tube:[["width","Ancho exterior b"],["height","Alto exterior h"],["thickness","Espesor t"]],
  manual:[["area","Área A · mm²"],["ix","Inercia Iₓ · mm⁴"],["iy","Inercia Iᵧ · mm⁴"]]
 };
 const fieldIds={length:"clLength",width:"clWidth",height:"clHeight",diameter:"clDiameter",thickness:"clThickness",area:"clArea",ix:"clIx",iy:"clIy"};
 const unitFactor=key=>["area"].includes(key)?(unit==="mm"?1:25.4**2):["ix","iy"].includes(key)?(unit==="mm"?1:25.4**4):(unit==="mm"?1:25.4);
 const displayed=(key)=>inp(exact[key]/unitFactor(key));
 function readLength(key){const el=$("#"+fieldIds[key]);if(!el)return;if(el.value===""){exact[key]=NaN;return;}if(el.value!==displayed(key))exact[key]=Number(el.value)*unitFactor(key);}
 function geometryFields(){const section=$("#clSection").value;
  $("#clSectionFields").innerHTML=geomFields[section].map(([key,label])=>'<label>'+esc(label)+' <span class="cl-geometry-unit">'+(key==="area"?unit+"²":key==="ix"||key==="iy"?unit+"⁴":unit)+'</span><input id="'+fieldIds[key]+'" type="number" step="any" value="'+displayed(key)+'"></label>').join("");
  geomFields[section].forEach(([key])=>$("#"+fieldIds[key]).addEventListener("input",()=>{readLength(key);invalidate();drawing();}));
  installFieldHelp(root,{clWidth:{title:"Dimensión b",body:"Ancho de sección. Se utiliza para área e inercia respecto de ambos ejes."},clHeight:{title:"Dimensión h",body:"Alto de sección. El eje débil controla cuando la inercia es menor."},clDiameter:{title:"Diámetro",body:"Diámetro exterior de barra circular maciza."},clThickness:{title:"Espesor de pared",body:"Espesor nominal de PTR idealizado sin radios. Es imprescindible comprobar pandeo local y espesor efectivo por norma."},clArea:{title:"Área A",body:"Área transversal de catálogo, en unidad al cuadrado."},clIx:{title:"Inercia Ix",body:"Momento de inercia geométrico respecto al eje X, unidad a la cuarta."},clIy:{title:"Inercia Iy",body:"Momento de inercia geométrico respecto al eje Y, unidad a la cuarta."} ,...fixedHelpDefinitions});
 }
 function makeInput(){
  return{lengthMm:exact.length,section:$("#clSection").value,widthMm:exact.width,heightMm:exact.height,diameterMm:exact.diameter,thicknessMm:exact.thickness,areaMm2:exact.area,inertiaXmm4:exact.ix,inertiaYmm4:exact.iy,support:$("#clSupport").value,Kx:$("#clKx").value,Ky:$("#clKy").value,EMPa:$("#clE").value,FyMPa:$("#clFy").value,omega:$("#clOmega").value,loadKN:$("#clLoad").value};
 }
 function drawing(){let p;try{p=analyzeColumn(makeInput());}catch(e){$("#clDrawing").innerHTML='<div class="chain-result-empty">'+esc(e.message)+'</div>';return;}
  const support=$("#clSupport").value,lengthLabel=fmt(fromMM(exact.length),3)+" "+unit;
  const top=support==="fixed"||support==="fixed-pinned"?"empotrado":support==="cantilever"?"libre":"articulado";
  const bottom=support==="pinned"||support==="fixed-pinned"?"articulado":"empotrado";
  const cap=type=>type==="empotrado"?'<path d="M360 49 H480 M360 54 l10 -10 m5 10 l10 -10 m5 10 l10 -10 m5 10 l10 -10 m5 10 l10 -10" stroke="#97adbb" stroke-width="2"/>':type==="articulado"?'<polygon points="420,45 400,60 440,60" fill="#597989" stroke="#b9cfda"/>':"";
  const bottomSymbol=bottom==="empotrado"?'<path d="M360 260 H480 M360 260 l10 12 m5 -12 l10 12 m5 -12 l10 12 m5 -12 l10 12 m5 -12 l10 12" stroke="#97adbb" stroke-width="2"/>':'<polygon points="420,263 394,281 446,281" fill="#597989" stroke="#b9cfda"/>';
  $("#clDrawing").innerHTML='<svg viewBox="0 0 840 310" role="img" aria-label="Columna bajo carga axial"><defs><marker id="clArrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#ff985d"/></marker></defs><line x1="420" y1="35" x2="420" y2="270" stroke="#607889" stroke-dasharray="4 6"/><rect x="410" y="63" width="20" height="197" rx="3" fill="#8da4b4" stroke="#d8e5ee" stroke-width="2"/><path d="M420 3 V45" stroke="#ff985d" stroke-width="3" marker-end="url(#clArrow)"/><text x="447" y="28" class="beam-svg-label">P = '+fmt(Number($("#clLoad").value||0),2)+' kN</text><path d="M365 65 V260 M360 65 H370 M360 260 H370" stroke="#8da5b5" stroke-width="1.5"/><text x="348" y="172" text-anchor="end" class="beam-svg-label">L = '+lengthLabel+'</text>'+cap(top)+bottomSymbol+'<text x="480" y="95" class="beam-svg-small">Superior: '+esc(top)+'</text><text x="480" y="251" class="beam-svg-small">Inferior: '+esc(bottom)+'</text><text x="80" y="297" class="beam-svg-small">Esquema idealizado · Kx = '+fmt(Number($("#clKx").value||0),3)+' · Ky = '+fmt(Number($("#clKy").value||0),3)+' · Sección: '+esc($("#clSection").selectedOptions[0].text)+'</text></svg>';
 }
 const details=(title,rows)=>'<h3>'+title+'</h3><div class="beam-detail-grid">'+rows.map(([label,value])=>'<div><span>'+label+'</span><b>'+value+'</b></div>').join("")+'</div>';
 function render(r){const g=r.geometry,c=r.critical,q=r.result,areaUnit=unit==="mm"?1:25.4**2,inertiaUnit=areaUnit*areaUnit;
 const metric=(label,value)=>'<div><span>'+label+'</span><b>'+value+'</b></div>';
 $("#clResult").innerHTML='<div class="result-title"><span class="eyebrow">VERIFICACIÓN PARCIAL · PANDEO FLEXIONAL GLOBAL</span><h2 class="'+(q.passes?"pass":"warn")+'">'+q.status+'</h2></div><p class="hint">La columna completa NO está evaluada: comprobar pandeo local, flexotorsional, excentricidad, arriostramiento y conexiones.</p><div class="result-metrics">'+metric("Carga de diseño P",fmt(q.loadKN,3)+" kN")+metric("Capacidad ASD mínima",fmt(q.allowableKN,3)+" kN")+metric("Utilización",fmt(q.utilization,1)+" %")+metric("Eje que gobierna",q.axis)+'</div>'+details("Geometría y material",[["Sección",r.input.sectionLabel],["Área A",fmt(g.areaMm2/areaUnit,3)+" "+unit+"²"],["Inercia Ix",fmt(g.inertiaXmm4/inertiaUnit,3)+" "+unit+"⁴"],["Inercia Iy",fmt(g.inertiaYmm4/inertiaUnit,3)+" "+unit+"⁴"],["Radio de giro rx",fmt(g.radiusXmm/(unit==="mm"?1:25.4),3)+" "+unit],["Radio de giro ry",fmt(g.radiusYmm/(unit==="mm"?1:25.4),3)+" "+unit],["Longitud efectiva Kx·L",fmt(g.effectiveLengthXmm/(unit==="mm"?1:25.4),3)+" "+unit],["Longitud efectiva Ky·L",fmt(g.effectiveLengthYmm/(unit==="mm"?1:25.4),3)+" "+unit],["E",fmt(r.input.EMPa,2)+" MPa"],["Fy",fmt(r.input.FyMPa,2)+" MPa"],["Kx",fmt(r.input.Kx,3)],["Ky",fmt(r.input.Ky,3)],["Ωc",fmt(r.input.omega,3)]])+details("Pandeo y resistencia por eje",r.axes.flatMap(a=>[["Esbeltez KL/r · "+a.axis,fmt(a.slenderness,3)],["Fe · "+a.axis,fmt(a.FeMPa,3)+" MPa"],["Pcr Euler · "+a.axis,fmt(a.eulerKN,3)+" kN"],["Fcr AISC E3 · "+a.axis,fmt(a.FcrMPa,3)+" MPa"],["Capacidad ASD · "+a.axis,fmt(a.allowableKN,3)+" kN"],["Régimen · "+a.axis,a.regime]]))+details("Verificación",[["Carga aplicada",fmt(q.loadKN,3)+" kN"],["Esfuerzo axial P/A",fmt(q.stressMPa,3)+" MPa"],["Carga crítica mínima Euler",fmt(q.eulerCriticalKN,3)+" kN · referencia elástica"],["Resistencia nominal",fmt(q.nominalKN,3)+" kN"],["Margen de capacidad",q.margin===null?"No definido (P=0)":fmt(q.margin,3)+" ×"],["Resultado global flexional",q.passes?"CUMPLE":"NO CUMPLE"]])+'<h3>Limitaciones obligatorias</h3><div class="chain-warnings">'+r.warnings.map(t=>'<p>• '+esc(t)+'</p>').join("")+'</div>';
 }
 function invalidate(){last=null;$("#clResult").innerHTML='<div class="chain-result-empty">RESULTADOS DESACTUALIZADOS. Los datos cambiaron. Pulsa <b>Calcular y verificar</b> para actualizar.</div>';$("#clError").hidden=true;}
 function calculate(){try{last=analyzeColumn(makeInput());render(last);$("#clError").hidden=true;notify("Pandeo global actualizado.");}catch(e){last=null;$("#clError").textContent=e.message;$("#clError").hidden=false;$("#clResult").innerHTML='<div class="chain-result-empty">Cálculo NO EVALUABLE. Corrige las entradas indicadas.</div>';}}
 function showSupport(){const preset=columnSupportTypes.find(t=>t.id===$("#clSupport").value);$("#clSupportNote").textContent=preset.description+" K ideal propuesto = "+preset.K+"; valida el arriostramiento real.";}
 function changeUnit(next){if(next===unit)return;unit=next;$("#clMM").classList.toggle("active",unit==="mm");$("#clIN").classList.toggle("active",unit==="in");$("#clLength").value=displayed("length");root.querySelectorAll(".cl-length-unit").forEach(n=>n.textContent=unit);geometryFields();drawing();if(last)render(last);}
 function setMode(next){mode=next;$("#clGuided").classList.toggle("active",mode==="guided");$("#clAdvanced").classList.toggle("active",mode==="advanced");$("#clAdvancedFields").hidden=mode!=="advanced";}
 $("#clSection").addEventListener("change",()=>{geometryFields();invalidate();drawing();});
 $("#clLength").addEventListener("input",()=>{readLength("length");invalidate();drawing();});
 $("#clSupport").addEventListener("change",()=>{$("#clKx").value=$("#clKy").value=columnSupportTypes.find(t=>t.id===$("#clSupport").value).K;showSupport();invalidate();drawing();});
 addLibraryOptions($("#clMaterial"),{onlyStructural:true});
 const activeMaterial=getSharedMaterial(),linkedChoice=sharedSelectionFor(true);
 if(activeMaterial&&!linkedChoice){
   let msg=document.createElement("p");msg.id="clLibraryNote";msg.className="hint";
   msg.textContent="La selección global ("+activeMaterial.name+") no se aplicó: este modelo AISC E3 está limitado a aceros estructurales A36, A572 Gr.50 y A992. Conserva la selección estructural local.";
   $("#clMaterial").closest("label").after(msg);
 }else if(linkedChoice){
   const m=linkedMaterial(linkedChoice);
   if(m&&[...$("#clMaterial").options].some(o=>o.value===linkedChoice)){
     $("#clMaterial").value=linkedChoice;$("#clE").value=materialInputNumber(m.E,3);$("#clFy").value=materialInputNumber(m.Fy,3);
     const msg=document.createElement("p");msg.id="clLibraryNote";msg.className="hint";msg.textContent=linkedTrace(m);$("#clMaterial").closest("label").after(msg);
   }
 }
 $("#clMaterial").addEventListener("change",()=>{
   const linked=linkedMaterial($("#clMaterial").value),m=linked||columnMaterials.find(t=>t.id===$("#clMaterial").value);
   if(linked){setSharedMaterial(linked);$("#clE").value=materialInputNumber(linked.E,3);$("#clFy").value=materialInputNumber(linked.Fy,3);}
   else if(m&&m.id!=="custom"){$("#clE").value=m.EMPa;$("#clFy").value=m.FyMPa;}
   $("#clLibraryNote")?.remove();
   if(linked){const msg=document.createElement("p");msg.id="clLibraryNote";msg.className="hint";msg.textContent=linkedTrace(linked);$("#clMaterial").closest("label").after(msg);}
   invalidate();drawing();
 });
 ["clE","clFy","clOmega","clKx","clKy","clLoad"].forEach(id=>$("#"+id).addEventListener("input",()=>{invalidate();drawing();}));
 $("#clGuided").addEventListener("click",()=>setMode("guided"));$("#clAdvanced").addEventListener("click",()=>setMode("advanced"));
 $("#clMM").addEventListener("click",()=>changeUnit("mm"));$("#clIN").addEventListener("click",()=>changeUnit("in"));$("#clCalculate").addEventListener("click",calculate);
 const fixedHelpDefinitions={clLength:{title:"Longitud no arriostrada L",body:"Distancia de la columna entre puntos que impiden su desplazamiento lateral en el eje estudiado. El modelo aplica un K común a ambos ejes."},clSection:{title:"Sección transversal",body:"Rectángulo macizo, círculo, PTR idealizado o propiedades reales de catálogo. La inercia menor suele gobernar."},clMaterial:{title:"Material",body:"Propiedades propuestas E y Fy; comprobar composición, condición de suministro y especificación del perfil."},clSupport:{title:"Condiciones de extremo",body:"Idealizaciones de K: articulado-articulado=1, empotrado-articulado≈0.7, doble empotramiento ideal=0.5, empotrado-libre=2. Los marcos requieren análisis."},clLoad:{title:"Carga axial P",body:"Carga característica/de servicio de compresión positiva en kN. No mezclar con cargas LRFD factorizadas al verificar ASD."},clE:{title:"Módulo E",body:"Módulo elástico del material en MPa (acero de referencia: 200,000 MPa)."},clFy:{title:"Fy",body:"Límite de fluencia en MPa; se usa en la curva global de columna AISC E3."},clOmega:{title:"Ωc",body:"Factor divisor ASD para la resistencia de compresión; 1.67 como referencia AISC E1."},clKx:{title:"Factor Kx",body:"Factor K para el pandeo en el plano del eje X. Debe justificarse según restricciones y arriostramiento en esa dirección."},clKy:{title:"Factor Ky",body:"Factor K para el pandeo en el plano del eje Y. Puede diferir de Kx cuando los apoyos o arriostramientos son distintos."}};

 geometryFields();showSupport();drawing();
}
