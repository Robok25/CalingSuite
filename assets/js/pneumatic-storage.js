import {calculatePneumaticStorage,importedN03Supply} from "./pneumatic-storage.mjs";
import {installFieldHelp} from "./field-help.js";
import {publishN04CycleData} from "./pneumatic-cycles.mjs";
const fmt=(n,d=2)=>Number.isFinite(n)?n.toLocaleString("es-MX",{minimumFractionDigits:d,maximumFractionDigits:d}):"—";
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const visible4=n=>Number(Number(n).toFixed(4)).toString();
let draft=null,received=null,exact={};
const jump=id=>window.dispatchEvent(new CustomEvent("calingsuite:open-tool",{detail:{id}}));
export function mountPneumaticStorage(root,notify=()=>{}){
 root._pneumaticStorageController?.abort();const controller=new AbortController();root._pneumaticStorageController=controller;const signal=controller.signal;
 const $=q=>root.querySelector(q);
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">NEUMÁTICA / SUMINISTRO Y ALMACENAMIENTO</div><h1 class="view-title">Compresor y depósito de aire comprimido</h1><p class="view-copy">Compara capacidad útil FAD frente a demanda promedio y pico; calcula el volumen mínimo de reserva para un pulso y revisa la banda de presiones.</p></div><span class="banner-tag">MÓDULO N04</span></div>
 <div class="mechanical-banner"><div><b>Predimensionamiento funcional, NO certificación de recipientes a presión</b><p>El cálculo de volumen de almacenamiento no autoriza fabricar ni utilizar un tanque. Para un diseño real se requiere equipo certificado, documentación de presión máxima, válvula de seguridad y verificación normativa aplicable.</p></div><span class="banner-tag">ALCANCE PARCIAL</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" id="psGuided" class="unit-option active">Guiado</button><button type="button" id="psAdvanced" class="unit-option">Avanzado</button></div><small>NL/min · L · s · bar</small></div><p class="hint">Guiado y Avanzado comparten los mismos datos. Si cambias valores avanzados, seguirán aplicándose en Guiado; revisa «Supuestos aplicados» en los resultados.</p>
 <section class="panel engineering-transfer"><div class="section-head"><h2>01 · Datos desde la distribución N03</h2><small>IMPORTACIÓN OPCIONAL</small></div>
 <p class="hint">N03 puede enviar caudal pico conjunto, consumo promedio, presión requerida y pérdida calculada del tramo. Importar no modifica el dimensionamiento de N03 ni confirma la capacidad de un compresor.</p>
 <div id="psTransfer" class="engineering-transfer-source" role="status"></div>
 <div class="pneumatic-transfer-actions"><button type="button" class="subtle-btn" id="psImport">IMPORTAR DEMANDA DE N03</button><button type="button" class="subtle-btn" id="psGoN03">IR A N03 · DISTRIBUCIÓN ↗</button><span id="psImportStatus" class="pneumatic-transfer-inline-status" role="status"></span></div>
 </section>
 <section class="panel"><div class="section-head"><h2>02 · Demanda y capacidad de suministro</h2><small>NL/min DE AIRE LIBRE</small></div>
 <div class="field-grid bearing-fields">
 <label>Demanda pico de la red <span>NL/min · DESDE N03 O MANUAL</span><input id="psPeak" type="number" min="0.01" step="any" value="318.02"/></label>
 <label>Consumo promedio de la red <span>NL/min · DESDE N03 O MANUAL</span><input id="psAverage" type="number" min="0" step="any" value="150.04"/></label>
 <label>Caudal útil FAD del compresor <span>NL/min · CONDICIONES DE OPERACIÓN REALES</span><input id="psFad" type="number" min="0" step="any" value="200"/></label>
 <label>Duración de la demanda pico <span>s · UN PULSO</span><input id="psPulse" type="number" min="0" step="any" value="30"/></label>
 </div>
 <div id="psAdvancedSupply" class="beam-advanced" hidden><div class="field-grid bearing-fields">
 <label>Fracción de FAD disponible <span>0 A 1 · DURANTE EL PULSO Y SERVICIO</span><input id="psAvailability" type="number" min=".01" max="1" step=".05" value="1"/></label>
 <label>Margen adicional de volumen <span>FACTOR ≥1 · PROPUESTO</span><input id="psFactor" type="number" min="1" step=".05" value="1.2"/></label>
 </div></div><p class="hint">El FAD es el caudal realmente entregado en las condiciones de presión del sistema. No equivale al desplazamiento nominal del cabezal del compresor. Utiliza la misma referencia de caudal para consumo y FAD.</p>
 </section>
 <section class="panel"><div class="section-head"><h2>03 · Depósito y presiones</h2><small>DATOS DE FUNCIONAMIENTO</small></div>
 <div class="field-grid bearing-fields">
 <label>Volumen nominal del depósito <span>L · VOLUMEN INTERIOR</span><input id="psVolume" type="number" min="0" step="any" value="100"/></label>
 <label>Presión alta del depósito <span>bar manométricos · CORTE ALTO</span><input id="psHigh" type="number" min=".01" step="any" value="8"/></label>
 <label>Presión baja del depósito <span>bar manométricos · CORTE BAJO</span><input id="psLow" type="number" min=".01" step="any" value="6.5"/></label>
 <label>Presión requerida en el actuador <span>bar manométricos</span><input id="psRequired" type="number" min=".01" step="any" value="6"/></label>
 <label>Caída de presión estimada en distribución <span>bar · APROXIMACIÓN N03</span><input id="psLoss" type="number" min="0" step="any" value=".0542"/></label>
 </div>
 <div id="psAdvancedReceiver" class="beam-advanced" hidden><div class="field-grid bearing-fields">
 <label>Presión atmosférica absoluta <span>bar abs.</span><input id="psAtmos" type="number" min=".01" step="any" value="1.01325"/></label>
 <label>Presión máxima admisible del depósito <span>bar · FICHA · OPCIONAL</span><input id="psReceiverRating" type="number" min=".01" step="any" placeholder="Ej. 11"/></label>
 <label>Presión máxima de servicio del compresor <span>bar · FICHA · OPCIONAL</span><input id="psCompressorRating" type="number" min=".01" step="any" placeholder="Ej. 10"/></label>
 </div><p class="hint">Los valores de presión máxima se comparan solo numéricamente: NO acreditan diseño, seguridad, clasificación o certificación del recipiente.</p></div>
 </section>
 <section class="panel pneumatic-diagram-panel"><div class="section-head"><h2>04 · Esquema de suministro</h2><small>GEOMETRÍA FUNCIONAL · NO A ESCALA</small></div>
 <svg role="img" aria-label="Compresor alimenta un depósito de aire comprimido con manómetro, válvula de seguridad y drenaje. La salida alimenta la red neumática de distribución." viewBox="0 0 720 205" style="display:block;width:100%;height:auto">
 <rect x="18" y="96" width="127" height="69" rx="7" fill="none" stroke="#9bb2c0" stroke-width="2"/><text x="82" y="122" font-size="14" text-anchor="middle" fill="currentColor">Compresor</text><text x="82" y="143" font-size="11" text-anchor="middle" fill="currentColor">FAD · NL/min</text>
 <path d="M145 130 H260" fill="none" stroke="#ee884a" stroke-width="3"/><path d="M251 124 L260 130 L251 136" fill="none" stroke="#ee884a" stroke-width="2"/>
 <rect x="260" y="79" width="255" height="92" rx="45" fill="none" stroke="#9bb2c0" stroke-width="3"/>
 <path d="M287 89 Q261 125 287 161" stroke="#9bb2c0" stroke-width="1.5" fill="none"/>
 <path d="M488 89 Q514 125 488 161" stroke="#9bb2c0" stroke-width="1.5" fill="none"/>
 <text x="388" y="120" font-size="15" text-anchor="middle" fill="currentColor">Depósito</text><text x="388" y="141" font-size="12" text-anchor="middle" fill="currentColor">Volumen · L</text>
 <path d="M388 79 V53" stroke="#9bb2c0" stroke-width="2"/><circle cx="388" cy="35" r="18" stroke="#9bb2c0" stroke-width="2" fill="none"/><path d="M388 35 L399 27" stroke="#ee884a" stroke-width="2"/><text x="388" y="12" font-size="10" text-anchor="middle" fill="currentColor">Manómetro</text>
 <path d="M463 79 V61 H480 V51" stroke="#9bb2c0" stroke-width="2" fill="none"/><path d="M469 51 H491 L480 39 Z" stroke="#ee884a" stroke-width="2" fill="none"/><text x="498" y="33" font-size="10" fill="currentColor">Alivio</text>
 <path d="M388 171 V185" stroke="#9bb2c0" stroke-width="2"/><path d="M377 185 L399 197 M399 185 L377 197" stroke="#9bb2c0" stroke-width="2"/><text x="414" y="195" fill="currentColor" font-size="10">Drenaje</text>
 <path d="M515 130 H635" fill="none" stroke="#ee884a" stroke-width="3"/><path d="M626 124 L635 130 L626 136" fill="none" stroke="#ee884a" stroke-width="2"/>
 <rect x="635" y="101" width="79" height="57" rx="6" stroke="#9bb2c0" fill="none" stroke-width="2"/><text x="674" y="124" fill="currentColor" font-size="12" text-anchor="middle">N03</text><text x="674" y="142" fill="currentColor" font-size="10" text-anchor="middle">Red</text>
 </svg><p class="hint">Dibujo didáctico. El diseño real requiere un dispositivo de seguridad adecuado sin válvula de aislamiento indebida entre depósito y alivio, drenaje, instrumentación, protecciones y comprobación normativa.</p></section>
 <section class="panel beam-action"><div><b>Evaluación preliminar del almacenamiento</b><p>El cálculo determina un volumen de reserva para un solo pulso de duración definida; no selecciona un compresor ni valida la seguridad del depósito.</p></div><button class="primary-btn" type="button" id="psCalculate">CALCULAR Y VERIFICAR ↗</button><div class="chain-error" id="psError" hidden></div></section>
 <section class="panel result-panel"><div class="section-head"><h2>05 · Resultados del análisis</h2><small>ALCANCE PARCIAL</small></div><div id="psResult" aria-live="polite"></div><div class="pneumatic-transfer-actions"><button type="button" class="subtle-btn" id="psSendN05" disabled>ENVIAR DATOS A N05 · CICLOS ↗</button></div></section>
 <section class="panel"><div class="section-head"><h2>06 · Método y referencias</h2><small>FUENTES DOCUMENTADAS</small></div>
 <p class="hint">El volumen nominal seleccionado es el volumen interior real del depósito; el volumen requerido es el mínimo calculado para el pulso y el margen de diseño, por lo que son valores distintos. Aire libre disponible en banda de presión: Vdepósito seleccionado × (pAlta−pBaja) / pAtmosférica. Volumen necesario para pulso: Qdéficit × duración / 60 × pAtmosférica / (pAlta−pBaja) × factor de reserva. La recarga supone demanda de fondo al consumo promedio. Referencia de aire libre: presión atmosférica absoluta introducida; para NL normalizados debe comprobarse la condición de referencia de los caudales.</p>
 <p><a href="https://www.atlascopco.com/en-ee/compressors/wiki/compressed-air-articles/compressed-air-distribution" target="_blank" rel="noopener noreferrer">Atlas Copco · Compresor, red y depósito de aire</a></p>
 <p><a href="https://www.cagi.org/assets/documents/pdfs/handbook/Chapter%204%20handbook_Final2021.pdf" target="_blank" rel="noopener noreferrer">CAGI · Compressed Air System Design</a></p>
 <p><a href="https://sidof.segob.gob.mx/notas/5229908" target="_blank" rel="noopener noreferrer">DOF · NOM-020-STPS-2011 · Recipientes sujetos a presión</a></p>
 </section>`;
 let lastResult=null;
 const ids=["psPeak","psAverage","psFad","psPulse","psVolume","psHigh","psLow","psRequired","psLoss","psAvailability","psFactor","psAtmos","psReceiverRating","psCompressorRating"];
 const readValues=()=>Object.fromEntries(ids.map(id=>[id,$("#"+id).value]));
 if(draft)for(const id of ids)if(Object.hasOwn(draft,id))$("#"+id).value=draft[id];
 const renderTransfer=()=>{
  const latest=importedN03Supply(),shown=received||latest;
  $("#psImport").disabled=!latest;
  $("#psImportStatus").textContent=received?"Importados desde N03 · Distribución":"";
  $("#psTransfer").innerHTML=shown?'<b>'+(received?"DATOS IMPORTADOS · ":"DATOS DISPONIBLES · ")+esc(shown.source)+'</b><span>Caudal pico: '+fmt(shown.peakNLMin,2)+' NL/min · promedio: '+fmt(shown.averageNLMin,2)+' NL/min · presión de trabajo: '+fmt(shown.requiredGaugePressureBar,2)+' bar</span><small>'+esc(shown.note)+'</small>':'<b>SIN DATOS RECIBIDOS</b><span>En N03 calcula y pulsa «Enviar datos a N04».</span>';
 };
 const stale=()=>{lastResult=null;$("#psSendN05").disabled=true;draft=readValues();$("#psError").hidden=true;$("#psResult").innerHTML='<p class="hint">DATOS MODIFICADOS · Pulsa Calcular y verificar.</p>';};
 ids.forEach(id=>$("#"+id).addEventListener("input",()=>{delete exact[id];stale();},{signal}));
 const val=id=>Object.hasOwn(exact,id)?exact[id]:$("#"+id).value;
 renderTransfer();
 $("#psGoN03").addEventListener("click",()=>{draft=readValues();jump("pneumatic-distribution");},{signal});
 $("#psImport").addEventListener("click",()=>{
  const src=importedN03Supply();if(!src)return;
  for(const [id,raw] of [["psPeak",src.peakNLMin],["psAverage",src.averageNLMin],["psRequired",src.requiredGaugePressureBar],["psAtmos",src.atmosphericBar]]){
   exact[id]=Number(raw);$("#"+id).value=visible4(raw);
  }
  if(src.distributionDropBar!==null){exact.psLoss=Number(src.distributionDropBar);$("#psLoss").value=visible4(src.distributionDropBar);}
  else{$("#psLoss").value="";delete exact.psLoss;}
  received=JSON.parse(JSON.stringify(src));renderTransfer();stale();notify("Datos N03 importados, confirma presiones, pulso y FAD.");
 },{signal});
 function run(){try{
  const r=calculatePneumaticStorage({peakNLMin:val("psPeak"),averageNLMin:val("psAverage"),compressorFadNLMin:val("psFad"),availableFraction:val("psAvailability"),pulseDurationS:val("psPulse"),receiverVolumeL:val("psVolume"),pressureHighBar:val("psHigh"),pressureLowBar:val("psLow"),requiredGaugePressureBar:val("psRequired"),networkLossBar:val("psLoss"),atmosphericBar:val("psAtmos"),storageFactor:val("psFactor"),receiverMaxWorkingPressureBar:val("psReceiverRating"),compressorMaxWorkingPressureBar:val("psCompressorRating")});
  const detail=rows=>'<div class="beam-detail-grid">'+rows.map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join("")+'</div>';
  $("#psResult").innerHTML='<div class="result-title"><h2>'+esc(r.status)+'</h2></div><p class="hint">El depósito seleccionado y el volumen mínimo calculado son valores distintos. El cumplimiento se limita al pulso especificado y no autoriza utilizar un recipiente sin certificación.</p><div class="result-metrics"><div><span>Volumen nominal del depósito seleccionado</span><b>'+fmt(r.input.receiverVolumeL,2)+' L</b></div><div><span>FAD útil considerado</span><b>'+fmt(r.supply.effectiveFadNLMin,2)+' NL/min</b></div><div><span>Volumen de depósito requerido</span><b>'+fmt(r.reserve.receiverVolumeRequiredL,2)+' L</b></div><div><span>Aire libre de reserva disponible</span><b>'+fmt(r.reserve.freeAirAvailableNL,2)+' NL</b></div><div><span>Déficit de aire durante el pulso</span><b>'+fmt(r.reserve.freeAirNeededNL,2)+' NL</b></div><div><span>Reserva requerida con margen de diseño</span><b>'+fmt(r.reserve.freeAirRequiredWithFactorNL,2)+' NL</b></div></div><h3>Comprobaciones de servicio</h3>'+detail([["Capacidad frente al consumo promedio",r.checks.sustainable?"CUMPLE · SOLO PROMEDIO":"NO CUMPLE"],["Capacidad del depósito frente al pulso",r.checks.storagePass?"CUMPLE · SOLO RESERVA":"NO CUMPLE"],["Banda de presión",fmt(r.reserve.pressureBandBar,2)+" bar"],["Presión baja disponible en actuador",r.checks.pressureAtActuatorBar===null?"NO EVALUABLE":fmt(r.checks.pressureAtActuatorBar,3)+" bar man."],["Excedente FAD sobre consumo promedio",fmt(r.supply.averageMarginNLMin,2)+" NL/min"],["Margen de reserva con factor",fmt(r.reserve.freeAirMarginNL,2)+" NL"],["Presión mínima en actuador",r.checks.pressurePass===null?"NO EVALUABLE":r.checks.pressurePass?"CUMPLE · ESTIMACIÓN":"NO CUMPLE"],["Tiempo estimado de recuperación del déficit",r.reserve.rechargeTimeS===null?"NO EVALUABLE":fmt(r.reserve.rechargeTimeS,1)+" s"],["Presión admisible del depósito",r.checks.receiverRated===null?"NO EVALUABLE":r.checks.receiverRated?"SUPERIOR · SIN CERTIFICAR":"INFERIOR · NO CUMPLE"],["Presión de servicio del compresor",r.checks.compressorRated===null?"NO EVALUABLE":r.checks.compressorRated?"SUPERIOR · SIN CERTIFICAR":"INFERIOR · NO CUMPLE"],["Certificación de depósito","NO EVALUABLE · REQUIERE EQUIPO CERTIFICADO"],["Selección real del compresor","NO EVALUABLE · FAD Y CURVAS DE FABRICANTE"]])+'<h3>Supuestos aplicados</h3>'+detail([["Fracción FAD disponible durante pulso",fmt(r.input.availableFraction*100,1)+" %"],["Factor adicional de volumen",fmt(r.input.storageFactor,2)+" ×"],["Presión atmosférica de referencia",fmt(r.input.atmosphericBar,5)+" bar abs."],["Duración del pulso",fmt(r.input.pulseDurationS,1)+" s"],["Presión requerida en actuador",fmt(r.input.requiredGaugePressureBar,2)+" bar man."],["Pérdida de presión estimada",r.input.networkLossBar===null?"NO EVALUABLE":fmt(r.input.networkLossBar,4)+" bar"]])+'<h3>Alcances y advertencias</h3><div class="chain-warnings">'+r.warnings.map(w=>'<p>• '+esc(w)+'</p>').join("")+'</div>';
  lastResult=r;$("#psSendN05").disabled=false;$("#psError").hidden=true;draft=readValues();notify("Almacenamiento preliminar calculado.");
 }catch(e){lastResult=null;$("#psSendN05").disabled=true;$("#psResult").innerHTML='<p class="hint">NO EVALUABLE · Corrige los datos indicados.</p>';$("#psError").textContent=e.message;$("#psError").hidden=false;}}
 $("#psCalculate").addEventListener("click",run,{signal});
 $("#psSendN05").addEventListener("click",()=>{if(!lastResult)return;publishN04CycleData(lastResult);draft=readValues();jump("pneumatic-cycles");},{signal});
 const mode=advanced=>{$("#psGuided").classList.toggle("active",!advanced);$("#psAdvanced").classList.toggle("active",advanced);$("#psAdvancedSupply").hidden=!advanced;$("#psAdvancedReceiver").hidden=!advanced;$("#psGuided").setAttribute("aria-pressed",String(!advanced));$("#psAdvanced").setAttribute("aria-pressed",String(advanced));};
 $("#psGuided").addEventListener("click",()=>mode(false),{signal});$("#psAdvanced").addEventListener("click",()=>mode(true),{signal});
 mode(false);
 installFieldHelp(root,{
  psFad:{title:"Caudal útil FAD",body:"El caudal de aire libre entregado efectivamente por el compresor a la presión requerida; NO se debe emplear desplazamiento del pistón del compresor. Requiere ficha de equipo."},
  psPulse:{title:"Duración de la demanda pico",body:"Segundos durante los que los actuadores demandan el caudal pico simultáneo. Un solo pulso idealizado; no modela repetición ni transitorios."},
  psHigh:{title:"Presión alta",body:"Presión manométrica superior del depósito. No es la presión máxima admisible del recipiente ni la consigna automática garantizada."},
  psLow:{title:"Presión baja",body:"Presión mínima manométrica antes de perder reserva útil. Debe superar presión requerida más pérdidas aguas abajo."},
  psVolume:{title:"Volumen interior",body:"Capacidad geométrica del tanque expresada en litros, no aire libre almacenado; debe tratarse de equipo certificado."},
  psAvailability:{title:"Fracción de disponibilidad",body:"Fracción de FAD disponible tanto durante el pulso como en servicio continuo para este modelo. No sustituye el control real del compresor."},
  psFactor:{title:"Reserva de volumen",body:"Factor de diseño propuesto sobre el déficit de un pulso. No cubre incertidumbres de toda la red ni reemplaza análisis de ciclos."},
  psLoss:{title:"Pérdida de red",body:"Pérdida estimada desde N03 para un único tramo equivalente. Si N03 no puede evaluarla, la condición de presión mínima queda NO EVALUABLE."}
 });
 run();
}
