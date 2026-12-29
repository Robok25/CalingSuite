import {analyzeFilletWeld,electrodes} from "./welds.mjs";
import {mountWeldSymbolAssistant} from "./weld-symbol-assistant.js?v=194";
import {installFieldHelp} from "./field-help.js";
import {selectedCommercialComponent} from "./component-catalogs.mjs";
const fmt=(n,d=2)=>Number(n).toLocaleString("es-MX",{maximumFractionDigits:d,minimumFractionDigits:d});
const inp=(n)=>String(Number(Number(n).toFixed(4)));
export function mountWelds(root,notify=()=>{}){
 root._weldController?.abort();
 const controller=new AbortController(),signal=controller.signal;
 root._weldController=controller;
 let mode="guided",unit="mm",exact={legMm:5,lengthPerWeldMm:100},last=null;
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / UNIONES</div><h1 class="view-title">Uniones soldadas</h1><p class="view-copy">Verificación preliminar del metal de aporte en cordones de filete rectos bajo cargas directas y momento Mz en el plano (Avanzado).</p></div><span class="banner-tag">MÓDULO 09</span></div>
 <div class="mechanical-banner"><div><b>Alcance del análisis</b><p>Filetes de lados iguales a 90°, uno o dos cordones paralelos de igual longitud, o más cordones de igual longitud en Avanzado, sometidos a cargas directas y, en Avanzado, a un momento torsor Mz en el plano. Calcula garganta, esfuerzo máximo y resistencia admisible del metal de aporte. No evalúa el metal base ni una unión completa.</p></div><span class="banner-tag">VERIFICACIÓN PARCIAL</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" id="wdGuided" class="unit-option active">Guiado</button><button type="button" id="wdAdvanced" class="unit-option">Avanzado</button></div><span>Unidades</span><div class="unit-switch"><button type="button" id="wdMM" class="unit-option active">mm</button><button type="button" id="wdIN" class="unit-option">in</button></div><small>Fuerzas en kN · resistencias en MPa · captura hasta 4 decimales</small></div>
 <div class="beam-layout">
 <section class="panel shaft-inputs"><div class="section-head"><h2>01 · Geometría del cordón</h2><small>ENTRADAS</small></div>
 <div class="field-grid bearing-fields">
 <label>Tamaño de filete (cateto) <span class="wd-unit">mm</span><input id="wdLeg" type="number" min="0.01" step="any" value="5"></label>
 <label>Longitud de cada cordón <span class="wd-unit">mm</span><input id="wdLength" type="number" min="0.01" step="any" value="100"></label>
 <label>Número de cordones iguales <span>GEOMETRÍA</span><select id="wdCount"><option value="1">1 cordón</option><option value="2" selected>2 cordones simétricos</option></select></label>
 <label>Consumible de aporte <span>CLASE RESISTENTE · REFERENCIA</span><select id="wdElectrode">${electrodes.map(e=>'<option value="'+e.id+'" '+(e.id==="e70"?"selected":"")+'>'+e.label+'</option>').join("")}</select></label>
 </div><p class="hint">La longitud y el cateto se refieren a cada cordón. En Guiado se supone carga centrada. En Avanzado se permite momento torsor Mz en el plano de cordones paralelos; no se calculan momentos fuera del plano. Confirma compatibilidad del consumible con el metal base.</p></section>
 <section class="panel"><div class="section-head"><h2>02 · Cargas aplicadas</h2><small>FUERZA DIRECTA</small></div>
 <div class="field-grid bearing-fields">
 <label>Fuerza paralela al cordón <span>kN</span><input id="wdFx" type="number" step="any" value="10"></label>
 <label>Fuerza transversal al cordón <span>kN</span><input id="wdFy" type="number" step="any" value="0"></label>
 </div><p class="hint">Las componentes se combinan como resultante vectorial. No se aplica el incremento por dirección de la carga de AISC: se adopta el modelo conservador de esfuerzo nominal 0.60·FEXX.</p>
 <div id="wdAdvancedFields" hidden><div class="section-head"><h2>03 · Parámetros de resistencia</h2><small>AVANZADO</small></div>
 <div class="field-grid bearing-fields">
 <label>Resistencia del aporte FEXX <span>MPa · EDITABLE</span><input id="wdFexx" type="number" min="100" step="any" value="482.6"></label>
 <label>Factor de seguridad ASD Ω <span>AISC J2 · EDITABLE</span><input id="wdOmega" type="number" min="1" step="any" value="2"></label>
 <label>Momento Mz en el plano de los cordones <span>N·m · CON SIGNO</span><input id="wdMoment" type="number" step="any" value="0"></label>
 <label>Separación centro a centro entre cordones <span class="wd-unit">mm</span><input id="wdSpacing" type="number" min="0" step="any" value="50"></label>
 </div><p class="hint">Se utiliza 0.60 FEXX / Ω como resistencia admisible del metal de aporte. Ω = 2 corresponde al enfoque ASD de referencia. No combinar cargas factorizadas LRFD con esta resistencia ASD. El momento Mz actúa solo dentro del plano de la unión; los cordones se suponen paralelos, horizontales e igualmente espaciados. La separación debe ser mayor que cero para grupos con momento.</p></div></section>
 <section class="panel beam-action"><div><b>Modelo de verificación</b><p>Garganta efectiva a = 0.7071·cateto; longitud efectiva corregida para cordones largos; el esfuerzo máximo combina fuerzas directas y, en Avanzado, momento Mz dentro del plano.</p></div><button type="button" class="primary-btn" id="wdCalculate">CALCULAR Y VERIFICAR ↗</button><div id="wdError" class="chain-error" hidden role="alert"></div></section>
 <section class="panel chain-visual-panel beam-visual"><div class="section-head"><h2>04 · Esquema de la unión</h2><small>IDEALIZADO · NO A ESCALA</small></div>
 <div id="wdDiagram" class="beam-diagram"></div><p class="hint">Vista simplificada de cordones de filete rectos. En Guiado la carga es directa y concéntrica. En Avanzado se permite momento Mz en el plano, aplicado alrededor del centroide geométrico de un grupo de cordones iguales.</p></section>
 </div>
 <section class="panel beam-results result-panel" id="wdResults"><div class="section-head"><h2>05 · Resultados del análisis</h2><small>ALCANCE PARCIAL</small></div><div id="wdResult"><div class="chain-result-empty">Introduce geometría y cargas, después pulsa <b>Calcular y verificar</b>.</div></div></section>
 <section class="panel chain-method-panel beam-method"><div class="section-head"><h2>06 · Método, hipótesis y referencias</h2><small>TRAZABILIDAD</small></div>
 <p><b>Garganta:</b> a = s/√2 en filete de lados iguales. <b>Área:</b> Awe = a · Σ(β·L). <b>Esfuerzo:</b> τ = √(Fx²+Fy²) / Awe.</p>
 <p><b>Capacidad ASD del aporte:</b> Rn/Ω = 0.60 · FEXX · Awe / Ω; Ω = 2.00 como criterio inicial. La comprobación aplica solo al metal de soldadura, no al metal base.</p><p><b>Momento Mz en plano (Avanzado):</b> J = aβ Σ[L³/12 + L·yᵢ²]; τx = Fx/A − Mz·y/J; τy = Fy/A + Mz·x/J. Se comprueba el mayor módulo de esfuerzos en los extremos de cada línea. Este método vectorial elástico no representa flexión fuera del plano.</p>
 <p><b>Longitud:</b> longitud nominal mínima 4s; para L/s superior a 100 se utiliza β = 1.2 − 0.002(L/s), limitado a 0.60. En este cribado se aplica conservadoramente la reducción por longitud a los cordones largos.</p>
 <ul class="chain-ref-list"><li><a href="https://www.aisc.org/globalassets/aisc/publications/standards/a360-22-spec-and-commentary.pdf" target="_blank" rel="noopener noreferrer">ANSI/AISC 360-22 · Capítulo J2</a> — requisitos y resistencia de uniones soldadas.</li><li><a href="https://www.aisc.org/globalassets/aisc/university-programs/teaching-aids/first-semester-design-examples---v15.1.pdf" target="_blank" rel="noopener noreferrer">AISC · Design Examples</a> — ejercicios de capacidad de filetes.</li></ul>
 <p class="hint">El momento torsor Mz en el plano se calcula en Avanzado para cordones paralelos iguales. No incluye momentos de flexión fuera del plano, grupos de diferente longitud u orientación, diseño por fatiga, resistencia o fractura del metal base, ni requisitos de fabricación e inspección. La selección de procedimiento, detalles y criterios definitivos depende del proyecto y normas aplicables.</p>
 </section>`;
 mountWeldSymbolAssistant(root);
 const $=selector=>root.querySelector(selector),fromMM=v=>unit==="in"?v/25.4:v,toMM=v=>unit==="in"?Number(v)*25.4:Number(v);
 function draw(){
  const count=Number($("#wdCount").value),l=Number($("#wdLength").value),s=Number($("#wdLeg").value);
  const momentActive=mode==="advanced"&&Math.abs(Number($("#wdMoment").value))>0;
  const momentValue=Number($("#wdMoment").value);
  const momentSign=momentValue>=0?"+":"−";
  const momentMarkup=momentActive?'<path d="M 310 86 A 63 46 0 1 '+(momentValue>=0?'1':'0')+' 211 155" fill="none" stroke="#6cd4e3" stroke-width="2.5"/><path d="M 211 155 l 12 -2 -3 -10" fill="none" stroke="#6cd4e3" stroke-width="2.5"/><text x="360" y="105" fill="#6cd4e3" font-size="13">Mz '+momentSign+' '+fmt(Math.abs(momentValue),2)+' N·m</text>':"";
  $("#wdDiagram").innerHTML='<svg viewBox="0 0 520 230" style="display:block;width:100%;max-width:640px;margin:auto" role="img" aria-label="Grupo de cordones paralelos con carga directa y momento Mz opcional en el plano"><rect x="90" y="48" width="340" height="130" rx="5" fill="#203949" stroke="#547387"/><rect x="132" y="26" width="256" height="174" rx="3" fill="#34495b" fill-opacity=".65" stroke="#7892a1"/>'+Array.from({length:count},(_,i)=>{const y=count===1?105:count===2?i?164:64:55+112*i/(count-1);return '<path d="M144 '+y+' H376" stroke="#f08a3d" stroke-width="6" stroke-linecap="round"/>';}).join("")+momentMarkup+'<path d="M 260 8 V 72" stroke="#ffb052" stroke-width="4"/><path d="M251 61 L260 76 L269 61 Z" fill="#ffb052"/><text x="274" y="19" fill="#e5edf2" font-size="13">F directa</text><text x="260" y="220" text-anchor="middle" fill="#b8cbd6" font-size="13">'+count+' cordón(es) · '+(Number.isFinite(l)?inp(l):"—")+' '+unit+' cada uno · s '+(Number.isFinite(s)?inp(s):"—")+' '+unit+'</text></svg>';
 }
 function invalidate(){last=null;$("#wdResult").innerHTML='<div class="chain-result-empty">Los datos cambiaron. Pulsa <b>Calcular y verificar</b> para actualizar los resultados.</div>';$("#wdError").hidden=true;}
 function syncLength(id,key){const el=$(id);if(el.value===""){exact[key]=NaN;invalidate();return;}const expected=inp(fromMM(exact[key]));if(el.value!==expected)exact[key]=toMM(el.value);invalidate();draw();}
 function changeUnit(next){if(unit===next)return;unit=next;$("#wdLeg").value=inp(fromMM(exact.legMm));$("#wdLength").value=inp(fromMM(exact.lengthPerWeldMm));$("#wdSpacing").value=inp(Number($("#wdSpacing").value)*(next==="in"?1/25.4:25.4));root.querySelectorAll(".wd-unit").forEach(el=>el.textContent=next);$("#wdMM").classList.toggle("active",next==="mm");$("#wdIN").classList.toggle("active",next==="in");draw();if(last){$("#wdResult").innerHTML='<div class="chain-result-empty">Unidades de visualización cambiadas. Pulsa <b>Calcular y verificar</b> para actualizar la presentación.</div>';last=null;}}
 function setMode(next){mode=next;$("#wdGuided").classList.toggle("active",next==="guided");$("#wdAdvanced").classList.toggle("active",next==="advanced");$("#wdAdvancedFields").hidden=next!=="advanced";const select=$("#wdCount");if(next==="advanced"&&select.options.length===2){for(let n=3;n<=8;n++)select.add(new Option(n+" cordones",String(n)));}if(next==="guided"&&Number(select.value)>2)select.value="2";invalidate();draw();}
 function electrode(){const selected=electrodes.find(e=>e.id===$("#wdElectrode").value)||electrodes[1];$("#wdFexx").value=selected.fexxMPa;invalidate();}
 function calculate(){try{
 const r=analyzeFilletWeld({legMm:exact.legMm,lengthPerWeldMm:exact.lengthPerWeldMm,weldCount:$("#wdCount").value,forceParallelKN:$("#wdFx").value,forceTransverseKN:$("#wdFy").value,fexxMPa:$("#wdFexx").value,omega:$("#wdOmega").value,inPlaneMomentNm:mode==="advanced"?$("#wdMoment").value:0,weldSpacingMm:mode==="advanced"?($("#wdSpacing").value===""?NaN:Number($("#wdSpacing").value)*(unit==="in"?25.4:1)):0});
 last=r;$("#wdError").hidden=true;
 const g=r.geometry,p=r.performance,detail=(key,value)=>'<div><span>'+key+'</span><b>'+value+'</b></div>';
 $("#wdResult").innerHTML='<div class="result-title"><span class="eyebrow">VERIFICACIÓN DEL METAL DE APORTE · ASD</span><h2 class="'+(r.checks.metalPass?'pass':'warn')+'">'+r.status+'</h2><p class="hint">ALCANCE PARCIAL · Metal base y unión completa NO EVALUADOS</p></div><div class="result-metrics">'+detail("Fuerza resultante",fmt(p.resultantKN,3)+" kN")+detail("Esfuerzo en garganta",fmt(p.stressMPa,2)+" MPa")+detail("Capacidad ASD solo bajo carga directa",fmt(p.capacityKN,3)+" kN")+detail("Utilización",fmt(p.utilization*100,1)+" %")+'</div><h3>Geometría y resistencia</h3><div class="beam-detail-grid">'+detail("Cateto por cordón",fmt(r.input.legMm,3)+" mm")+detail("Garganta efectiva",fmt(g.throatMm,3)+" mm")+detail("Longitud efectiva por cordón",fmt(g.effectiveLengthPerWeldMm,3)+" mm")+detail("Factor de longitud β",fmt(g.beta,3))+detail("Área efectiva total",fmt(g.effectiveAreaMm2,2)+" mm²")+detail("FEXX",fmt(r.input.fexxMPa,1)+" MPa")+detail("Esfuerzo admisible 0.60FEXX/Ω",fmt(p.allowableStressMPa,2)+" MPa")+detail("Margen disponible",fmt(p.margin,2)+" ×")+detail("Momento en plano Mz",fmt(r.input.inPlaneMomentNm,3)+" N·m")+detail("Separación entre cordones",fmt(r.input.weldSpacingMm,3)+" mm")+detail("Inercia polar grupo J",fmt(g.polarMomentMm4,2)+" mm⁴")+detail("Esfuerzo directo",fmt(p.directStressMPa,3)+" MPa")+detail("Esfuerzo máximo del grupo",fmt(p.stressMPa,3)+" MPa")+'</div><h3>Alcance y limitaciones</h3><div class="chain-warnings">'+r.warnings.map(w=>'<p>• '+w+'</p>').join("")+'</div>';
 notify("Verificación del metal de aporte actualizada; alcance parcial.");
 }catch(e){last=null;$("#wdError").textContent=e.message;$("#wdError").hidden=false;$("#wdResult").innerHTML='<div class="chain-result-empty">No se pudo verificar el modelo. Corrige los datos indicados.</div>';}}
 installFieldHelp(root,{wdLeg:{title:"Cateto del filete",body:"Tamaño nominal de la soldadura de filete. En un filete simétrico de 90 grados, la garganta geométrica es s/√2."},wdLength:{title:"Longitud del cordón",body:"Longitud individual de cada cordón, no la suma. El modelo verifica longitud mínima y reduce conservadoramente longitudes grandes."},wdElectrode:{title:"Clasificación de aporte",body:"Las clases E60XX, E70XX y E80XX representan resistencias nominales mínimas aproximadas de 60, 70 y 80 ksi. Confirma producto y proceso."},wdCount:{title:"Cantidad de cordones",body:"Número de cordones idénticos. En modo Avanzado se admiten cordones paralelos, equidistantes y momento Mz en el plano con método elástico."},
 wdMoment:{title:"Momento de torsión Mz en el plano",body:"Momento de torsión en N·m alrededor del centroide del grupo de soldaduras. Solo carga en el plano del grupo; no flexión fuera de plano."},
 wdSpacing:{title:"Separación entre cordones",body:"Distancia centro a centro entre líneas horizontales de soldadura. Se asume idéntica y constante para todo el grupo."},
 wdOmega:{title:"Factor de resistencia ASD Ω",body:"Factor divisor aplicado a 0.60FEXX. Confirma que las cargas utilizadas sean compatibles con el método ASD."}});
 $("#wdLeg").addEventListener("input",()=>syncLength("#wdLeg","legMm"));
 $("#wdLength").addEventListener("input",()=>syncLength("#wdLength","lengthPerWeldMm"));
 ["wdCount","wdFx","wdFy","wdFexx","wdOmega","wdMoment","wdSpacing"].forEach(id=>$("#"+id).addEventListener("input",()=>{invalidate();draw();}));
 $("#wdElectrode").addEventListener("change",electrode);
 $("#wdGuided").addEventListener("click",()=>setMode("guided"));$("#wdAdvanced").addEventListener("click",()=>setMode("advanced"));
 $("#wdMM").addEventListener("click",()=>changeUnit("mm"));$("#wdIN").addEventListener("click",()=>changeUnit("in"));
 const selectedAporte=selectedCommercialComponent("welds");
 if(selectedAporte){const id=selectedAporte.id.replace(/^weld-/,"");if(electrodes.some(e=>e.id===id)){$("#wdElectrode").value=id;electrode();}}
 $("#wdCalculate").addEventListener("click",calculate);
 draw();
}
