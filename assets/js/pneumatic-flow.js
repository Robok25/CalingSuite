import {calculatePneumaticValve,calculateRodEuler,importedPneumaticCylinder} from "./pneumatic-valve.mjs";
import {installFieldHelp} from "./field-help.js";
import {publishN02Demand} from "./pneumatic-distribution.mjs";
import {pneumaticSchematicSvg,PNEUMATIC_ACTUATIONS,PNEUMATIC_PORTS} from "./pneumatic-symbols.mjs";
const fmt=(x,d=2)=>Number.isFinite(x)?x.toLocaleString("es-MX",{minimumFractionDigits:d,maximumFractionDigits:d}):"—";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let draftN02=null;
let lastImportedN01=null;
const goCylinder=()=>window.dispatchEvent(new CustomEvent('calingsuite:open-tool',{detail:{id:'pneumatic-cylinder'}}));
export function mountPneumaticFlow(root,notify=()=>{}){
 root._pneumaticFlowController?.abort();const ctrl=new AbortController();root._pneumaticFlowController=ctrl;const signal=ctrl.signal;
 const $=s=>root.querySelector(s);let guided=true;
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">NEUMÁTICA / DIMENSIONAMIENTO</div><h1 class="view-title">Caudal, velocidad y selección preliminar de válvulas</h1><p class="view-copy">Calcula la demanda de aire por carrera y el caudal aproximado para conseguir un tiempo de movimiento. La selección de una válvula exige su curva de fabricante.</p></div><span class="banner-tag">MÓDULO N02</span></div>
 <div class="mechanical-banner"><div><b>Comparación de demanda · no equivale a capacidad certificada</b><p>Los valores QN calculados son demandas de aire normalizado durante el movimiento. Sin pérdidas, curvas de válvula, Δp y parámetros ISO 6358 no se puede garantizar la velocidad.</p></div><span class="banner-tag">VERIFICACIÓN PARCIAL</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button id="pvGuided" class="unit-option active" type="button">Guiado</button><button id="pvAdvanced" class="unit-option" type="button">Avanzado</button></div><small>mm · bar · s · NL/min</small></div>
 <section class="panel"><div class="section-head"><h2>01 · Dimensiones del cilindro</h2><small>DATOS NOMINALES</small></div>
 <p class="hint"><b>Transferencia opcional:</b> puedes traer diámetro, vástago, carrera y presión del N01 · Cilindros. En N01 pulsa «Enviar datos a Caudal y válvulas», luego vuelve aquí y pulsa «Importar cilindro».</p>
 <div id="pvTransfer" class="engineering-transfer-source" role="status"></div><div class="pneumatic-transfer-actions"><button class="subtle-btn engineering-transfer-action" id="pvImport" type="button">IMPORTAR CILINDRO DESDE N01</button><button class="subtle-btn engineering-transfer-action" id="pvGoToCylinder" type="button">IR A N01 · CILINDROS ↗</button><span id="pvImportStatus" class="pneumatic-transfer-inline-status" role="status" aria-live="polite"></span></div>
 <div class="field-grid bearing-fields" style="margin-top:15px">
 <label>Diámetro del pistón (D) <span>mm</span><input id="pvBore" type="number" min="1" step="any" value="50"></label>
 <label>Diámetro del vástago (d) <span>mm</span><input id="pvRod" type="number" min="1" step="any" value="20"></label>
 <label>Carrera (S) <span>mm</span><input id="pvStroke" type="number" min="1" step="any" value="300"></label>
 <label>Presión manométrica (p) <span>bar</span><input id="pvPressure" type="number" min=".01" step="any" value="6"></label>
 </div></section>
 <section class="panel"><div class="section-head"><h2>02 · Tiempo y servicio</h2><small>TIEMPOS OBJETIVO</small></div>
 <div class="field-grid bearing-fields">
 <label>Tiempo de avance <span>s</span><input id="pvExtendTime" type="number" min=".01" step="any" value="1"></label>
 <label>Tiempo de retroceso <span>s</span><input id="pvRetractTime" type="number" min=".01" step="any" value="1"></label>
 <label>Ciclos completos <span>ciclos/min</span><input id="pvCycles" type="number" min="0" step="any" value="10"></label>
 <label>Margen de caudal <span>factor ≥ 1 · PROPUESTO</span><input id="pvReserve" type="number" min="1" step=".05" value="1.3"></label>
 </div>
 <div id="pvAdvancedFields" class="beam-advanced" hidden><div class="field-grid bearing-fields">
 <label>Presión atmosférica absoluta <span>bar abs.</span><input id="pvAmbient" type="number" min=".01" step="any" value="1.01325"></label>
 <label>Caudal nominal de catálogo <span>NL/min · OPCIONAL</span><input id="pvRatedFlow" type="number" min="0" step="any" placeholder="Ej. 250"></label>
 </div><p class="hint">El caudal nominal solo se compara numéricamente. NO se evalúan C, b, m, Δp, presión diferencial ni curvas ISO 6358. No se recomienda una válvula automáticamente.</p></div></section>
 <section class="panel pneumatic-diagram-panel">
 <div class="section-head"><h2>03 · Esquema neumático del circuito</h2><small>SIMBOLOGÍA ISO 1219-1 · NO A ESCALA</small></div>
 <p class="hint">La <b>válvula distribuidora 5/2</b> se representa con <b>dos cuadros (dos posiciones)</b> y cinco vías. Cambiar su accionamiento aquí solo cambia la simbología: <b>no altera el cálculo de caudal ni selecciona una válvula comercial</b>.</p>
 <div class="field-grid bearing-fields"><label>Tipo de accionamiento <span>SÍMBOLO REPRESENTATIVO · NO SELECCIÓN DE FABRICANTE</span><select id="pvActuation">${PNEUMATIC_ACTUATIONS.map(a=>'<option value="'+a.id+'">'+a.label+'</option>').join("")}</select></label></div>
 <div class="pneumatic-symbol-toolbar"><span>Esquema técnico · cinco vías y dos posiciones</span><button id="pvZoomSymbol" type="button" class="subtle-btn" aria-pressed="false">AMPLIAR ESQUEMA</button></div><div class="pneumatic-symbol-area" id="pvSymbolArea">${pneumaticSchematicSvg("monostable")}</div>
 <div class="pneumatic-symbol-state" id="pvSymbolState"><b>Monoestable · retorno por resorte</b><span>En reposo: 1(P) → 4(B) y 2(A) → 3(R). Al energizar Y1: 1(P) → 2(A) y 4(B) → 5(S).</span></div>
 <div class="pneumatic-symbol-port-list" aria-label="Leyenda de los puertos del distribuidor">
 ${PNEUMATIC_PORTS.map(p=>'<div><b>'+p.label+'</b><span>'+p.meaning+'</span></div>').join("")}
 </div>
 <p class="hint">El dibujo enseña un circuito de ejemplo: alimentación, 5/2 y cilindro de doble efecto. No representa reguladores, silenciadores, unidades FRL, velocidad, contrapresión o accesorios reales. Una válvula 5/2 puede ser monoestable o biestable según su accionamiento.</p>
 </section>
 <section class="panel beam-action"><div><b>Demanda teórica del actuador</b><p>La verificación de tiempos no sustituye una simulación neumática ni datos de fábrica.</p></div><button type="button" class="primary-btn" id="pvCalculate">CALCULAR Y VERIFICAR ↗</button><div class="chain-error" id="pvError" hidden></div></section>
 <section class="panel result-panel"><div class="section-head"><h2>04 · Resultados</h2><small>ALCANCE PARCIAL</small></div><div id="pvResult" aria-live="polite"></div></section>
 <section class="panel"><div class="section-head"><h2>05 · Estabilidad del vástago</h2><small>AVANZADO · EULER PRELIMINAR</small></div><p class="hint">Análisis independiente del pandeo elástico del vástago comprimido. Necesita longitud libre y condición de extremos reales; no sustituye la ficha de cilindro del fabricante.</p>
 <div id="pvRodSection" class="beam-advanced" hidden><div class="field-grid bearing-fields">
 <label>Longitud libre del vástago <span>mm · INCLUIR MONTAJE REAL</span><input id="pvRodLength" type="number" min="1" value="500"></label>
 <label>Módulo E del vástago <span>MPa · PROPUESTO ACERO</span><input id="pvRodE" type="number" min="1" value="200000"></label>
 <label>Factor de longitud efectiva K <span>— · CONFIRMAR APOYOS</span><select id="pvRodK"><option value="2">2.0 · empotrado-libre</option><option value="1" selected>1.0 · articulado-articulado</option><option value=".7">0.7 · empotrado-articulado (aprox.)</option><option value=".5">0.5 · empotrado-empotrado ideal</option></select></label>
 <label>Compresión axial en el vástago <span>N · CONFIRMAR</span><input id="pvRodLoad" type="number" min="0" value="500"></label>
 <label>FS Euler objetivo <span>—</span><input id="pvRodFS" type="number" min="1" value="2"></label>
 </div><button type="button" class="subtle-btn" id="pvCalculateRod">VERIFICAR PANDEO EULER</button><div id="pvRodResult" aria-live="polite"></div></div></section>
 <section class="panel"><div class="section-head"><h2>06 · Método y referencias</h2><small>TRAZABILIDAD</small></div><p class="hint">Se emplea QN = volumen de cámara × razón de presiones absolutas × 60 / tiempo. La comparación de caudal nominal no valida una válvula real: ISO 6358 exige características de flujo y condiciones de ensayo.</p><a target="_blank" rel="noopener noreferrer" href="https://www.iso.org/standard/56612.html">ISO 6358-1 · ensayo de características de flujo de componentes</a></section>`;
 const setActuation=()=>{const value=$("#pvActuation").value;$("#pvSymbolArea").innerHTML=pneumaticSchematicSvg(value);$("#pvSymbolState").innerHTML=value==="monostable"?'<b>Monoestable · retorno por resorte</b><span>En reposo: 1(P) → 4(B) y 2(A) → 3(R). Al energizar Y1: 1(P) → 2(A) y 4(B) → 5(S).</span>':'<b>Biestable · doble solenoide</b><span>Y1 conmuta a 1(P) → 2(A), 4(B) → 5(S); Y2 conmuta a 1(P) → 4(B), 2(A) → 3(R). Sin orden no se presupone posición de reposo.</span>';};
 $("#pvActuation").addEventListener("change",setActuation,{signal});
 $("#pvZoomSymbol").addEventListener("click",()=>{const expanded=$("#pvSymbolArea").classList.toggle("is-expanded");$("#pvZoomSymbol").setAttribute("aria-pressed",String(expanded));$("#pvZoomSymbol").textContent=expanded?"VOLVER A VISTA COMPLETA":"AMPLIAR ESQUEMA";},{signal});
 const vals=id=>$("#"+id).value;
 const ids=["pvBore","pvRod","pvStroke","pvPressure","pvExtendTime","pvRetractTime","pvCycles","pvReserve","pvAmbient","pvRatedFlow"];
 const imported=importedPneumaticCylinder();
 const renderTransfer=()=>{
  const latest=importedPneumaticCylinder();
  $("#pvImport").disabled=!latest;
  const shown=lastImportedN01||latest;
  const source=shown?'<b>'+(lastImportedN01?'DATOS IMPORTADOS · ':'DATOS DISPONIBLES · ')+esc(shown.source)+'</b><span>Diámetro pistón: '+fmt(shown.boreMm,0)+' mm · vástago: '+fmt(shown.rodMm,0)+' mm · carrera: '+fmt(shown.strokeMm,0)+' mm · presión: '+fmt(shown.gaugePressureBar,2)+' bar.</span><small>'+(lastImportedN01?'Estos son los valores importados desde N01. Siguen visibles aunque recalcules o cambies a otra calculadora.':'Pulsa Importar para aplicar estos valores en los campos de N02.')+'</small>':'<b>SIN DATOS RECIBIDOS</b><span>Calcula un cilindro en N01 y pulsa «Enviar datos a N02».</span>';
  $("#pvTransfer").innerHTML=source;
  $("#pvImportStatus").textContent=lastImportedN01?'Importados desde N01 · Cilindros':'';
 };
 const saveDraft=()=>{draftN02=Object.fromEntries(ids.map(id=>[id,$("#"+id).value]));};
 if(draftN02)for(const id of ids)if(Object.hasOwn(draftN02,id))$("#"+id).value=draftN02[id];
 renderTransfer();
 $("#pvGoToCylinder").addEventListener("click",()=>{saveDraft();goCylinder();},{signal});
 $("#pvImport").addEventListener("click",()=>{
  const d=importedPneumaticCylinder();if(!d)return;
  for(const [id,key] of [["pvBore","boreMm"],["pvRod","rodMm"],["pvStroke","strokeMm"],["pvPressure","gaugePressureBar"],["pvAmbient","ambientPressureBar"]])$("#"+id).value=d[key];
  lastImportedN01=JSON.parse(JSON.stringify(d));
  saveDraft();
  renderTransfer();
  stale();
  notify("Datos importados desde N01 · Cilindros. Revisa los tiempos y el caudal.");
 },{signal});
 const stale=()=>{$("#pvResult").innerHTML='<p class="hint">DATOS MODIFICADOS · pulsa Calcular y verificar.</p>';$("#pvError").hidden=true;saveDraft();};
 ids.forEach(id=>$("#"+id).addEventListener("input",stale,{signal}));
 function run(){try{const r=calculatePneumaticValve({boreMm:vals("pvBore"),rodMm:vals("pvRod"),strokeMm:vals("pvStroke"),gaugePressureBar:vals("pvPressure"),ambientPressureBar:vals("pvAmbient"),extendTimeS:vals("pvExtendTime"),retractTimeS:vals("pvRetractTime"),cyclesPerMin:vals("pvCycles"),reserveFactor:vals("pvReserve"),catalogFlowNLMin:vals("pvRatedFlow")});
 const v=(items)=>'<div class="beam-detail-grid">'+items.map(([k,a])=>'<div><span>'+k+'</span><b>'+a+'</b></div>').join("")+'</div>';
 $("#pvResult").innerHTML='<div class="result-title"><h2>'+esc(r.status)+'</h2></div><div class="result-metrics"><div><small>Caudal requerido con margen</small><b>'+fmt(r.flow.peakRequiredNLMin,2)+' NL/min</b></div><div><small>Avance objetivo</small><b>'+fmt(r.speed.extendMmS,1)+' mm/s</b></div><div><small>Retroceso objetivo</small><b>'+fmt(r.speed.retractMmS,1)+' mm/s</b></div><div><small>Consumo promedio</small><b>'+fmt(r.flow.averageNLMin,2)+' NL/min</b></div></div><h3>Demanda por carrera</h3>'+v([["Caudal avance",fmt(r.flow.extendNLMin,2)+" NL/min"],["Caudal retroceso",fmt(r.flow.retractNLMin,2)+" NL/min"],["Volumen aire libre por ciclo",fmt(r.volumes.cycleNormalL,3)+" NL"],["Tiempo de movimiento",fmt(r.checks.motionTimeS,2)+" s"],["Tiempo disponible por ciclo",r.checks.targetCycleTimeS==null?"NO EVALUABLE":fmt(r.checks.targetCycleTimeS,2)+" s"],["Comparación caudal nominal",r.checks.catalogFlowComparison===null?"NO EVALUABLE":(r.checks.catalogFlowComparison?"SUPERIOR A LA DEMANDA":"INFERIOR A LA DEMANDA")+" · SIN VALIDACIÓN"]])+'<h3>Limitaciones y comprobaciones pendientes</h3><div class="chain-warnings">'+r.warnings.map(w=>'<p>• '+esc(w)+'</p>').join("")+'</div><div class="panel engineering-transfer"><h3>Compartir demanda con N03 · Distribución</h3><p class="hint">Envía demanda pico con margen, consumo promedio y presión. En N03 confirma simultaneidad, tubería y condiciones de operación. No se certifica una FRL.</p><div class="pneumatic-transfer-actions"><button type="button" class="subtle-btn" id="pvSendN03">ENVIAR DEMANDA A N03</button><button type="button" class="subtle-btn" id="pvGoN03">IR A N03 · DISTRIBUCIÓN ↗</button></div><div id="pvSendN03Status" class="pneumatic-transfer-feedback" role="status"></div></div>';
 $('#pvSendN03').addEventListener('click',()=>{const d=publishN02Demand(r);$('#pvSendN03Status').innerHTML='<b>DATOS ENVIADOS A N03 · DISTRIBUCIÓN</b><span>Demanda pico: '+fmt(d.peakNLMin,2)+' NL/min · promedio: '+fmt(d.averageNLMin,2)+' NL/min · presión: '+fmt(d.pressureBar,2)+' bar.</span>';$('#pvSendN03').textContent='DEMANDA ENVIADA · N03';notify('Demanda publicada para N03.');},{signal});
 $('#pvGoN03').addEventListener('click',()=>{draftN02=Object.fromEntries(ids.map(id=>[id,$('#'+id).value]));window.dispatchEvent(new CustomEvent('calingsuite:open-tool',{detail:{id:'pneumatic-distribution'}}));},{signal});
 $("#pvError").hidden=true;notify("Caudal preliminar calculado.");
 }catch(e){$("#pvResult").innerHTML='<p class="hint">NO EVALUABLE · corrige entradas.</p>';$("#pvError").textContent=e.message;$("#pvError").hidden=false;}}
 $("#pvCalculate").addEventListener("click",run,{signal});
 $("#pvCalculateRod").addEventListener("click",()=>{try{const r=calculateRodEuler({rodMm:vals("pvRod"),elasticModulusMPa:vals("pvRodE"),unsupportedMm:vals("pvRodLength"),endFactor:vals("pvRodK"),compressiveLoadN:vals("pvRodLoad"),safetyFactor:vals("pvRodFS")});$("#pvRodResult").innerHTML='<h3>'+esc(r.status)+'</h3><div class="beam-detail-grid"><div><span>Carga crítica Euler</span><b>'+fmt(r.force.criticalN,1)+' N</b></div><div><span>FS al pandeo</span><b>'+fmt(r.force.fs,2)+'</b></div><div><span>Esbeltez λ</span><b>'+fmt(r.geometry.slenderness,1)+'</b></div></div><div class="chain-warnings">'+r.warnings.map(w=>'<p>• '+esc(w)+'</p>').join("")+'</div>';}catch(e){$("#pvRodResult").textContent="NO EVALUABLE · "+e.message;}},{signal});
 $("#pvGuided").addEventListener("click",()=>setMode(true),{signal});$("#pvAdvanced").addEventListener("click",()=>setMode(false),{signal});
 function setMode(g){guided=g;$("#pvGuided").classList.toggle("active",g);$("#pvAdvanced").classList.toggle("active",!g);$("#pvAdvancedFields").hidden=g;$("#pvRodSection").hidden=g;}
 installFieldHelp(root,{pvActuation:{title:"Accionamiento de la válvula 5/2",body:"Una válvula 5/2 tiene cinco puertos y dos posiciones. Monoestable: solenoide Y1 y retorno por resorte. Biestable: dos solenoides; no se supone una posición de reposo. Esta opción cambia únicamente el esquema y no valida el caudal ni selecciona válvula comercial."},pvExtendTime:{title:"Tiempo de avance",body:"Tiempo objetivo para recorrer la carrera. El caudal calculado es una demanda media a ese tiempo, no una garantía de velocidad real."},pvRetractTime:{title:"Tiempo de retroceso",body:"Tiempo para retraer desde el fin de carrera. La cámara del lado del vástago tiene menor volumen."},pvReserve:{title:"Margen de caudal",body:"Factor de reserva definido por el usuario; no sustituye pérdidas de presión, selección de tubería ni curvas de válvula."},pvRatedFlow:{title:"Caudal de catálogo",body:"El número nominal de NL/min solo se compara como referencia. Para verificar una válvula son indispensables curva de caudal y presión de ensayo."},pvRodK:{title:"Longitud efectiva K",body:"Condición de extremos del vástago en pandeo Euler ideal. Debes confirmar fijación y guía del montaje real."}});
 run();
}
