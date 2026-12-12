import {buildCompressionStack,calculateBoltAxialStiffness,calculateSblifUsingCompressionApproximation} from './fastener-stiffness.mjs';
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
 <label><span>Módulo del tornillo Eb (MPa)</span><input id="jEb" type="number" min="1000" step="any" value="200000"></label>
 <label><span>Área resistente As (mm²)</span><input id="jAs" type="number" readonly></label>
 <label><span>Esfuerzo de prueba Sp (MPa)</span><input id="jSp" type="number" readonly></label>
 </div><p class="hint">El porcentaje de precarga es editable y no representa una recomendación universal. K agrupa los efectos de fricción en rosca y apoyo; debe ajustarse a lubricación, recubrimiento y método de montaje.</p></section>
 <section class="panel shaft-inputs"><div class="section-head"><h2>02 · Geometría y rigidez de la unión</h2><small>MODELO GEOMÉTRICO</small></div>
 <div class="unit-toolbar" style="margin:0 0 14px"><span>Nivel de detalle</span><div class="unit-switch"><button type="button" class="unit-option active" data-joint-mode="guided">Guiado</button><button type="button" class="unit-option" data-joint-mode="advanced">Avanzado</button></div></div>
 <p class="hint" id="jModeDescription">Modo guiado: una capa homogénea, propiedades iniciales propuestas y expansión cónica de 30°. Confirma los diámetros reales de apoyo y agujero antes de usar el resultado.</p>
 <div class="field-grid bearing-fields">
 <label><span>Diámetro del agujero pasante (mm)</span><input id="jHoleDiameter" type="number" min="0.1" step="any" value="11"></label>
 <label><span>Diámetro efectivo de apoyo superior (mm)</span><input id="jTopSupport" type="number" min="0.1" step="any" value="18"></label>
 <label><span>Diámetro efectivo de apoyo inferior (mm)</span><input id="jBottomSupport" type="number" min="0.1" step="any" value="18"></label>
 <label><span>Espesor total comprimido (mm)</span><input id="jMemberLength" type="number" min="0.1" step="any" value="30"></label>
 <label><span>Módulo elástico de la placa (MPa)</span><input id="jEm" type="number" min="1000" step="any" value="200000"></label>
 </div>
 <div id="jAdvancedFields" hidden>
 <div class="field-grid bearing-fields" style="margin-top:12px">
 <label><span>Ángulo de expansión cónica (°)</span><input id="jConeAngle" type="number" min="0" max="89.9" step="any" value="30"></label>
 <label><span>Espesor de placa 1 (mm)</span><input id="jLayer1Thickness" type="number" min="0.1" step="any" value="15"></label>
 <label><span>Módulo placa 1 (MPa)</span><input id="jLayer1E" type="number" min="1000" step="any" value="200000"></label>
 <label><span>Espesor de placa 2 (mm)</span><input id="jLayer2Thickness" type="number" min="0.1" step="any" value="15"></label>
 <label><span>Módulo placa 2 (MPa)</span><input id="jLayer2E" type="number" min="1000" step="any" value="200000"></label>
 <label><span>Plano de carga superior desde cara (mm)</span><input id="jLoadStart" type="number" min="0" step="any" value="0"></label>
 <label><span>Plano de carga inferior desde cara superior (mm)</span><input id="jLoadEnd" type="number" min="0" step="any" value="30"></label>
 </div>
 <p class="hint">Avanzado permite representar dos capas elásticas distintas y desplazar los planos de introducción de carga. Las áreas efectivas del camino a tensión aún no se obtienen de una geometría tridimensional; por ello el SBLIF se calcula con la aproximación explícita Kₐ ≈ Kc.</p>
 </div>
 <p class="hint">La zona comprimida se representa mediante dos frustas anulares coaxiales que se expanden desde las superficies de apoyo. El modelo no corrige recorte por bordes, interacción entre tornillos, flexión de placas ni prying. Los diámetros iniciales son propuestas, no dimensiones normalizadas garantizadas.</p></section>
 <section class="panel shaft-inputs"><div class="section-head"><h2>03 · Cargas de servicio y fricción</h2><small>CONDICIONES EXTERNAS</small></div><div class="field-grid bearing-fields">
 <label><span>Carga axial separadora total (<b class="j-unit">N</b>)</span><input id="jAxial" type="number" min="0" step="any" value="0"></label>
 <label><span>Carga cortante total (<b class="j-unit">N</b>)</span><input id="jShear" type="number" min="0" step="any" value="0"></label>
 <label><span>Coeficiente de fricción μ</span><input id="jMu" type="number" min="0" max="1" step="0.01" value="0.15"></label>
 <label><span>Planos de fricción</span><input id="jPlanes" type="number" min="1" max="10" step="1" value="1"></label>
 <label><span>Factor de seguridad requerido</span><input id="jFsReq" type="number" min="1" step="any" value="2"></label><label><span>Plano cortante</span><select id="jShearPlane"><option value="thread">Rosca</option><option value="shank">Vástago liso</option></select></label>
 </div><p class="hint">Se supone carga axial y cortante centradas, reparto uniforme entre tornillos y una misma precarga inicial. Para la resistencia del tornillo se adopta conservadoramente que toda la carga cortante externa actúa directamente sobre los tornillos, aunque la comprobación de fricción resulte suficiente. No se modelan momentos, excentricidad ni pérdida de precarga por asentamiento.</p></section>
 <section class="panel shaft-action"><div><b>Análisis de la unión precargada</b><p>Calcula la carga en el tornillo, fuerza de apriete remanente y margen frente a separación y deslizamiento.</p></div><button type="button" class="primary-btn" id="jointCalculate">CALCULAR UNIÓN ↗</button></section></div>
 <div id="jointResults" aria-live="polite"></div>`;
 let unit='N';
 const selected=()=>boltSizes.find(item=>item[0]===$('#jSize').value);
 const grade=()=>boltGrades[$('#jGrade').value];
 const factor=()=>unit==='kN'?1000:1;
 const updateMaterial=()=>{const item=selected(),g=grade();$('#jAs').value=item[1].toFixed(2);$('#jSp').value=g.proof.toFixed(0);};
 const nfmt=(v)=>Number.isFinite(v)?fmt(v):'∞';
 function calculate(){
  const count=Number($('#jCount').value),item=selected(),g=grade(),d=Number(item[0].slice(1)),as=item[1],pct=Number($('#jPreloadPct').value)/100,K=Number($('#jK').value),grip=Number($('#jGrip').value),Eb=Number($('#jEb').value),Lm=Number($('#jMemberLength').value),Em=Number($('#jEm').value),Aeq=Number($('#jAeq').value),Fa=Number($('#jAxial').value)*factor(),Fv=Number($('#jShear').value)*factor(),mu=Number($('#jMu').value),planes=Number($('#jPlanes').value),fsReq=Number($('#jFsReq').value),out=$('#jointResults'),errors=[];
  if(!Number.isInteger(count)||count<1||count>1000)errors.push('El número de tornillos debe ser un entero entre 1 y 1000.');
  if(!Number.isFinite(pct)||pct<.1||pct>.85)errors.push('La precarga objetivo debe estar entre 10 y 85 % de Sp.');
  if(!Number.isFinite(K)||K<.05||K>.5)errors.push('El factor K debe estar entre 0.05 y 0.50.');
  if(![grip,Eb,Lm,Em,Aeq].every(v=>Number.isFinite(v)&&v>0))errors.push('Las longitudes, módulos elásticos y área equivalente deben ser mayores que cero.');
  if(![Fa,Fv].every(v=>Number.isFinite(v)&&v>=0))errors.push('Las cargas externas deben ser valores numéricos iguales o mayores que cero.');
  if(!Number.isFinite(mu)||mu<0||mu>1)errors.push('El coeficiente de fricción μ debe estar entre 0 y 1.');
  if(!Number.isInteger(planes)||planes<1||planes>10)errors.push('Los planos de fricción deben ser un entero entre 1 y 10.');
  if(!Number.isFinite(fsReq)||fsReq<1)errors.push('El factor de seguridad requerido debe ser igual o mayor que 1.');
  if(errors.length){out.innerHTML='<section class="panel result-panel fastener-errors">'+errors.join('<br>')+'</section>';return;}
  const lb=grip+.5*d,kb=Eb*as/lb,km=Em*Aeq/Lm,C=kb/(kb+km),preload=pct*g.proof*as,torque=K*preload*d/1000;
  const axialPer=Fa/count,shearPer=Fv/count,clampTheoretical=preload-(1-C)*axialPer,av=$('#jShearPlane').value==='shank'?Math.PI*d*d/4:as;
  const separated=clampTheoretical<=0,clamp=Math.max(0,clampTheoretical);
  // Antes de la separación se aplica el factor C; una vez perdido el contacto, los tornillos soportan la carga axial externa completa.
  const boltTension=separated?axialPer:preload+C*axialPer;
  const sigma=boltTension/as,tau=shearPer/av,vm=Math.sqrt(sigma*sigma+3*tau*tau);
  const separationLoad=count*preload/(1-C),fsSep=Fa===0?Infinity:separationLoad/Fa;
  const totalClamp=count*clamp,slipCapacity=mu*totalClamp*planes,fsSlip=separated?NaN:(Fv===0?Infinity:slipCapacity/Fv);
  const boltYieldOK=vm===0||g.yield/vm>=fsReq,boltProofOK=vm===0||g.proof/vm>=fsReq;
  const sepOK=!separated&&fsSep>=fsReq,slipOK=separated?true:fsSlip>=fsReq;
  const fmtFS=v=>Number.isFinite(v)?fmt(v):'∞';
  const status=boltYieldOK&&boltProofOK&&sepOK&&slipOK;
  const slipText=separated?'La verificación por fricción no es aplicable porque la unión perdió el contacto; no existe precarga de apriete disponible para transmitir cortante por fricción.':(Fv===0?'Sin carga cortante aplicada.':(slipOK?'La resistencia estimada por fricción supera la carga cortante con el FS solicitado.':'La capacidad estimada por fricción no alcanza el FS solicitado; se requiere rediseñar la unión o evaluar transferencia por apoyo/cortante.'));
  out.innerHTML=`<section class="panel result-panel"><div class="result-title"><div><div class="eyebrow">04 · RESULTADOS DEL ANÁLISIS</div><h2>Verificación de la unión atornillada</h2></div><span class="result-status ${status?'ok':'bad'}">${status?'CUMPLE':'NO CUMPLE'}</span></div>
  <div class="result-metrics"><div><small>Precarga por tornillo</small><b>${fmt(preload)} N</b></div><div><small>Par de apriete estimado</small><b>${fmt(torque)} N·m</b></div><div><small>Fracción de carga al tornillo C</small><b>${fmt(C*100)} %</b></div><div><small>Carga axial máxima del tornillo</small><b>${fmt(boltTension)} N</b></div><div><small>Fuerza de apriete remanente</small><b>${fmt(clamp)} N</b></div><div><small>Von Mises con precarga</small><b>${fmt(vm)} MPa</b></div></div>
  <h3>Rigidez y reparto de carga</h3><div class="result-lines"><div>Rigidez del tornillo kb: <b>${fmt(kb)} N/mm</b></div><div>Rigidez equivalente Km: <b>${fmt(km)} N/mm</b></div><div>Longitud elástica aproximada del tornillo: <b>${fmt(lb)} mm</b></div><div>Carga axial externa por tornillo: <b>${fmt(axialPer)} N</b></div><div>${separated?'Incremento de tensión antes de la separación (modelo elástico)':'Incremento de tensión por carga externa'}: <b>${fmt(C*axialPer)} N</b></div><div>${separated?'Descarga de apriete hasta la separación':'Descarga de apriete por tornillo'}: <b>${fmt((1-C)*axialPer)} N</b></div>${separated?'<div><b>Estado posterior a la separación:</b> la carga axial externa completa se transmite a cada tornillo (reparto uniforme).</div>':''}</div>
  <h3>Precarga y apriete</h3><div class="result-lines"><div>Precarga objetivo: <b>${fmt(pct*100)} % de Sp·As</b></div><div>Par estimado T = K·Fi·d: <b>${fmt(torque)} N·m</b></div><div>Factor K utilizado: <b>${fmt(K,3)}</b></div><div>Esfuerzo axial en el tornillo: <b>${fmt(sigma)} MPa</b></div><div>Área a cortante Av: <b>${fmt(av)} mm²</b></div><div>Esfuerzo cortante directo supuesto en tornillos: <b>${fmt(tau)} MPa</b></div><div>FS combinado respecto a Rp0.2: <b>${fmtFS(g.yield/vm)}</b></div><div>FS combinado respecto a Sp: <b>${fmtFS(g.proof/vm)}</b></div></div>
  <h3>Comprobaciones</h3><div class="bearing-checks"><span class="check-pill ${boltYieldOK?'pass':'fail'}">${boltYieldOK?'CUMPLE':'NO CUMPLE'} · RESISTENCIA COMBINADA / Rp0.2</span><span class="check-pill ${boltProofOK?'pass':'fail'}">${boltProofOK?'CUMPLE':'NO CUMPLE'} · RESISTENCIA COMBINADA / Sp</span><span class="check-pill ${sepOK?'pass':'fail'}">${sepOK?'CUMPLE':'NO CUMPLE'} · SEPARACIÓN</span><span class="check-pill ${separated?'fail':(slipOK?'pass':'fail')}">${separated?'NO APLICABLE · UNIÓN SEPARADA':(slipOK?'CUMPLE':'NO CUMPLE')+' · DESLIZAMIENTO'}</span></div>
  <h3>Separación de la unión</h3><div class="result-lines"><div>Carga axial total de separación estimada: <b>${fmt(separationLoad)} N</b></div><div>FS frente a separación: <b>${fmtFS(fsSep)}</b></div><div>Fuerza de apriete remanente por tornillo: <b>${fmt(clamp)} N</b></div><div>Estado: <b>${separated?'UNIÓN SEPARADA':'CONTACTO CONSERVADO'}</b></div></div>
  <h3>Resistencia al deslizamiento</h3><div class="result-lines"><div>Capacidad estimada por fricción: <b>${fmt(slipCapacity)} N</b></div><div>FS frente al deslizamiento: <b>${separated?'NO APLICABLE':fmtFS(fsSlip)}</b></div><div>Coeficiente de fricción μ: <b>${fmt(mu,3)}</b></div><div>Planos de fricción: <b>${planes}</b></div></div>
  <div class="bearing-conclusion">${status?'La unión cumple las comprobaciones incluidas bajo el modelo elástico y las hipótesis indicadas.': 'La unión no cumple una o más comprobaciones. Revisa la precarga, geometría, rigidez, fricción y distribución de cargas antes de aceptar el diseño.'} ${slipText}</div>
  <div class="bearing-warning">ALCANCE Y LIMITACIONES: para la resistencia combinada del tornillo se supone conservadoramente que toda la carga cortante externa llega a los tornillos, incluso si la capacidad de fricción calculada fuera suficiente; por tanto, la comprobación de fricción y la de von Mises no representan una distribución simultánea exacta de la carga. Si se desea calcular la transferencia real por fricción y, tras el deslizamiento, por apoyo del vástago, se requiere un modelo adicional. El par es una estimación empírica por factor K y puede presentar dispersión elevada. El modelo usa rigidez lineal equivalente, longitud elástica del tornillo aproximada (grip + 0.5d), carga axial centrada y reparto uniforme. La capacidad de fricción supone que las superficies mantienen μ y toda la precarga calculada; no incluye pérdida por asentamiento, relajación, temperatura, vibración, lubricación variable, flexibilidad local, prying, momentos, fatiga, aplastamiento, bearing, arrancamiento de rosca ni resistencia de las placas. Si falla la verificación por fricción, esta herramienta no dimensiona automáticamente la transferencia alternativa por apoyo del vástago.</div>
  <h3>Modelo y ecuaciones</h3><div class="bearing-formulas"><p><b>Precarga objetivo:</b> Fi = (%Sp) · Sp · As</p><p><b>Par de apriete estimado:</b> T = K · Fi · d</p><p><b>Rigidez del tornillo:</b> kb = Eb · As / Lb; Lb ≈ grip + 0.5d</p><p><b>Rigidez de los elementos:</b> Km = Em · Aeq / Lm (aproximación equivalente)</p><p><b>Factor de reparto:</b> C = kb / (kb + Km)</p><p><b>Antes de la separación:</b> Fb = Fi + C · Fa/n; Fc = Fi − (1−C) · Fa/n</p><p><b>Condición de separación:</b> Fc ≤ 0; Fa,separación = n · Fi / (1−C)</p><p><b>Después de la separación:</b> Fb = Fa/n (el contacto ya no transmite compresión y los tornillos soportan la carga axial externa completa bajo la hipótesis de reparto uniforme).</p><p><b>Capacidad de deslizamiento:</b> Fslip = μ · n · max(Fc,0) · número de planos</p><p><b>Combinación estática conservadora:</b> σ = Fb/As; τ = (Fv/n)/Av (se supone toda la carga cortante aplicada a los tornillos, sin descontar la fricción); σVM = √(σ² + 3τ²)</p><p><b>Área a cortante:</b> Av = As para rosca en el plano; Av = πd²/4 para vástago liso.</p></div>
  <p class="hint">Cuando se pierde el contacto, el modelo pasa a considerar que la carga axial externa completa se transmite por los tornillos, con reparto uniforme. Referencias de método: NASA RP-1228, Fastener Design Manual; NASA TM-106943, Preloaded Joint Analysis Methodology; NASA/TM-2025-0005284, Mechanics of Preloaded Bolt Tensile Loading. Este módulo es una herramienta de predimensionamiento, no sustituye una verificación normativa completa.</p></section>`;
 }
 $('#jSize').addEventListener('change',updateMaterial);$('#jGrade').addEventListener('change',updateMaterial);
 root.querySelectorAll('[data-joint-unit]').forEach(button=>button.addEventListener('click',()=>{const next=button.dataset.jointUnit,conversion=unit===next?1:(next==='kN'?.001:1000);unit=next;root.querySelectorAll('[data-joint-unit]').forEach(x=>x.classList.toggle('active',x===button));root.querySelectorAll('.j-unit').forEach(x=>x.textContent=unit);$('#jAxial').value=Number($('#jAxial').value)*conversion;$('#jShear').value=Number($('#jShear').value)*conversion;}));
 const runCalculation=()=>{try{calculate();}catch(error){console.error('Error en cálculo de unión atornillada:',error);const out=$('#jointResults');if(out)out.innerHTML='<section class="panel result-panel fastener-errors"><b>No se pudo completar el cálculo.</b><p>'+String(error?.message||error)+'</p><p>Revisa los datos e inténtalo nuevamente.</p></section>';}};
 $('#jointCalculate').addEventListener('click',event=>{event.preventDefault();const button=$('#jointCalculate');button.classList.remove('is-pressed');void button.offsetWidth;button.classList.add('is-pressed');runCalculation();});
 $('#jointResults').addEventListener('click',()=>{const selection=window.getSelection();if(!selection)return;const range=document.createRange();range.selectNodeContents($('#jointResults'));selection.removeAllRanges();selection.addRange(range);});
 $('#fastenerBack').addEventListener('click',back);updateMaterial();
}
