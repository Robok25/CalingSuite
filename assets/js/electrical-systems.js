import {calculateElectricalCable,calculateElectricalProtection,calculateMotorStarting,calculateTransformer,calculateElectricalLoads,publishElectrical,importedElectrical} from "./electrical-systems.mjs";
import {importedE01Motor} from "./electrical-motor.mjs";
import {installFieldHelp} from "./field-help.js";
const fmt=(v,d=2)=>v===null||!Number.isFinite(v)?"NO EVALUABLE":Number(v).toLocaleString("es-MX",{minimumFractionDigits:d,maximumFractionDigits:d});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const commonPhase=[["three","Trifásico equilibrado"],["single","Monofásico"],["dc","Corriente continua"]];
const metricNames={
  resistivityOhmMm2M:["Resistividad estimada del conductor","Ω·mm²/m"],
  resistanceOhmPerM:["Resistencia eléctrica por metro","Ω/m"],
  resistiveDropV:["Componente resistiva de la caída","V"],
  reactiveDropV:["Componente reactiva de la caída","V"],
  voltageDropV:["Caída total de tensión","V"],
  voltageDropPct:["Caída total respecto a la tensión nominal","%"],
  resistiveDropPct:["Caída resistiva respecto a la tensión nominal","%"],
  correctedAmpacityA:["Ampacidad corregida por factores","A"],
  effectiveAmpacityA:["Ampacidad efectiva limitada por terminal","A"],
  marginNominalA:["Margen nominal del dispositivo In − Ib","A"],
  cableMarginA:["Margen de conducción Iz − In","A"],
  faultBreakingMarginKa:["Margen de capacidad de corte","kA"],
  estimatedLineStartA:["Corriente de arranque estimada","A"],
  estimatedStartTorqueNm:["Par de arranque estático estimado","N·m"],
  currentReductionFactor:["Factor de corriente respecto al arranque directo","×"],
  ratio:["Relación de tensiones primario/secundario","×"],
  ratedPrimaryA:["Corriente nominal primaria","A"],
  ratedSecondaryA:["Corriente nominal secundaria","A"],
  actualSecondaryA:["Corriente secundaria de la carga","A"],
  loadPct:["Porcentaje de carga del transformador","%"],
  outputKw:["Potencia activa entregada a la carga","kW"],
  lossKw:["Pérdidas estimadas","kW"],
  idealSecondaryFaultKa:["Cortocircuito secundario idealizado","kA"],
  totalActiveKw:["Demanda total de potencia activa","kW"],
  totalKva:["Demanda total aparente","kVA"],
  designCurrentA:["Corriente de demanda calculada","A"],
  reactiveKvar:["Potencia reactiva estimada","kvar"]
};
const detailMetric=([key,value])=>{const [label,unit]=metricNames[key]||[key,""];return [label,fmt(value,4)+(value!==null&&unit?" "+unit:"")];};
const F=(title,unit,value,advanced=false,help="")=>({title,unit,value:String(value),advanced,help});
const S=(title,options,value,advanced=false)=>({title,options,value,advanced});
const config={
 cables:{code:"E02",name:"Conductores y caída de tensión",description:"Cálculo preliminar de la caída resistiva/reactiva y de la ampacidad corregida cuando hay datos tabulados.",engine:calculateElectricalCable,fields:{
 phase:S("Sistema",commonPhase,"three"),material:S("Material del conductor",[["Cu","Cobre"],["Al","Aluminio"]],"Cu"),loadA:F("Corriente de carga / diseño Ib","A",20),voltageV:F("Tensión de servicio","V",230),lengthM:F("Longitud física de ida","m",30),areaMm2:F("Sección del conductor","mm²",4),conductorTempC:F("Temperatura estimada del conductor","°C",70),powerFactor:F("Factor de potencia","cos φ",.85),reactanceOhmKm:F("Reactancia de línea documentada","Ω/km · vacío = caída total NO EVALUABLE","",true),maxDropPct:F("Límite de caída de tensión establecido","%",3),tableAmpacityA:F("Ampacidad tabulada aplicable","A · vacío = NO EVALUABLE","",true),tempCorrection:F("Factor por temperatura de tabla","factor",1,true),groupingCorrection:F("Factor por agrupamiento","factor",1,true),terminalLimitA:F("Límite de ampacidad por temperatura terminal","A · vacío = no confirmado","",true)},metrics:[["Caída de tensión completa","voltageDropV","V"],["Caída porcentual completa","voltageDropPct","%"],["Componente resistiva","resistiveDropV","V"],["Ampacidad corregida efectiva","effectiveAmpacityA","A"]],checks:[["Caída ≤ límite fijado","voltageDropPass"],["Ampacidad efectiva ≥ carga","ampacityPass"],["Conductor e instalación certificados","installationVerified"]],import:{from:"E01",data:()=>importedE01Motor(),map:{loadA:"lineCurrentA",voltageV:"lineVoltageV",powerFactor:"powerFactor"}},alternateImport:{from:"E06",data:()=>importedElectrical("E06"),map:{loadA:"loadA",voltageV:"voltageV",phase:"phase",powerFactor:"powerFactor"}},next:"protection",nextLabel:"E03 · Protecciones"},
 protection:{code:"E03",name:"Verificación preliminar de protecciones",description:"Comprobación Ib ≤ In ≤ Iz, poder de corte y tensión de placa. No aprueba curvas, coordinación ni interruptores.",engine:calculateElectricalProtection,fields:{
 loadA:F("Corriente de diseño Ib","A",18.05),deviceNominalA:F("Corriente nominal de dispositivo In","A",20),cableAmpacityA:F("Ampacidad efectiva del conductor Iz","A · vacío = no evaluable",""),voltageV:F("Tensión de servicio","V",230),deviceRatedVoltageV:F("Tensión nominal declarada del dispositivo","V · placa real","",true),prospectiveFaultKa:F("Cortocircuito prospectivo en punto de instalación","kA · valor documentado","",true),breakingCapacityKa:F("Capacidad nominal de corte a tensión aplicable","kA · ficha real","",true)},metrics:[["Margen nominal In − Ib","marginNominalA","A"],["Margen cable Iz − In","cableMarginA","A"],["Margen capacidad de corte","faultBreakingMarginKa","kA"]],checks:[["Ib ≤ In","ibIn"],["In ≤ Iz","inIz"],["Poder de corte ≥ cortocircuito","breaking"],["Tensión de equipo ≥ servicio","voltage"],["Protección y coordinación certificadas","protectionVerified"]],import:{from:"E02",data:()=>importedElectrical("E02"),map:{loadA:"loadA",voltageV:"voltageV",cableAmpacityA:"correctedAmpacityA"}},next:null,nextLabel:"E04 · Arranque"},
 starting:{code:"E04",name:"Arranque de motores trifásicos",description:"Comparación orientativa de arranque directo y estrella-triángulo; arrancador suave y VFD requieren ficha técnica.",engine:calculateMotorStarting,fields:{
 starter:S("Método de arranque",[["direct","Directo a línea (DOL)"],["star-delta","Estrella-triángulo ideal"],["soft","Arrancador suave"],["vfd","Variador de frecuencia (VFD)"]],"direct"),ratedCurrentA:F("Corriente nominal del motor","A",18.05),ratedTorqueNm:F("Par nominal del eje","N·m",30.01),startCurrentMultiplier:F("Multiplicador Iarr / In ilustrativo","veces · confirmar con fabricante",6),startTorqueFactor:F("Factor de par de arranque ilustrativo","veces · confirmar con fabricante",1.8),loadStartingTorqueNm:F("Par resistente al arranque","N·m · vacío = NO EVALUABLE",20),voltageV:F("Tensión de alimentación","V",230),voltageDipPct:F("Caída de tensión estimada al arranque","% · opcional","",true),allowedDipPct:F("Límite de caída al arranque propuesto","%",10,true),loadInertiaKgM2:F("Inercia total de motor y carga","kg·m² · no se simula aceleración","",true)},metrics:[["Corriente de arranque estimada","estimatedLineStartA","A"],["Par inicial estimado","estimatedStartTorqueNm","N·m"],["Factor frente a directo","currentReductionFactor","×"]],checks:[["Par inicial > par resistente (no garantiza aceleración)","loadTorquePass"],["Caída al arranque vs. límite","voltageDropPass"],["Aceleración durante todo el arranque","accelerationVerified"],["Calentamiento de arranque","thermalVerified"]],import:{from:"E01",data:()=>importedE01Motor(),map:{ratedCurrentA:"lineCurrentA",ratedTorqueNm:"ratedTorqueNm",voltageV:"lineVoltageV",startCurrentMultiplier:"startMultiplier"}},next:null,nextLabel:"E05 · Transformadores"},
 transformer:{code:"E05",name:"Transformadores",description:"Relaciones de transformación, corriente primaria/secundaria, carga y estimación ideal de cortocircuito.",engine:calculateTransformer,fields:{
 phase:S("Tipo de transformador",[["three","Trifásico"],["single","Monofásico"]],"three"),ratedKva:F("Capacidad nominal del transformador","kVA",75),primaryV:F("Tensión primaria entre líneas","V",13200),secondaryV:F("Tensión secundaria entre líneas","V",220),loadKva:F("Carga aparente conectada","kVA",50),efficiencyPct:F("Rendimiento nominal supuesto","%",97),powerFactor:F("Factor de potencia conjunto","cos φ",.9),impedancePct:F("Impedancia porcentual de placa","% · vacío = falla NO EVALUABLE","",true)},metrics:[["Relación de tensiones","ratio","×"],["Corriente nominal primaria","ratedPrimaryA","A"],["Corriente nominal secundaria","ratedSecondaryA","A"],["Carga del transformador","loadPct","%"],["Cortocircuito simétrico con fuente rígida","idealSecondaryFaultKa","kA"]],checks:[["Carga aparente ≤ capacidad de placa","loadPass"],["Protecciones adecuadas","protectionVerified"],["Régimen térmico real","thermalVerified"]],next:"loads",nextLabel:"E06 · Cargas"},
 loads:{code:"E06",name:"Demanda eléctrica y cargas",description:"Estimación de demanda activa y aparente por grupos, simultaneidad declarada y capacidad de fuente.",engine:calculateElectricalLoads,fields:{
 phase:S("Sistema",[["three","Trifásico"],["single","Monofásico"]],"three"),voltageV:F("Tensión entre líneas (o monofásica)","V",230),powerFactor:F("Factor de potencia conjunto supuesto","cos φ",.9),motorKw:F("Potencia eléctrica activa de motores","kW de entrada",15),motorFactor:F("Simultaneidad de motores propuesta","0 a 1",.8),otherKw:F("Potencia activa de otras cargas","kW",8),otherFactor:F("Simultaneidad otras cargas","0 a 1",.75),sourceKva:F("Capacidad aparente disponible de fuente","kVA · vacío = no evaluable",30,true)},metrics:[["Potencia activa de demanda","totalActiveKw","kW"],["Demanda aparente total","totalKva","kVA"],["Corriente de diseño","designCurrentA","A"],["Demanda reactiva aproximada","reactiveKvar","kvar"]],checks:[["Capacidad de fuente vs. demanda","sourcePass"],["Desbalance de fases y armónicos","balanceVerified"]],import:{from:"E05",data:()=>importedElectrical("E05"),map:{voltageV:"voltageV",sourceKva:"ratedKva",phase:"phase",powerFactor:"powerFactor"}},next:"cables",nextLabel:"E02 · Conductores"}
};
let drafts={};
const labels=(conf,id)=>Object.entries(conf.fields).map(([k,f])=>'<label class="el-field '+(f.advanced?"el-advanced":"")+'" for="el_'+k+'"><span class="el-name">'+esc(f.title)+'</span><span class="el-unit">'+esc(f.unit||"SELECCIONA")+'</span>'+(f.options?'<select id="el_'+k+'">'+f.options.map(([val,txt])=>'<option value="'+esc(val)+'" '+(f.value===val?"selected":"")+'>'+esc(txt)+'</option>').join("")+'</select>':'<input id="el_'+k+'" type="number" inputmode="decimal" step="any" value="'+esc(f.value)+'">')+'</label>').join("");
export function mountElectricalTool(root,notify=()=>{},id="cables"){
 const conf=config[id];if(!conf)throw Error("Módulo desconocido");
 root._electricalSystemsController?.abort();const controller=new AbortController();root._electricalSystemsController=controller;
 const signal=controller.signal,$=s=>root.querySelector(s),fields=Object.keys(conf.fields);
 root.innerHTML='<div class="shaft-head"><div><div class="eyebrow">INGENIERÍA ELÉCTRICA / '+conf.code+'</div><h1 class="view-title">'+esc(conf.name)+'</h1><p class="view-copy">'+esc(conf.description)+'</p></div><span class="banner-tag">'+conf.code+'</span></div>'+
 '<div class="mechanical-banner"><div><b>Preverificación con límites trazables</b><p>Los valores ilustrativos NO sustituyen datos del fabricante, condiciones de instalación ni la normatividad eléctrica aplicable en México.</p></div><span class="banner-tag">VERIFICACIÓN PARCIAL</span></div>'+
 '<div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" class="unit-option active" id="elGuided">Guiado</button><button type="button" class="unit-option" id="elAdvanced">Avanzado</button></div></div>'+
 (conf.import?'<section class="panel engineering-transfer"><div class="section-head"><h2>01 · Datos desde '+conf.import.from+'</h2><small>OPCIONAL · EXPLÍCITO</small></div><div id="elTransfer" role="status" class="engineering-transfer-source"></div><div class="pneumatic-transfer-actions"><button class="subtle-btn" type="button" id="elImport">IMPORTAR DATOS DE '+conf.import.from+'</button>'+(conf.alternateImport?'<button class="subtle-btn" type="button" id="elAlternateImport">IMPORTAR DATOS DE '+conf.alternateImport.from+'</button>':'')+'</div></section>':'')+
 '<section class="panel"><div class="section-head"><h2>02 · Parámetros de cálculo</h2><small>ENTRADAS PROPUESTAS · CONFIRMAR</small></div><div class="field-grid bearing-fields el-fields">'+labels(conf,id)+'</div></section>'+
 '<section class="panel beam-action"><div><b>Recalcular con los datos ingresados</b><p>Los criterios no verificables se identifican expresamente.</p></div><button type="button" class="primary-btn" id="elCalculate">CALCULAR Y VERIFICAR ↗</button><div class="chain-error" id="elError" role="alert" hidden></div></section>'+
 '<section class="panel result-panel"><div class="section-head"><h2>03 · Resultados del análisis</h2><small>ALCANCE PARCIAL</small></div><div id="elResult" aria-live="polite"></div><div class="pneumatic-transfer-actions"><button class="subtle-btn" type="button" id="elNext" disabled>'+(conf.next?'ENVIAR RESULTADOS A ':'IR A ')+esc(conf.nextLabel)+' ↗</button></div></section>'+
 '<section class="panel"><div class="section-head"><h2>04 · Método y referencias</h2><small>ALCANCES Y TRAZABILIDAD</small></div><div id="elMethod" class="chain-warnings"></div><p class="hint">Las comprobaciones numéricas usan las ecuaciones declaradas en el resultado. Las ampacidades, protecciones, métodos de instalación y criterios normativos definitivos requieren proyecto eléctrico y tablas oficiales.</p><p><a href="https://sidof.segob.gob.mx/notas/docFuente/5280609" target="_blank" rel="noopener noreferrer">NOM-001-SEDE-2012 · Criterios de conductores y ampacidades</a></p><p><a href="https://www.electrical-installation.org/enwiki/Selection_of_a_circuit-breaker" target="_blank" rel="noopener noreferrer">Schneider · Protección y poder de corte</a></p></section>';
 const read=()=>Object.fromEntries(fields.map(k=>[k,$("#el_"+k).value]));
 if(drafts[id])for(const [k,v] of Object.entries(drafts[id]))if(fields.includes(k))$("#el_"+k).value=v;
 const present=(items)=>'<div class="beam-detail-grid">'+items.map(([k,v])=>'<div><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join("")+'</div>';
 const check=v=>v===null?"NO EVALUABLE":v===true?"CUMPLE · CRITERIO PRELIMINAR":v===false?"NO CUMPLE":"NO EVALUABLE";
 let last=null,adv=false;
 const setMode=value=>{adv=value;root.querySelectorAll(".el-advanced").forEach(x=>x.hidden=!value);$("#elGuided").classList.toggle("active",!value);$("#elAdvanced").classList.toggle("active",value)};
 const stale=()=>{last=null;$("#elNext").disabled=true;drafts[id]=read();$("#elError").hidden=true;$("#elResult").innerHTML='<p class="hint">DATOS MODIFICADOS · Pulsa Calcular y verificar.</p>';};
 fields.forEach(k=>$("#el_"+k).addEventListener("input",stale,{signal}));
 root.querySelectorAll(".el-fields input").forEach(input=>input.addEventListener("focus",()=>input.select(),{signal}));
 $("#elGuided").addEventListener("click",()=>setMode(false),{signal});$("#elAdvanced").addEventListener("click",()=>setMode(true),{signal});
 if(conf.import){const refresh=()=>{const d=conf.import.data();$("#elImport").disabled=!d;$("#elTransfer").textContent=d?d.source+" · Datos disponibles para importar.":"SIN TRANSFERENCIA · Calcula y envía desde "+conf.import.from+".";};refresh();$("#elImport").addEventListener("click",()=>{const d=conf.import.data();if(!d)return;for(const [fieldKey,sourceKey] of Object.entries(conf.import.map)){if(d[sourceKey]!=null&&fields.includes(fieldKey))$("#el_"+fieldKey).value=String(d[sourceKey]);}stale();$("#elTransfer").textContent="DATOS IMPORTADOS · "+d.source;notify("Datos de "+conf.import.from+" importados. Confirma su validez.");},{signal});}
 if(conf.alternateImport){
  const alt=conf.alternateImport;
  const data=alt.data();$("#elAlternateImport").disabled=!data;
  $("#elAlternateImport").addEventListener("click",()=>{const v=alt.data();if(!v)return;
   for(const [k,source] of Object.entries(alt.map))if(v[source]!=null&&fields.includes(k))$("#el_"+k).value=String(v[source]);
   stale();$("#elTransfer").textContent="DATOS IMPORTADOS · "+v.source;notify("Datos de "+v.source+" importados. Confirma los valores.");
  },{signal});
 }
 function calculate(){try{const r=conf.engine(read());last=r;drafts[id]=read();
  $("#elResult").innerHTML='<div class="result-title"><h2>'+esc(r.status)+'</h2></div><div class="result-metrics">'+conf.metrics.map(([label,key,unit])=>'<div><span>'+esc(label)+'</span><b>'+(r.metrics[key]===null?'NO EVALUABLE':fmt(r.metrics[key])+' '+esc(unit))+'</b></div>').join("")+'</div><h3>Verificaciones independientes</h3>'+present(conf.checks.map(([label,key])=>[label,check(r.checks[key])]))+
  '<h3>Desglose de magnitudes calculadas</h3>'+present(Object.entries(r.metrics).map(detailMetric));
  $("#elMethod").innerHTML='<h3>Advertencias, supuestos y alcance</h3>'+r.notes.map(w=>'<p>• '+esc(w)+'</p>').join("");
  $("#elNext").disabled=false;$("#elError").hidden=true;notify(conf.code+" · Cálculo completado.");}catch(e){last=null;$("#elNext").disabled=true;$("#elResult").innerHTML='<p class="hint">NO EVALUABLE · Corrige los datos de entrada.</p>';$("#elError").textContent=e.message;$("#elError").hidden=false;}}
 $("#elCalculate").addEventListener("click",calculate,{signal});
 $("#elNext").addEventListener("click",()=>{if(!last)return;if(conf.next)publishElectrical(conf.code,last);drafts[id]=read();window.dispatchEvent(new CustomEvent("calingsuite:open-tool",{detail:{id:"electrical-"+(conf.next||({protection:"starting",starting:"transformer"})[id])}}));},{signal});
 let helps={};for(const [key,f] of Object.entries(conf.fields)){if(f.help)helps["el_"+key]={title:f.title,body:f.help};}
 if(id==="cables")Object.assign(helps,{el_areaMm2:{title:"Sección del conductor",body:"Sección nominal geométrica. No define ampacidad sin aislamiento, método de instalación y tablas aplicables."},el_reactanceOhmKm:{title:"Reactancia",body:"Se requiere para caída AC completa. En blanco no se autoriza el criterio de caída; la parte resistiva sí se muestra."},el_tableAmpacityA:{title:"Ampacidad tabulada",body:"Ingresa un valor de una tabla oficial aplicable a tus condiciones. Sin datos tabulados se conserva NO EVALUABLE; no existe una ampacidad universal por sección."}});
 if(id==="protection")Object.assign(helps,{el_prospectiveFaultKa:{title:"Corriente de cortocircuito",body:"Debe calcularse o documentarse en el punto de instalación. Nunca inferirlo de la corriente nominal del motor."},el_breakingCapacityKa:{title:"Poder de corte",body:"Debe corresponder a la tensión y norma de ensayo del dispositivo real. Un valor numérico superior no prueba coordinación."}});
 installFieldHelp(root,helps);
 setMode(false);calculate();
}
