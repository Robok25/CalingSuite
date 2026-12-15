import {calculatePneumaticDistribution,importedN02Demand,pneumaticTubeReference,PNEUMATIC_SUPPLY_SOURCES} from "./pneumatic-distribution.mjs";
import {installFieldHelp} from "./field-help.js";
import {publishN03Supply} from "./pneumatic-storage.mjs";
const num=(v,n=2)=>Number.isFinite(v)?v.toLocaleString("es-MX",{maximumFractionDigits:n,minimumFractionDigits:n}):"—";
const clean=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let draft=null,received=null;
// Los campos muestran hasta cuatro decimales; los cálculos conservan el valor
// completo transferido mientras el usuario no modifique manualmente ese campo.
const importedExact=Object.create(null);
const fieldDisplay=n=>Number(Number(n).toFixed(4)).toString();
const jump=id=>window.dispatchEvent(new CustomEvent("calingsuite:open-tool",{detail:{id}}));
export function mountPneumaticDistribution(root,notify=()=>{}){
 root._pneumaticDistributionController?.abort();
 const c=new AbortController();root._pneumaticDistributionController=c;const signal=c.signal;
 const $=q=>root.querySelector(q);
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA NEUMÁTICA / DISTRIBUCIÓN</div><h1 class="view-title">Preparación y distribución de aire comprimido</h1><p class="view-copy">Estima el consumo de varios actuadores, verifica preliminarmente la velocidad en una tubería y calcula su caída de presión. Consulta las condiciones necesarias para seleccionar FRL.</p></div><span class="banner-tag">MÓDULO N03</span></div>
 <div class="mechanical-banner"><div><b>Modelo de predimensionamiento · no certifica componentes</b><p>Una red real debe revisarse por ramales y con curvas de fabricante. El caudal nominal de un filtro o regulador no demuestra su capacidad bajo presión y pérdida reales.</p></div><span class="banner-tag">ALCANCE PARCIAL</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" id="pdGuided" class="unit-option active">Guiado</button><button type="button" id="pdAdvanced" class="unit-option">Avanzado</button></div><small>NL/min · mm · m · bar · °C</small></div>
 <section class="panel engineering-transfer"><div class="section-head"><h2>01 · Transferencia desde N02</h2><small>DATOS TRAZABLES · OPCIONAL</small></div><p class="hint">Desde <b>N02 · Caudal y válvulas</b> pulsa «Enviar demanda a N03». Se compartirán la <b>demanda de pico con margen</b>, consumo promedio y presión. En esta calculadora decide cuántos actuadores trabajan simultáneamente. También puedes capturar los datos manualmente.</p>
 <div class="engineering-transfer-route"><span>N02 · Caudal y válvulas</span><span aria-hidden="true">→</span><strong>N03 · Distribución</strong></div>
 <div id="pdTransfer" class="engineering-transfer-source" role="status" aria-live="polite"></div>
 <div class="pneumatic-transfer-actions"><button class="subtle-btn" id="pdImport" type="button">IMPORTAR DEMANDA DE N02</button><button class="subtle-btn" type="button" id="pdGoN02">IR A N02 · CAUDAL Y VÁLVULAS ↗</button><span id="pdImportedNotice" class="pneumatic-transfer-inline-status" role="status"></span></div></section>
 <section class="panel"><div class="section-head"><h2>02 · Consumo y simultaneidad</h2><small>DATOS DE ACTUADORES</small></div><div class="field-grid bearing-fields">
 <label>Demanda pico por actuador <span>NL/min · INCLUYE RESERVA SI VIENE DE N02</span><input id="pdPeak" type="number" min=".01" step="any" value="318.02"></label>
 <label>Consumo promedio por actuador <span>NL/min</span><input id="pdAverage" type="number" min="0" step="any" value="75.02"></label>
 <label>Número total de actuadores <span>UNIDADES</span><input id="pdCount" type="number" min="1" step="1" value="2"></label>
 <label>Actuadores simultáneos <span>UNIDADES · EN EL TRAMO ANALIZADO</span><input id="pdSim" type="number" min="1" step="1" value="1"></label>
 <label>Presión de suministro <span>bar manométricos</span><input id="pdPressure" type="number" min=".01" step="any" value="6"></label>
 <label>Reserva adicional de red <span>FACTOR ≥ 1 · 1 = SIN RESERVA EXTRA</span><input id="pdReserve" type="number" min="1" step=".05" value="1"></label>
 </div><p class="hint"><b>Importante:</b> N02 ya aplica su margen al caudal pico. Para no duplicar la reserva, N03 inicia con factor 1.00. El consumo promedio suma todos los actuadores; el caudal pico depende de cuántos trabajan a la vez.</p></section>
 <section class="panel"><div class="section-head"><h2>03 · Tubo y pérdidas de presión</h2><small>TRAMO EQUIVALENTE</small></div><div class="field-grid bearing-fields">
 <label>Diámetro interior del tubo <span>mm · REFERENCIAS GEOMÉTRICAS</span><select id="pdTube">${pneumaticTubeReference.map(x=>'<option value="'+x.idMm+'" '+(x.idMm===10?'selected':'')+'>'+x.label+'</option>').join("")}</select></label>
 <label>Longitud total del tramo <span>m</span><input id="pdLength" type="number" min="0" step=".1" value="5"></label>
 <label>Pérdidas locales acumuladas (ΣK) <span>— · CODO / CONECTOR / ENTRADA · PROPUESTO</span><input id="pdK" type="number" min="0" step=".1" value="2"></label>
 <label>Caída de presión admisible <span>bar · OBJETIVO</span><input id="pdAllowed" type="number" min=".01" step="any" value=".2"></label>
 <label>Velocidad de aire máxima objetivo <span>m/s · CRITERIO PROPUESTO</span><input id="pdVmax" type="number" min=".1" step="any" value="20"></label>
 </div>
 <div id="pdAdvancedFields" hidden class="beam-advanced"><div class="field-grid bearing-fields">
 <label>Rugosidad interna de tubería <span>mm · PROPUESTA</span><input id="pdRough" type="number" min="0" step="any" value=".007"></label>
 <label>Temperatura del aire <span>°C</span><input id="pdTemp" type="number" step="any" value="20"></label>
 <label>Presión atmosférica <span>bar absolutos</span><input id="pdAtmos" type="number" min=".1" step="any" value="1.01325"></label>
 <label>Caudal nominal de FRL (ficha) <span>NL/min · OPCIONAL</span><input id="pdFRL" type="number" min="0" step="any" placeholder="Ej. 850"></label>
 </div></div>
 <p class="hint">Ingresa el <b>diámetro INTERIOR</b>, no exterior. El modelo usa Darcy–Weisbach para gas isotermo, velocidad y fricción aproximadas; en una instalación con distintos ramales, válvulas o reguladores hay que analizar cada tramo por separado.</p></section>
 <section class="panel pneumatic-diagram-panel"><div class="section-head"><h2>04 · Esquema de distribución</h2><small>ILUSTRACIÓN FUNCIONAL · NO A ESCALA</small></div>
 <svg viewBox="0 0 720 186" style="width:100%;height:auto;display:block" role="img" aria-label="Suministro de aire comprimido, conjunto de filtro y regulador, línea de distribución con ramales hacia actuadores">
 <rect x="12" y="68" width="108" height="55" rx="6" stroke="#91a9b6" stroke-width="2" fill="none"/><text x="66" y="91" fill="currentColor" font-size="12" text-anchor="middle">Compresor</text><text x="66" y="109" fill="currentColor" font-size="11" text-anchor="middle">/ red</text>
 <path d="M120 96 H183" stroke="#e7884c" stroke-width="3" fill="none"/><rect x="183" y="58" width="71" height="77" stroke="#91a9b6" stroke-width="2" fill="none"/><path d="M189 127 L248 66" stroke="#91a9b6" stroke-width="2"/><path d="M205 135 V151 L220 159 L234 151 V135" stroke="#91a9b6" fill="none" stroke-width="2"/><text x="218" y="49" text-anchor="middle" font-size="12" fill="currentColor">Filtro</text>
 <path d="M254 96 H280" stroke="#e7884c" stroke-width="3"/><rect x="280" y="58" width="78" height="77" stroke="#91a9b6" stroke-width="2" fill="none"/><path d="M292 116 L346 79 M330 94 H346 L339 86" stroke="#91a9b6" stroke-width="2" fill="none"/><text x="318" y="49" text-anchor="middle" font-size="12" fill="currentColor">Regulador</text><text x="319" y="170" text-anchor="middle" font-size="10" fill="currentColor">Lubricador: opcional</text>
 <path d="M358 96 H696" stroke="#e7884c" stroke-width="3"/><path d="M468 96 V57 H517 M600 96 V57 H650" stroke="#81c2d3" stroke-width="3" fill="none"/><rect x="517" y="30" width="51" height="54" stroke="#91a9b6" stroke-width="2" fill="none"/><path d="M540 31 V82" stroke="#91a9b6" stroke-width="2"/><path d="M540 57 H589" stroke="#b9cbd6" stroke-width="9"/><rect x="650" y="30" width="51" height="54" stroke="#91a9b6" stroke-width="2" fill="none"/><path d="M672 31 V82 M672 57 H716" stroke="#91a9b6" stroke-width="2" fill="none"/><text x="542" y="18" fill="currentColor" font-size="11" text-anchor="middle">Actuador 1</text><text x="675" y="18" fill="currentColor" font-size="11" text-anchor="middle">Actuador 2</text><text x="491" y="119" fill="currentColor" font-size="12">Tubería (Ø interior, L, ΣK)</text>
 </svg><p class="hint">Preparación de aire: filtración y regulación de presión. <b>Lubricación solo si la aplicación y el fabricante la requieren</b>. Este dibujo no verifica capacidad real del filtro, regulador, compresor ni conexiones.</p></section>
 <section class="panel beam-action"><div><b>Dimensionamiento preliminar de red</b><p>El cálculo verifica objetivos orientativos de tubo y caudal conjunto; la FRL no se considera certificada.</p></div><button class="primary-btn" id="pdCalculate" type="button">CALCULAR Y VERIFICAR ↗</button><div class="chain-error" id="pdError" hidden></div></section>
 <section class="panel result-panel"><div class="section-head"><h2>05 · Resultados del análisis</h2><small>ALCANCE PARCIAL</small></div><div id="pdResult" aria-live="polite"></div></section>
 <section class="panel"><div class="section-head"><h2>06 · Método, alcance y fuentes</h2><small>DOCUMENTACIÓN TÉCNICA</small></div>
 <p class="hint">Consumo simultáneo: Qpico de N02 × actuadores simultáneos × margen adicional. Consumo promedio: suma de consumos promedio. Fricción de tubo por Darcy–Weisbach integrada bajo hipótesis isotérmica; si la caída supera 10 % de presión absoluta, el modelo queda fuera de alcance prudente. Confirmar curva Δp–Q del filtro y regulador.</p>
 ${PNEUMATIC_SUPPLY_SOURCES.map(x=>'<p class="hint"><a href="'+x.url+'" target="_blank" rel="noopener noreferrer">'+clean(x.name)+'</a></p>').join("")}
 </section>`;
 const ids=["pdPeak","pdAverage","pdCount","pdSim","pdPressure","pdReserve","pdTube","pdLength","pdK","pdAllowed","pdVmax","pdRough","pdTemp","pdAtmos","pdFRL"];
 const values=()=>Object.fromEntries(ids.map(id=>[id,$("#"+id).value]));
 if(draft)for(const id of ids)if(Object.hasOwn(draft,id))$("#"+id).value=draft[id];
 let guided=true;
 const renderTransfer=()=>{
  const pending=importedN02Demand(),shown=received||pending;
  $("#pdImport").disabled=!pending;
  $("#pdImportedNotice").textContent=received?"Importados desde N02 · Caudal y válvulas":"";
  $("#pdTransfer").innerHTML=shown?'<b>'+(received?"DATOS IMPORTADOS · ":"DATOS DISPONIBLES · ")+clean(shown.source)+'</b><span>Pico: '+num(shown.peakNLMin,2)+' NL/min · promedio: '+num(shown.averageNLMin,2)+' NL/min · presión: '+num(shown.pressureBar,2)+' bar</span><small>Los valores procedentes de N02 permanecen visibles durante esta sesión. Si vuelve a enviarse un cálculo, pulsa Importar para aplicarlo.</small>':'<b>SIN DATOS RECIBIDOS</b><span>Abre N02, calcula y pulsa Enviar demanda a N03.</span>';
 };
 const stale=()=>{draft=values();$("#pdResult").innerHTML='<p class="hint">DATOS MODIFICADOS · Pulsa Calcular y verificar.</p>';$("#pdError").hidden=true;};
 renderTransfer();
 $("#pdGoN02").addEventListener("click",()=>{draft=values();jump("pneumatic-flow");},{signal});
 $("#pdImport").addEventListener("click",()=>{
  const v=importedN02Demand();if(!v)return;
  for(const [id,raw] of [["pdPeak",v.peakNLMin],["pdAverage",v.averageNLMin],["pdPressure",v.pressureBar],["pdAtmos",v.ambientPressureBar]]){
   importedExact[id]=Number(raw);
   $("#"+id).value=fieldDisplay(raw);
  }
  received=JSON.parse(JSON.stringify(v));renderTransfer();stale();notify("Demanda recibida desde N02. Revisa simultaneidad y tubería.");
 },{signal});
 ids.forEach(id=>$("#"+id).addEventListener("input",()=>{delete importedExact[id];stale();},{signal}));
 const field=id=>Object.hasOwn(importedExact,id)?importedExact[id]:$("#"+id).value;
 function run(){try{
  const r=calculatePneumaticDistribution({peakPerActuatorNLMin:field("pdPeak"),averagePerActuatorNLMin:field("pdAverage"),actuatorCount:$("#pdCount").value,simultaneousCount:$("#pdSim").value,gaugePressureBar:field("pdPressure"),atmosphericPressureBar:field("pdAtmos"),tubeInsideDiameterMm:$("#pdTube").value,tubeLengthM:$("#pdLength").value,minorLossK:$("#pdK").value,allowedPressureDropBar:$("#pdAllowed").value,maxVelocityMS:$("#pdVmax").value,roughnessMm:$("#pdRough").value,temperatureC:$("#pdTemp").value,extraReserve:$("#pdReserve").value,frlRatedNLMin:$("#pdFRL").value});
  const details=rows=>'<div class="beam-detail-grid">'+rows.map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join("")+'</div>';
  $("#pdResult").innerHTML='<div class="result-title"><h2>'+clean(r.status)+'</h2></div><div class="result-metrics"><div><span>Caudal pico conjunto</span><b>'+num(r.demand.peakTotalNLMin,2)+' NL/min</b></div><div><span>Consumo promedio total</span><b>'+num(r.demand.averageTotalNLMin,2)+' NL/min</b></div><div><span>Velocidad de aire en tubo</span><b>'+num(r.pipe.velocityInletMS,2)+' m/s</b></div><div><span>Caída de presión calculada</span><b>'+(r.pipe.pressureDropBar===null?"NO EVALUABLE":num(r.pipe.pressureDropBar,4)+" bar")+'</b></div></div><h3>Comprobaciones</h3>'+details([["Presión estimada a la salida",r.pipe.outletPressureGaugeBar===null?"NO EVALUABLE":num(r.pipe.outletPressureGaugeBar,3)+" bar"],["Reynolds",num(r.pipe.reynolds,0)],["Factor Darcy f",num(r.pipe.frictionFactor,5)],["Velocidad límite",r.checks.velocityPass?"CUMPLE · CRITERIO":"NO CUMPLE"],["Caída objetivo",r.checks.withinModel?(r.checks.pressurePass?"CUMPLE · CRITERIO":"NO CUMPLE"):"NO EVALUABLE"],["Caudal nominal FRL",r.input.frlRatedNLMin===null?"NO EVALUABLE":num(r.input.frlRatedNLMin,2)+" NL/min · COMPARACIÓN ÚNICAMENTE"],["Validación FRL","NO EVALUABLE · REQUIERE CURVA DE FABRICANTE"]])+'<h3>Limitaciones</h3><div class="chain-warnings">'+r.warnings.map(x=>'<p>• '+clean(x)+'</p>').join("")+'</div><div class="panel engineering-transfer"><h3>Enviar demanda a N04 · Compresor y depósito</h3><p class="hint">Comparte caudal pico de la red, consumo promedio y presión. N04 compara FAD, banda de presiones y volumen de almacenamiento. El resultado no certifica el compresor ni el depósito.</p><div class="pneumatic-transfer-actions"><button type="button" class="subtle-btn" id="pdSendN04">ENVIAR DEMANDA A N04</button><button type="button" class="subtle-btn" id="pdGoN04">IR A N04 · COMPRESOR Y DEPÓSITO ↗</button></div><div id="pdSendN04Status" class="pneumatic-transfer-feedback" role="status"></div></div>';
  $('#pdSendN04').addEventListener('click',()=>{const data=publishN03Supply(r);$('#pdSendN04Status').innerHTML='<b>DATOS ENVIADOS A N04 · COMPRESOR Y DEPÓSITO</b><span>Pico '+num(data.peakNLMin,2)+' NL/min · promedio '+num(data.averageNLMin,2)+' NL/min · presión '+num(data.requiredGaugePressureBar,2)+' bar.</span>';$('#pdSendN04').textContent='DATOS ENVIADOS · N04';notify('Datos disponibles para N04.');},{signal});
  $('#pdGoN04').addEventListener('click',()=>{draft=values();jump('pneumatic-storage');},{signal});
  $("#pdError").hidden=true;draft=values();notify("Distribución calculada · verificar advertencias.");
 }catch(e){$("#pdResult").innerHTML='<p class="hint">NO EVALUABLE · Revisa la entrada indicada.</p>';$("#pdError").textContent=e.message;$("#pdError").hidden=false;}}
 $("#pdCalculate").addEventListener("click",run,{signal});
 const mode=g=>{guided=g;$("#pdGuided").classList.toggle("active",g);$("#pdAdvanced").classList.toggle("active",!g);$("#pdAdvancedFields").hidden=g;};
 $("#pdGuided").addEventListener("click",()=>mode(true),{signal});$("#pdAdvanced").addEventListener("click",()=>mode(false),{signal});
 installFieldHelp(root,{
 pdPeak:{title:"Caudal pico por actuador (NL/min)",body:"Demanda máxima de un actuador durante su movimiento; al importar N02 incluye el factor de reserva del módulo anterior."},
 pdAverage:{title:"Consumo promedio",body:"Volumen de aire libre consumido por ciclo multiplicado por ciclos/min. Se suma para todos los actuadores, pero no equivale al pico de simultaneidad."},
 pdSim:{title:"Actuadores simultáneos",body:"Cuántos actuadores demandan caudal pico en este mismo tramo. No puede exceder el número total."},
 pdTube:{title:"Diámetro interior",body:"Es la sección de paso de aire efectiva, no el diámetro exterior indicado en muchas mangueras comerciales."},
 pdK:{title:"Pérdidas locales ΣK",body:"Suma aproximada de factores de pérdidas locales de los accesorios. Se debe documentar y ajustar a las piezas reales del circuito."},
 pdFRL:{title:"Caudal nominal de FRL",body:"Una cifra de catálogo de caudal no verifica filtro/regulador. Deben compararse curvas de caudal-carga y presión bajo condiciones reales."}
 });
 run();
}
