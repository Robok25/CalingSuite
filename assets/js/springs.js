import {calculateCompressionSpring,springMaterialCatalog} from "./springs.mjs";
import {sortCatalog} from "./catalog-presentation.mjs";
import {installFieldHelp} from "./field-help.js";
const fmt=(v,d=2)=>Number(v).toLocaleString("es-MX",{minimumFractionDigits:d,maximumFractionDigits:d});
export function mountSprings(root,notify=()=>{}){
 root._springsController?.abort();const controller=new AbortController();root._springsController=controller;const signal=controller.signal;
 let mode="guided",lastResult=null,unit="mm";
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / ELEMENTOS ELÁSTICOS</div><h1 class="view-title">Resortes</h1><p class="view-copy">Predimensionamiento y verificación estática de resortes helicoidales cilíndricos de compresión.</p></div><span class="banner-tag">MÓDULO 07</span></div>
 <div class="mechanical-banner"><div><b>Alcance de esta etapa</b><p>Resortes de compresión de alambre redondo, sección circular y característica aproximadamente lineal. Extensión, torsión, alambre rectangular y análisis de fatiga se desarrollarán por separado.</p></div><span class="banner-tag">PREDIMENSIONAMIENTO</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" class="unit-option active" id="spGuided">Guiado</button><button type="button" class="unit-option" id="spAdvanced">Avanzado</button></div><span>Unidades</span><div class="unit-switch"><button type="button" class="unit-option active" id="spUnitMM">mm</button><button type="button" class="unit-option" id="spUnitIN">in</button></div><small>Fuerza en N · esfuerzo en MPa · rigidez en N por unidad de longitud</small></div>
 <div class="chain-layout spring-layout">
 <section class="panel shaft-inputs"><div class="section-head"><h2>01 · Datos del resorte</h2><small>ENTRADAS</small></div>
 <p class="chain-intro">Introduce las dimensiones del resorte y la longitud que tendrá instalado. Si no conoces las propiedades del alambre, selecciona un material común; los valores estimados se identifican como tales y pueden editarse en Avanzado.</p>
 <div class="field-grid bearing-fields">
  <label>Material del alambre <span>CATÁLOGO DE REFERENCIA</span><select id="spMaterial"></select></label>
  <label>Diámetro del alambre <span class="spring-length-unit">mm</span><input id="spWire" type="number" min=".1" step="any" value="3"></label>
  <label>Diámetro exterior del resorte <span class="spring-length-unit">mm</span><input id="spOuter" type="number" min=".2" step="any" value="30"></label>
  <label>Espiras activas <span>PROPUESTO · EDITABLE</span><input id="spActive" type="number" min="2" step="1" value="8"></label>
  <label>Longitud libre (sin carga) <span class="spring-length-unit">mm</span><input id="spFree" type="number" min=".1" step="any" value="70"></label>
  <label>Longitud instalada <span class="spring-length-unit">mm</span><input id="spWorking" type="number" min=".1" step="any" value="60"></label>
  <label>Configuración de extremos <span>PROPUESTA</span><select id="spEnds"><option value="squared-ground" selected>Cerrado, escuadrado y rectificado</option><option value="squared">Cerrado / escuadrado</option><option value="plain-ground">Simple rectificado</option><option value="plain">Simple</option></select></label>
  <label>Factor de seguridad objetivo <span>PROPUESTO · EDITABLE</span><input id="spTargetFS" type="number" min=".1" step=".1" value="1.2"></label>
 </div>
 <p class="hint spring-example-note">Los valores iniciales son un ejemplo editable para mostrar el funcionamiento del módulo; sustitúyelos por las dimensiones reales de tu resorte. No representan una selección comercial recomendada.</p>
 <div class="spring-advanced-fields" id="spAdvancedFields" hidden>
  <div class="section-head"><h2>02 · Propiedades y condiciones</h2><small>MODO AVANZADO</small></div>
  <div class="field-grid bearing-fields">
   <label>Módulo de rigidez G <span>MPa</span><input id="spG" type="number" min="1" step="any" value="79300"></label>
   <label>Módulo elástico E <span>MPa</span><input id="spE" type="number" min="1" step="any" value="206000"></label>
   <label>Constante de resistencia A <span>MPa·mmᵐ</span><input id="spA" type="number" min=".1" step="any" value="2060"></label>
   <label>Exponente m <span>—</span><input id="spM" type="number" min=".001" step="any" value=".163"></label>
   <label>Relación de fluencia cortante / Sut <span>—</span><input id="spYieldRatio" type="number" min=".01" max="1" step=".01" value=".45"></label>
   <label>Condición de apoyo <span>PARA CRIBADO DE PANDEO</span><select id="spSupport"><option value="fixed-fixed" selected>Dos superficies planas</option><option value="fixed-pivot">Fijo · articulado</option><option value="pivot-pivot">Articulado · articulado</option><option value="fixed-free">Fijo · extremo libre</option></select></label>
  </div>
  <p class="hint">A y m estiman la resistencia última del alambre según la tabla de referencia. G, E y la relación de fluencia son valores típicos, no certificados del lote. Sustitúyelos por la ficha del proveedor cuando esté disponible.</p>
  <div class="section-head"><h2>Verificación cíclica</h2><small>FATIGA · OPCIONAL · DATOS DOCUMENTADOS</small></div>
  <div class="field-grid bearing-fields"><label>Tipo de trabajo <span>CARGA DEL RESORTE</span><select id="spFatigueMode"><option value="off">Estático / sin datos de fatiga</option><option value="on">Cíclico · criterio Goodman</option></select></label></div>
  <div id="spFatigueFields" hidden><div class="field-grid bearing-fields">
   <label>Fuerza mínima Fmin <span>N</span><input id="spFmin" type="number" min="0" step="any" value="20"></label>
   <label>Fuerza máxima Fmax <span>N</span><input id="spFmax" type="number" min="0" step="any" value="80"></label>
   <label>Resistencia alternante Sse <span>MPa · FICHA DE FATIGA</span><input id="spSse" type="number" min="0" step="any" placeholder="Dato verificado del proveedor"></label>
   <label>Resistencia última en cortante Ssu <span>MPa · FICHA</span><input id="spSsu" type="number" min="0" step="any" placeholder="Dato verificado del material"></label>
  </div><p class="hint">Fmin/Fmax son fuerzas sobre el resorte (N). Se emplea τa = (τmax−τmin)/2 y τm=(τmax+τmin)/2; 1/FS = τa/Sse + τm/Ssu. Sin Sse/Ssu sustentados se declara FATIGA NO EVALUABLE, nunca CUMPLE por defecto. Tampoco calcula vida finita específica en ciclos.</p></div>
 </div>
 <div class="form-actions"><button type="button" class="primary-btn" id="spCalculate">Calcular y verificar</button></div>
 <div id="spError" class="chain-error" hidden></div>
 </section>
 <section class="panel chain-visual-panel"><div class="section-head"><h2>03 · Geometría del resorte</h2><small>ESQUEMA IDEALIZADO</small></div>
 <div class="chain-svg-wrap spring-svg-wrap"><svg id="spDiagram" viewBox="0 0 560 310" role="img" aria-label="Resorte helicoidal de compresión con cotas"></svg></div>
 <div class="chain-visual-legend"><span><i class="chain-dot"></i>Alambre del resorte</span><span><i class="chain-dot chain-dot-metal"></i>Placas de apoyo</span></div>
 </section></div>
 <section class="panel spring-results result-panel" id="spResultsPanel"><div class="section-head"><h2>04 · Resultados del análisis</h2><small>VERIFICACIÓN</small></div>
 <div id="spResult" aria-live="polite"><div class="chain-result-empty">Introduce las dimensiones y pulsa <b>Calcular y verificar</b>.</div></div></section>
 <section class="panel chain-method-panel spring-method-panel"><div class="section-head"><h2>05 · Método, hipótesis y referencias</h2><small>TRAZABILIDAD</small></div>
 <p><b>Rigidez:</b> k = G·d⁴ / (8·D³·Na). Fuerza de trabajo: F = k·(L₀ − L₁).</p>
 <p><b>Esfuerzo:</b> τ = Kw·8FD/(πd³), con Kw = (4C−1)/(4C−4) + 0.615/C. C = D/d. Se evalúa en la longitud instalada y en altura sólida.</p>
 <p><b>Resistencia:</b> Sut = A/dᵐ. La fluencia cortante se estima como 0.45·Sut para A227/A228/A229 y 0.50·Sut para A232/A401. Son estimaciones de referencia, no propiedades garantizadas de compra.</p>
 <p><b>Altura sólida y extremos:</b> se contabilizan las espiras terminales según el tipo seleccionado. La reserva entre longitud instalada y altura sólida se informa para evitar contacto entre espiras.</p>
 <p><b>Estabilidad:</b> cribado de pandeo con la relación de esbeltez y condición de apoyo seleccionada. Es una aproximación y no sustituye el procedimiento completo de EN 13906-1.</p>
 <ul class="chain-ref-list">
  <li><a href="https://www.dinmedia.de/en/standard/din-en-13906-1/189797622" target="_blank" rel="noopener">DIN EN 13906-1:2013-11</a> — cálculo y diseño de resortes helicoidales cilíndricos de compresión de alambre o barra redonda; define condiciones de aplicación geométrica y de fabricación.</li>
  <li><a href="https://ncees.org/wp-content/uploads/2012/11/FE-Ref-9.0_Web.v2.pdf" target="_blank" rel="noopener">NCEES FE Reference Handbook, versión 9.0</a> — ecuaciones de rigidez y esfuerzo de resortes, estimación Sut=A/dᵐ, materiales ASTM y geometría de extremos.</li>
  <li><a href="https://www.govinfo.gov/content/pkg/GOVPUB-D101-PURL-gpo3113/pdf/GOVPUB-D101-PURL-gpo3113.pdf#page=10" target="_blank" rel="noopener">Shigley, Mechanical Engineering Design, 3.ª edición</a> — factor de Wahl y esfuerzo cortante máximo en resortes helicoidales.</li>
  <li><a href="https://www.iso.org/standard/73723.html" target="_blank" rel="noopener">ISO 22705-1:2021</a> — métodos de medición y ensayo de características generales de resortes helicoidales cilíndricos de compresión conformados en frío; excluye ensayos dinámicos.</li>
  <li><a href="https://amesweb.info/MechanicalSprings/compression-spring-formulas.aspx" target="_blank" rel="noopener">AmesWeb · Compression Spring Formulas</a> — relación de cribado de estabilidad frente al pandeo según las condiciones de apoyo.</li>
 </ul>
 <p class="hint">La salida es una verificación estática parcial. Fatiga se evalúa únicamente con datos manuales Sse/Ssu y método Goodman opcional, sin predicción de vida S-N; no evalúa resonancia, relajación, temperatura, corrosión, recubrimientos, tolerancias, tensiones residuales, asentamiento ni efectos de fabricación. La constante de material debe confirmarse con el proveedor. No constituye certificación normativa ni plano de fabricación.</p></section>`;
 const $=s=>root.querySelector(s);
 const toMm=value=>Number(value)*(unit==="in"?25.4:1);
 const lengthValue=(value,d=2)=>fmt(Number(value)/(unit==="in"?25.4:1),d)+" "+unit;
 const rateValue=value=>fmt(Number(value)*(unit==="in"?25.4:1),3)+" N/"+unit;
 installFieldHelp(root,{
  spMaterial:{title:"Material del alambre",body:"El material selecciona una correlación aproximada de resistencia y valores elásticos típicos. Confirma siempre el grado exacto y el certificado del proveedor."},
  spWire:{title:"Diámetro del alambre",body:"Espesor del alambre que forma la hélice. Influye fuertemente en la rigidez y en el esfuerzo del resorte."},
  spOuter:{title:"Diámetro exterior",body:"Medida de borde exterior a borde exterior. El motor resta el diámetro del alambre para obtener el diámetro medio de la hélice."},
  spActive:{title:"Espiras activas",body:"Vueltas que se deforman elásticamente. Las vueltas de los extremos pueden no ser activas y se contabilizan por separado."},
  spFree:{title:"Longitud libre",body:"Longitud total del resorte sin carga axial."},
  spWorking:{title:"Longitud instalada",body:"Longitud del resorte en la condición de trabajo. La diferencia contra la longitud libre es la compresión aplicada."},
  spEnds:{title:"Configuración de extremos",body:"La forma de los extremos cambia las espiras totales y la altura sólida. Rectificado significa que las caras terminales se mecanizan para apoyar planas."},
  spTargetFS:{title:"Factor de seguridad objetivo",body:"Margen propuesto para comparar la resistencia cortante estimada contra el esfuerzo calculado a altura sólida. El valor 1.2 es un punto de partida, no un requisito universal."},
  spG:{title:"Módulo de rigidez G",body:"Mide la rigidez elástica del material ante cortante. Se utiliza en la ecuación de rigidez del resorte."},
  spE:{title:"Módulo elástico E",body:"Mide la rigidez elástica longitudinal. Se utiliza junto con G en el cribado aproximado de pandeo."},
  spA:{title:"Constante A",body:"Constante empírica de la correlación Sut = A/d^m para estimar la resistencia última a tracción del alambre."},
  spM:{title:"Exponente m",body:"Exponente empírico de la correlación de resistencia del material. A y m dependen del tipo de alambre y del sistema de unidades."},
  spYieldRatio:{title:"Relación de fluencia cortante",body:"Fracción aproximada de Sut usada para estimar la resistencia de fluencia a cortante. Depende de la familia de material y no sustituye datos certificados."},
  spFatigueMode:{title:"Comprobación cíclica",body:"Activa el cribado por Goodman solo cuando dispongas de esfuerzos admisibles de fatiga en cortante del material."},spFmin:{title:"Fuerza mínima del ciclo",body:"Fuerza de compresión mínima, en N, en un ciclo repetitivo."},spFmax:{title:"Fuerza máxima del ciclo",body:"Fuerza máxima del ciclo en N, menor que la fuerza que alcanzaría la altura sólida."},spSse:{title:"Resistencia alternante Sse",body:"Resistencia a fatiga en cortante para el número de ciclos, superficie, estado del material y ambiente aplicables; no inventar valores por material."},spSsu:{title:"Resistencia última Ssu",body:"Resistencia última en cortante del alambre verificada con fabricante o ficha técnica. No es la resistencia a tracción Sut."},spSupport:{title:"Condición de apoyo",body:"Describe cómo se apoyan los extremos del resorte. Cambia el cribado de estabilidad frente al pandeo; no sustituye el análisis completo del estándar."}
 });
 const material=()=>springMaterialCatalog.find(m=>m.id===$("#spMaterial").value)||springMaterialCatalog[0];
 function fillMaterial(){
  const m=material();$("#spG").value=m.G;$("#spE").value=m.E;$("#spA").value=m.A;$("#spM").value=m.m;$("#spYieldRatio").value=m.shearYieldRatio;
 }
 $("#spMaterial").innerHTML=sortCatalog(springMaterialCatalog).map(m=>'<option value="'+m.id+'">'+m.name+'</option>').join("");
 $("#spMaterial").addEventListener("change",fillMaterial,{signal});fillMaterial();
 function setMode(next){
  if(mode!==next){lastResult=null;const results=$("#spResult");if(results)results.innerHTML='<div class="chain-result-empty">Cambió el modo de análisis. Pulsa <b>Calcular y verificar</b> para actualizar los resultados.</div>';}
  mode=next;$("#spGuided").classList.toggle("active",mode==="guided");$("#spAdvanced").classList.toggle("active",mode==="advanced");$("#spAdvancedFields").hidden=mode!=="advanced";
 }
 $("#spFatigueMode").addEventListener("change",()=>{$("#spFatigueFields").hidden=$("#spFatigueMode").value!=="on";lastResult=null;$("#spResult").innerHTML='<div class="chain-result-empty">Se cambió el modo cíclico. Pulsa Calcular y verificar.</div>';},{signal});
 ["spFmin","spFmax","spSse","spSsu"].forEach(id=>$("#"+id).addEventListener("input",()=>{lastResult=null;$("#spResult").innerHTML='<div class="chain-result-empty">Parámetros de fatiga modificados. Pulsa Calcular y verificar.</div>';},{signal}));
  $("#spGuided").addEventListener("click",()=>setMode("guided"),{signal});$("#spAdvanced").addEventListener("click",()=>setMode("advanced"),{signal});
 $("#spUnitMM").addEventListener("click",()=>setUnits("mm"),{signal});$("#spUnitIN").addEventListener("click",()=>setUnits("in"),{signal});
 function setUnits(next){
  if(next===unit)return;
  const factor=next==="in"?1/25.4:25.4;
  ["spWire","spOuter","spFree","spWorking"].forEach(id=>{const field=$("#"+id);field.value=String(Number((Number(field.value)*factor).toPrecision(8)));});
  unit=next;$("#spUnitMM").classList.toggle("active",unit==="mm");$("#spUnitIN").classList.toggle("active",unit==="in");
  root.querySelectorAll(".spring-length-unit").forEach(node=>node.textContent=unit);
  if(lastResult)renderResult(lastResult);else drawSpring(readInput());
 }

 function readInput(){
  const m=material();
  return {wireDiameterMm:toMm($("#spWire").value),outerDiameterMm:toMm($("#spOuter").value),activeCoils:$("#spActive").value,freeLengthMm:toMm($("#spFree").value),workingLengthMm:toMm($("#spWorking").value),endType:$("#spEnds").value,targetSafetyFactor:$("#spTargetFS").value,
   shearModulusMPa:mode==="advanced"?$("#spG").value:m.G,elasticModulusMPa:mode==="advanced"?$("#spE").value:m.E,
   tensileA:mode==="advanced"?$("#spA").value:m.A,tensileExponent:mode==="advanced"?$("#spM").value:m.m,shearYieldRatio:mode==="advanced"?$("#spYieldRatio").value:m.shearYieldRatio,materialMinWireMm:m.minWireMm,materialMaxWireMm:m.maxWireMm,
   supportCondition:mode==="advanced"?$("#spSupport").value:"fixed-fixed",fatigueEnabled:mode==="advanced"&&$("#spFatigueMode").value==="on",fatigueMinForceN:$("#spFmin").value,fatigueMaxForceN:$("#spFmax").value,fatigueEnduranceShearMPa:$("#spSse").value,fatigueUltimateShearMPa:$("#spSsu").value};
 }
 function drawSpring(input,result=null){
  const d=Number(input.wireDiameterMm),Do=Number(input.outerDiameterMm),L=Number(input.freeLengthMm),Na=Number(input.activeCoils);
  if(!(d>0&&Do>2*d&&L>0&&Na>=2)){ $("#spDiagram").innerHTML='<text x="280" y="155" fill="#9aabb8" text-anchor="middle" font-size="13">Geometría pendiente de datos válidos</text>';return; }
  const top=35,bottom=260,center=270,width=Math.min(150,Do*2.2),amp=width/2-d*1.1,turns=Na+2,steps=Math.max(80,Math.ceil(turns*24));
  let path="";
  for(let i=0;i<=steps;i++){const t=i/steps,x=center+amp*Math.sin(t*turns*2*Math.PI),y=top+t*(bottom-top);path+=(i?" L ":"M ")+x.toFixed(2)+" "+y.toFixed(2);}
  const installed=result?result.geometry.workingLengthMm:null,solid=result?result.geometry.solidHeightMm:null;
  $("#spDiagram").innerHTML='<path d="M 105 22 H 435 M 105 22 V 34 M 435 22 V 34" stroke="#7890a2" stroke-width="3"/>'+
   '<path d="M 105 272 H 435 M 105 260 V 272 M 435 260 V 272" stroke="#7890a2" stroke-width="3"/>'+
   '<path d="'+path+'" fill="none" stroke="#f59a61" stroke-width="'+Math.max(3,d*1.6)+'" stroke-linecap="round"/>'+
   '<path d="M 455 '+top+' V '+bottom+' M 448 '+top+' H 462 M 448 '+bottom+' H 462" stroke="#91a7b8" fill="none"/>'+
   '<text x="468" y="151" fill="#dce5ec" font-size="11">L₀ '+lengthValue(L)+'</text>'+
   '<path d="M 105 286 H 435 M 105 280 V 292 M 435 280 V 292" stroke="#91a7b8" fill="none"/>'+
   '<text x="270" y="305" text-anchor="middle" fill="#dce5ec" font-size="11">Dₒ '+lengthValue(Do)+' · '+Na+' espiras activas</text>'+
   '<text x="270" y="14" text-anchor="middle" fill="#91a7b8" font-size="10">Vista lateral idealizada · no a escala de fabricación</text>'+
   (installed!==null?'<text x="18" y="151" fill="#f59a61" font-size="10">L instalada '+fmt(installed)+' mm</text>':'')+
   (solid!==null?'<text x="18" y="166" fill="#f59a61" font-size="10">Altura sólida '+fmt(solid)+' mm</text>':'');
 }
 function renderResult(r){
  const state=r.checks.overallPass===null?"warn":r.checks.overallPass?"ok":"bad";
  const g=r.geometry,p=r.performance,s=r.stability,m=r.material;
  const metric=(label,value)=>'<div><small>'+label+'</small><b>'+value+'</b></div>';
  const line=(label,value)=>'<div><span>'+label+'</span><b>'+value+'</b></div>';
  $("#spResult").innerHTML=
   '<div class="result-title"><h2>Estado de la verificación</h2><span class="result-status '+state+'">'+r.status+'</span></div>'+
   '<div class="result-metrics">'+
    metric("Rigidez del resorte",rateValue(p.springRateNPerMm))+
    metric("Fuerza a longitud instalada",fmt(p.forceN)+' N')+
    metric("Esfuerzo cortante de trabajo",fmt(p.shearStressMPa)+' MPa')+
    metric("FS estático a altura sólida",fmt(p.safetyFactorAtSolid,2))+
   '</div>'+
   '<h3>Geometría del resorte</h3><div class="result-lines spring-detail-grid">'+
    line("Diámetro medio / interior",lengthValue(g.meanDiameterMm)+' / '+lengthValue(g.innerDiameterMm))+
    line("Índice de resorte C",fmt(g.springIndex,2)+(r.checks.springIndexValid?" · EN RANGO":" · REVISAR"))+
    line("Espiras activas / totales",g.activeCoils+' / '+g.totalCoils)+
    line("Paso calculado",lengthValue(g.pitchMm))+
    line("Altura sólida",lengthValue(g.solidHeightMm))+
    line("Reserva hasta altura sólida",lengthValue(g.clearanceMm))+
    line("Compresión de trabajo",lengthValue(g.compressionMm))+
    line("Reserva de recorrido vs. compresión",fmt(r.checks.reserveRatio*100,1)+'%')+
   '</div>'+
   '<h3>Resistencia y comportamiento</h3><div class="result-lines spring-detail-grid">'+
    line("Fuerza al llegar a altura sólida",fmt(p.forceAtSolidN)+' N')+
    line("Factor de Wahl Kw",fmt(p.wahlFactor,4))+
    line("Esfuerzo cortante a altura sólida",fmt(p.shearStressAtSolidMPa)+' MPa')+
    line("Resistencia última estimada Sut",fmt(m.tensileStrengthMPa)+' MPa')+
    line("Fluencia cortante estimada",fmt(m.shearYieldMPa)+' MPa')+
    line("FS a longitud instalada",fmt(p.safetyFactor,2))+
    line("FS objetivo",fmt(p.targetSafetyFactor,2))+
    line("Energía almacenada",fmt(p.storedEnergyJ,3)+' J')+
   '</div>'+
   (r.fatigue?'<h3>Cribado de fatiga · Goodman</h3><div class="result-lines spring-detail-grid">'+line("Fuerza mínima / máxima",fmt(r.fatigue.minimumForceN,2)+" / "+fmt(r.fatigue.maximumForceN,2)+" N")+line("Esfuerzo alternante τa",fmt(r.fatigue.amplitudeStressMPa,2)+" MPa")+line("Esfuerzo medio τm",fmt(r.fatigue.meanStressMPa,2)+" MPa")+line("Esfuerzo máximo de ciclo",fmt(r.fatigue.maxStressMPa,2)+" MPa")+line("FS estático al máximo",fmt(r.fatigue.staticAtPeakSafety,2))+(r.fatigue.evaluated?line("Sse / Ssu",fmt(r.fatigue.enduranceShearMPa,2)+" / "+fmt(r.fatigue.ultimateShearMPa,2)+" MPa")+line("FS Goodman",fmt(r.fatigue.goodmanFactor,2))+line("Resultado de fatiga",r.fatigue.passes?"CUMPLE · CRIBADO PARCIAL":"NO CUMPLE"):'<div><span>Estado de fatiga</span><b>NO EVALUABLE · FALTAN Sse/Ssu</b></div>')+'</div>':'')+
   '<h3>Estabilidad y alcance</h3><div class="result-lines spring-detail-grid">'+
    line("Esbeltez L₀/D",fmt(s.slenderness,2))+
    line("Límite de cribado de pandeo",fmt(s.criticalSlenderness,2))+
    line("Estabilidad",s.bucklingRisk?"RIESGO DE PANDEO":"SIN RIESGO EN CRIBADO")+
    line("Geometría de referencia EN 13906-1",r.checks.standardGeometryApplicable?"DENTRO DE RANGO":"REVISAR ALCANCE")+
    line("Diámetro dentro del rango del alambre",r.checks.materialRangeValid?"SÍ":"NO · NO EVALUABLE")+
   '</div>'+
   '<div class="chain-warnings">'+r.warnings.map(w=>'<p>'+w+'</p>').join("")+'</div>'+
   '<div class="chain-formula-note">Material seleccionado: '+material().name+'. Resistencia calculada con una correlación de referencia; confirma grado, diámetro, tratamiento y certificado del alambre con el proveedor.</div>';
  drawSpring(readInput(),r);
 }
 $("#spCalculate").addEventListener("click",()=>{
  try{const r=calculateCompressionSpring(readInput());lastResult=r;$("#spError").hidden=true;renderResult(r);notify("Cálculo de resorte actualizado.");}
  catch(e){$("#spError").textContent=e.message;$("#spError").hidden=false;$("#spResult").innerHTML='<div class="chain-result-empty">Corrige los datos de entrada para obtener resultados.</div>';lastResult=null;drawSpring(readInput());}
 },{signal});
 ["spWire","spOuter","spActive","spFree","spWorking"].forEach(id=>$("#"+id).addEventListener("input",()=>drawSpring(readInput()),{signal}));
 $("#spEnds").addEventListener("change",()=>{if(lastResult)$("#spCalculate").click();},{signal});
 drawSpring(readInput());
 $("#spCalculate").click();
}
