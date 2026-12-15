import {calculateRollerChainDrive} from './chains.mjs';
import {getTsubakiChainModels,getTsubakiChainModel,lookupTsubakiChainPower} from './chains-catalog.mjs';
import {sortCatalog} from './catalog-presentation.mjs';
import {publishEngineeringLink,invalidateEngineeringLink} from './engineering-links.mjs';
import {selectedCommercialComponent} from './component-catalogs.mjs';
const fmt=(v,d=2)=>Number(v).toLocaleString('es-MX',{minimumFractionDigits:d,maximumFractionDigits:d});
export function mountChains(root,notify=()=>{}){
 root._chainsController?.abort();const controller=new AbortController();root._chainsController=controller;const signal=controller.signal;
 let mode='guided',lastResult=null;
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / TRANSMISIÓN DE POTENCIA</div><h1 class="view-title">Cadenas de transmisión</h1><p class="view-copy">Predimensionamiento geométrico y cinemático de transmisiones con cadenas de rodillos.</p></div><span class="banner-tag">MÓDULO 05</span></div>
 <div class="mechanical-banner"><div><b>Alcance técnico de esta versión</b><p>Cadena de rodillos de paso corto, transmisión entre dos catarinas, ejes paralelos y operación continua. La capacidad de potencia se verifica con datos de catálogo de fabricante.</p></div><span class="banner-tag">PREDIMENSIONAMIENTO</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" class="unit-option active" id="chainGuided">Guiado</button><button type="button" class="unit-option" id="chainAdvanced">Avanzado</button></div><small>Geometría en mm · potencia en kW · velocidad en rpm</small></div>
 <div class="chain-layout">
 <section class="panel shaft-inputs"><div class="section-head"><h2>01 · Datos de la transmisión</h2><small>ENTRADAS PRINCIPALES</small></div>
 <p class="chain-intro">Indica qué potencia y velocidad debe transmitir el sistema, el tamaño de las catarinas y el espacio disponible. La aplicación calculará la relación, la velocidad de cadena y la longitud geométrica aproximada.</p>
 <div class="chain-catalog-box">
 <div class="section-head"><h2>Selección de cadena</h2><small>CATÁLOGO INICIAL</small></div>
 <div class="field-grid bearing-fields chain-catalog-fields">
  <label>Fabricante <span>CATÁLOGO / MANUAL</span><select id="chManufacturer"><option value="manual" selected>Manual / otro fabricante</option><option value="tsubaki">Tsubaki</option></select></label>
  <label id="chFamilyWrap" hidden>Norma / familia <span>ESTÁNDAR</span><select id="chFamily"><option value="bs-din" selected>BS / DIN · GT4 Winner</option><option value="ansi">ANSI · G8</option></select></label>
  <label id="chModelWrap" hidden>Modelo de cadena <span>REFERENCIA AUTOMÁTICA</span><select id="chModel"></select></label>
  <label>Lubricación <span>CONFIRMAR EN INSTALACIÓN</span><select id="chLubrication"><option value="">Por definir</option><option value="AI">AI · manual</option><option value="AII">AII · goteo</option><option value="B">B · baño / disco</option><option value="C">C · forzada</option></select></label>
 </div>
 <p class="hint" id="chainCatalogHint">Puedes introducir un paso manualmente. Al elegir un modelo del catálogo, el paso y la referencia se completan automáticamente. La potencia solo se carga en combinaciones con tabla verificable.</p>
</div>
<div class="field-grid bearing-fields">
 <label>Potencia transmitida <span>kW</span><input id="chPower" type="number" min=".001" step="any" value="2.2"></label>
 <label>Velocidad del eje motriz <span>rpm</span><input id="chRPM" type="number" min=".1" step="any" value="1450"></label>
 <label>Paso de cadena (p) <span>mm</span><select id="chPitch"><option value="6.35">6.35 · 1/4 in</option><option value="8">8 mm</option><option value="9.525">9.525 · 3/8 in</option><option selected value="12.7">12.70 · 1/2 in</option><option value="15.875">15.875 · 5/8 in</option><option value="19.05">19.05 · 3/4 in</option><option value="25.4">25.40 · 1 in</option><option value="31.75">31.75 · 1 1/4 in</option><option value="38.1">38.10 · 1 1/2 in</option><option value="44.45">44.45 · 1 3/4 in</option><option value="50.8">50.80 · 2 in</option><option value="57.15">57.15 · 2 1/4 in</option><option value="63.5">63.50 · 2 1/2 in</option><option value="76.2">76.20 · 3 in</option><option value="88.9">88.90 · 3 1/2 in</option></select></label>
 <label>Dientes del piñón (z₁) <span>dientes</span><input id="chZ1" type="number" min="5" max="120" step="1" value="19"></label>
 <label>Dientes de la catarina (z₂) <span>dientes</span><input id="chZ2" type="number" min="5" max="150" step="1" value="57"></label>
 <label>Distancia entre centros <span>mm</span><input id="chCenter" type="number" min="1" step="any" value="500"></label>
 <label>Tipo de impacto <span>FACTOR PROPUESTO</span><select id="chGuidedDuty"><option value="1">Suave · Ks 1.00</option><option value="1.3" selected>Moderado · Ks 1.30</option><option value="1.5">Alto · Ks 1.50</option></select></label>
 </div>
 <div class="chain-advanced-fields" id="chainAdvancedFields" hidden>
  <div class="section-head"><h2>02 · Condiciones y verificación</h2><small>MODO AVANZADO</small></div>
  <div class="field-grid bearing-fields">
   <label>Factor de servicio Ks <span>—</span><input id="chService" type="number" min=".1" step=".01" value="1.3"></label>
   <label>Número de hileras <span>—</span><select id="chStrands"><option value="1">Simple · 1</option><option value="2">Doble · 2</option><option value="3">Triple · 3</option><option value="4">Cuádruple · 4</option></select></label>
   <label>Potencia admisible de catálogo <span>kW</span><input id="chRated" type="number" min=".001" step="any" placeholder="Dato de fabricante"></label>
   <label>Número de pasos de cadena <span>pasos pares</span><input id="chLinks" type="number" min="2" step="2" placeholder="Automático por centros"></label>
   <label>Longitud medida para inspección <span>mm</span><input id="chMeasured" type="number" min=".1" step="any" placeholder="Opcional"></label>
   <label>Pasos incluidos en medición <span>—</span><input id="chMeasuredLinks" type="number" min="2" step="1" value="100"></label>
   <label>Límite máximo de elongación <span>% · DEL FABRICANTE</span><input id="chWearLimit" type="number" min=".001" step="any" placeholder="Confirmar criterio específico"></label>
  </div>
  <label class="chain-source-label">Referencia de límite de desgaste <span>FABRICANTE Y APLICACIÓN · OBLIGATORIO PARA EVALUAR</span><input id="chWearSource" type="text" placeholder="Modelo de cadena, catálogo, límite de desgaste y condición"></label>
  <label class="chain-source-label">Referencia manual de capacidad <span>SOLO SI CAPTURAS UNA POTENCIA MANUAL</span><input id="chSource" type="text" placeholder="Ej. Fabricante, serie, tabla, rpm, dientes, lubricación y número de hileras"></label>
  <p class="hint">La potencia admisible debe corresponder a la combinación real de cadena, catarina pequeña, rpm, número de hileras y lubricación. No introduzcas la resistencia a tracción en este campo. Si seleccionaste una referencia del catálogo integrado, no necesitas escribirla aquí. Si introduces una potencia manual, documenta su fuente; de lo contrario, quedará NO EVALUABLE.</p>
  <p class="hint">El selector Guiado propone Ks=1.00, 1.30 o 1.50 según impacto suave, moderado o alto, como aproximación inicial a la tabla general de selección Tsubaki para motor/turbina. La tabla del fabricante y el tipo de accionamiento deben confirmarse antes de la selección final. En Avanzado el factor es editable.</p>
 </div>
 <div class="form-actions"><button type="button" class="primary-btn" id="chainCalculate">Calcular y verificar</button></div>
 </section>
 <section class="panel chain-visual-panel"><div class="section-head"><h2>03 · Esquema de transmisión</h2><small>GEOMETRÍA IDEALIZADA</small></div>
 <div class="chain-svg-wrap"><svg id="chainDrawing" viewBox="0 0 620 270" role="img" aria-label="Esquema de dos catarinas conectadas por cadena"><defs><pattern id="chainDash" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2.1" fill="#f59a61"/></pattern></defs><path d="M145 55 H475 A80 80 0 0 1 475 215 H145 A80 80 0 0 1 145 55" fill="none" stroke="#f59a61" stroke-width="5" stroke-dasharray="7 6"/><circle cx="145" cy="135" r="80" fill="#1a2b39" stroke="#7890a2" stroke-width="3"/><circle cx="475" cy="135" r="80" fill="#1a2b39" stroke="#7890a2" stroke-width="3"/><circle cx="145" cy="135" r="58" fill="none" stroke="#506879" stroke-width="2" stroke-dasharray="4 4"/><circle cx="475" cy="135" r="58" fill="none" stroke="#506879" stroke-width="2" stroke-dasharray="4 4"/><circle cx="145" cy="135" r="7" fill="#f59a61"/><circle cx="475" cy="135" r="7" fill="#f59a61"/><path d="M145 35 V18 M475 35 V18 M145 12 H475" stroke="#91a7b8" stroke-width="1.4" fill="none"/><path d="M145 8 l7 4 -7 4 M475 8 l-7 4 7 4" stroke="#91a7b8" fill="none"/><text x="310" y="5" text-anchor="middle" fill="#b6c5d1" font-size="12">C · DISTANCIA ENTRE CENTROS</text><text x="145" y="245" text-anchor="middle" fill="#f2f5f8" font-size="13">z₁ · PIÑÓN</text><text x="475" y="245" text-anchor="middle" fill="#f2f5f8" font-size="13">z₂ · CATARINA</text><text x="310" y="263" text-anchor="middle" fill="#91a1b0" font-size="10">Esquema no a escala · sin tensor ni guía</text></svg></div>
 <div class="chain-visual-legend"><span><i class="chain-dot"></i>Cadena de rodillos</span><span><i class="chain-dot chain-dot-metal"></i>Catarinas</span></div>
 <div class="chain-result" id="chainResult" aria-live="polite"><div class="chain-result-empty">Introduce los datos y pulsa <b>Calcular y verificar</b> para obtener el predimensionamiento.</div></div>
 </section>
 </div>
 <section class="panel chain-method-panel"><div class="section-head"><h2>04 · Método, hipótesis y referencias</h2><small>TRAZABILIDAD</small></div>
 <p><b>Geometría:</b> diámetro primitivo d = p / sen(π/z). Longitud aproximada en pasos Lp = 2C/p + (z₁+z₂)/2 + ((z₂−z₁)²/(4π²))/(C/p). Se redondea a un número par de pasos y se recalcula la distancia real entre centros.</p>
 <p><b>Cinemática:</b> i = z₂/z₁ = n₁/n₂; v = p·z₁·n₁/60; T = 9550·P/n; Ft = P/v. Unidades coherentes según cada ecuación.</p>
 <p><b>Capacidad:</b> P_diseño = P·Ks. La comparación con potencia de catálogo solo se realiza cuando se introduce la capacidad publicada para las condiciones concretas de la selección. La resistencia mínima a tracción no sustituye la potencia admisible ni la resistencia a fatiga/desgaste.</p>
 <ul class="chain-ref-list">
  <li><a href="https://www.iso.org/standard/61232.html" target="_blank" rel="noopener">ISO 606:2015</a> — dimensiones, tolerancias, medición, precarga y características mecánicas de cadenas de rodillos de precisión.</li>
  <li><a href="https://www.asme.org/codes-standards/find-codes-standards/precision-power-transmission-roller-chains-attachments-and-sprockets" target="_blank" rel="noopener">ASME B29.1-2011 (R2022)</a> — cadenas y catarinas de transmisión de precisión.</li>
  <li><a href="https://en.tt-net.tsubakimoto.co.jp/tecs/engd/cdc/engd_cdc_sen_ipn.asp" target="_blank" rel="noopener">Tsubaki — método general de selección</a> — factores de servicio, potencia de diseño, dientes y comprobación de capacidad por tablas.</li>
  <li><a href="https://tt-net.tsubakimoto.co.jp/lib/catalog/C_CDC_EN/book/data/all_page.pdf" target="_blank" rel="noopener">Tsubaki — Drive Chain & Sprockets, ver. 2</a> — tablas de potencia, límites de aplicación y condiciones de lubricación.</li>
  <li><a href="https://tsubaki.es/productos/drive-chain/standard" target="_blank" rel="noopener">Tsubaki — cadena estándar BS/DIN</a> — designaciones y pasos nominales.</li>
  <li><a href="https://en.tsubaki.in/products/chain/attachment-chain/ansi-standard-attachment-chain/ansi-single-pitch-standard/" target="_blank" rel="noopener">Tsubaki — cadena estándar ANSI</a> — designaciones y pasos nominales.</li>
 </ul>
 <p class="hint">Esta versión no declara conformidad integral con ISO/ASME ni sustituye la selección final del fabricante. No evalúa fatiga detallada de placas/pasadores, presión de articulación, desgaste de bujes, lubricación automática, cargas dinámicas de arranque/frenado, desalineación, vibración, corrosión, guardas ni seguridad de máquina.</p></section>`;
 const $=s=>root.querySelector(s);
 const read=()=>{
  const strands=mode==='guided'?1:Number($('#chStrands').value||1);
  const selectedModel=$('#chManufacturer').value==='tsubaki'?getTsubakiChainModel($('#chModel').value,$('#chFamily').value):null;
  const automatic=selectedModel?lookupTsubakiChainPower({model:selectedModel.model,smallTeeth:$('#chZ1').value,inputRPM:$('#chRPM').value,lubrication:$('#chLubrication').value,strands}):null;
  const manualRated=mode==='advanced'&&$('#chRated').value!=='';
  return {powerKW:$('#chPower').value,inputRPM:$('#chRPM').value,pitchMm:$('#chPitch').value,smallTeeth:$('#chZ1').value,largeTeeth:$('#chZ2').value,centerDistanceMm:$('#chCenter').value,serviceFactor:mode==='guided'?$('#chGuidedDuty').value:$('#chService').value,strands,ratedPowerKW:manualRated?$('#chRated').value:(automatic?.ratedPowerKW??''),chainLinks:mode==='advanced'?$('#chLinks').value:'',measuredLengthMm:mode==='advanced'?$('#chMeasured').value:'',measuredLinks:mode==='advanced'?$('#chMeasuredLinks').value:100,maxElongationPercent:mode==='advanced'?$('#chWearLimit').value:'',wearSource:mode==='advanced'?$('#chWearSource').value:'',ratingSource:manualRated?$('#chSource').value:(automatic?.source??''),catalogRating:automatic,catalogModel:selectedModel};
 };
 function render(){
  invalidateEngineeringLink('chain-load');
  try{
   const r=calculateRollerChainDrive(read());lastResult=r;
   const cap=r.wear.passes===false?'<span class="chain-state bad">NO CUMPLE · DESGASTE</span>':r.capacity.capacityEvaluable?(r.capacity.passes?'<span class="chain-state good">CAPACIDAD CUMPLE · VERIFICACIÓN PARCIAL</span>':'<span class="chain-state bad">CAPACIDAD NO CUMPLE</span>'):'<span class="chain-state warn">CAPACIDAD NO EVALUABLE</span>';
   const capacityDetail=r.capacity.capacityEvaluable?'<div><span>Potencia admisible de catálogo</span><b>'+fmt(r.capacity.ratedPowerKW,2)+' kW</b></div>':'';
   const selectedCatalog=$('#chManufacturer').value==='tsubaki'?getTsubakiChainModel($('#chModel').value,$('#chFamily').value):null;
   const catalogDetail=selectedCatalog?'<div><span>Cadena seleccionada</span><b>Tsubaki '+selectedCatalog.model+' · '+fmt(selectedCatalog.pitchMm,3)+' mm</b></div>':'<div><span>Cadena seleccionada</span><b>Selección manual</b></div>';
   $('#chainResult').innerHTML=`<div class="chain-summary"><div class="chain-summary-title"><span>RESULTADO DEL ANÁLISIS</span><b>${cap}</b></div><div class="chain-kpis"><div><small>Relación</small><strong>${fmt(r.geometry.ratio,3)} : 1</strong></div><div><small>Velocidad salida</small><strong>${fmt(r.kinematics.outputRPM,1)} rpm</strong></div><div><small>Velocidad cadena</small><strong>${fmt(r.kinematics.chainSpeed,2)} m/s</strong></div><div><small>Fuerza tangencial</small><strong>${fmt(r.loads.tangentialForce,0)} N</strong></div></div><div class="chain-result-grid"><div><span>Diámetro primitivo piñón</span><b>${fmt(r.geometry.pitchDiameter1)} mm</b></div><div><span>Diámetro primitivo catarina</span><b>${fmt(r.geometry.pitchDiameter2)} mm</b></div><div><span>Longitud de cadena</span><b>${r.geometry.selectedLinks} pasos · ${fmt(r.geometry.selectedLinks*r.geometry.pitchMm)} mm</b></div><div><span>Distancia real entre centros</span><b>${fmt(r.geometry.actualCenterDistance)} mm</b></div><div><span>Par de entrada</span><b>${fmt(r.kinematics.torqueInput)} N·m</b></div><div><span>Par de salida ideal</span><b>${fmt(r.kinematics.torqueOutput)} N·m</b></div><div><span>Potencia de diseño</span><b>${fmt(r.loads.designPowerKW,3)} kW</b></div>${catalogDetail}${capacityDetail}<div><span>Ajuste de centros</span><b>${r.geometry.centerAdjustment===null?'—':fmt(r.geometry.centerAdjustment)+' mm'}</b></div></div>${r.wear.elongationPercent===null?'':`<div class="chain-wear">Elongación medida: <b>${fmt(r.wear.elongationPercent,3)} %</b> · ${r.wear.evaluable?(r.wear.passes?"DENTRO DEL LÍMITE DOCUMENTADO":"NO CUMPLE · LÍMITE DE DESGASTE SUPERADO"):"CRITERIO DE DESGASTE NO EVALUABLE"}${r.wear.evaluable?" · Máximo "+fmt(r.wear.allowedWearPercent,3)+" %":""}.</div>`}<div class="chain-warnings">${r.warnings.map(w=>'<p>⚠ '+w+'</p>').join('')}</div><div class="chain-formula-note">Los resultados geométricos son de predimensionamiento. ${r.capacity.capacityEvaluable?'La potencia admisible documentada se comparó con la potencia de diseño. Fuente: '+r.capacity.ratingSource:'La capacidad permanece NO EVALUABLE para esta combinación de cadena y condiciones.'}</div></div>`;
   $('#chainResult').insertAdjacentHTML('beforeend','<section class="panel engineering-transfer engineering-transfer-compact"><div class="section-head"><h2>Enviar datos a otra calculadora</h2><small>CONEXIÓN ENTRE MÓDULOS · OPCIONAL</small></div><div class="engineering-transfer-route"><strong>05 · Cadenas</strong><span aria-hidden="true">→</span><span>01 · Ejes</span></div><p class="hint">Este botón publica en la sesión la fuerza tangencial Ft (N), el torque de entrada (N·m) y la RPM. Después abre <b>01 · Ejes → Transferencia entre calculadoras</b>, selecciona posición X y plano Y/Z, y pulsa <b>Importar carga</b>. No se agrega ninguna carga al eje hasta que la importes allí.</p><button type="button" class="subtle-btn engineering-transfer-action" id="chSendShaft">ENVIAR CARGA A EJES · M01</button><p class="hint">Alcance parcial: Ft no representa por sí sola la carga radial completa; verifica ramal flojo, dirección, choques y montaje.</p></section>');
  }catch(error){lastResult=null;$('#chainResult').innerHTML='<div class="chain-error">'+error.message+'</div>';}
 }
 function populateChainModels(){
  const family=$('#chFamily').value,models=sortCatalog(getTsubakiChainModels(family),'chain');
  $('#chModel').innerHTML=models.map(m=>'<option value="'+m.model+'">'+fmt(m.pitchMm,3)+' mm · '+m.model+' · '+(family==='ansi'?'ANSI':'BS/DIN')+'</option>').join('');
  const preferred=family==='bs-din'?'RS08B':'RS40';
  if(models.some(m=>m.model===preferred))$('#chModel').value=preferred;
  syncCatalogModel();
 }
 function syncCatalogModel(){
  const active=$('#chManufacturer').value==='tsubaki';
  $('#chFamilyWrap').hidden=!active;$('#chModelWrap').hidden=!active;
  $('#chPitch').disabled=active;
  if(active){
   const m=getTsubakiChainModel($('#chModel').value,$('#chFamily').value);
   if(m)$('#chPitch').value=String(m.pitchMm);
   $('#chainCatalogHint').textContent=m?'Referencia seleccionada: Tsubaki '+m.model+' · '+m.standard+'. El paso se completa desde el catálogo. La potencia admisible solo se recupera para combinaciones con tabla de fabricante disponible: RS08B requiere piñón de 19 dientes, 1000–4000 rpm y lubricación B. Si falta alguna condición, queda NO EVALUABLE.':'Selecciona un modelo de catálogo.';
  }else{
   $('#chainCatalogHint').textContent='Modo manual: selecciona el paso y, en Avanzado, captura potencia admisible y referencia documental si cuentas con datos verificables.';
  }
  render();
 }
 $('#chManufacturer').addEventListener('change',()=>{if($('#chManufacturer').value==='tsubaki')populateChainModels();else syncCatalogModel();},{signal});
 $('#chFamily').addEventListener('change',populateChainModels,{signal});
 $('#chModel').addEventListener('change',syncCatalogModel,{signal});
 function setMode(next){mode=next;const adv=next==='advanced';$('#chainAdvancedFields').hidden=!adv;$('#chainGuided').classList.toggle('active',!adv);$('#chainAdvanced').classList.toggle('active',adv);render();}
 $('#chainGuided').addEventListener('click',()=>setMode('guided'),{signal});$('#chainAdvanced').addEventListener('click',()=>setMode('advanced'),{signal});
 root.addEventListener('click',e=>{if(e.target.id!=='chSendShaft')return;try{if(!lastResult)throw Error('Calcula la transmisión antes de transferirla.');publishEngineeringLink({kind:'chain-load',forceN:lastResult.loads.tangentialForce,torqueNm:lastResult.kinematics.torqueInput,rpm:Number($('#chRPM').value),diameterMm:lastResult.geometry.pitchDiameter1});e.target.textContent='CARGA ENVIADA · ABRE EJES (M01)';notify('Fuerza tangencial de cadena disponible. Abre Ejes y confirma el plano y la posición.');}catch(err){notify(err.message);}},{signal});
 $('#chainCalculate').addEventListener('click',()=>{render();if(lastResult)notify('Cálculo de transmisión por cadena actualizado.');},{signal});
 root.addEventListener('change',e=>{if(e.target.matches('input,select')&&!['chManufacturer','chFamily','chModel'].includes(e.target.id))render();},{signal});
 root.addEventListener('input',e=>{if(e.target.matches('input'))render();},{signal});
 const commercialChoice=selectedCommercialComponent("chains");
 const commercialChain=commercialChoice?.id.startsWith("chain-")?getTsubakiChainModel(commercialChoice.id.slice(6)):null;
 if(commercialChain){$('#chManufacturer').value='tsubaki';$('#chFamily').value=commercialChain.family;populateChainModels();$('#chModel').value=commercialChain.model;syncCatalogModel();}
 else render();
}
