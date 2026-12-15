import {installFieldHelp} from './field-help.js';
import {calculateSpurGearPair} from './gears.mjs';
import {GEAR_MATERIALS} from './gear-materials.js';
import {organizedSelectOptions} from './catalog-presentation.mjs';
import {installTechnicalVisual} from './technical-visuals.js';
import {deriveGuidedGearPair} from './gear-guided.mjs';
const fmt=(v,d=2)=>Number(v).toLocaleString('es-MX',{minimumFractionDigits:d,maximumFractionDigits:d});
const fmtMaybe=(v,d=2)=>Number.isFinite(v)?fmt(v,d):'—';
const val=(root,id)=>root.querySelector('#'+id)?.value??'';
const num=(root,id)=>Number(val(root,id));
export function mountGears(root,notify=()=>{}){
 root._gearsController?.abort();const controller=new AbortController();root._gearsController=controller;const signal=controller.signal;
 const $=selector=>root.querySelector(selector);
 for(const id of ['guideMaterial1','guideMaterial2','gMaterial1','gMaterial2'])organizedSelectOptions(root.querySelector('#'+id),{firstValues:['generic']});
 let mode='guided',lastInput=null;
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / TRANSMISIÓN DE POTENCIA</div><h1 class="view-title">Engranes cilíndricos rectos</h1><p class="view-copy">Geometría de evolvente estándar, cinemática, fuerzas transmitidas y revisión preliminar a flexión.</p></div><span class="banner-tag">MÓDULO 04</span></div>
 <div class="mechanical-banner"><div><b>Alcance de esta versión</b><p>Par externo de engranes rectos, módulo métrico, perfil estándar de 20° sin corrección de perfil. La resistencia Lewis es preliminar y no equivale a una calificación AGMA/ISO.</p></div><span class="banner-tag">PREDIMENSIONAMIENTO</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" class="unit-option active" id="gearGuided">Guiado</button><button type="button" class="unit-option" id="gearAdvanced">Avanzado</button></div><small>Geometría en mm · potencia en kW · par en N·m</small></div>
 <section class="panel gear-guided-panel" id="gearGuidedPanel">
  <div class="section-head"><h2>01 · Describe la transmisión que necesitas</h2><small>MODO GUIADO</small></div>
  <p class="gear-guide-intro">Indica la potencia y la velocidad que necesitas transmitir. La aplicación propondrá una combinación entera de dientes para aproximar la relación solicitada. Es una propuesta geométrica que debes revisar, no una selección validada.</p>
  <div class="field-grid bearing-fields gear-guide-fields">
   <label>Potencia transmitida <span>kW</span><input id="guidePower" type="number" min=".001" step="any" value="1.5"></label>
   <label>Velocidad del eje de entrada <span>rpm</span><input id="guideRPM" type="number" min=".1" step="any" value="1450"></label>
   <label>Relación de reducción deseada <span>—</span><input id="guideRatio" type="number" min=".01" step="any" value="3"></label>
   <label>Dientes del piñón pequeño <span>dientes</span><input id="guidePinionTeeth" type="number" min="12" step="1" value="20"></label>
   <label>Módulo del diente <span>mm</span><select id="guideModule"><option>1</option><option>1.25</option><option>1.5</option><option>2</option><option>2.5</option><option selected>3</option><option value="3.175">3.175 · equivalente 8 DP</option><option>4</option><option>5</option><option>6</option><option>8</option><option>10</option><option>12</option><option>16</option><option>20</option></select></label>
   <label>Ancho de cara del engrane <span>mm</span><input id="guideWidth" type="number" min=".1" step="any" value="30"></label>
  </div>
  <p class="hint" id="gearGuidedLoadFactorNote">Para este predimensionamiento se utiliza un factor combinado de carga propuesto K = 1.65. Es una hipótesis inicial, no un valor normativo ni una selección automática.</p>
  <div class="gear-proposal" id="gearProposal" aria-live="polite"><b>Propuesta inicial:</b> piñón de 20 dientes y rueda de 60 dientes. Relación resultante 3.000 : 1.</div>
  <p class="hint">El módulo y el ancho de cara son dimensiones físicas que influyen en el tamaño y la resistencia. Los valores iniciales son ejemplos editables, no recomendaciones universales. Si sustituyes engranes existentes, utiliza sus planos o mediciones.</p>
  <div class="gear-guide-materials">
   <div class="section-head"><h2>Materiales conocidos (opcional)</h2><small>REFERENCIA ELÁSTICA</small></div>
   <div class="field-grid bearing-fields">
    <label>Material del piñón <span>CATÁLOGO</span><select id="guideMaterial1"><option value="generic">Acero genérico</option><option value="1020-normalized">AISI 1020 · normalizado</option><option value="1045-normalized">AISI 1045 · normalizado</option><option value="1045-qt">AISI 1045 · templado y revenido</option><option value="4140-qt">AISI 4140 · templado y revenido</option><option value="8620-carburized">AISI 8620 · cementado</option><option value="9310-carburized">AISI 9310 · cementado</option><option value="4140-nitrided">AISI 4140 · nitrurado</option></select></label>
    <label>Material de la rueda <span>CATÁLOGO</span><select id="guideMaterial2"><option value="generic">Acero genérico</option><option value="1020-normalized">AISI 1020 · normalizado</option><option value="1045-normalized">AISI 1045 · normalizado</option><option value="1045-qt">AISI 1045 · templado y revenido</option><option value="4140-qt">AISI 4140 · templado y revenido</option></select></label>
   </div>
   <p class="hint">El material solo completa propiedades elásticas disponibles. No determina por sí solo los esfuerzos admisibles ni certifica la resistencia.</p>
  </div>
  <div class="form-actions"><button type="button" class="primary-btn" id="gearGuidedCalculate">Calcular esta propuesta</button></div>
 </section>
 <div class="shaft-grid">
 <section class="panel shaft-inputs" hidden><div class="section-head"><h2>01 · Datos de operación y geometría</h2><small>ENTRADAS</small></div>
 <div id="gearDetailedInputs" hidden>
 <div class="field-grid bearing-fields">
 <label>Potencia transmitida <span>kW</span><input id="gPower" type="number" min=".001" step="any" value="1.5"></label>
 <label>Velocidad de entrada <span>rpm</span><input id="gRPM" type="number" min=".1" step="any" value="1450"></label>
 <label>Vida objetivo <span>horas</span><input id="gLifeHours" type="number" min="1" step="1" value="10000"></label>
 <label>Dientes del piñón z₁ <span>—</span><input id="gZ1" type="number" min="6" step="1" value="20"></label>
 <label>Dientes de la rueda z₂ <span>—</span><input id="gZ2" type="number" min="6" step="1" value="60"></label>
 <label>Tamaño del diente (m) <span>mm</span><select id="gModule"><option>1</option><option>1.25</option><option>1.5</option><option>2</option><option>2.5</option><option selected>3</option><option value="3.175">3.175 · 8 DP (conversión)</option><option>4</option><option>5</option><option>6</option><option>8</option><option>10</option><option>12</option><option>16</option><option>20</option></select></label>
 <label>Ancho de cara b <span>mm</span><input id="gWidth" type="number" min=".1" step="any" value="30"></label>
 <label>Ángulo de presión α <span>°</span><select id="gAngle"><option value="20" selected>20° · estándar</option><option value="14.5">14.5° · fuera de alcance</option><option value="25">25° · fuera de alcance</option></select></label>
 <label>FS requerido <span>—</span><input id="gFS" type="number" min="1" step="any" value="1.5"></label>
 </div>
 <p class="hint">Los valores iniciales son un ejemplo editable, no una selección de diseño. Ambos engranes se consideran externos, rectos, de módulo común y sin desplazamiento de perfil.</p>
 <div class="section-head" style="margin-top:20px"><h2>02 · Resistencia del material</h2><small>REQUERIDO PARA VERIFICAR</small></div>
 <div class="field-grid bearing-fields">
 <label>σF admisible del piñón <span>MPa</span><input id="gAllow1" type="number" min=".1" step="any" placeholder="Dato de material"></label>
 <label>σF admisible de la rueda <span>MPa</span><input id="gAllow2" type="number" min=".1" step="any" placeholder="Dato de material"></label>
 </div><p class="hint">Introduce el esfuerzo admisible de flexión correspondiente al material, tratamiento y vida objetivo. No se infiere a partir de la resistencia a fluencia.</p>
 <div class="section-head" style="margin-top:20px"><h2>03 · Materiales y resistencia superficial</h2><small>CONTACTO AGMA</small></div>
 <div class="field-grid bearing-fields">
 <label>Material del piñón <span>CATÁLOGO</span><select id="gMaterial1">
  <option value="generic" selected>Acero genérico · sin grado definido</option>
  <option value="1020-normalized">AISI 1020 · normalizado</option>
  <option value="1045-normalized">AISI 1045 · normalizado</option>
  <option value="1045-qt">AISI 1045 · templado y revenido</option>
  <option value="4140-qt">AISI 4140 · templado y revenido</option>
  <option value="8620-carburized">AISI 8620 · cementado y templado</option>
  <option value="9310-carburized">AISI 9310 · cementado y templado</option>
  <option value="4140-nitrided">AISI 4140 · nitrurado</option>
 </select></label>
 <label>Material de la rueda <span>CATÁLOGO</span><select id="gMaterial2">
  <option value="generic" selected>Acero genérico · sin grado definido</option>
  <option value="1020-normalized">AISI 1020 · normalizado</option>
  <option value="1045-normalized">AISI 1045 · normalizado</option>
  <option value="1045-qt">AISI 1045 · templado y revenido</option>
  <option value="4140-qt">AISI 4140 · templado y revenido</option>
 </select></label>
 </div>
 <div class="field-grid bearing-fields">
  <div class="hint" id="gMaterialInfo1">Sin grado especificado. Los valores elásticos son una hipótesis genérica de acero.</div>
  <div class="hint" id="gMaterialInfo2">Sin grado especificado. Los valores elásticos son una hipótesis genérica de acero.</div>
 </div>
 <div class="field-grid bearing-fields">
 <label>E del piñón <span>MPa</span><input id="gE1" type="number" min=".1" step="any" value="207000"></label>
 <label>Poisson del piñón <span>—</span><input id="gNu1" type="number" min=".01" max=".49" step=".01" value=".30"></label>
 <label>E de la rueda <span>MPa</span><input id="gE2" type="number" min=".1" step="any" value="207000"></label>
 <label>Poisson de la rueda <span>—</span><input id="gNu2" type="number" min=".01" max=".49" step=".01" value=".30"></label>
 <label>σH admisible del piñón <span>MPa</span><input id="gContactAllow1" type="number" min=".1" step="any" placeholder="Dato de material"></label>
 <label>σH admisible de la rueda <span>MPa</span><input id="gContactAllow2" type="number" min=".1" step="any" placeholder="Dato de material"></label>
 <label>FS superficial requerido <span>—</span><input id="gContactFS" type="number" min="1" step="any" value="1.5"></label>
 <label>Factor de tamaño Ks <span>—</span><input id="gContactSize" type="number" min=".1" step="any" value="1"></label>
 <label>Condición superficial Cf <span>—</span><input id="gSurface" type="number" min=".1" step="any" value="1"></label>
 </div><p class="hint">E = 207 000 MPa y ν = 0.30 son valores iniciales típicos de acero, no una identificación automática del material. Confírmalos o sustitúyelos. Los esfuerzos admisibles de contacto deben estar respaldados por material, dureza, tratamiento y vida; no se deducen de la fluencia. Ks y Cf se proponen en 1.00 como hipótesis iniciales.</p>
 <div id="gearGuidedFactor"><label>Factor combinado de carga K <span>—</span><input id="gCombined" type="number" min=".1" step="any" value="1.65"></label><p class="hint">Valor propuesto de ejemplo. En modo Avanzado puedes desglosarlo en factores de servicio, dinámico y distribución.</p></div><div id="gearAdvancedFields" hidden><div class="section-head" style="margin-top:20px"><h2>03 · Factores de aplicación</h2><small>AVANZADO</small></div><div class="field-grid bearing-fields">
 <label>Factor de servicio Kₒ <span>—</span><input id="gService" type="number" min=".1" step="any" value="1.25"></label>
 <label>Factor dinámico Kᵥ <span>—</span><input id="gDynamic" type="number" min=".1" step="any" value="1.1"></label>
 <label>Distribución Kₘ <span>—</span><input id="gDistribution" type="number" min=".1" step="any" value="1.2"></label>
 </div><p class="hint">Factores propuestos para explorar sensibilidad. No se calculan a partir de calidad AGMA, alineación, montaje o rigidez; deben sustituirse por valores justificados.</p></div>
 <div id="gearE25Register" hidden><div class="section-head" style="margin-top:20px"><h2>04 · Registro manual de factores de referencia</h2><small>PREPARACIÓN E25</small></div>
 <p class="hint">Captura opcional para documentar valores consultados externamente. Estos parámetros NO se aplican a las ecuaciones actuales ni modifican los resultados. La nomenclatura y aplicabilidad deben cotejarse con ANSI/AGMA 2101-E25 antes de habilitar su uso.</p>
 <div class="field-grid bearing-fields">
 <label>Factor de vida a flexión YN <span>—</span><input id="gE25YN" type="number" min=".0001" step="any" placeholder="Sin definir"><select id="gE25OriginYN"><option value="not-defined">No definido</option><option value="user">Introducido</option><option value="catalog">Catálogo / fuente</option><option value="estimated">Estimado / propuesto</option></select></label>
 <label>Factor de vida a contacto ZN <span>—</span><input id="gE25ZN" type="number" min=".0001" step="any" placeholder="Sin definir"><select id="gE25OriginZN"><option value="not-defined">No definido</option><option value="user">Introducido</option><option value="catalog">Catálogo / fuente</option><option value="estimated">Estimado / propuesto</option></select></label>
 <label>Factor de temperatura KT <span>—</span><input id="gE25KT" type="number" min=".0001" step="any" placeholder="Sin definir"><select id="gE25OriginKT"><option value="not-defined">No definido</option><option value="user">Introducido</option><option value="catalog">Catálogo / fuente</option><option value="estimated">Estimado / propuesto</option></select></label>
 <label>Factor de confiabilidad KR <span>—</span><input id="gE25KR" type="number" min=".0001" step="any" placeholder="Sin definir"><select id="gE25OriginKR"><option value="not-defined">No definido</option><option value="user">Introducido</option><option value="catalog">Catálogo / fuente</option><option value="estimated">Estimado / propuesto</option></select></label>
 <label>Factor de condición superficial ZR <span>—</span><input id="gE25ZR" type="number" min=".0001" step="any" placeholder="Sin definir"><select id="gE25OriginZR"><option value="not-defined">No definido</option><option value="user">Introducido</option><option value="catalog">Catálogo / fuente</option><option value="estimated">Estimado / propuesto</option></select></label>
 <label>Geometría de flexión J₁ <span>—</span><input id="gE25J1" type="number" min=".0001" step="any" placeholder="Sin definir"><select id="gE25OriginJ1"><option value="not-defined">No definido</option><option value="user">Introducido</option><option value="catalog">Catálogo / fuente</option><option value="estimated">Estimado / propuesto</option></select></label>
 <label>Geometría de flexión J₂ <span>—</span><input id="gE25J2" type="number" min=".0001" step="any" placeholder="Sin definir"><select id="gE25OriginJ2"><option value="not-defined">No definido</option><option value="user">Introducido</option><option value="catalog">Catálogo / fuente</option><option value="estimated">Estimado / propuesto</option></select></label>
 <label>Geometría de contacto I <span>—</span><input id="gE25I" type="number" min=".0001" step="any" placeholder="Sin definir"><select id="gE25OriginI"><option value="not-defined">No definido</option><option value="user">Introducido</option><option value="catalog">Catálogo / fuente</option><option value="estimated">Estimado / propuesto</option></select></label>
 </div>
 <label>Fuente / referencia consultada <span>DOCUMENTACIÓN</span><input id="gE25Source" type="text" placeholder="Documento, edición, tabla, página o certificado"></label>
 <p class="hint">No se valida aquí el rango normativo de estos factores. “Introducido” significa captura manual, no validación técnica. “Catálogo / fuente” exige identificar la referencia en el campo documental.</p></div>
 </div>
 <div class="form-actions"><button type="button" class="primary-btn" id="gearCalculate">Calcular y verificar</button><button type="button" class="subtle-btn" id="gearReset">Restablecer valores de ejemplo</button></div><div id="gearErrors" class="fastener-errors" aria-live="polite"></div>
 </section><section class="panel" id="gearResults"><h2>04 · Resultados del análisis</h2><div class="empty">Introduce o modifica los datos y ejecuta el cálculo para ver los resultados.</div></section></div>
 <section class="panel bearing-formulas" style="margin-top:16px"><h2>Modelo matemático y limitaciones</h2>
 <p><b>Relación:</b> i = z₂ / z₁; n₂ = n₁ / i; T = 9550 P / n.</p>
 <p><b>Geometría estándar:</b> d = mz; dₐ = m(z + 2); dᶠ = m(z − 2.5); dᵦ = d cos α; a = m(z₁ + z₂)/2.</p>
 <p><b>Fuerzas:</b> Fₜ = 2T₁/d₁; Fᵣ = Fₜ tan α; Fₐ = 0 para engranes rectos.</p>
 <p><b>Flexión Lewis preliminar:</b> σF = Fₜ Kₒ Kᵥ Kₘ /(b m Y). Para el perfil estándar de 20° se usa el factor Y tabulado de Shigley (tabla 14-2), con interpolación lineal entre dientes tabulados.</p>
 <p><b>Contacto AGMA preliminar:</b> σH = ZE √[Ft Ko Kv Ks KH Cf /(d₁ b I)]; ZE = √{1 / [π((1−ν₁²)/E₁ +(1−ν₂²)/E₂)]}; I = (cos α sin α / 2) · z₂/(z₁+z₂).</p>
 <p><b>Relación de contacto:</b> εα = longitud de trayectoria de contacto / paso base. Se busca εα ≥ 1.</p>
 <p><b>No incluido:</b> cálculo automático de admisibles y factores de vida AGMA, ISO 6336 y fatiga detallada, lubricación, desgaste, temperatura, interferencia por herramienta específica, corrección de perfil, backlash, tolerancias, ejes, rodamientos ni carcasa.</p></section>`;
 installFieldHelp(root,{
  gLifeHours:{title:'Vida objetivo de operación',body:'Horas acumuladas de funcionamiento bajo la condición de carga y velocidad indicadas. Se usa para contar ciclos de engrane por diente; todavía no aplica el factor de vida AGMA.'},
  gZ1:{title:'Cantidad de dientes del piñón',body:'Cuenta los dientes del engrane pequeño que transmite el movimiento. El subíndice 1 identifica al piñón.',example:'20 dientes.'},
  gZ2:{title:'Cantidad de dientes de la rueda',body:'Cuenta los dientes del engrane conducido. Junto con los dientes del piñón determina la relación de transmisión.',example:'60 dientes.'},
  gModule:{title:'Tamaño del diente (módulo, m)',body:'El módulo indica el tamaño de los dientes y debe ser igual en ambos engranes para que engranen correctamente. Si partes de un engrane existente, consulta su plano o catálogo.',example:'3 mm.'},
  gWidth:{title:'Ancho de la cara del engrane (b)',body:'Es el ancho axial de la zona dentada que está en contacto. Se mide paralelo al eje del engrane.',example:'30 mm.'},
  gAngle:{title:'Ángulo de presión (α)',body:'Es el ángulo que define la dirección de la fuerza de contacto entre dientes. En este modelo se utiliza el perfil estándar de 20°.',example:'20°.'},
  gFS:{title:'Factor de seguridad requerido',body:'Margen mínimo que deseas exigir entre el esfuerzo admisible introducido y el esfuerzo calculado. No sustituye los factores de carga.'},
  gAllow1:{title:'Esfuerzo admisible a flexión del piñón (σF)',body:'Límite de esfuerzo de flexión permitido para el material y tratamiento del piñón. Debe obtenerse de una fuente técnica compatible con la vida y condiciones de servicio.'},
  gAllow2:{title:'Esfuerzo admisible a flexión de la rueda (σF)',body:'Límite de esfuerzo de flexión permitido para el material y tratamiento de la rueda. No lo deduzcas directamente de la dureza o resistencia última.'},
  gCombined:{title:'Factor combinado de carga (K)',body:'Multiplica la carga nominal para representar efectos de servicio, dinámica y distribución. El valor inicial es solo un ejemplo y debe justificarse.'},
  gService:{title:'Factor de servicio (Kₒ)',body:'Considera la severidad de la aplicación, arranques, impactos y variación de carga. Selecciónalo según el tipo de máquina y accionamiento.'},
  gDynamic:{title:'Factor dinámico (Kᵥ)',body:'Representa cargas adicionales asociadas con errores de fabricación, vibración y dinámica del engrane. No se determina solo con las RPM.'},
  gDistribution:{title:'Factor de distribución de carga (Kₘ)',body:'Considera que la carga puede no repartirse uniformemente a lo largo del ancho del diente por desalineación o deformación.'},
  gE1:{title:'Módulo de elasticidad del piñón (E₁)',body:'Rigidez elástica del material del piñón. Se utiliza para calcular el coeficiente elástico de contacto. Confirma el valor con la ficha técnica del material.'},
  gE2:{title:'Módulo de elasticidad de la rueda (E₂)',body:'Rigidez elástica del material de la rueda. Puede diferir del piñón si los materiales son distintos.'},
  gNu1:{title:'Relación de Poisson del piñón (ν₁)',body:'Relación entre deformación transversal y longitudinal en el régimen elástico. Se utiliza junto con E₁ en el coeficiente elástico.'},
  gNu2:{title:'Relación de Poisson de la rueda (ν₂)',body:'Relación de Poisson del material de la rueda. Se utiliza junto con E₂ en el coeficiente elástico.'},
  gContactAllow1:{title:'Esfuerzo admisible de contacto del piñón (σH,adm)',body:'Capacidad superficial admisible para el material, dureza, tratamiento y vida de diseño del piñón. Debe provenir de una fuente técnica compatible; no se calcula automáticamente en esta etapa.'},
  gContactAllow2:{title:'Esfuerzo admisible de contacto de la rueda (σH,adm)',body:'Capacidad superficial admisible para la rueda. Introduce el valor respaldado por su material y tratamiento; no asumas que es igual al del piñón.'},
  gContactFS:{title:'Factor de seguridad superficial requerido',body:'Margen mínimo exigido contra picadura/contacto. Es independiente del factor de seguridad a flexión porque ambos modos de falla tienen capacidades y criterios distintos.'},
  gContactSize:{title:'Factor de tamaño de contacto (Kₛ)',body:'Factor AGMA que considera efectos de tamaño sobre la capacidad. El valor 1.00 es una hipótesis inicial, no una selección validada.'},
  gSurface:{title:'Factor de condición superficial (Cᶠ)',body:'Factor asociado a la condición de las superficies en contacto. Se inicia en 1.00; si hay acabado especial o condición superficial desfavorable, debe justificarse otro valor.'}
 });
 installTechnicalVisual(root,'gears');
  function applyMaterial(side){
   const id=val(root,'gMaterial'+side),m=GEAR_MATERIALS[id]||GEAR_MATERIALS.generic;
   $('#gE'+side).value=m.elasticModulusMPa;
   $('#gNu'+side).value=m.poisson;
   const props=[m.yieldMPa?('Fluencia: '+m.yieldMPa+' MPa'):'',m.tensileMPa?('Tracción: '+m.tensileMPa+' MPa'):'',m.hardness?('Dureza: '+m.hardness):''].filter(Boolean).join(' · ');
   $('#gMaterialInfo'+side).textContent=m.note+(props?' '+props+'.':'')+' '+m.sourceLabel;
  }
  $('#gMaterial1').addEventListener('change',()=>applyMaterial(1),{signal});
  $('#gMaterial2').addEventListener('change',()=>applyMaterial(2),{signal});
  applyMaterial(1);applyMaterial(2);

 const guided=$('#gearGuided'),advanced=$('#gearAdvanced'),advancedFields=$('#gearAdvancedFields'),guidedFactor=$('#gearGuidedFactor');
 const guidedPanel=$('#gearGuidedPanel'),detailedInputs=$('#gearDetailedInputs');
 function syncGuidedProposal(){
  try{
   const proposal=deriveGuidedGearPair({targetRatio:num(root,'guideRatio'),pinionTeeth:num(root,'guidePinionTeeth')});
   $('#gZ1').value=proposal.pinionTeeth;$('#gZ2').value=proposal.gearTeeth;
   $('#gPower').value=val(root,'guidePower');$('#gRPM').value=val(root,'guideRPM');
   $('#gModule').value=val(root,'guideModule');$('#gWidth').value=val(root,'guideWidth');$('#gAngle').value='20';
   $('#gearGuidedLoadFactorNote').textContent='Factor combinado de carga utilizado: K = '+fmt(num(root,'gCombined'),3)+'. Es una hipótesis propuesta para predimensionamiento; confirma o desglosa sus componentes en Avanzado.';
   $('#gearProposal').innerHTML='<b>Propuesta geométrica:</b> piñón de '+proposal.pinionTeeth+' dientes y rueda de '+proposal.gearTeeth+' dientes. Relación resultante '+fmt(proposal.actualRatio,3)+' : 1 (diferencia respecto al objetivo: '+fmt(proposal.deviationPercent,2)+' %). <span>Comprueba espacio disponible, dimensiones y compatibilidad antes de fabricar.</span>';
   return proposal;
  }catch(error){$('#gearProposal').textContent='No se puede proponer la geometría: '+error.message;return null;}
 }
 ['guidePower','guideRPM','guideRatio','guidePinionTeeth','guideModule','guideWidth'].forEach(id=>$('#'+id).addEventListener('input',syncGuidedProposal,{signal}));
 ['guideMaterial1','guideMaterial2'].forEach((id,index)=>$('#'+id).addEventListener('change',()=>{const side=index+1;$('#gMaterial'+side).value=val(root,id);applyMaterial(side);},{signal}));
 $('#gearGuidedCalculate').addEventListener('click',()=>{if(syncGuidedProposal())$('#gearCalculate').click();},{signal});
 syncGuidedProposal();
 function setMode(next){if(next===mode)return;if(next==='advanced'){syncGuidedProposal();const combined=num(root,'gCombined');$('#gService').value=combined;$('#gDynamic').value=1;$('#gDistribution').value=1;}else{const combined=num(root,'gService')*num(root,'gDynamic')*num(root,'gDistribution');$('#gCombined').value=combined;$('#guidePower').value=val(root,'gPower');$('#guideRPM').value=val(root,'gRPM');$('#guidePinionTeeth').value=val(root,'gZ1');$('#guideRatio').value=Number(val(root,'gZ2'))/Number(val(root,'gZ1'));$('#guideModule').value=val(root,'gModule');$('#guideWidth').value=val(root,'gWidth');$('#guideMaterial1').value=val(root,'gMaterial1');$('#guideMaterial2').value=val(root,'gMaterial2');syncGuidedProposal();}mode=next;$('#gearResults').classList.toggle('gear-guided-results',mode==='guided');guided.classList.toggle('active',mode==='guided');advanced.classList.toggle('active',mode==='advanced');advancedFields.hidden=mode!=='advanced';guidedFactor.hidden=mode!=='guided';$('#gearE25Register').hidden=mode!=='advanced';guidedPanel.hidden=mode!=='guided';detailedInputs.hidden=mode!=='advanced';$('.shaft-inputs').hidden=mode!=='advanced';}
 guided.addEventListener('click',()=>setMode('guided'),{signal});advanced.addEventListener('click',()=>setMode('advanced'),{signal});
 function input(){return {powerKW:num(root,'gPower'),inputRPM:num(root,'gRPM'),pinonTeeth:num(root,'gZ1'),gearTeeth:num(root,'gZ2'),module:num(root,'gModule'),faceWidth:num(root,'gWidth'),pressureAngleDeg:num(root,'gAngle'),requiredSafetyFactor:num(root,'gFS'),requiredContactSafetyFactor:num(root,'gContactFS'),allowableBendingPinion:val(root,'gAllow1'),allowableBendingGear:val(root,'gAllow2'),elasticModulusPinion:val(root,'gE1'),poissonPinion:val(root,'gNu1'),elasticModulusGear:val(root,'gE2'),poissonGear:val(root,'gNu2'),allowableContactPinion:val(root,'gContactAllow1'),allowableContactGear:val(root,'gContactAllow2'),contactSizeFactor:num(root,'gContactSize'),surfaceConditionFactor:num(root,'gSurface'),serviceFactor:mode==='advanced'?num(root,'gService'):num(root,'gCombined'),dynamicFactor:mode==='advanced'?num(root,'gDynamic'):1,loadDistributionFactor:mode==='advanced'?num(root,'gDistribution'):1};}
 function render(r){
  const lifeHours=num(root,'gLifeHours');
  const pinionCycles=num(root,'gRPM')*60*lifeHours;
  const gearCycles=r.kinematics.outputRPM*60*lifeHours;
  const hardFail=Object.values(r.checks).some(v=>v===false);
  const incomplete=Object.values(r.checks).some(v=>v===null);
  const status=hardFail?'NO CUMPLE · VERIFICACIÓN PARCIAL':incomplete?'VERIFICACIÓN PARCIAL · DATOS INCOMPLETOS':'CUMPLE · VERIFICACIÓN PARCIAL';
  const stateClass=hardFail?'bad':incomplete?'pending':'ok';
  const conclusion=hardFail?'El conjunto NO CUMPLE todos los criterios evaluados: revisa los indicadores de geometría, flexión y/o contacto AGMA.':incomplete?'La verificación es PARCIAL. La geometría y los esfuerzos calculados se muestran, pero faltan datos admisibles de material para cerrar una o más verificaciones de resistencia. No interpretes esta condición como cumplimiento.':'Los criterios geométricos, de flexión Lewis y de contacto preliminar introducidos se satisfacen, pero la calificación de resistencia AGMA/ISO completa NO está evaluada: faltan factores aplicados de vida, confiabilidad, temperatura, calidad y geometría normativa. No uses este resultado como aprobación integral.';

  const metric=(label,value)=>`<div><small>${label}</small><b>${value}</b></div>`;
  const line=(label,value)=>`<span>${label}: <b>${value}</b></span>`;
  const stressMax=Number.isFinite(r.bending.stressPinion)&&Number.isFinite(r.bending.stressGear)
   ?Math.max(r.bending.stressPinion,r.bending.stressGear)
   :Number.isFinite(r.bending.stressPinion)?r.bending.stressPinion:r.bending.stressGear;
  $('#gearResults').classList.toggle('gear-guided-results',mode==='guided');
  $('#gearResults').innerHTML=`<section class="panel result-panel">
   <div class="result-title"><div><div class="eyebrow">04 · RESULTADOS DEL ANÁLISIS</div><h2>Verificación del par de engranes</h2></div><span class="result-status ${stateClass}">${status}</span></div>
   <div class="result-metrics">
    ${metric('Relación de transmisión',fmt(r.geometry.ratio,4)+' : 1')}
    ${metric('Distancia entre centros',fmt(r.geometry.centerDistance)+' mm')}
    ${metric('Velocidad de salida',fmt(r.kinematics.outputRPM,2)+' rpm')}
    ${metric('Mayor esfuerzo Lewis',fmtMaybe(stressMax)+' MPa')}
    ${metric('FS mínimo requerido',fmt(r.bending.requiredFS,2))}
    ${metric('Esfuerzo de contacto AGMA',fmtMaybe(r.contact.stress)+' MPa')}
   </div>
   <h3>Geometría del par</h3><div class="result-lines">
    ${line('Diámetro primitivo piñón',fmt(r.geometry.pitch1)+' mm')}
    ${line('Diámetro primitivo rueda',fmt(r.geometry.pitch2)+' mm')}
    ${line('Diámetro exterior piñón / rueda',fmt(r.geometry.outside1)+' / '+fmt(r.geometry.outside2)+' mm')}
    ${line('Diámetro raíz piñón / rueda',fmt(r.geometry.root1)+' / '+fmt(r.geometry.root2)+' mm')}
    ${line('Relación de contacto εα',fmt(r.geometry.contactRatio,3))}
    ${line('Velocidad periférica',fmt(r.kinematics.pitchVelocity,3)+' m/s')}
   </div>
   <h3>Velocidad, par y fuerzas</h3><div class="result-lines">
    ${line('Par de entrada',fmt(r.kinematics.torque1,3)+' N·m')}
    ${line('Par ideal de salida',fmt(r.kinematics.torque2,3)+' N·m')}
    ${line('Fuerza tangencial Fₜ',fmt(r.forces.tangential)+' N')}
    ${line('Fuerza radial Fᵣ',fmt(r.forces.radial)+' N')}
    ${line('Fuerza axial Fₐ',fmt(r.forces.axial)+' N')}
   </div>
   <h3>Vida de diseño y ciclos de carga</h3><div class="result-lines">
    ${line('Vida objetivo',fmt(lifeHours,0)+' h')}
    ${line('Ciclos por diente · piñón',fmt(pinionCycles,0))}
    ${line('Ciclos por diente · rueda',fmt(gearCycles,0))}
   </div><p class="hint gear-technical-detail">Conteo cinemático: una carga por revolución de cada engrane, suponiendo operación continua, sentido constante y engrane permanentemente cargado. No se ha aplicado ZN ni ningún factor de vida AGMA.</p>
   <h3>Verificación preliminar a flexión · Lewis</h3><div class="result-lines">
    ${line('Factor Lewis Y · piñón',fmtMaybe(r.bending.Y1,3))}
    ${line('Factor Lewis Y · rueda',fmtMaybe(r.bending.Y2,3))}
    ${line('Esfuerzo piñón',fmtMaybe(r.bending.stressPinion)+' MPa')}
    ${line('Esfuerzo rueda',fmtMaybe(r.bending.stressGear)+' MPa')}
    ${line('Factor de seguridad piñón',r.bending.fsPinion===null?'—':fmt(r.bending.fsPinion))}
    ${line('Factor de seguridad rueda',r.bending.fsGear===null?'—':fmt(r.bending.fsGear))}
    ${line('FS requerido',fmt(r.bending.requiredFS,2))}
    ${line('Margen de FS · piñón',r.bending.fsPinion===null?'—':fmt(r.bending.fsPinion-r.bending.requiredFS,2))}
    ${line('Margen de FS · rueda',r.bending.fsGear===null?'—':fmt(r.bending.fsGear-r.bending.requiredFS,2))}
    ${line('Factor combinado K',fmt(r.bending.K,3))}
    ${line('Dientes mínimos aproximados',fmt(r.geometry.minTeeth,1)+' · 20° estándar')}
    ${line('Riesgo de socavado · piñón',r.geometry.undercutRisk1?'SÍ':'No detectado')}
    ${line('Riesgo de socavado · rueda',r.geometry.undercutRisk2?'SÍ':'No detectado')}
   </div>
   <h3>Resistencia superficial por contacto · AGMA</h3><div class="result-lines">
    ${line('Coeficiente elástico Zₑ',fmtMaybe(r.contact.elasticCoefficient,2)+' √MPa')}
    ${line('Factor geométrico I',fmtMaybe(r.contact.geometryFactor,5))}
    ${line('Esfuerzo de contacto σH',fmtMaybe(r.contact.stress)+' MPa')}
    ${line('FS superficial · piñón',r.contact.fsPinion===null?'NO EVALUABLE':fmt(r.contact.fsPinion,2))}
    ${line('FS superficial · rueda',r.contact.fsGear===null?'NO EVALUABLE':fmt(r.contact.fsGear,2))}
    ${line('FS superficial requerido',fmt(r.contact.requiredFS,2))}
    ${line('Factores Ks / Cf',fmt(r.contact.sizeFactor,2)+' / '+fmt(r.contact.surfaceFactor,2))}
   </div>
   <div class="gear-e25-result"><h3>Registro de factores de referencia · E25</h3><div class="result-lines">
    ${(()=>{const ids=['YN','ZN','KT','KR','ZR','J1','J2','I'];const labels={YN:'Vida a flexión YN',ZN:'Vida a contacto ZN',KT:'Temperatura KT',KR:'Confiabilidad KR',ZR:'Condición superficial ZR',J1:'Geometría de flexión J₁',J2:'Geometría de flexión J₂',I:'Geometría de contacto I'};const origins={'not-defined':'No definido',user:'Introducido',catalog:'Catálogo / fuente',estimated:'Estimado / propuesto'};return ids.map(id=>line(labels[id],(val(root,'gE25'+id)||'—')+' · '+(origins[val(root,'gE25Origin'+id)]||'No definido'))).join('')})()}
    ${line('Fuente registrada',val(root,'gE25Source')||'No especificada')}
   </div><p class="hint">Registro documental únicamente. Ninguno de estos valores se utiliza en los esfuerzos ni en los factores de seguridad mostrados. La calificación completa E25 permanece NO EVALUABLE.</p></div>
   <h3>Verificaciones realizadas</h3><div class="bearing-checks">
    <span class="check-pill ${r.checks.contactRatio?'pass':'fail'}">CONTINUIDAD GEOMÉTRICA ${r.checks.contactRatio?'OK':'REVISAR'}</span>
    <span class="check-pill ${r.checks.undercut?'pass':'fail'}">SOCAVADO ${r.checks.undercut?'SIN RIESGO DETECTADO':'RIESGO'}</span>
    <span class="check-pill ${r.checks.bending===null?'pending':r.checks.bending?'pass':'fail'}">FLEXIÓN ${r.checks.bending===null?'NO EVALUABLE':r.checks.bending?'CUMPLE':'NO CUMPLE'}</span><span class="check-pill ${r.checks.contact===null?'pending':r.checks.contact?'pass':'fail'}">CONTACTO AGMA ${r.checks.contact===null?'NO EVALUABLE':r.checks.contact?'CUMPLE':'NO CUMPLE'}</span>
   </div>
   <div class="bearing-warning"><b>Verificaciones no incluidas</b><ul><li>La ecuación de esfuerzo de contacto es preliminar. El conteo de ciclos se muestra por engrane, pero no se aplica ZN ni se calcula el admisible AGMA de la edición vigente.</li><li>Durabilidad superficial, desgaste y scuffing: NO EVALUADOS.</li><li>La continuidad geométrica solo indica que la relación de contacto es igual o mayor que 1; no demuestra capacidad resistente de las superficies.</li></ul></div><div class="bearing-warning"><b>Advertencias y alcance</b><ul>${r.warnings.map(w=>'<li>'+w+'</li>').join('')}</ul></div>
   <p class="bearing-conclusion">${conclusion}</p>
   <button type="button" class="subtle-btn gear-detail-toggle" id="gearDetailToggle">Ver desarrollo técnico completo</button>
  </section>`;
  $('#gearDetailToggle')?.addEventListener('click',()=>{const expanded=$('#gearResults').classList.toggle('show-detail');$('#gearDetailToggle').textContent=expanded?'Ocultar desarrollo técnico':'Ver desarrollo técnico completo';},{signal});
 }
 $('#gearCalculate').addEventListener('click',()=>{try{if(!Number.isFinite(num(root,'gLifeHours'))||num(root,'gLifeHours')<=0)throw new Error('La vida objetivo debe ser mayor que cero horas.');lastInput=input();const result=calculateSpurGearPair(lastInput);render(result);$('#gearErrors').textContent='';notify('Cálculo de engranes actualizado.')}catch(e){$('#gearErrors').textContent=e.message;$('#gearResults').innerHTML='<h2>Resultados del análisis</h2><div class="empty">No se pudo completar el cálculo con los datos actuales.</div>'; }},{signal});
 $('#gearReset').addEventListener('click',()=>{for(const [id,value] of Object.entries({gPower:1.5,gLifeHours:10000,gMaterial1:'generic',gMaterial2:'generic',gRPM:1450,gZ1:20,gZ2:60,gModule:3,gWidth:30,gAngle:20,gFS:1.5,gAllow1:'',gAllow2:'',gE1:207000,gNu1:.30,gE2:207000,gNu2:.30,gContactAllow1:'',gContactAllow2:'',gContactFS:1.5,gContactSize:1,gSurface:1,gCombined:1.65,gService:1.65,gDynamic:1,gDistribution:1,gE25YN:'',gE25ZN:'',gE25KT:'',gE25KR:'',gE25ZR:'',gE25J1:'',gE25J2:'',gE25I:'',gE25OriginYN:'not-defined',gE25OriginZN:'not-defined',gE25OriginKT:'not-defined',gE25OriginKR:'not-defined',gE25OriginZR:'not-defined',gE25OriginJ1:'not-defined',gE25OriginJ2:'not-defined',gE25OriginI:'not-defined',gE25Source:''}))$('#'+id).value=value;applyMaterial(1);applyMaterial(2);$('#guidePower').value=1.5;$('#guideRPM').value=1450;$('#guideRatio').value=3;$('#guidePinionTeeth').value=20;$('#guideModule').value=3;$('#guideWidth').value=30;$('#guideMaterial1').value='generic';$('#guideMaterial2').value='generic';syncGuidedProposal();setMode('guided');$('#gearResults').classList.remove('gear-guided-results','show-detail');$('#gearErrors').textContent='';$('#gearResults').innerHTML='<h2>04 · Resultados del análisis</h2><div class="empty">Introduce o modifica los datos y ejecuta el cálculo para ver los resultados.</div>';},{signal});
}
