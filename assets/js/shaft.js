import {addLibraryOptions,linkedMaterial,sharedSelectionFor,setSharedMaterial,linkedTrace,getSharedMaterial} from './material-link.mjs';
import {installFieldHelp} from './field-help.js';
import {getEngineeringLink,prepareShaftFromTransmission,publishEngineeringLink,invalidateEngineeringLink} from './engineering-links.mjs';
const $ = (s, root=document) => root.querySelector(s);
const state = { unit:'mm', loads:[], supports:[] };
const num = (v, fallback=0) => Number.isFinite(Number(v)) ? Number(v) : fallback;
const toMM = v => state.unit==='in' ? v*25.4 : v;
const fromMM = v => state.unit==='in' ? v/25.4 : v;
const unitLabel = () => state.unit==='in' ? 'in' : 'mm';
const MATERIALS = {
 a36:{name:'Acero estructural ASTM A36',E:200,Sy:250},
 sae1018:{name:'Acero SAE 1018 (laminado en frío)',E:205,Sy:370},
 sae1045:{name:'Acero SAE 1045 (normalizado, aprox.)',E:205,Sy:310},
 sae4140:{name:'Acero aleado AISI 4140 (Q&T, aprox.)',E:205,Sy:655},
 ss304:{name:'Acero inoxidable AISI 304 (recocido)',E:193,Sy:205},
 ss316l:{name:'Acero inoxidable AISI 316L (recocido)',E:193,Sy:170},
 al6061:{name:'Aluminio 6061-T6',E:69,Sy:276},
 al7075:{name:'Aluminio 7075-T6',E:71.7,Sy:503}
};
const fmt = (v,d=2) => Number(v).toLocaleString('es-MX',{maximumFractionDigits:d,minimumFractionDigits:d});
// Los campos input[type=number] exigen punto decimal sin separadores de millares.
const inputNum=(v,d=6)=>Number.isFinite(Number(v))?String(Number(Number(v).toFixed(d))):'';
function solve(A,b){
 const n=b.length, m=A.map((r,i)=>[...r,b[i]]);
 for(let k=0;k<n;k++){
  let p=k; for(let i=k+1;i<n;i++) if(Math.abs(m[i][k])>Math.abs(m[p][k]))p=i;
  if(Math.abs(m[p][k])<1e-10) throw Error('El modelo no tiene restricciones suficientes o es inestable.');
  [m[k],m[p]]=[m[p],m[k]]; const q=m[k][k]; for(let j=k;j<=n;j++)m[k][j]/=q;
  for(let i=0;i<n;i++)if(i!==k){const f=m[i][k];for(let j=k;j<=n;j++)m[i][j]-=f*m[k][j];}
 }
 return m.map(r=>r[n]);
}
function beam(length,E,d,supports,loads,axis){
 const xs=[0,length,...supports.map(s=>s.x),...loads.map(l=>l.x)].sort((a,b)=>a-b).filter((x,i,a)=>i===0||x-a[i-1]>1e-7);
 const n=xs.length, nd=2*n, K=Array.from({length:nd},()=>Array(nd).fill(0)),F=Array(nd).fill(0);
 const area=Math.PI*d*d/4,I=Math.PI*d**4/64;
 for(let e=0;e<n-1;e++){
  const le=xs[e+1]-xs[e], k=E*I/(le**3), a=[12*k,6*le*k,-12*k,6*le*k,6*le*k,4*le*le*k,-6*le*k,2*le*le*k,-12*k,-6*le*k,12*k,-6*le*k,6*le*k,2*le*le*k,-6*le*k,4*le*le*k];
  const ke=[[a[0],a[1],a[2],a[3]],[a[4],a[5],a[6],a[7]],[a[8],a[9],a[10],a[11]],[a[12],a[13],a[14],a[15]]], ids=[2*e,2*e+1,2*e+2,2*e+3];
  ids.forEach((r,i)=>ids.forEach((c,j)=>K[r][c]+=ke[i][j]));
 }
 loads.forEach(l=>{const i=xs.findIndex(x=>Math.abs(x-l.x)<1e-6);F[2*i]+=l[axis];});
 const fixed=[];supports.forEach(s=>{const node=xs.findIndex(x=>Math.abs(x-s.x)<1e-6);fixed.push(2*node);if(s.type==='fixed')fixed.push(2*node+1);});const free=Array.from({length:nd},(_,i)=>i).filter(i=>!fixed.includes(i));
 const u=Array(nd).fill(0), uf=solve(free.map(i=>free.map(j=>K[i][j])),free.map(i=>F[i]));free.forEach((id,i)=>u[id]=uf[i]);
 const reactions=supports.map(s=>{const node=xs.findIndex(x=>Math.abs(x-s.x)<1e-6),vId=2*node,mId=vId+1;return {x:s.x,r:K[vId].reduce((v,k,j)=>v+k*u[j],0)-F[vId],m:s.type==='fixed'?K[mId].reduce((v,k,j)=>v+k*u[j],0)-F[mId]:0,type:s.type};});
 // Recover the bending-moment diagram from equilibrium at every model node.
 // Keeping both planes synchronized allows the true resultant maximum to be found.
 const axisLoad=axis;
 const moments=xs.map(x=>{
  let moment=0;
  reactions.forEach(r=>{if(r.x<=x+1e-8)moment+=r.r*(x-r.x)-r.m;});
  loads.forEach(l=>{if(l.x<=x+1e-8)moment+=l[axisLoad]*(x-l.x);});
  return moment;
 });
 const deflections=xs.map((x,i)=>u[2*i]);
 // Evaluate cubic Euler–Bernoulli shape functions inside each element;
 // checking nodes alone can miss the maximum displacement between them.
 const deflectionXs=[],deflectionSamples=[];
 for(let e=0;e<n-1;e++){
  const le=xs[e+1]-xs[e],v1=u[2*e],t1=u[2*e+1],v2=u[2*e+2],t2=u[2*e+3];
  const steps=100;
  for(let j=0;j<=steps;j++){
   if(e>0&&j===0)continue;
   const q=j/steps,q2=q*q,q3=q2*q;
   const N1=1-3*q2+2*q3,N2=le*(q-2*q2+q3),N3=3*q2-2*q3,N4=le*(-q2+q3);
   deflectionXs.push(xs[e]+q*le);
   deflectionSamples.push(N1*v1+N2*t1+N3*v2+N4*t2);
  }
 }
 const maxDef=Math.max(0,...deflectionSamples.map(Math.abs));
 const maxMoment=Math.max(0,...moments.map(Math.abs));
 return {maxDef,maxMoment,reactions,xs,moments,deflections,deflectionXs,deflectionSamples};
}
export function mountShaft(root,notify){
 // Evita listeners duplicados cuando se entra y sale del módulo varias veces.
 root._shaftController?.abort();
 const controller=new AbortController();
 root._shaftController=controller;
 // Ejemplo de entrada para el modo Guiado; evita conservar unidades/filas de una visita anterior.
 state.unit='mm';
 state.supports=[{x:0,type:'simple'},{x:1000,type:'simple'}];
 state.loads=[{x:500,fy:-500,fz:0,torque:0,axial:0}];
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">MECÁNICA / ELEMENTOS MECÁNICOS</div><h1 class="view-title">Diseño y verificación de ejes</h1><p class="view-copy">Modelo estático de eje sobre múltiples apoyos, con cargas en dos planos, torsión y carga axial.</p></div><span class="banner-tag">VERSIÓN INICIAL</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" class="unit-option active" data-shaft-mode="guided">Guiado</button><button type="button" class="unit-option" data-shaft-mode="advanced">Avanzado</button></div><small id="shModeDescription">Material, dimensiones, apoyos y cargas habituales. Las propiedades técnicas se proponen según el material seleccionado.</small></div>
 <div class="unit-toolbar"><span>Sistema de unidades dimensionales</span><div class="unit-switch"><button type="button" class="unit-option active" data-unit="mm">mm</button><button type="button" class="unit-option" data-unit="in">pulgadas (in)</button></div><small>Fuerzas en N · Torque en N·m</small></div><div class="shaft-grid">
 <section class="panel shaft-inputs"><h2>01 · Geometría y material</h2><label class="material-picker">Material de referencia
 <select id="shMaterial">
  <option value="">Selecciona un material…</option><option value="a36" selected>Acero estructural ASTM A36</option>
  <option value="sae1018">Acero SAE 1018 (laminado en frío)</option>
  <option value="sae1045">Acero SAE 1045 (normalizado, aprox.)</option>
  <option value="sae4140">Acero aleado AISI 4140 (Q&T, aprox.)</option>
  <option value="ss304">Acero inoxidable AISI 304 (recocido)</option>
  <option value="ss316l">Acero inoxidable AISI 316L (recocido)</option>
  <option value="al6061">Aluminio 6061-T6</option>
  <option value="al7075">Aluminio 7075-T6</option>
  <option value="custom">Personalizado / introducir propiedades</option>
 </select>
</label>
<p class="hint material-note">Al seleccionar un material se precargan E y Sy. Puedes modificar ambos valores manualmente; los cambios no alteran la ficha de la biblioteca.</p>
 <div class="field-grid">
 <label>Longitud del eje <span class="unit-label">mm</span><input id="shL" type="number" min="0.01" step="any" value="1000" placeholder="Ej. 1000"></label>
 <label>Diámetro uniforme <span class="unit-label">mm</span><input id="shD" type="number" min="0.01" step="any" value="30" placeholder="Ej. 30"></label>
 <label class="shaft-advanced-only">Módulo de elasticidad E <span>GPa · EDITABLE</span><input id="shE" type="number" min="1" value="200" placeholder="Selecciona material"></label>
 <label class="shaft-advanced-only">Fluencia Sy <span>MPa · EDITABLE</span><input id="shSy" type="number" min="1" value="250" placeholder="Selecciona material"></label>
 <label>Factor de seguridad objetivo <span>—</span><input id="shN" type="number" min="1" step=".1" value="2" placeholder="Ej. 2"></label>
  <label>Velocidad de giro del eje <span>rpm · OPCIONAL PARA RODAMIENTOS</span><input id="shRPM" type="number" min=".01" step="any" placeholder="Ej. 1450"></label>
 </div><p class="hint">La versión inicial considera sección circular maciza y diámetro constante. El módulo elástico se usa para la deformación.</p></section>
 <section class="panel"><h2>02 · Apoyos / rodamientos</h2><p class="hint">Posición medida desde el extremo izquierdo (<span class="unit-label">mm</span>). Puedes usar apoyos simples o empotramientos; un voladizo requiere al menos un empotramiento.</p><div id="supportRows"></div><button type="button" class="subtle-btn" id="addSupport">＋ Agregar apoyo</button></section>
 <section class="panel"><h2>03 · Cargas aplicadas</h2><p class="hint">Fuerzas Fy y Fz en N; torque en N·m; fuerza axial en N. Convención de signos: positiva hacia +Y, +Z y +X.</p><div class="table-wrap"><table class="shaft-table"><thead><tr><th>X (<span class="unit-label">mm</span>)</th><th>Fy (N)</th><th>Fz (N)</th><th>T (N·m)</th><th>Fx (N)</th><th></th></tr></thead><tbody id="loadRows"></tbody></table></div><button type="button" class="subtle-btn" id="addLoad">＋ Agregar carga</button></section>
 <section class="panel shaft-action"><div><b>Modelo de análisis</b><p>Viga Euler–Bernoulli en dos planos independientes. Los apoyos simples restringen desplazamiento y permiten giro; los empotramientos restringen ambos.</p></div><button class="primary-btn" id="runShaft">CALCULAR Y VERIFICAR ↗</button></section>
 </div><section class="panel shaft-visual-panel"><div class="visual-heading"><div><div class="eyebrow">VISTA DINÁMICA DEL MODELO</div><h2>Representación del eje</h2><p class="hint">La geometría, los apoyos, las cotas y las cargas se actualizan al modificar los datos.</p></div><span class="visual-live"><i></i> EN VIVO</span></div><div id="shaftDrawing" class="shaft-drawing" role="img" aria-label="Diagrama técnico del eje con apoyos, cotas y cargas"></div><div class="visual-legend"><span><i class="legend-support"></i> Apoyos</span><span><i class="legend-force"></i> Fuerza Fy</span><span><i class="legend-force-z"></i> Fuerza Fz</span><span><i class="legend-torque"></i> Torque</span></div></section><div id="shaftResults"></div>`;
 // Biblioteca central: conserva el catálogo anterior para no romper los ejemplos.
 addLibraryOptions(root.querySelector('#shMaterial'));
 const sharedChoice=sharedSelectionFor();
 if(sharedChoice){
   const select=root.querySelector('#shMaterial'),material=linkedMaterial(sharedChoice);
   if(material&&[...select.options].some(o=>o.value===sharedChoice)){
     select.value=sharedChoice;root.querySelector('#shE').value=inputNum(material.E/1000);root.querySelector('#shSy').value=inputNum(material.Fy);
     const note=root.querySelector('.material-note');if(note)note.textContent=linkedTrace(material);
   }
 }
 const transferHost=document.createElement('section');
 transferHost.className='panel engineering-transfer engineering-transfer-shaft';
 transferHost.id='shEngineeringTransfer';
 transferHost.innerHTML=`
  <div class="section-head"><h2>Transferencia entre calculadoras</h2><small>CONEXIÓN ENTRE MÓDULOS · OPCIONAL</small></div>
  <p class="hint engineering-transfer-intro">Este apartado <b>recibe cargas del M05 · Cadenas o M06 · Bandas</b>. Calcula primero la transmisión en ese módulo y pulsa <b>Enviar carga a Ejes</b>; después vuelve aquí para importarla. No necesitas utilizarlo si conoces las cargas y las capturas manualmente.</p>
  <div class="engineering-transfer-layout">
   <div class="engineering-transfer-main">
    <div class="engineering-transfer-route" aria-label="Origen y destino de los datos"><span>05 · Cadenas / 06 · Bandas</span><span aria-hidden="true">→</span><strong>01 · Ejes</strong></div>
    <div id="shIncomingTransfer" class="engineering-transfer-source" role="status" aria-live="polite"></div>
    <div class="engineering-transfer-fields">
     <label>Posición X de la transmisión <span>mm · DESDE EL EXTREMO IZQUIERDO</span><input id="shIncomingX" type="number" min="0" step="any" value="500"></label>
     <label>Plano de fuerza <span>DIRECCIÓN PROPUESTA · CONFIRMAR</span><select id="shIncomingAxis"><option value="y">Y · vertical</option><option value="z">Z · transversal</option></select></label>
    </div>
    <button type="button" class="subtle-btn engineering-transfer-action" id="shImportDrive">IMPORTAR CARGA DE TRANSMISIÓN</button>
   </div>
   <div class="engineering-transfer-aside">
    <b>¿Qué se incorpora al eje?</b>
    <p>La fuerza tangencial ideal (N), el torque (N·m) y la RPM motriz. Tú defines el punto X y el plano Y/Z antes de agregar la carga al modelo.</p>
    <b>¿Qué no se verifica aquí?</b>
    <p>La tensión total de los ramales, impactos, pretensión y torsión real completa. La dirección y la posición deben corresponder al montaje.</p>
    <p class="engineering-transfer-next"><b>También puedes enviar resultados:</b> al calcular el eje, utiliza <b>Enviar reacciones a Rodamientos</b> para pasar al M02.</p>
   </div>
  </div>`;
 root.querySelector('.shaft-action').after(transferHost);
 const refreshIncoming=()=>{
  const link=getEngineeringLink(),el=root.querySelector('#shIncomingTransfer'),button=root.querySelector('#shImportDrive');
  const available=link&&['chain-load','belt-load'].includes(link.kind);
  el.innerHTML=available?'<b>DATOS RECIBIDOS · '+link.source+'</b><span>Ft = '+inputNum(link.forceN,2)+' N · T = '+inputNum(link.torqueNm,3)+' N·m · '+inputNum(link.rpm,1)+' rpm</span><small>Origen: '+(link.kind==='chain-load'?'cálculo de cadena':'cálculo de banda')+' de esta sesión. Confirma el alcance antes de importar. '+link.note+'</small>':'<b>SIN DATOS RECIBIDOS</b><span>Abre Cadenas o Bandas, calcula y pulsa «Enviar carga a Ejes». Luego regresa a este módulo.</span>';
  button.disabled=!available;
 };
 refreshIncoming();
 root.querySelector('#shImportDrive').addEventListener('click',()=>{try{const draft=prepareShaftFromTransmission(getEngineeringLink(),{xMm:root.querySelector('#shIncomingX').value,axis:root.querySelector('#shIncomingAxis').value});const length=toMM(num(root.querySelector('#shL').value));if(draft.xMm>length)throw Error('La posición de la transmisión excede la longitud del eje.');syncRowsFromDOM();state.loads.push({x:draft.xMm,fy:draft.fyN,fz:draft.fzN,torque:draft.torqueNm,axial:draft.axialN});const incoming=getEngineeringLink();if(incoming?.rpm>0)root.querySelector('#shRPM').value=String(incoming.rpm);renderLoadRows();renderModel();invalidateResults();notify('Carga importada desde '+incoming.source+'. Revisa dirección, posición y fuerzas reales de la transmisión.');}catch(e){notify(e.message);}},{signal:controller.signal});
 installFieldHelp(root,{
  shMaterial:{title:'Material del eje',body:'Selecciona el material real o más cercano al componente. La selección propone propiedades elásticas y de resistencia; confirma condición, tratamiento y certificado.'},
  shL:{title:'Longitud del eje',body:'Distancia entre los extremos del modelo del eje. Las posiciones de apoyos y cargas se miden desde el extremo izquierdo.',example:'1000 mm.'},
  shD:{title:'Diámetro del eje',body:'Diámetro de la sección circular maciza y uniforme que representa este modelo. Si el eje tiene escalones, chaveteros o cambios de sección, este modelo no los representa.',example:'30 mm.'},
  shE:{title:'Módulo de elasticidad (E)',body:'Propiedad del material que relaciona esfuerzo y deformación elástica. Se usa para calcular la deflexión. Normalmente se obtiene de la ficha técnica del material.'},
  shSy:{title:'Límite de fluencia (Sy)',body:'Esfuerzo a partir del cual el material comienza a deformarse permanentemente. Se usa para la verificación estática; depende del material y su condición.'},
  shRPM:{title:'Velocidad de giro (rpm)',body:'Dato operativo, no derivado de reacciones estáticas. Si se indica, se transfiere a Rodamientos, donde debe confirmarse.'},
  shN:{title:'Factor de seguridad objetivo',body:'Margen mínimo que deseas exigir frente al inicio de fluencia bajo el modelo estático. No cubre por sí solo fatiga, impacto ni concentraciones de esfuerzo.'}
 });
 const syncRowsFromDOM=()=>{
  root.querySelectorAll('[data-support]').forEach(el=>{
   const i=Number(el.dataset.support);
   if(state.supports[i])state.supports[i].x=el.value===''?NaN:toMM(num(el.value));
  });
  root.querySelectorAll('[data-support-type]').forEach(el=>{
   const i=Number(el.dataset.supportType);
   if(state.supports[i])state.supports[i].type=el.value;
  });
  root.querySelectorAll('[data-load]').forEach(el=>{
   const i=Number(el.dataset.load),key=el.dataset.key;
   if(state.loads[i])state.loads[i][key]=el.value===''?(key==='x'?NaN:0):key==='x'?toMM(num(el.value)):num(el.value);
  });
 };
 const renderSupportRows=()=>{
  $('#supportRows',root).innerHTML=state.supports.map((support,i)=>`<div class="row-input"><label>Apoyo ${i+1} · X (${unitLabel()})<input type="number" min="0" step="any" data-support="${i}" value="${Number.isFinite(support.x)?inputNum(fromMM(support.x),6):''}" placeholder="Posición"></label><label>Tipo<select data-support-type="${i}"><option value="simple" ${support.type==='simple'?'selected':''}>Simple (giro libre)</option><option value="fixed" ${support.type==='fixed'?'selected':''}>Empotramiento (giro restringido)</option></select></label><button type="button" class="remove-btn" data-rsupport="${i}" aria-label="Eliminar apoyo">×</button></div>`).join('');
 };
 const renderLoadRows=()=>{
  $('#loadRows',root).innerHTML=state.loads.map((l,i)=>`<tr><td><input type="number" min="0" data-load="${i}" data-key="x" value="${Number.isFinite(l.x)?inputNum(fromMM(l.x),6):''}" placeholder="X"></td><td><input type="number" data-load="${i}" data-key="fy" value="${l.fy??''}" placeholder="0"></td><td><input type="number" data-load="${i}" data-key="fz" value="${l.fz??''}" placeholder="0"></td><td><input type="number" data-load="${i}" data-key="torque" value="${l.torque??''}" placeholder="0"></td><td><input type="number" data-load="${i}" data-key="axial" value="${l.axial??''}" placeholder="0"></td><td><button type="button" class="remove-btn" data-rload="${i}">×</button></td></tr>`).join('');
 };
 const renderRows=()=>{renderSupportRows();renderLoadRows();};
 renderRows();
 renderModel();
 let shaftMode='guided';
 function setShaftMode(next){
  shaftMode=next==='advanced'?'advanced':'guided';
  root.querySelectorAll('[data-shaft-mode]').forEach(b=>b.classList.toggle('active',b.dataset.shaftMode===shaftMode));
  root.querySelectorAll('.shaft-advanced-only').forEach(field=>field.hidden=shaftMode!=='advanced');
  const hint=$('#shModeDescription',root);
  if(hint)hint.textContent=shaftMode==='guided'
   ?'Modo Guiado: selecciona el material y captura medidas, apoyos y cargas; E y Sy usan valores propuestos de referencia.'
   :'Modo Avanzado: revisa y modifica E y Sy según ficha técnica, tratamiento y condición real del eje.';
 }
 setShaftMode('guided');
 root.addEventListener('click',e=>{
  if(e.target.dataset.shaftMode){setShaftMode(e.target.dataset.shaftMode);return;}

  if(e.target.dataset.unit){const old=state.unit;state.unit=e.target.dataset.unit;if(old!==state.unit){const factor=old==='mm'?1/25.4:25.4;$('#shL',root).value=inputNum(num($('#shL',root).value)*factor,6);$('#shD',root).value=inputNum(num($('#shD',root).value)*factor,6);root.querySelectorAll('[data-unit]').forEach(b=>b.classList.toggle('active',b.dataset.unit===state.unit));root.querySelectorAll('.unit-label').forEach(el=>el.textContent=unitLabel());renderRows();renderModel();invalidateResults();}}
  if(e.target.closest('#addSupport')){e.preventDefault();syncRowsFromDOM();state.supports.push({x:0,type:'simple'});renderSupportRows();invalidateResults()}
  if(e.target.closest('#addLoad')){e.preventDefault();syncRowsFromDOM();state.loads.push({x:0,fy:0,fz:0,torque:0,axial:0});renderLoadRows();invalidateResults()}
  if(e.target.dataset.rsupport!==undefined){syncRowsFromDOM();state.supports.splice(+e.target.dataset.rsupport,1);renderSupportRows();invalidateResults()}
  if(e.target.dataset.rload!==undefined){syncRowsFromDOM();state.loads.splice(+e.target.dataset.rload,1);renderLoadRows();invalidateResults()}
  if(e.target.id==='runShaft')calculate();
  if(e.target.closest('#addSupport,#addLoad')||e.target.dataset.rsupport!==undefined||e.target.dataset.rload!==undefined)renderModel();
 },{signal:controller.signal});
 root.addEventListener('change',e=>{
  if(e.target.id==='shMaterial'){
   if(e.target.value==='custom')setShaftMode('advanced');
   const linked=linkedMaterial(e.target.value),material=linked?{E:linked.E/1000,Sy:linked.Fy}:MATERIALS[e.target.value];
   if(material){$('#shE',root).value=inputNum(material.E);$('#shSy',root).value=inputNum(material.Sy);}else{$('#shE',root).value='';$('#shSy',root).value='';}
   if(linked){setSharedMaterial(linked);const note=root.querySelector('.material-note');if(note)note.textContent=linkedTrace(linked);}
   $('#shaftResults',root).innerHTML='';
  }
  if(e.target.dataset.support!==undefined)state.supports[+e.target.dataset.support].x=e.target.value===''?NaN:toMM(num(e.target.value));
  if(e.target.dataset.supportType!==undefined)state.supports[+e.target.dataset.supportType].type=e.target.value;
  if(e.target.dataset.load!==undefined)state.loads[+e.target.dataset.load][e.target.dataset.key]=e.target.value===''?(e.target.dataset.key==='x'?NaN:''):e.target.dataset.key==='x'?toMM(num(e.target.value)):num(e.target.value);
  renderModel();invalidateResults();
 },{signal:controller.signal});
 root.addEventListener('input',e=>{
  if(e.target.dataset.support!==undefined){const i=Number(e.target.dataset.support);if(state.supports[i])state.supports[i].x=e.target.value===''?NaN:toMM(num(e.target.value));renderModel();invalidateResults();}
  if(e.target.dataset.load!==undefined){const i=Number(e.target.dataset.load),key=e.target.dataset.key;if(state.loads[i])state.loads[i][key]=e.target.value===''?(key==='x'?NaN:0):key==='x'?toMM(num(e.target.value)):num(e.target.value);renderModel();invalidateResults();}
  if(['shL','shD','shE','shSy','shN','shRPM'].includes(e.target.id)){renderModel();invalidateResults();}
 },{signal:controller.signal});
 function renderModel(){
  const host=$('#shaftDrawing',root); if(!host)return;
  const L=Math.max(1,toMM(num($('#shL',root).value,1000))),d=Math.max(1,toMM(num($('#shD',root).value,30)));
  const left=92,right=908,span=right-left,px=x=>left+Math.max(0,Math.min(L,x))/L*span,cy=145;
  const dim=(x1,x2,y,label)=>'<line class="dim-line" x1="'+x1+'" y1="'+y+'" x2="'+x2+'" y2="'+y+'"/><path class="dim-tick" d="M '+x1+' '+(y-5)+' l 0 10 M '+x2+' '+(y-5)+' l 0 10"/><text class="dim-text" x="'+((x1+x2)/2)+'" y="'+(y-8)+'" text-anchor="middle">'+label+'</text>';
  let svg='<svg viewBox="0 0 1000 330" xmlns="http://www.w3.org/2000/svg" aria-label="Eje con cotas, apoyos y fuerzas"><defs><marker id="shaftArrowY" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#ff985d"/></marker><marker id="shaftArrowZ" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#59c6d8"/></marker></defs>';
  svg+='<text class="axis-label" x="92" y="35">VISTA LATERAL · EJE X</text>';
  // Global coordinate triad: X along the shaft, Y vertical, Z out of the view plane.
  svg+='<g class="coordinate-triad" transform="translate(946 48) scale(.72)"><text class="triad-title" x="0" y="-27" text-anchor="middle">EJES GLOBALES</text><circle class="triad-origin" cx="0" cy="0" r="3"/><line class="triad-x" x1="0" y1="0" x2="43" y2="0"/><path class="triad-x" d="M 43 0 l -7 -4 v 8 z"/><text class="triad-label triad-x-label" x="49" y="4">X</text><line class="triad-y" x1="0" y1="0" x2="0" y2="-31"/><path class="triad-y" d="M 0 -31 l -4 7 h 8 z"/><text class="triad-label triad-y-label" x="-5" y="-37" text-anchor="end">Y</text><circle class="triad-z" cx="0" cy="24" r="8"/><circle class="triad-z-dot" cx="0" cy="24" r="2.5"/><text class="triad-label triad-z-label" x="13" y="28">Z</text></g>';
  svg+='<line class="shaft-center" x1="'+left+'" y1="'+cy+'" x2="'+right+'" y2="'+cy+'"/><rect class="shaft-body" x="'+left+'" y="'+(cy-d/2)+'" width="'+span+'" height="'+Math.max(9,d/2)+'" rx="5"/><line class="shaft-highlight" x1="'+left+'" y1="'+(cy-d/2+3)+'" x2="'+right+'" y2="'+(cy-d/2+3)+'"/>';
  state.supports.forEach((support,i)=>{const x=support.x,p=px(x);if(support.type==='fixed'){svg+='<g><rect x="'+(p-5)+'" y="'+(cy-32)+'" width="10" height="'+(Math.max(9,d/2)+54)+'" fill="#8b9aa8" opacity=".85"/><path d="M '+(p-17)+' '+(cy-32)+' l 12 -10 M '+(p-17)+' '+(cy-17)+' l 12 -10 M '+(p-17)+' '+(cy-2)+' l 12 -10 M '+(p-17)+' '+(cy+13)+' l 12 -10 M '+(p-17)+' '+(cy+28)+' l 12 -10" stroke="#8b9aa8" stroke-width="2"/><text class="diagram-label" x="'+(p+12)+'" y="'+(cy+Math.max(9,d/2)+55)+'">A'+(i+1)+' · Empot.</text></g>';}else{svg+='<g><rect class="bearing" x="'+(p-17)+'" y="'+(cy+Math.max(9,d/2)+2)+'" width="34" height="18" rx="3"/><path class="bearing-base" d="M '+(p-23)+' '+(cy+Math.max(9,d/2)+22)+' L '+(p+23)+' '+(cy+Math.max(9,d/2)+22)+' L '+p+' '+(cy+Math.max(9,d/2)+40)+' Z"/><text class="diagram-label" x="'+p+'" y="'+(cy+Math.max(9,d/2)+55)+'" text-anchor="middle">A'+(i+1)+' · Simple</text></g>';}});
  state.loads.forEach((l,i)=>{const p=px(l.x),base=cy-5;if(l.fy){const up=l.fy>0;svg+='<line class="force-y" x1="'+p+'" y1="'+(up?base-7:base+7)+'" x2="'+p+'" y2="'+(up?65:225)+'" marker-end="url(#shaftArrowY)"/><text class="force-label-y" x="'+(p+8)+'" y="'+(up?58:242)+'">Fy'+(i+1)+' '+fmt(l.fy,0)+' N</text>';}if(l.fz){svg+='<line class="force-z" x1="'+(p+5)+'" y1="'+(cy+4)+'" x2="'+(p+48)+'" y2="'+(cy+4)+'" marker-end="url(#shaftArrowZ)"/><text class="force-label-z" x="'+(p+48)+'" y="'+(cy-10)+'">Fz '+fmt(l.fz,0)+' N</text>';}if(l.torque){svg+='<path class="torque-arc" d="M '+(p-13)+' '+(cy-25)+' A 27 27 0 1 1 '+(p+16)+' '+(cy-26)+'"/><text class="torque-label" x="'+(p+27)+'" y="'+(cy-42)+'">T '+fmt(l.torque,1)+' N·m</text>';}if(l.axial){const dir=l.axial>0?1:-1, sx=dir>0?p-38:p+38, ex=dir>0?p-8:p+8;svg+='<line class="force-x" x1="'+sx+'" y1="'+(cy+27)+'" x2="'+ex+'" y2="'+(cy+27)+'" marker-end="url(#shaftArrowY)"/><text class="force-label-y" x="'+p+'" y="'+(cy+43)+'" text-anchor="middle">Fx '+fmt(l.axial,0)+' N</text>';}});
  svg+=dim(left,right,290,'L = '+fmt(fromMM(L),3)+' '+unitLabel());
  const points=[...new Set([0,L,...state.supports.map(s=>s.x),...state.loads.map(l=>l.x)].map(x=>Math.max(0,Math.min(L,x))))].sort((a,b)=>a-b);
  points.forEach(x=>{const p=px(x);svg+='<line class="extension-line" x1="'+p+'" y1="248" x2="'+p+'" y2="283"/>';});
  svg+='<text class="diagram-foot" x="500" y="319" text-anchor="middle">Esquema no a escala vertical · posiciones longitudinales proporcionales</text></svg>';
  host.innerHTML=svg;
 }
 function invalidateResults(){invalidateEngineeringLink('shaft-reactions');const out=$('#shaftResults',root);if(out)out.innerHTML='';}
 function calculate(){
  try{
   // Read the visible load/support inputs at calculation time so the model never depends on a delayed change event.
   const loadRows=new Map(), supportRows=new Map();
   root.querySelectorAll('[data-load]').forEach(el=>{const i=Number(el.dataset.load),k=el.dataset.key;if(!loadRows.has(i))loadRows.set(i,{});loadRows.get(i)[k]=el.value;});
   root.querySelectorAll('[data-support]').forEach(el=>supportRows.set(Number(el.dataset.support),el.value));
   if(loadRows.size)state.loads=[...loadRows.entries()].sort((a,b)=>a[0]-b[0]).map(([,v])=>({x:v.x===''?NaN:toMM(num(v.x)),fy:v.fy===''?0:num(v.fy),fz:v.fz===''?0:num(v.fz),torque:v.torque===''?0:num(v.torque),axial:v.axial===''?0:num(v.axial)}));
   if(supportRows.size)state.supports=[...supportRows.entries()].sort((a,b)=>a[0]-b[0]).map(([i,v])=>({x:v===''?0:toMM(num(v)),type:root.querySelector(`[data-support-type="${i}"]`)?.value||state.supports[i]?.type||'simple'}));
   const L=toMM(num($('#shL',root).value)),d=toMM(num($('#shD',root).value)),E=num($('#shE',root).value)*1000,Sy=num($('#shSy',root).value),N=num($('#shN',root).value);
   if(!$('#shMaterial',root).value)throw Error('Selecciona un material o elige Personalizado.');
   if(!(L>0&&d>0&&E>0&&Sy>0&&N>0))throw Error('Completa longitud, diámetro, E, Sy y factor de seguridad con valores mayores que cero.');
   if(!state.supports.length||!state.supports.every(s=>Number.isFinite(s.x)))throw Error('Agrega al menos un apoyo e indica su posición.');
   if(!state.supports.some(s=>s.type==='fixed')&&state.supports.length<2)throw Error('Un modelo con un solo apoyo necesita ser tipo Empotramiento. Para apoyos simples agrega al menos dos.');
   if(!state.loads.length||!state.loads.every(l=>Number.isFinite(l.x)&&['fy','fz','torque','axial'].every(k=>l[k]!==''&&Number.isFinite(Number(l[k])))))throw Error('Agrega al menos una carga e indica su posición y componentes. Usa cero en las componentes que no apliquen.');
   const validX=x=>x>=0&&x<=L;
   if(!state.supports.every(s=>validX(s.x))||!state.loads.every(l=>validX(l.x)))throw Error('Todas las posiciones X deben estar entre 0 y la longitud del eje.');
   if(new Set(state.supports.map(s=>s.x)).size!==state.supports.length)throw Error('Hay apoyos en posiciones duplicadas.');
   const sup=state.supports.map(s=>({x:s.x,type:s.type})), loads=state.loads.map(l=>({x:l.x,fy:l.fy,fz:l.fz}));
   const y=beam(L,E,d,sup,loads.map((l,i)=>({...l,fy:state.loads[i].fy})).map(l=>({...l,fy:l.fy})), 'fy');
   const z=beam(L,E,d,sup,loads.map(l=>({...l,fz:l.fz})), 'fz');
   const peakCumulative=key=>{const grouped=new Map();state.loads.forEach(l=>grouped.set(l.x,(grouped.get(l.x)||0)+l[key]));let total=0,peak=0;[...grouped.entries()].sort((a,b)=>a[0]-b[0]).forEach(([,v])=>{total+=v;peak=Math.max(peak,Math.abs(total));});return peak;};const M=Math.max(0,...y.xs.map((x,i)=>Math.hypot(y.moments[i]||0,z.moments[i]||0))), T=peakCumulative('torque')*1000, Ax=peakCumulative('axial');
   const mm=d, moment=M, torque=T, area=Math.PI*mm*mm/4, I=Math.PI*mm**4/64, J=Math.PI*mm**4/32;
   const sigmaB=32*moment/(Math.PI*mm**3),tau=16*torque/(Math.PI*mm**3),sigmaA=Ax/area,vm=Math.sqrt((sigmaB+sigmaA)**2+3*tau*tau),fos=Sy/vm;
   const allowable=Sy/N, status=vm<=allowable?'CUMPLE · ESTÁTICA NOMINAL PARCIAL':'NO CUMPLE · ESTÁTICA NOMINAL PARCIAL';
   const def=Math.max(0,...y.deflectionXs.map((x,i)=>Math.hypot(y.deflectionSamples[i]||0,z.deflectionSamples[i]||0)));
   const reactionRows=[...y.reactions.map((r,i)=>({name:'Apoyo '+(i+1),type:r.type,x:r.x,fy:r.r,fz:z.reactions[i]?.r||0,my:r.m,mz:z.reactions[i]?.m||0}))];
   $('#shaftResults',root).innerHTML=`<section class="panel result-panel"><div class="result-title"><div><div class="eyebrow">04 · RESULTADOS DEL ANÁLISIS</div><h2>Resumen de verificación</h2><p class="hint">Material: ${$('#shMaterial',root).selectedOptions[0]?.textContent||'Personalizado'} · E = ${fmt(num($('#shE',root).value),1)} GPa · Sy = ${fmt(num($('#shSy',root).value),1)} MPa</p></div><span class="result-status ${status.startsWith('CUMPLE')?'ok':'bad'}">${status}</span></div>
   <div class="result-metrics"><div><small>Esfuerzo equivalente von Mises</small><b>${fmt(vm)} MPa</b></div><div><small>Factor de seguridad estático</small><b>${fmt(fos)}</b></div><div><small>Deflexión radial máxima</small><b>${fmt(state.unit==='in'?def/25.4:def,4)} ${unitLabel()}</b></div><div><small>Momento flector resultante máx.</small><b>${fmt(M/1000)} N·m</b></div></div>
   <h3>Desglose de esfuerzos nominales</h3><div class="result-lines"><span>Flexión: <b>${fmt(sigmaB)} MPa</b></span><span>Torsión: <b>${fmt(tau)} MPa</b></span><span>Axial: <b>${fmt(sigmaA)} MPa</b></span><span>Esfuerzo admisible Sy / n: <b>${fmt(allowable)} MPa</b></span></div>
   <h3>Reacciones en apoyos</h3><div class="table-wrap"><table class="shaft-table"><thead><tr><th>Apoyo</th><th>X (${unitLabel()})</th><th>Ry (N)</th><th>Rz (N)</th><th>Momento Y (N·m)</th><th>Momento Z (N·m)</th></tr></thead><tbody>${reactionRows.map(r=>`<tr><td>${r.name} · ${r.type==='fixed'?'Empotrado':'Simple'}</td><td>${fmt(fromMM(r.x),3)}</td><td>${fmt(r.fy)}</td><td>${fmt(r.fz)}</td><td>${fmt(r.my/1000)}</td><td>${fmt(r.mz/1000)}</td></tr>`).join('')}</tbody></table></div>
   <p class="hint">Conclusión limitada al esfuerzo estático nominal y a la deflexión elástica del modelo. No incluye concentraciones de esfuerzo, chaveteros, hombros, fatiga, velocidad crítica, deformación por cortante ni verificación de rodamientos.</p></section>`;

   const transferButton=document.createElement('button');transferButton.type='button';transferButton.className='subtle-btn';transferButton.textContent='ENVIAR REACCIONES A RODAMIENTOS · M02';transferButton.id='shaftSendBearings';transferButton.addEventListener('click',()=>{try{publishEngineeringLink({kind:'shaft-reactions',diameterMm:d,rpm:$('#shRPM',root).value===''?null:Number($('#shRPM',root).value),reactions:reactionRows.map(r=>({xMm:r.x,fyN:r.fy,fzN:r.fz,type:r.type}))});transferButton.textContent='REACCIONES ENVIADAS · ABRE RODAMIENTOS (M02)';notify('Reacciones publicadas. Abre Rodamientos para elegir un apoyo y confirmar RPM/Fa.');}catch(e){notify(e.message);}},{signal:controller.signal});const exportHelp=document.createElement('p');exportHelp.className='hint engineering-transfer-export-note';exportHelp.textContent='Conexión entre calculadoras: este botón envía las reacciones radiales de los apoyos, el diámetro del eje y la RPM (si la proporcionaste) al M02 · Rodamientos. Allí seleccionas el apoyo y confirmas Fa, RPM y montaje antes de verificar.';$('#shaftResults',root).querySelector('.result-panel').append(exportHelp,transferButton);
   const plot=(title,subtitle,series,unit)=>{const W=760,H=210,Lm=56,Rm=18,Tm=18,Bm=34,pw=W-Lm-Rm,ph=H-Tm-Bm;const all=series.flatMap(a=>a.values.map(p=>p.y));let max=Math.max(1,...all.map(Math.abs));const y0=Tm+ph/2,scale=ph*.43/max;const x=p=>Lm+(p.x/L)*pw,yy=v=>y0-v*scale;const paths=series.map(a=>{const d=a.values.map((p,i)=>(i?'L':'M')+' '+x(p).toFixed(2)+' '+yy(p.y).toFixed(2)).join(' ');return '<path d="'+d+'" class="plot-line '+a.cls+'"/>';}).join('');const peak=series.flatMap(a=>a.values).reduce((p,c)=>Math.abs(c.y)>Math.abs(p.y)?c:p,{x:0,y:0});return '<article class="shaft-plot"><div class="plot-head"><div><b>'+title+'</b><small>'+subtitle+'</small></div><span>Máx. '+fmt(Math.abs(peak.y),2)+' '+unit+'</span></div><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+title+'"><line class="plot-axis" x1="'+Lm+'" y1="'+y0+'" x2="'+(W-Rm)+'" y2="'+y0+'"/><line class="plot-grid" x1="'+Lm+'" y1="'+Tm+'" x2="'+Lm+'" y2="'+(H-Bm)+'"/><line class="plot-grid" x1="'+Lm+'" y1="'+Tm+'" x2="'+(W-Rm)+'" y2="'+Tm+'"/><line class="plot-grid" x1="'+Lm+'" y1="'+(H-Bm)+'" x2="'+(W-Rm)+'" y2="'+(H-Bm)+'"/><text class="plot-label" x="8" y="'+(y0+4)+'">0</text><text class="plot-label" x="'+Lm+'" y="'+(H-10)+'">0</text><text class="plot-label" x="'+(W-Rm)+'" y="'+(H-10)+'" text-anchor="end">'+fmt(fromMM(L),1)+' '+unitLabel()+'</text>'+paths+'<text class="plot-label" x="'+(W-Rm)+'" y="12" text-anchor="end">'+unit+'</text></svg></article>';};
   const samples=240, baseXs=Array.from({length:samples+1},(_,i)=>L*i/samples), eventXs=[...y.reactions.map(r=>r.x),...z.reactions.map(r=>r.x),...state.loads.map(l=>l.x)], xs=[...new Set([...baseXs,...eventXs,...eventXs.filter(x=>x>1e-5).map(x=>x-1e-5)])].sort((a,b)=>a-b);
   const shear=(axis,x)=>{let v=0;const reactions=axis==='fy'?y.reactions:z.reactions;reactions.forEach(r=>{if(r.x<=x+1e-8)v+=r.r});state.loads.forEach(l=>{if(l.x<=x+1e-8)v+=l[axis]});return v;};
   const bending=(axis,x)=>{let m=0;const rs=axis==='fy'?y.reactions:z.reactions;rs.forEach(r=>{if(r.x<=x+1e-8)m+=r.r*(x-r.x)-r.m});state.loads.forEach(l=>{if(l.x<=x+1e-8)m+=l[axis]*(x-l.x)});return m/1000;};
   const torqueAt=x=>{let t=0;state.loads.forEach(l=>{if(l.x<=x+1e-8)t+=l.torque});return t;};
   const radialDef=xs.map(x=>{let i=0;while(i<y.deflectionXs.length-1&&y.deflectionXs[i+1]<x)i++;const j=Math.min(i+1,y.deflectionXs.length-1),den=y.deflectionXs[j]-y.deflectionXs[i],q=den?Math.max(0,Math.min(1,(x-y.deflectionXs[i])/den)):0;const dy=y.deflectionSamples[i]*(1-q)+y.deflectionSamples[j]*q,dz=z.deflectionSamples[i]*(1-q)+z.deflectionSamples[j]*q;return {x,y:Math.hypot(dy,dz)*(state.unit==='in'?1/25.4:1)};});
   const plots=[
    plot('Fuerza cortante · plano Y','Reacciones y cargas verticales', [{cls:'plot-orange',values:xs.map(x=>({x,y:shear('fy',x)}))}],'N'),
    plot('Fuerza cortante · plano Z','Reacciones y cargas transversales', [{cls:'plot-cyan',values:xs.map(x=>({x,y:shear('fz',x)}))}],'N'),
    plot('Momento flector resultante','Combinación vectorial de My y Mz', [{cls:'plot-orange',values:xs.map(x=>({x,y:Math.hypot(bending('fy',x),bending('fz',x))}))}],'N·m'),
    plot('Torque interno','Acumulación algebraica de pares aplicados', [{cls:'plot-gold',values:xs.map(x=>({x,y:torqueAt(x)}))}],'N·m'),
    plot('Deflexión radial','Interpolación de la curva elástica en ambos planos', [{cls:'plot-green',values:radialDef} ],unitLabel())
   ].join('');
   $('#shaftResults',root).insertAdjacentHTML('beforeend','<section class="panel shaft-diagrams"><div class="eyebrow">05 · DIAGRAMAS DE SOLICITACIÓN</div><h2>Comportamiento a lo largo del eje</h2><p class="hint">Diagramas calculados a partir de las reacciones y cargas puntuales del modelo. La escala vertical se ajusta automáticamente; las posiciones longitudinales conservan la escala del eje.</p><div class="shaft-plot-grid">'+plots+'</div></section>');
   $('#shaftResults',root).scrollIntoView({behavior:'smooth',block:'start'});
  }catch(err){notify(err.message)}
 }
}
