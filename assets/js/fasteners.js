import {installFieldHelp} from './field-help.js';
import {analyzeRectangularBoltGroup} from './bolt-group.mjs';
import {mountFastenerJoint} from './fastener-joint.js';
import {installTechnicalVisual} from './technical-visuals.js';
const $=(r,s)=>r.querySelector(s);
const fmt=(v,d=2)=>Number(v).toLocaleString('es-MX',{minimumFractionDigits:d,maximumFractionDigits:d});
const sizes=[['M3',5.03],['M4',8.78],['M5',14.2],['M6',20.1],['M8',36.6],['M10',58],['M12',84.3],['M14',115],['M16',157],['M18',192],['M20',245],['M22',303],['M24',353],['M27',459],['M30',561],['M33',694],['M36',817]];
const grades={'4.6':{rm:400,ry:240,proof:225},'5.8':{rm:500,ry:400,proof:380},'8.8':{rm:800,ry:640,proof:580},'10.9':{rm:1000,ry:900,proof:830},'12.9':{rm:1200,ry:1080,proof:970}};
export function mountFasteners(root,notify=()=>{}){
 const $=selector=>root.querySelector(selector);
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / ELEMENTOS MECÁNICOS</div><h1 class="view-title">Tornillería y uniones</h1><p class="view-copy">Predimensiona y verifica la resistencia de tornillos métricos sometidos a carga axial y cortante directa.</p></div><span class="banner-tag">MÓDULO 03</span></div>
 <div class="mechanical-banner"><div><b>Etapa 1 · Resistencia del tornillo</b><p>Área resistente a tracción, propiedades mecánicas por clase y esfuerzo equivalente de von Mises.</p></div><span class="banner-tag">CÁLCULO BASE</span></div>
 <div class="fastener-stage-nav"><span>Etapa 1 de 2 · Resistencia estática del tornillo</span><button type="button" class="subtle-btn" id="fastenerStage2">Continuar a precarga y unión →</button></div>
 <div class="unit-toolbar"><span>Unidades de carga</span><div class="unit-switch"><button type="button" class="unit-option active" data-force-unit="N">N</button><button type="button" class="unit-option" data-force-unit="kN">kN</button></div><small>Las cargas totales se reparten uniformemente entre los tornillos.</small></div>
 <div class="unit-toolbar fastener-mode-toolbar"><span>Nivel de uso</span><div class="unit-switch"><button type="button" class="unit-option active" data-fastener-mode="guided">Guiado</button><button type="button" class="unit-option" data-fastener-mode="advanced">Avanzado</button></div><small id="ftModeDescription">Ingresa las cargas y selecciona el tornillo; los detalles del modelo quedan disponibles en Avanzado.</small></div>
 <div class="shaft-grid">
 <section class="panel shaft-inputs"><div class="section-head"><h2>01 · Condiciones de carga</h2><small>DATOS DE LA UNIÓN</small></div><div class="field-grid bearing-fields">
 <label><span>Número de tornillos</span><input id="ftCount" type="number" min="1" max="1000" step="1" value="4"></label>
 <label><span>Carga axial total (<b class="ft-unit">N</b>)</span><input id="ftAxial" type="number" min="0" step="any" value="10000"></label>
 <label><span>Carga cortante total (<b class="ft-unit">N</b>)</span><input id="ftShear" type="number" min="0" step="any" value="4000"></label>
 <label><span>Factor de seguridad requerido</span><input id="ftFsReq" type="number" min="1" step="any" value="2"></label>
 <label><span>Diámetro nominal</span><select id="ftSize">${sizes.map(s=>`<option value="${s[0]}" ${s[0]==='M10'?'selected':''}>${s[0]}</option>`).join('')}</select></label>
 <label><span>Clase de propiedad ISO 898-1</span><select id="ftGrade">${Object.keys(grades).map(g=>`<option value="${g}" ${g==='8.8'?'selected':''}>${g}</option>`).join('')}</select></label>
 <label><span>Área resistente As (mm²)</span><input id="ftArea" type="number" readonly></label>
 <label class="fastener-advanced-only"><span>Ubicación del plano cortante</span><select id="ftShearPlane"><option value="thread">Rosca en el plano cortante</option><option value="shank">Vástago liso en el plano cortante</option></select></label>
 <label><span>Área a cortante Av (mm²)</span><input id="ftShearArea" type="number" readonly></label></div>
 <p class="hint">En Guiado el reparto es uniforme y concéntrico. En Avanzado puede analizarse el cortante excéntrico de un grupo rectangular; no se verifica el comportamiento de placas, roscas ni deslizamiento.</p>
 <div class="fastener-advanced-only" id="ftGroupControls" hidden><div class="section-head"><h2>Grupo de tornillos y cortante excéntrico</h2><small>AVANZADO · MODELO ELÁSTICO</small></div>
 <div class="field-grid bearing-fields"><label>Método de reparto <span>SELECCIONA CONFIGURACIÓN</span><select id="ftGroupMethod"><option value="uniform">Reparto uniforme (sin momento)</option><option value="rectangle">Grupo rectangular · momento en plano Mz</option></select></label></div>
 <div id="ftGroupExtra" hidden>
 <div class="field-grid bearing-fields">
 <label>Filas de tornillos <span>GEOMETRÍA</span><input id="ftRows" type="number" min="1" max="40" step="1" value="2"></label>
 <label>Columnas de tornillos <span>GEOMETRÍA</span><input id="ftCols" type="number" min="1" max="40" step="1" value="2"></label>
 <label>Separación horizontal Px <span>mm</span><input id="ftPitchX" type="number" min="0" step="any" value="80"></label>
 <label>Separación vertical Py <span>mm</span><input id="ftPitchY" type="number" min="0" step="any" value="80"></label>
 <label>Dirección del cortante <span>° DESDE +X, PLANO DE LA UNIÓN</span><input id="ftAngle" type="number" step="any" value="0"></label>
 <label>Momento torsor Mz <span>N·m · CON SIGNO</span><input id="ftMz" type="number" step="any" value="0"></label>
 </div>
 <p class="hint">Se distribuye la fuerza cortante total y el momento dentro del plano de la unión entre pernos idénticos en filas y columnas simétricas. Se usa la fuerza máxima por tornillo; no representa un momento que abre/separa las placas ni la resistencia de la conexión completa.</p>
 </div></div></section>
 <section class="panel shaft-inputs"><div class="section-head"><h2>02 · Propiedades del material</h2><small>CLASE DEL TORNILLO</small></div><div class="result-lines fastener-properties" id="ftProperties"></div><p class="hint">Valores mínimos de referencia para clases métricas de acero conforme a ISO 898-1. La comparación combinada contra Sp se presenta como criterio conservador adicional de esta herramienta; no debe interpretarse como una verificación combinada prescrita directamente por ISO 898-1. Confirma siempre la norma de suministro y el certificado del elemento real.</p></section>
 <section class="panel shaft-action"><div><b>Verificación de resistencia</b><p>Esfuerzos por tornillo, von Mises y factor de seguridad estático.</p></div><button type="button" class="primary-btn" id="fastenerCalculate">CALCULAR Y VERIFICAR ↗</button></section></div><div id="fastenerResults" aria-live="polite"></div>`;
 installTechnicalVisual(root,'fastener');
 installFieldHelp(root,{
  ftCount:{title:'Número de tornillos',body:'Cantidad de tornillos que comparten la carga. El modelo supone reparto uniforme y no contempla momentos ni distribución desigual.'},
  ftAxial:{title:'Carga axial total',body:'Fuerza total paralela al eje de los tornillos que tiende a separar o comprimir la unión.'},
  ftShear:{title:'Carga cortante total',body:'Fuerza total perpendicular al eje de los tornillos que intenta deslizar las piezas una respecto a otra.'},
  ftFsReq:{title:'Factor de seguridad requerido',body:'Margen mínimo solicitado frente a los límites resistentes considerados por esta etapa.'},
  ftSize:{title:'Diámetro nominal del tornillo',body:'Designación métrica del tamaño de rosca. Por ejemplo, M10 corresponde a un diámetro nominal de 10 mm; el área resistente de rosca es menor que el área circular nominal.'},
  ftGrade:{title:'Clase de propiedad ISO 898-1',body:'Identifica la clase resistente del tornillo de acero. Debe coincidir con el marcado y certificado del sujetador real.'},
  ftArea:{title:'Área resistente a tracción (As)',body:'Área efectiva normalizada de la rosca que resiste la carga axial. Se calcula a partir de la designación y el paso de rosca.'},
  ftShearPlane:{title:'Ubicación del plano cortante',body:'Indica qué sección atraviesa el plano donde actúa el cortante: la zona roscada o el vástago liso. Selecciona según la geometría real de montaje.'},
  ftGroupMethod:{title:"Distribución del cortante",body:"Uniforme si la fuerza pasa por el centroide. Para excentricidad en plano selecciona grupo rectangular."},
  ftRows:{title:"Filas",body:"Número de filas iguales en la dirección Y. El producto filas × columnas debe coincidir con el número de tornillos."},
  ftCols:{title:"Columnas",body:"Número de columnas iguales en la dirección X."},
  ftPitchX:{title:"Paso horizontal Px",body:"Distancia horizontal entre columnas consecutivas en mm."},
  ftPitchY:{title:"Paso vertical Py",body:"Distancia vertical entre filas consecutivas en mm."},
  ftAngle:{title:"Dirección del cortante",body:"Ángulo de la fuerza cortante en el plano XY, medido desde +X en grados."},
  ftMz:{title:"Momento Mz",body:"Momento externo respecto al centroide del grupo en N·m; representa el efecto torsor en el plano, incluyendo la excentricidad."},
  ftShearArea:{title:'Área resistente a cortante (Av)',body:'Área de la sección del tornillo que queda atravesada por el plano cortante. Depende de si el plano pasa por la rosca o por el vástago.'}
 });
 let unit='N',mode='guided',advancedShearPlane='thread';
 const s=()=>sizes.find(x=>x[0]===$('#ftSize').value);
 const grade=()=>grades[$('#ftGrade').value];
 const loadFactor=()=>unit==='kN'?1000:1;
 function applyMode(next){
  if(mode==='advanced')advancedShearPlane=$('#ftShearPlane').value;
  mode=next;
  $('#ftShearPlane').value=mode==='guided'?'thread':advancedShearPlane;
  root.querySelectorAll('[data-fastener-mode]').forEach(button=>button.classList.toggle('active',button.dataset.fastenerMode===mode));
  root.querySelectorAll('.fastener-advanced-only,.fastener-advanced-results').forEach(element=>{element.hidden=mode!=='advanced';});
  $('#ftModeDescription').textContent=mode==='guided'
   ?'Modo guiado: cargas totales, cantidad de tornillos y selección del sujetador. Se supone que la rosca cruza el plano cortante; confirma esta condición antes de usar el resultado.'
   :'Modo avanzado: permite indicar si el plano cortante atraviesa la rosca o el vástago y consultar el desglose matemático completo.';
  update();
  if($('#fastenerResults').innerHTML.trim())calculate();
 }
 function update(){
  const item=s(),g=grade(),av=$('#ftShearPlane').value==='shank'?Math.PI*Number(item[0].slice(1))**2/4:item[1];
  $('#ftArea').value=item[1].toFixed(2);$('#ftShearArea').value=av.toFixed(2);
  $('#ftProperties').innerHTML=`<div>Resistencia última Rm: <b>${fmt(g.rm,0)} MPa</b></div><div>Límite elástico Rp0.2: <b>${fmt(g.ry,0)} MPa</b></div><div>Esfuerzo de prueba Sp: <b>${fmt(g.proof,0)} MPa</b></div><div>Área resistente As: <b>${fmt(item[1])} mm²</b></div>`;
 }
 function calculate(){
  const count=Number($('#ftCount').value),fa=Number($('#ftAxial').value)*loadFactor(),fv=Number($('#ftShear').value)*loadFactor(),fsReq=Number($('#ftFsReq').value),item=s(),g=grade(),av=Number($('#ftShearArea').value),out=$('#fastenerResults'),errors=[];
  if(!Number.isInteger(count)||count<1||count>1000)errors.push('El número de tornillos debe ser un entero entre 1 y 1000.');
  if(!Number.isFinite(fa)||fa<0||!Number.isFinite(fv)||fv<0)errors.push('Las cargas deben ser valores numéricos iguales o mayores que cero.');
  if(!Number.isFinite(fsReq)||fsReq<1)errors.push('El factor de seguridad requerido debe ser igual o mayor que 1.');
  let group=null;
  if(mode==='advanced'&&$('#ftGroupMethod').value==='rectangle'){
   try{
    group=analyzeRectangularBoltGroup({rows:$('#ftRows').value,cols:$('#ftCols').value,pitchXmm:$('#ftPitchX').value,pitchYmm:$('#ftPitchY').value,shearN:fv,shearAngleDeg:$('#ftAngle').value,inPlaneMomentNm:$('#ftMz').value});
    if(group.geometry.count!==count)errors.push('El número total de tornillos debe coincidir con filas × columnas.');
   }catch(e){errors.push(e.message);}
  }
  if(errors.length){out.innerHTML='<section class="panel result-panel fastener-errors">'+errors.join('<br>')+'</section>';return;}
  const na=fa/count,nv=group?group.critical.shearN:fv/count,sigma=na/item[1],tau=nv/av,vm=Math.sqrt(sigma*sigma+3*tau*tau);
  const fsYield=vm===0?Infinity:g.ry/vm,fsProof=vm===0?Infinity:g.proof/vm;
  const allowYield=g.ry/fsReq,allowProof=g.proof/fsReq;
  const axialOK=sigma<=allowYield,combinedYieldOK=fsYield>=fsReq,combinedProofOK=fsProof>=fsReq;
  const combinedOK=combinedYieldOK&&combinedProofOK;
  const recommended=sizes.find(x=>{const area=x[1],a=na/area,vArea=$('#ftShearPlane').value==='shank'?Math.PI*Number(x[0].slice(1))**2/4:area,t=nv/vArea;return Math.sqrt(a*a+3*t*t)<=Math.min(g.ry,g.proof)/fsReq;});
  out.innerHTML=`<section class="panel result-panel"><div class="result-title"><div><div class="eyebrow">04 · RESULTADOS DEL ANÁLISIS</div><h2>Verificación del tornillo</h2></div><span class="result-status ${combinedOK?'ok':'bad'}">${combinedOK?'CUMPLE · TORNILLO / ESTÁTICA PARCIAL':'NO CUMPLE · TORNILLO / ESTÁTICA PARCIAL'}</span></div>
  <div class="result-metrics"><div><small>Esfuerzo equivalente von Mises</small><b>${fmt(vm)} MPa</b></div><div><small>FS respecto a Rp0.2</small><b>${Number.isFinite(fsYield)?fmt(fsYield):'∞'}</b></div><div><small>FS respecto a Sp</small><b>${Number.isFinite(fsProof)?fmt(fsProof):'∞'}</b></div><div><small>Esfuerzo axial</small><b>${fmt(sigma)} MPa</b></div><div><small>Esfuerzo cortante</small><b>${fmt(tau)} MPa</b></div></div>
  <div class="fastener-advanced-results"><h3>Desglose por tornillo</h3><div class="result-lines"><div>Carga axial: <b>${fmt(na)} N</b></div><div>Carga cortante: <b>${fmt(nv)} N</b></div><div>Área resistente As: <b>${fmt(item[1])} mm²</b></div><div>Área a cortante Av: <b>${fmt(av)} mm²</b></div><div>Límite elástico Rp0.2: <b>${fmt(g.ry,0)} MPa</b></div><div>Esfuerzo de prueba Sp: <b>${fmt(g.proof,0)} MPa</b></div><div>Admisible Rp0.2/FS: <b>${fmt(allowYield)} MPa</b></div><div>Admisible Sp/FS: <b>${fmt(allowProof)} MPa</b></div></div></div>
  ${group?`<div class="fastener-advanced-results"><h3>Grupo rectangular · reparto de cortante</h3><div class="result-lines"><div>Filas × columnas: <b>${group.input.rows} × ${group.input.cols}</b></div><div>Momento Mz: <b>${fmt(group.input.inPlaneMomentNm,3)} N·m</b></div><div>Suma de radios cuadrados Σr²: <b>${fmt(group.geometry.polarSumMm2,2)} mm²</b></div><div>Cortante directo medio: <b>${fmt(fv/count,2)} N/tornillo</b></div><div>Cortante máximo: <b>${fmt(group.critical.shearN,2)} N</b></div><div>Tornillo crítico: <b>Fila ${group.critical.row} · Columna ${group.critical.col}</b></div><div>Equilibrio de fuerzas X/Y: <b>${fmt(group.equilibrium.errorForceXN,6)} / ${fmt(group.equilibrium.errorForceYN,6)} N</b></div><div>Equilibrio de momento: <b>${fmt(group.equilibrium.errorMomentNm,6)} N·m</b></div></div><p class="hint">La carga axial se sigue repartiendo de manera uniforme. El reparto de cortante se obtuvo por método elástico para tornillos iguales y placa idealizada rígida; los modos de falla de placas y contacto NO se evalúan.</p></div>`:''}
  <h3>Comprobaciones</h3><div class="bearing-checks"><span class="check-pill ${axialOK?'pass':'fail'}">${axialOK?'CUMPLE':'NO CUMPLE'} · TENSIÓN AXIAL</span><span class="check-pill ${combinedYieldOK?'pass':'fail'}">${combinedYieldOK?'CUMPLE':'NO CUMPLE'} · VON MISES / Rp0.2</span><span class="check-pill ${combinedProofOK?'pass':'fail'}">${combinedProofOK?'CUMPLE':'NO CUMPLE'} · VON MISES / Sp</span></div>
  <div class="bearing-conclusion">${combinedOK?'El tornillo cumple el factor de seguridad solicitado respecto al límite elástico y al esfuerzo de prueba, bajo las hipótesis indicadas.':'El tornillo no cumple el factor de seguridad solicitado respecto a uno o ambos criterios (Rp0.2 y Sp). Aumenta el diámetro o selecciona una clase resistente superior.'} ${recommended?'Diámetro mínimo estimado para esta clase y estas cargas: <b>'+recommended[0]+'</b>.':'No se encontró un diámetro suficiente en la serie incluida (M3–M36).'}</div>
  <div class="bearing-warning">Esta etapa verifica únicamente la resistencia estática nominal del tornillo bajo carga axial uniforme y cortante directo o excéntrico en su plano según el modelo elegido. No verifica precarga, par de apriete, separación de la unión, aplastamiento de placas, arrancamiento de rosca, deslizamiento, fatiga, momento fuera del plano, flexión ni deslizamiento real. No constituye una validación final de la unión.</div>
  <div class="fastener-advanced-results"><h3>Modelo y ecuaciones</h3><div class="bearing-formulas"><p><b>Esfuerzo axial:</b> σ = Fa / (n · As)</p><p><b>Esfuerzo cortante:</b> τ = Fv / (n · Av)</p><p><b>Grupo excéntrico (Avanzado):</b> J=Σ(x²+y²), Fxi=Fx/n−Mz·yi/J, Fyi=Fy/n+Mz·xi/J; se usa el mayor cortante por tornillo. Solo momento Mz en el plano.</p><p><b>Von Mises:</b> σVM = √(σ² + 3τ²)</p><p><b>Factor de seguridad a fluencia:</b> FSy = Rp0.2 / σVM</p><p><b>Factor respecto al esfuerzo de prueba:</b> FSp = Sp / σVM</p><p><b>Criterio:</b> se muestran ambas relaciones y se exige que ambas alcancen el FS solicitado. El esfuerzo de prueba es un límite especificado de ensayo, no debe confundirse con el límite elástico.</p><p><b>Áreas:</b> As según rosca métrica ISO de paso grueso. Av = As si la rosca cruza el plano cortante; Av = πd²/4 si cruza el vástago liso.</p></div></div></section>`;
 }
 $('#fastenerStage2').addEventListener('click',()=>mountFastenerJoint(root,()=>mountFasteners(root,notify)));
 root.querySelectorAll('[data-fastener-mode]').forEach(button=>button.addEventListener('click',()=>applyMode(button.dataset.fastenerMode)));
 $('#ftGroupMethod').addEventListener('change',()=>{$('#ftGroupExtra').hidden=$('#ftGroupMethod').value!=='rectangle';if($('#fastenerResults').innerHTML)calculate();});
 ['ftRows','ftCols'].forEach(id=>$('#'+id).addEventListener('change',()=>{
  const count=Number($('#ftRows').value)*Number($('#ftCols').value);
  if(Number.isInteger(count)&&count>=1&&count<=1000)$('#ftCount').value=count;
  if($('#fastenerResults').innerHTML)calculate();
 }));
 ['ftPitchX','ftPitchY','ftAngle','ftMz'].forEach(id=>$('#'+id).addEventListener('change',()=>{if($('#fastenerResults').innerHTML)calculate();}));
 $('#ftSize').addEventListener('change',()=>{update();if($('#fastenerResults').innerHTML)calculate()});
 $('#ftGrade').addEventListener('change',()=>{update();if($('#fastenerResults').innerHTML)calculate()});
 $('#ftShearPlane').addEventListener('change',()=>{advancedShearPlane=$('#ftShearPlane').value;update();if($('#fastenerResults').innerHTML)calculate()});
 root.querySelectorAll('[data-force-unit]').forEach(b=>b.addEventListener('click',()=>{const next=b.dataset.forceUnit,conversion=unit===next?1:(next==='kN'?0.001:1000);unit=next;root.querySelectorAll('[data-force-unit]').forEach(x=>x.classList.toggle('active',x===b));root.querySelectorAll('.ft-unit').forEach(x=>x.textContent=unit);$('#ftAxial').value=Number($('#ftAxial').value)*conversion;$('#ftShear').value=Number($('#ftShear').value)*conversion;}));
 $('#fastenerCalculate').addEventListener('click',()=>{const b=$('#fastenerCalculate');b.classList.remove('is-pressed');void b.offsetWidth;b.classList.add('is-pressed');calculate()});
 // Mantener la selección nativa permite copiar valores puntuales de los resultados.
 applyMode('guided');
 update();
}
