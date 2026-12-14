import {installFieldHelp} from './field-help.js';
import {analyzePreloadedJoint} from './fastener-stiffness.mjs';
import {installTechnicalVisual} from './technical-visuals.js';
const fmt=(value,digits=2)=>Number(value).toLocaleString('es-MX',{minimumFractionDigits:digits,maximumFractionDigits:digits});
const boltSizes=[['M3',5.03],['M4',8.78],['M5',14.2],['M6',20.1],['M8',36.6],['M10',58],['M12',84.3],['M14',115],['M16',157],['M18',192],['M20',245],['M22',303],['M24',353],['M27',459],['M30',561],['M33',694],['M36',817]];
const boltGrades={'4.6':{yield:240,proof:225},'5.8':{yield:400,proof:380},'8.8':{yield:640,proof:580},'10.9':{yield:900,proof:830},'12.9':{yield:1080,proof:970}};
export function mountFastenerJoint(root,back){
 const $=selector=>root.querySelector(selector);
 const sizes=boltSizes.map(([name])=>name);
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / ELEMENTOS MECÁNICOS</div><h1 class="view-title">Tornillería y uniones</h1><p class="view-copy">Análisis simplificado de una unión atornillada precargada.</p></div><span class="banner-tag">MÓDULO 03</span></div>
 <div class="mechanical-banner"><div><b>Etapa 2 · Precarga y comportamiento de la unión</b><p>Precarga, par de apriete, rigidez, carga externa, separación y deslizamiento.</p></div><span class="banner-tag">MODELO ELÁSTICO</span></div>
 <div class="fastener-stage-nav"><span>Etapa 2 de 2 · Unión atornillada</span><button type="button" class="subtle-btn" id="fastenerBack">← Volver a resistencia del tornillo</button></div>
 <div class="unit-toolbar"><span>Unidades de carga</span><div class="unit-switch"><button type="button" class="unit-option active" data-joint-unit="N">N</button><button type="button" class="unit-option" data-joint-unit="kN">kN</button></div><small>Las cargas son totales para el conjunto de tornillos.</small></div>
 <div class="shaft-grid">
 <section class="panel shaft-inputs"><div class="section-head"><h2>01 · Tornillería y precarga</h2><small>DATOS DEL SUJETADOR</small></div><div class="field-grid bearing-fields">
 <label><span>Número de tornillos</span><input id="jCount" type="number" min="1" max="1000" step="1" value="4"></label>
 <label><span>Diámetro nominal</span><select id="jSize">${sizes.map(s=>`<option value="${s}" ${s==='M10'?'selected':''}>${s}</option>`).join('')}</select></label>
 <label><span>Clase ISO 898-1</span><select id="jGrade">${Object.keys(boltGrades).map(g=>`<option value="${g}" ${g==='8.8'?'selected':''}>${g}</option>`).join('')}</select></label>
 <label><span>Precarga objetivo (% de Sp)</span><input id="jPreloadPct" type="number" min="10" max="85" step="1" value="50"></label>
 <label><span>Factor de tuerca K</span><input id="jK" type="number" min="0.05" max="0.5" step="0.01" value="0.20"></label>
 <label><span>Longitud de apriete / grip (mm)</span><input id="jGrip" type="number" min="1" step="any" value="30"></label>
 <label><span>Longitud roscada dentro del agarre (mm) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jThreadGrip" type="number" min="0" step="any" value="30"></label>
 <label><span>Módulo de elasticidad del tornillo (Eb) (MPa)</span><input id="jEb" type="number" min="1000" step="any" value="200000"></label>
 <label><span>Área resistente As (mm²)</span><input id="jAs" type="number" readonly></label>
 <label><span>Esfuerzo de prueba Sp (MPa)</span><input id="jSp" type="number" readonly></label>
 </div><p class="hint">Indica cuánto de la longitud de agarre está roscada; el resto se modela como vástago liso. La longitud roscada no puede superar el grip. Se añade 0.5·d como longitud elástica equivalente de cabeza/tuerca y se asigna al tramo roscado. Si no conoces la geometría, confirma la longitud real antes de usar el resultado.</p><p class="hint">El porcentaje de precarga es editable y no representa una recomendación universal. K agrupa los efectos de fricción en rosca y apoyo; debe ajustarse a lubricación, recubrimiento y método de montaje.</p></section>
 <section class="panel shaft-inputs"><div class="section-head"><h2>02 · Geometría y rigidez de la unión</h2><small>MODELO GEOMÉTRICO</small></div>
 <div class="unit-toolbar" style="margin:0 0 14px"><span>Nivel de detalle</span><div class="unit-switch"><button type="button" class="unit-option active" data-joint-mode="guided">Guiado</button><button type="button" class="unit-option" data-joint-mode="advanced">Avanzado</button></div></div>
 <p class="hint" id="jModeDescription">Modo guiado: predimensionamiento con una capa homogénea y aproximación de la zona comprimida. No requiere que conozcas el área efectiva del camino de carga, pero el reparto de carga se considera aproximado.</p>
 <div class="field-grid bearing-fields">
 <label><span>Diámetro del agujero pasante (mm) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jHoleDiameter" type="number" min="0.1" step="any" value="11"></label>
 <label><span>Diámetro efectivo de apoyo superior (mm) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jTopSupport" type="number" min="0.1" step="any" value="18"></label>
 <label><span>Diámetro efectivo de apoyo inferior (mm) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jBottomSupport" type="number" min="0.1" step="any" value="18"></label>
 <label><span>Espesor total comprimido (mm) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jMemberLength" type="number" min="0.1" step="any" value="30"></label>
 <label><span>Módulo elástico de la placa (MPa) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jEm" type="number" min="1000" step="any" value="200000"></label>
 </div>
 <div id="jAdvancedFields" hidden>
 <label class="joint-method-choice"><span>Método de reparto de carga</span><select id="jAdvancedMethod"><option value="approximation">Estimación por zona comprimida (recomendado)</option><option value="explicit">Camino de carga explícito 1D (especialista)</option></select></label>
 <p class="hint" id="jAdvancedMethodHelp">Se conserva la estimación aproximada del modo Guiado. No necesitas introducir áreas efectivas para esta prueba.</p>
 <div class="field-grid bearing-fields" style="margin-top:12px">
 <label><span>Ángulo de expansión cónica (°) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jConeAngle" type="number" min="0" max="89.9" step="any" value="30"></label>
 <label><span>Espesor de placa 1 (mm) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jLayer1Thickness" type="number" min="0.1" step="any" value="15"></label>
 <label><span>Módulo placa 1 (MPa) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jLayer1E" type="number" min="1000" step="any" value="200000"></label>
 <label class="joint-explicit-only"><span>Área efectiva a tensión placa 1 por tornillo (mm²) <small class="field-origin">REQUERIDA</small></span><input id="jLayer1TensileArea" type="number" min="0.1" step="any" value="" placeholder="Ingresa el área"></label>
 <label><span>Espesor de placa 2 (mm) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jLayer2Thickness" type="number" min="0.1" step="any" value="15"></label>
 <label><span>Módulo placa 2 (MPa) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jLayer2E" type="number" min="1000" step="any" value="200000"></label>
 <label class="joint-explicit-only"><span>Área efectiva a tensión placa 2 por tornillo (mm²) <small class="field-origin">REQUERIDA</small></span><input id="jLayer2TensileArea" type="number" min="0.1" step="any" value="" placeholder="Ingresa el área"></label>
 <label class="joint-explicit-only"><span>Plano de carga superior desde cara (mm) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jLoadStart" type="number" min="0" step="any" value="0"></label>
 <label class="joint-explicit-only"><span>Plano de carga inferior desde cara superior (mm) <small class="field-origin">PROPUESTO · CONFIRMAR</small></span><input id="jLoadEnd" type="number" min="0" step="any" value="30"></label>
 </div>
 <p class="hint">El camino a tensión explícito requiere el área efectiva de cada miembro por tornillo, medida perpendicular al eje de carga. Debe derivarse de la geometría y del área tributaria real; no es el área de la arandela ni el área resistente del tornillo. Los planos de carga delimitan la región que se descarga. El modelo es axial 1D y no resuelve flexión, prying ni reparto entre tornillos.</p>
 </div>
 <p class="hint">La zona comprimida se representa mediante dos frustas anulares coaxiales que se expanden desde las superficies de apoyo. El modelo no corrige recorte por bordes, interacción entre tornillos, flexión de placas ni prying. Los diámetros iniciales son propuestas, no dimensiones normalizadas garantizadas.</p></section>
 <section class="panel shaft-inputs"><div class="section-head"><h2>03 · Cargas de servicio y fricción</h2><small>CONDICIONES EXTERNAS</small></div><div class="field-grid bearing-fields">
 <label><span>Carga axial separadora total (<b class="j-unit">N</b>)</span><input id="jAxial" type="number" min="0" step="any" value="0"></label>
 <label><span>Carga cortante total (<b class="j-unit">N</b>)</span><input id="jShear" type="number" min="0" step="any" value="0"></label>
 <label><span>Coeficiente de fricción μ</span><input id="jMu" type="number" min="0" max="1" step="0.01" value="0.15"></label>
 <label><span>Planos de fricción</span><input id="jPlanes" type="number" min="1" max="10" step="1" value="1"></label>
 <label><span>Factor de seguridad requerido</span><input id="jFsReq" type="number" min="1" step="any" value="2"></label><label class="joint-advanced-only"><span>Plano cortante</span><select id="jShearPlane"><option value="thread">Rosca</option><option value="shank">Vástago liso</option></select></label>
 </div><p class="hint">Se supone carga axial y cortante centradas, reparto uniforme entre tornillos y una misma precarga inicial. En Guiado se adopta conservadoramente que el plano cortante atraviesa la rosca; en Avanzado puedes cambiarlo si conoces la geometría real. Para la resistencia del tornillo se considera toda la carga cortante externa, aunque la comprobación de fricción resulte suficiente. No se modelan momentos, excentricidad ni pérdida de precarga por asentamiento.</p></section>
 <section class="panel shaft-action"><div><b>Análisis de la unión precargada</b><p>Calcula la carga en el tornillo, fuerza de apriete remanente y margen frente a separación y deslizamiento.</p></div><button type="button" class="primary-btn" id="jointCalculate">CALCULAR UNIÓN ↗</button></section></div>
 <div id="jointResults" aria-live="polite"></div>`;
 installTechnicalVisual(root,'joint');
 installFieldHelp(root,{
  jCount:{title:'Número de tornillos',body:'Cantidad de tornillos de la unión. El modelo reparte la carga uniformemente entre ellos y no representa efectos de momento o interacción entre tornillos.'},
  jSize:{title:'Diámetro nominal del tornillo',body:'Tamaño nominal de la rosca métrica. La designación M10, por ejemplo, corresponde a 10 mm de diámetro nominal.'},
  jGrade:{title:'Clase de propiedad',body:'Clase resistente del tornillo según ISO 898-1. Usa la clase marcada en la cabeza o indicada en su certificado.'},
  jPreloadPct:{title:'Precarga objetivo',body:'Porcentaje del esfuerzo de prueba que se pretende utilizar como tensión inicial del tornillo al apretar. No es un valor universal: depende del método de montaje, dispersión y aplicación.'},
  jK:{title:'Factor de tuerca (K)',body:'Coeficiente empírico que relaciona el par de apriete con la precarga. Agrupa la fricción en la rosca y bajo la cabeza o tuerca; cambia con lubricación, recubrimiento y acabado.'},
  jGrip:{title:'Longitud de agarre',body:'Espesor total de las piezas sujetadas entre las superficies de apoyo de la cabeza/arandela y la tuerca/arandela. No incluye la longitud libre fuera de la unión.'},
  jThreadGrip:{title:'Longitud roscada dentro del agarre',body:'Parte de la longitud de agarre ocupada por la rosca. El resto se modela como vástago liso. Confirma la longitud real del tornillo.'},
  jEb:{title:'Módulo de elasticidad del tornillo (Eb)',body:'Rigidez elástica del material del tornillo. Para acero suele estar cerca de 200 000 MPa, pero debe corresponder al material considerado.'},
  jHoleDiameter:{title:'Diámetro del agujero pasante',body:'Diámetro real del orificio en las piezas por donde atraviesa el tornillo. No es el diámetro nominal de la rosca.'},
  jTopSupport:{title:'Diámetro efectivo de apoyo superior',body:'Diámetro de la zona por la que la cabeza o arandela transmite compresión a la primera pieza. Usa la superficie de apoyo real.'},
  jBottomSupport:{title:'Diámetro efectivo de apoyo inferior',body:'Diámetro de la zona por la que la tuerca o arandela transmite compresión a la última pieza. Usa la superficie de apoyo real.'},
  jMemberLength:{title:'Espesor de las piezas sujetadas',body:'Espesor total del paquete de piezas comprimidas por la unión. En el modo guiado corresponde al espesor de la capa homogénea.'},
  jEm:{title:'Módulo de elasticidad de las piezas (Em)',body:'Propiedad elástica del material de las piezas sujetadas. Se obtiene de la ficha del material y controla cuánto se deforman bajo compresión.'},
  jLayer1Thickness:{title:'Espesor de la primera capa',body:'Espesor real de la primera pieza o material dentro del paquete sujetado.'},
  jLayer1E:{title:'Módulo de elasticidad de la primera capa',body:'Módulo elástico del material de esta capa, tomado de su ficha técnica.'},
  jLayer1TensileArea:{title:'Área efectiva a tensión de la primera capa',body:'Área tributaria de esta capa que participa en el camino de carga a tensión por tornillo. Debe derivarse de la geometría de la unión.'},
  jLayer2Thickness:{title:'Espesor de la segunda capa',body:'Espesor real de la segunda pieza o material dentro del paquete sujetado.'},
  jLayer2E:{title:'Módulo de elasticidad de la segunda capa',body:'Módulo elástico del material de esta capa, tomado de su ficha técnica.'},
  jLayer2TensileArea:{title:'Área efectiva a tensión de la segunda capa',body:'Área tributaria de esta capa que participa en el camino de carga a tensión por tornillo. Debe derivarse de la geometría de la unión.'},
  jConeAngle:{title:'Ángulo de expansión de la zona comprimida',body:'Ángulo usado para representar cómo se abre el cono de compresión desde las superficies de apoyo. El valor inicial es una hipótesis geométrica, no una constante universal.'},
  jAxial:{title:'Carga axial separadora total',body:'Fuerza externa paralela al eje de los tornillos que intenta separar las piezas sujetadas.'},
  jShear:{title:'Carga cortante total',body:'Fuerza externa perpendicular al eje de los tornillos que intenta deslizar las piezas.'},
  jMu:{title:'Coeficiente de fricción (μ)',body:'Valor estimado o medido de fricción entre las superficies de contacto. Depende de material, acabado, limpieza y lubricación; no lo supongas sin justificación.'},
  jPlanes:{title:'Planos de fricción',body:'Cantidad de interfaces de contacto en las que puede desarrollarse resistencia por fricción. Cuenta los planos reales que resisten el deslizamiento.'},
  jFsReq:{title:'Factor de seguridad requerido',body:'Margen mínimo solicitado para las comprobaciones de esta unión.'},
  jShearPlane:{title:'Plano cortante',body:'Indica si el cortante atraviesa la zona roscada o el vástago liso del tornillo.'}
 });
 let unit='N',mode='guided';
 const selected=()=>boltSizes.find(item=>item[0]===$('#jSize').value);
 const grade=()=>boltGrades[$('#jGrade').value];
 const factor=()=>unit==='kN'?1000:1;
 const updateMaterial=()=>{const item=selected(),g=grade();$('#jAs').value=item[1].toFixed(2);$('#jSp').value=g.proof.toFixed(0);};
 const bindInputOrigins=()=>{
  root.querySelectorAll('#jHoleDiameter,#jTopSupport,#jBottomSupport,#jMemberLength,#jEm,#jTensileArea,#jConeAngle,#jLayer1Thickness,#jLayer1E,#jLayer1TensileArea,#jLayer2Thickness,#jLayer2E,#jLayer2TensileArea,#jLoadStart,#jLoadEnd').forEach(input=>{
   input.addEventListener('input',()=>{const origin=input.closest('label')?.querySelector('.field-origin');if(origin)origin.textContent='INTRODUCIDO';});
  });
 };
 const applyMode=next=>{
  mode=next;
  root.querySelectorAll('[data-joint-mode]').forEach(button=>button.classList.toggle('active',button.dataset.jointMode===mode));
  $('#jAdvancedFields').hidden=mode!=='advanced';
  root.querySelectorAll('.joint-advanced-only').forEach(element=>{element.hidden=mode!=='advanced';});
  $('#jMemberLength').closest('label').hidden=mode==='advanced';
  $('#jEm').closest('label').hidden=mode==='advanced';
  $('#jModeDescription').textContent=mode==='guided'
   ?'Modo guiado: una capa homogénea y estimación del reparto de carga mediante la zona comprimida. Es un predimensionamiento aproximado; no sustituye conocer la geometría real del camino de carga.'
   :'Modo avanzado: puedes revisar las capas y la geometría. Por defecto conserva la estimación del modo Guiado; el camino explícito 1D es una opción especializada que requiere áreas reales.';
  updateAdvancedMethodVisibility();
 };
 const updateAdvancedMethodVisibility=()=>{
  const explicit=mode==='advanced'&&$('#jAdvancedMethod').value==='explicit';
  root.querySelectorAll('.joint-explicit-only').forEach(element=>{element.hidden=!explicit;});
  $('#jAdvancedMethodHelp').textContent=explicit
   ?'Método especializado: introduce las áreas tributarias reales por tornillo y las posiciones reales de los planos de carga. Si no conoces esos datos, vuelve a la estimación por zona comprimida.'
   :'Se conserva la estimación aproximada del modo Guiado. Puedes revisar y modificar capas y geometría sin introducir áreas efectivas que requieren un análisis específico.';
 };

 const formatCompressionRegionStiffness=(value)=>Number.isFinite(value)?`${fmt(value)} N/mm`:'No existe tramo fuera de los planos de carga (K → ∞)';
 function calculate(){
  const count=Number($('#jCount').value),item=selected(),g=grade(),d=Number(item[0].slice(1)),as=item[1],pct=Number($('#jPreloadPct').value)/100,K=Number($('#jK').value),grip=Number($('#jGrip').value),threadGrip=Number($('#jThreadGrip').value),Eb=Number($('#jEb').value),hole=Number($('#jHoleDiameter').value),topSupport=Number($('#jTopSupport').value),bottomSupport=Number($('#jBottomSupport').value),Fa=Number($('#jAxial').value)*factor(),Fv=Number($('#jShear').value)*factor(),mu=Number($('#jMu').value),planes=Number($('#jPlanes').value),fsReq=Number($('#jFsReq').value),out=$('#jointResults'),errors=[];
  const advanced=mode==='advanced';
  const explicitPath=advanced&&$('#jAdvancedMethod').value==='explicit';
  const coneAngle=advanced?Number($('#jConeAngle').value):30;
  const Lm=advanced?Number($('#jLayer1Thickness').value)+Number($('#jLayer2Thickness').value):Number($('#jMemberLength').value);
  const Em=Number($('#jEm').value);
  const layers=advanced?[
   {id:'placa-1',material:'Capa 1',thickness:Number($('#jLayer1Thickness').value),elasticModulus:Number($('#jLayer1E').value)},
   {id:'placa-2',material:'Capa 2',thickness:Number($('#jLayer2Thickness').value),elasticModulus:Number($('#jLayer2E').value)}
  ]:[{id:'paquete-homogeneo',material:'Material homogéneo',thickness:Lm,elasticModulus:Em}];
  const tensilePathMembers=explicitPath?[
   {...layers[0],tensileArea:Number($('#jLayer1TensileArea').value)},
   {...layers[1],tensileArea:Number($('#jLayer2TensileArea').value)}
  ]:null;
  const loadStart=explicitPath?Number($('#jLoadStart').value):0;
  const loadEnd=explicitPath?Number($('#jLoadEnd').value):Lm;
  if(!Number.isInteger(count)||count<1||count>1000)errors.push('El número de tornillos debe ser un entero entre 1 y 1000.');
  if(!Number.isFinite(pct)||pct<.1||pct>.85)errors.push('La precarga objetivo debe estar entre 10 y 85 % de Sp.');
  if(!Number.isFinite(K)||K<.05||K>.5)errors.push('El factor K debe estar entre 0.05 y 0.50.');
  if(![grip,Eb,Lm,hole,topSupport,bottomSupport].every(v=>Number.isFinite(v)&&v>0))errors.push('Las longitudes, módulos, diámetro de agujero y diámetros de apoyo deben ser mayores que cero.');
  if(!Number.isFinite(threadGrip)||threadGrip<0||threadGrip>grip)errors.push('La longitud roscada dentro del agarre debe estar entre 0 y la longitud de agarre.');
  if(!Number.isFinite(coneAngle)||coneAngle<0||coneAngle>=90)errors.push('El ángulo de expansión debe estar entre 0 y menos de 90 grados.');
  if(!layers.every(layer=>Number.isFinite(layer.thickness)&&layer.thickness>0&&Number.isFinite(layer.elasticModulus)&&layer.elasticModulus>0))errors.push('Cada capa debe tener espesor y módulo elástico mayores que cero.');
  if(explicitPath&&!tensilePathMembers.every(member=>Number.isFinite(member.tensileArea)&&member.tensileArea>0))errors.push('Ingresa un área efectiva a tensión mayor que cero para cada miembro. Debe ser el área tributaria real por tornillo, perpendicular al eje de carga.');
  if(!Number.isFinite(loadStart)||!Number.isFinite(loadEnd)||loadStart<0||loadEnd>Lm||loadEnd<=loadStart)errors.push('Los planos de carga deben cumplir 0 ≤ plano superior < plano inferior ≤ espesor total.');
  if(![Fa,Fv].every(v=>Number.isFinite(v)&&v>=0))errors.push('Las cargas externas deben ser valores numéricos iguales o mayores que cero.');
  if(!Number.isFinite(mu)||mu<0||mu>1)errors.push('El coeficiente de fricción μ debe estar entre 0 y 1.');
  if(!Number.isInteger(planes)||planes<1||planes>10)errors.push('Los planos de fricción deben ser un entero entre 1 y 10.');
  if(!Number.isFinite(fsReq)||fsReq<1)errors.push('El factor de seguridad requerido debe ser igual o mayor que 1.');
  if(errors.length){out.innerHTML='<section class="panel result-panel fastener-errors">'+errors.join('<br>')+'</section>';return;}
  let analysis;
  try{
   analysis=analyzePreloadedJoint({
    boltCount:count,nominalDiameter:d,tensileStressArea:as,proofStrength:g.proof,yieldStrength:g.yield,
    preloadPercent:pct,nutFactor:K,gripLength:grip,threadedGripLength:threadGrip,boltElasticModulus:Eb,
    holeDiameter:hole,topSupportDiameter:topSupport,bottomSupportDiameter:bottomSupport,
    coneAngleDeg:coneAngle,layers,tensilePathMembers,loadingPlaneStart:loadStart,loadingPlaneEnd:loadEnd,
    axialLoad:Fa,shearLoad:Fv,frictionCoefficient:mu,frictionPlanes:planes,
    requiredSafetyFactor:fsReq,shearPlane:advanced?$('#jShearPlane').value:'thread'
   });
  }catch(error){
   out.innerHTML='<section class="panel result-panel fastener-errors"><b>Geometría o datos no evaluables.</b><p>'+String(error?.message||error)+'</p><p>Revisa el agujero, las superficies de apoyo, espesores, ángulo y planos de carga. No se extrapola una geometría que el modelo no puede resolver.</p></section>';
   return;
  }
  const compressionStack=analysis.compressionStack;
  const kb=analysis.boltStiffness,phi=analysis.stiffnessFactor,sblif=analysis.sblif,C=analysis.loadFraction;
  const preload=analysis.preload,torque=analysis.torque,axialPer=analysis.axialPerBolt,shearPer=analysis.shearPerBolt;
  const separated=analysis.separated,clamp=analysis.clampPerBolt,boltTension=analysis.boltTension;
  const av=analysis.shearArea,sigma=analysis.axialStress,tau=analysis.shearStress,vm=analysis.vonMises;
  const separationLoad=analysis.separationLoad,fsSep=analysis.separationSafetyFactor;
  const slipCapacity=analysis.slipCapacity,fsSlip=analysis.slipSafetyFactor,slipApplicable=analysis.slipApplicable;
  const boltYieldOK=analysis.checks.boltYield,boltProofOK=analysis.checks.boltProof;
  const sepOK=analysis.checks.separation,slipOK=analysis.checks.slip;
  const fmtFS=v=>Number.isFinite(v)?fmt(v):'∞';
  const status=analysis.passes;
  const statusLabel=status?(analysis.isApproximation?'CUMPLE · MODELO APROX.':'CUMPLE'):'NO CUMPLE';
  const slipText=!slipApplicable?'Deslizamiento: NO APLICA porque no se introdujo carga cortante. La capacidad de fricción calculada se muestra solo como reserva disponible.':(separated?'La verificación por fricción no es aplicable porque la unión perdió el contacto; no existe precarga de apriete disponible para transmitir cortante por fricción.':(slipOK?'La resistencia estimada por fricción supera la carga cortante con el FS solicitado.':'La capacidad estimada por fricción no alcanza el FS solicitado; se requiere rediseñar la unión o evaluar transferencia por apoyo/cortante.'));
  const segmentRows=compressionStack.segments.map((segment,index)=>'<div>Segmento '+(index+1)+' ('+segment.layerId+'): z = '+fmt(segment.zStart,3)+'–'+fmt(segment.zEnd,3)+' mm; D = '+fmt(segment.smallEndDiameter,3)+'–'+fmt(segment.largeEndDiameter,3)+' mm; k = <b>'+fmt(segment.stiffness)+' N/mm</b></div>').join('');
  const geometryMethod=analysis.isApproximation?'Aproximación por zona comprimida':'Camino de carga a tensión explícito 1D';
  const loadIntro=analysis.loadIntroduction;
  const Ka=loadIntro.totalPathStiffness??compressionStack.compressionStiffness;
  const Krel=loadIntro.relievingPathStiffness;
  const Kcomp=loadIntro.compressedRegionStiffness;
  out.innerHTML=`<section class="panel result-panel"><div class="result-title"><div><div class="eyebrow">04 · RESULTADOS DEL ANÁLISIS</div><h2>Verificación de la unión atornillada</h2></div><span class="result-status ${status?'ok':'bad'}">${statusLabel}</span></div>
  <div class="result-metrics"><div><small>Precarga por tornillo</small><b>${fmt(preload)} N</b></div><div><small>Par de apriete estimado</small><b>${fmt(torque)} N·m</b></div><div><small>Fracción de carga al tornillo n·φ</small><b>${fmt(C*100)} %</b></div><div><small>Carga axial máxima del tornillo</small><b>${fmt(boltTension)} N</b></div><div><small>Fuerza de apriete remanente</small><b>${fmt(clamp)} N</b></div><div><small>Von Mises con precarga</small><b>${fmt(vm)} MPa</b></div></div>
  <h3>Rigidez geométrica y reparto de carga</h3><div class="result-lines"><div>Método: <b>${geometryMethod}</b></div><div>Rigidez de la zona comprimida Kc: <b>${fmt(compressionStack.compressionStiffness)} N/mm</b></div><div>Rigidez del camino a tensión Ka: <b>${fmt(Ka)} N/mm</b></div><div>Rigidez del tramo que se descarga Krel: <b>${fmt(Krel)} N/mm</b></div><div>Rigidez de la región comprimida entre planos: <b>${formatCompressionRegionStiffness(Kcomp)}</b></div><div>Rigidez axial del tornillo kb: <b>${fmt(kb)} N/mm</b></div><div>Factor de rigidez φ = kb/(kb+Ka): <b>${fmt(phi*100)} %</b></div><div>Factor de introducción SBLIF n: <b>${fmt(sblif*100)} %</b></div><div>Fracción efectiva n·φ: <b>${fmt(C*100)} %</b></div><div>Longitud elástica equivalente del tornillo: <b>${fmt(analysis.boltGripLength)} mm</b></div><div>Longitud roscada dentro del agarre: <b>${fmt(analysis.threadedGripLength)} mm</b></div><div>Longitud de vástago liso dentro del agarre: <b>${fmt(analysis.shankGripLength)} mm</b></div><div>Longitud efectiva roscada (incluye 0.5·d): <b>${fmt(analysis.effectiveThreadLength)} mm</b></div><div>Carga axial externa por tornillo: <b>${fmt(axialPer)} N</b></div><div>Incremento de tensión por carga externa: <b>${fmt(C*axialPer)} N</b></div><div>Descarga de apriete por tornillo: <b>${fmt((1-C)*axialPer)} N</b></div>${separated?'<div><b>Estado posterior a la separación:</b> la carga axial externa completa se transmite a cada tornillo (reparto uniforme).</div>':''}</div>
  <h3>Geometría del paquete comprimido</h3><div class="result-lines"><div>Agujero pasante: <b>${fmt(hole)} mm</b></div><div>Diámetro de apoyo superior: <b>${fmt(topSupport)} mm</b></div><div>Diámetro de apoyo inferior: <b>${fmt(bottomSupport)} mm</b></div><div>Espesor total: <b>${fmt(Lm)} mm</b></div><div>Ángulo de expansión: <b>${fmt(coneAngle)}°</b></div><div>Posición de intersección de conos: <b>${compressionStack.intersectionPosition===null?'No aplica (campo cilíndrico)':fmt(compressionStack.intersectionPosition,3)+' mm'}</b></div><div>Diámetro máximo de la zona comprimida: <b>${fmt(compressionStack.maximumDiameter)} mm</b></div><div>Planos de carga: <b>${fmt(loadStart,3)} a ${fmt(loadEnd,3)} mm</b></div>${segmentRows}</div>
  <h3>Precarga y apriete</h3><div class="result-lines"><div>Precarga objetivo: <b>${fmt(pct*100)} % de Sp·As</b></div><div>Par estimado T = K·Fi·d: <b>${fmt(torque)} N·m</b></div><div>Factor K utilizado: <b>${fmt(K,3)}</b></div><div>Esfuerzo axial en el tornillo: <b>${fmt(sigma)} MPa</b></div><div>Área a cortante Av: <b>${fmt(av)} mm²</b></div><div>Esfuerzo cortante directo supuesto en tornillos: <b>${fmt(tau)} MPa</b></div><div>FS combinado respecto a Rp0.2: <b>${fmtFS(g.yield/vm)}</b></div><div>FS combinado respecto a Sp: <b>${fmtFS(g.proof/vm)}</b></div></div>
  <h3>Comprobaciones</h3><div class="bearing-checks"><span class="check-pill ${boltYieldOK?'pass':'fail'}">${boltYieldOK?'CUMPLE':'NO CUMPLE'} · RESISTENCIA COMBINADA / Rp0.2</span><span class="check-pill ${boltProofOK?'pass':'fail'}">${boltProofOK?'CUMPLE':'NO CUMPLE'} · RESISTENCIA COMBINADA / Sp</span><span class="check-pill ${sepOK?'pass':'fail'}">${sepOK?'CUMPLE':'NO CUMPLE'} · SEPARACIÓN</span><span class="check-pill ${separated?'fail':(slipOK?'pass':'fail')}">${!slipApplicable?'NO APLICA · SIN CARGA CORTANTE':(separated?'NO APLICA · UNIÓN SEPARADA':(slipOK?'CUMPLE':'NO CUMPLE')+' · DESLIZAMIENTO')}</span></div>
  <h3>Separación de la unión</h3><div class="result-lines"><div>Carga axial total de separación estimada: <b>${fmt(separationLoad)} N</b></div><div>FS frente a separación: <b>${Fa===0?'NO APLICA · SIN CARGA AXIAL EXTERNA':fmtFS(fsSep)}</b></div><div>Fuerza de apriete remanente por tornillo: <b>${fmt(clamp)} N</b></div><div>Estado: <b>${separated?'UNIÓN SEPARADA':'CONTACTO CONSERVADO'}</b></div></div>
  <h3>Resistencia al deslizamiento</h3><div class="result-lines"><div>Capacidad estimada por fricción: <b>${fmt(slipCapacity)} N</b></div><div>FS frente al deslizamiento: <b>${!slipApplicable?'NO APLICA · SIN CARGA CORTANTE':(separated?'NO APLICA · UNIÓN SEPARADA':fmtFS(fsSlip))}</b></div><div>Coeficiente de fricción μ: <b>${fmt(mu,3)}</b></div><div>Planos de fricción: <b>${planes}</b></div></div>
  <div class="bearing-conclusion">${status?(analysis.isApproximation?'La unión cumple las comprobaciones aplicables bajo una estimación aproximada del reparto de carga y las hipótesis indicadas.':'La unión cumple las comprobaciones aplicables bajo el modelo elástico y las hipótesis indicadas.'): 'La unión no cumple una o más comprobaciones aplicables. Revisa los criterios señalados antes de aceptar el diseño.'} ${slipText}</div>
  <div class="bearing-warning">${analysis.isApproximation?'MODELO APROXIMADO: Ka se sustituye por Kc para estimar el reparto de carga.':'CAMINO A TENSIÓN EXPLÍCITO: Ka se calcula con las áreas efectivas introducidas para cada miembro y su módulo elástico; las áreas deben proceder de la geometría real.'} El modelo es axial unidimensional, lineal-elástico y por tornillo; supone reparto uniforme entre los tornillos y no resuelve distribución tridimensional de tensiones, recorte por bordes, interacción entre tornillos, flexión local de placa, prying, momentos, asentamiento, relajación, temperatura ni fatiga. Los diámetros de apoyo deben representar las superficies reales de cabeza/arandela y tuerca/arandela. El par es una estimación empírica por factor K. Para cortante se supone conservadoramente que toda la carga llega a los tornillos, incluso si la fricción resulta suficiente.</div>
  <h3>Modelo y ecuaciones</h3><div class="bearing-formulas"><p><b>Rigidez frustal:</b> calculada por segmento anular con los módulos y diámetros efectivos.</p><p><b>Rigidez de la zona comprimida:</b> 1/Kc = Σ(1/ki).</p><p><b>Camino a tensión:</b> 1/Ka = Σ[ti/(Ei·Aeff,i)].</p><p><b>Factor de rigidez:</b> φ = kb/(kb+Ka).</p><p><b>Factor de introducción:</b> n = Ka/Krel, con Krel calculado entre los planos de carga.</p><p><b>Fracción de carga al tornillo:</b> C = n·φ.</p><p><b>Antes de separación:</b> Fb = Fi + C·Fa/nT; Fc = Fi − (1−C)·Fa/nT.</p><p><b>Condición de separación:</b> Fc ≤ 0; Fa,separación = nT·Fi/(1−C).</p><p><b>Después de separación:</b> Fb = Fa/nT bajo reparto uniforme.</p><p><b>Capacidad de deslizamiento:</b> Fslip = μ·nT·max(Fc,0)·nPlanos.</p><p><b>Combinación estática conservadora:</b> σVM = √[(Fb/As)² + 3(Fv/(nT·Av))²].</p></div>
  <p class="hint">Referencias de método: NASA RP-1228, NASA TM-106943 y NASA/TM-2025-0005284. Esta herramienta es de predimensionamiento y no sustituye una verificación normativa completa. El estado CUMPLE se limita a las comprobaciones implementadas y a las hipótesis declaradas.</p></section>`;
 }

 root.querySelectorAll('[data-joint-mode]').forEach(button=>button.addEventListener('click',()=>{applyMode(button.dataset.jointMode);runCalculation();}));
 $('#jAdvancedMethod').addEventListener('change',()=>{updateAdvancedMethodVisibility();runCalculation();});
  $('#jSize').addEventListener('change',updateMaterial);$('#jGrade').addEventListener('change',updateMaterial);
 root.querySelectorAll('[data-joint-unit]').forEach(button=>button.addEventListener('click',()=>{const next=button.dataset.jointUnit,conversion=unit===next?1:(next==='kN'?.001:1000);unit=next;root.querySelectorAll('[data-joint-unit]').forEach(x=>x.classList.toggle('active',x===button));root.querySelectorAll('.j-unit').forEach(x=>x.textContent=unit);$('#jAxial').value=Number($('#jAxial').value)*conversion;$('#jShear').value=Number($('#jShear').value)*conversion;}));
 const runCalculation=()=>{try{calculate();}catch(error){console.error('Error en cálculo de unión atornillada:',error);const out=$('#jointResults');if(out)out.innerHTML='<section class="panel result-panel fastener-errors"><b>No se pudo completar el cálculo.</b><p>'+String(error?.message||error)+'</p><p>Revisa los datos e inténtalo nuevamente.</p></section>';}};
 let hasCalculated=false;
 const autoCalculate=()=>{if(hasCalculated)runCalculation();};
 root.querySelectorAll('.shaft-inputs input,.shaft-inputs select').forEach(field=>{field.addEventListener('input',autoCalculate);field.addEventListener('change',autoCalculate);});
 $('#jointCalculate').addEventListener('click',event=>{event.preventDefault();const button=$('#jointCalculate');button.classList.remove('is-pressed');void button.offsetWidth;button.classList.add('is-pressed');runCalculation();hasCalculated=true;});
 $('#jointResults').addEventListener('click',()=>{const selection=window.getSelection();if(!selection)return;const range=document.createRange();range.selectNodeContents($('#jointResults'));selection.removeAllRanges();selection.addRange(range);});
 $('#fastenerBack').addEventListener('click',back);updateMaterial();bindInputOrigins();applyMode('guided');runCalculation();hasCalculated=true;
}
