import {analyzeSliderCrank} from "./mechanisms.mjs";
import {installFieldHelp} from "./field-help.js";
const fmt=(v,d=2)=>Number(v).toLocaleString("es-MX",{minimumFractionDigits:d,maximumFractionDigits:d});
const field=(v)=>Number.isFinite(v)?String(Number(v.toFixed(4))):"";
const esc=(v)=>String(v).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
export function mountMechanisms(root,notify=()=>{}){
 root._mechanismsController?.abort();
 const controller=new AbortController(),signal=controller.signal;root._mechanismsController=controller;
 let mode="guided",unit="mm",exact={r:50,l:200},last=null;
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / MOVIMIENTO</div><h1 class="view-title">Mecanismos y cinemática</h1><p class="view-copy">Posición, velocidad y aceleración de un mecanismo biela-manivela en línea, de una vuelta completa.</p></div><span class="banner-tag">MÓDULO 10</span></div>
 <div class="mechanical-banner"><div><b>Alcance actual · Biela-manivela</b><p>Calcula la cinemática de una corredera impulsada por una manivela y una biela rígidas. No calcula fuerzas, torque, potencia, esfuerzos ni dimensionamiento resistente de sus componentes.</p></div><span class="banner-tag">ANÁLISIS CINEMÁTICO</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" class="unit-option active" id="mcGuided">Guiado</button><button type="button" class="unit-option" id="mcAdvanced">Avanzado</button></div><span>Unidades</span><div class="unit-switch"><button type="button" class="unit-option active" id="mcMM">mm</button><button type="button" class="unit-option" id="mcIN">in</button></div><small>RPM · ° · longitudes y cinemática lineal en la unidad seleccionada</small></div>
 <div class="beam-layout">
  <section class="panel shaft-inputs"><div class="section-head"><h2>01 · Geometría del mecanismo</h2><small>ENTRADAS</small></div><p class="hint">La manivela gira alrededor del origen O. La biela conecta el pasador A con la corredera B, que se desplaza sobre el eje horizontal X.</p>
  <div class="field-grid bearing-fields">
   <label>Radio de manivela r <span class="mc-length-unit">mm</span><input id="mcRadius" type="number" min=".001" step="any" value="50"></label>
   <label>Longitud de biela l <span class="mc-length-unit">mm</span><input id="mcRod" type="number" min=".001" step="any" value="200"></label>
   <label>Ángulo de manivela θ <span>GRADOS · DESDE +X</span><input id="mcAngle" type="number" step="any" value="60"></label>
   <label>Velocidad de giro n <span>RPM · SIGNO PERMITIDO</span><input id="mcRPM" type="number" step="any" value="120"></label>
  </div><p class="hint">Ejemplo inicial: r = 50 mm, l = 200 mm, θ = 60° y n = 120 rpm. El ángulo positivo gira en sentido antihorario. Una velocidad negativa representa giro horario.</p>
  <div class="beam-advanced" id="mcAdvancedFields" hidden><div class="section-head"><h2>02 · Movimiento de entrada</h2><small>AVANZADO</small></div>
   <div class="field-grid bearing-fields"><label>Aceleración angular α <span>rad/s² · EDITABLE</span><input id="mcAlpha" type="number" step="any" value="0"></label></div>
   <p class="hint">Con α = 0, el giro es uniforme. Si α es distinto de cero, la aceleración de la corredera corresponde al estado instantáneo θ, RPM y α; el barrido de 360° mantiene RPM y α fijos como parámetros y no simula el tiempo.</p>
  </div>
  </section>
  <section class="panel"><div class="section-head"><h2>03 · Condiciones y convenciones</h2><small>MODELO CINEMÁTICO</small></div>
   <p class="hint">La biela debe ser más larga que el radio (l &gt; r) para evitar singularidades en una vuelta completa. La carrera es 2r. La posición del pistón se mide desde O sobre +X; el desplazamiento de carrera se mide desde punto muerto superior (θ = 0°).</p>
   <p class="hint">Velocidad positiva de corredera: hacia +X. Velocidad negativa: hacia −X. Las aceleraciones conservan ese mismo sentido de signos.</p>
  </section>
  <section class="panel beam-action"><div><b>Modelo de cálculo</b><p>Cierre geométrico exacto del biela-manivela; derivadas analíticas de posición respecto al ángulo y al tiempo.</p></div><button type="button" class="primary-btn" id="mcCalculate">CALCULAR Y VERIFICAR ↗</button><div class="chain-error" id="mcError" role="alert" hidden></div></section>
  <section class="panel chain-visual-panel beam-visual"><div class="section-head"><h2>04 · Esquema del mecanismo</h2><small>GEOMETRÍA Y COTAS</small></div><div class="beam-diagram" id="mcDiagram" role="img" aria-label="Dibujo de biela-manivela y corredera"></div><p class="hint">Esquema proporcional con eje X horizontal, radio r, longitud l y ángulo θ. Los puntos O, A y B identifican el pivote de manivela, pasador y corredera.</p></section>
 </div>
 <section class="panel beam-results result-panel" id="mcResults"><div class="section-head"><h2>05 · Resultados cinemáticos</h2><small>POSICIÓN · VELOCIDAD · ACELERACIÓN</small></div><div id="mcResult"><div class="chain-result-empty">Introduce los datos y pulsa <b>Calcular y verificar</b>.</div></div></section>
 <section class="panel chain-method-panel beam-method"><div class="section-head"><h2>06 · Ecuaciones y alcance</h2><small>TRAZABILIDAD</small></div>
 <p><b>Posición de corredera:</b> x = r cos θ + √(l² − r² sen² θ). <b>Carrera:</b> C = 2r. <b>Desplazamiento desde PMS:</b> s = (l+r) − x.</p>
 <p><b>Velocidad:</b> v = (dx/dθ) · ω; <b>aceleración:</b> a = (d²x/dθ²) · ω² + (dx/dθ) · α, con ω = 2πn/60. Las derivadas del cierre geométrico se calculan analíticamente.</p>
 <p><b>Ángulo de biela:</b> β = arcsen[(r/l) sen θ]. Los signos se refieren al sistema X positivo hacia la derecha.</p>
 <p><b>Referencias de método:</b> Norton, <i>Design of Machinery</i>, cinemática de mecanismos biela-manivela; Myszka, <i>Machines and Mechanisms: Applied Kinematic Analysis</i>, cierre de posiciones y análisis de velocidades y aceleraciones.</p>
 <p class="hint">Hipótesis: movimiento plano, manivela y biela rígidas, guía perfectamente alineada, pasadores sin juego y sin deformación. La cinemática no garantiza factibilidad de fuerzas, rodamientos, fatiga, lubricación, seguridad ni integridad estructural. Una geometría válida se reporta como CINEMÁTICA CALCULADA, nunca como aprobación resistente.</p></section>`;
 const $=selector=>root.querySelector(selector),fromMM=v=>unit==="mm"?v:v/25.4,toMM=v=>unit==="mm"?Number(v):25.4*Number(v);
 const currentLength=(id,key)=>{const el=$(id),old=exact[key];if(el.value===""){exact[key]=NaN;return;}if(el.value!==field(fromMM(old)))exact[key]=toMM(el.value);};
 const displayChange=()=>{for(const [id,key] of [["#mcRadius","r"],["#mcRod","l"]])$(id).value=field(fromMM(exact[key]));root.querySelectorAll(".mc-length-unit").forEach(el=>el.textContent=unit);$("#mcMM").classList.toggle("active",unit==="mm");$("#mcIN").classList.toggle("active",unit==="in");};
 function input(){return {crankRadiusMm:exact.r,rodLengthMm:exact.l,crankAngleDeg:$("#mcAngle").value,speedRPM:$("#mcRPM").value,angularAccelerationRadS2:$("#mcAlpha").value};}
 function draw(){
  let result;
  try{result=analyzeSliderCrank(input());}catch{}
  if(!result){$("#mcDiagram").innerHTML='<div class="chain-result-empty">Corrige las dimensiones y condiciones para mostrar el mecanismo.</div>';return;}
  const k=result.kinematics,r=exact.r,l=exact.l;
  const x0=130,span=680,xmax=l+r;
  const scale=Math.min(span/Math.max(xmax*1.15,1),1.8);
  const ox=x0,oy=146,ax=ox+k.crankPinXmm*scale,ay=oy-k.crankPinYmm*scale,bx=ox+k.sliderXmm*scale;
  const safe=v=>Number(v).toFixed(2);
  const minX=Math.min(ax,bx,ox),maxX=Math.max(ax,bx,ox);
  $("#mcDiagram").innerHTML='<svg viewBox="0 0 980 290" role="img" aria-label="Mecanismo biela-manivela"><defs><marker id="mcTip" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#ff985d"/></marker></defs><line x1="72" y1="'+oy+'" x2="914" y2="'+oy+'" stroke="#637d8c" stroke-dasharray="7 6" stroke-width="1.5"/><path d="M904 '+(oy-5)+' L914 '+oy+' L904 '+(oy+5)+'" stroke="#91b0c1" fill="none"/><text x="925" y="'+(oy-7)+'" class="beam-svg-small">+X</text><line x1="'+safe(ox)+'" y1="'+safe(oy)+'" x2="'+safe(ax)+'" y2="'+safe(ay)+'" stroke="#f08a3d" stroke-width="9" stroke-linecap="round"/><line x1="'+safe(ax)+'" y1="'+safe(ay)+'" x2="'+safe(bx)+'" y2="'+safe(oy)+'" stroke="#a2bcc9" stroke-width="10" stroke-linecap="round"/><rect x="'+safe(bx-22)+'" y="'+(oy-19)+'" width="44" height="38" rx="4" fill="#516f81" stroke="#b7c8d2" stroke-width="2"/><circle cx="'+safe(ox)+'" cy="'+safe(oy)+'" r="9" fill="#30495a" stroke="#ecf2f6" stroke-width="2"/><circle cx="'+safe(ax)+'" cy="'+safe(ay)+'" r="7" fill="#e6eff5" stroke="#f08a3d" stroke-width="3"/><circle cx="'+safe(bx)+'" cy="'+safe(oy)+'" r="5" fill="#f08a3d"/><text x="'+safe(ox-18)+'" y="'+(oy+25)+'" class="beam-svg-label">O</text><text x="'+safe(ax+11)+'" y="'+safe(ay-10)+'" class="beam-svg-label">A</text><text x="'+safe(bx+11)+'" y="'+(oy+28)+'" class="beam-svg-label">B</text><text x="'+safe((ox+ax)/2+8)+'" y="'+safe((oy+ay)/2-15)+'" class="beam-svg-small">r = '+esc(field(fromMM(r)))+' '+unit+'</text><text x="'+safe((ax+bx)/2)+'" y="'+safe((ay+oy)/2-18)+'" class="beam-svg-small">l = '+esc(field(fromMM(l)))+' '+unit+'</text><text x="95" y="38" class="beam-svg-label">θ = '+fmt(result.input.crankAngleDeg,2)+'°</text><line x1="'+safe(ox)+'" y1="222" x2="'+safe(bx)+'" y2="222" stroke="#789aaa" stroke-width="1"/><path d="M'+safe(ox)+' 214 v16 M'+safe(bx)+' 214 v16" stroke="#789aaa" stroke-width="1"/><text x="'+safe((ox+bx)/2)+'" y="214" text-anchor="middle" class="beam-svg-small">x = '+fmt(fromMM(k.sliderXmm),2)+' '+unit+'</text><text x="100" y="265" class="beam-svg-small">Origen O · Eje de movimiento de la corredera · Posición proporcional</text></svg>';
 }
 function plot(series,key,title,suffix,scale){
  const w=900,h=194,pad=40,values=series.map(p=>p[key]/scale);
  const max=Math.max(0.01,...values.map(v=>Math.abs(v)));
  const path=values.map((v,i)=>((i?"L":"M")+(pad+i/(values.length-1)*(w-2*pad)).toFixed(2)+" "+(h/2-(v/max)*h*.38).toFixed(2))).join(" ");
  return '<div class="beam-plot"><b>'+title+'</b><svg viewBox="0 0 900 194" role="img" aria-label="'+title+'"><line x1="40" y1="97" x2="860" y2="97" class="beam-plot-axis"/><path d="'+path+'" class="beam-plot-line"/><text x="40" y="17" class="beam-plot-label">Escala ±'+fmt(max,2)+' '+suffix+'</text><text x="40" y="184" class="beam-plot-label">0°</text><text x="860" y="184" text-anchor="end" class="beam-plot-label">360°</text></svg></div>';
 }
 const detail=(title,rows)=>'<h3>'+title+'</h3><div class="beam-detail-grid">'+rows.map(([label,value])=>'<div><span>'+label+'</span><b>'+value+'</b></div>').join("")+'</div>';
 function render(r){
  const k=r.kinematics,g=r.geometry,e=r.extremes,factor=unit==="mm"?1:25.4;const lu=unit;
  $("#mcResult").innerHTML='<div class="result-title"><span class="eyebrow">ANÁLISIS GEOMÉTRICO · NO VERIFICACIÓN RESISTENTE</span><h2 class="pass">'+r.status+'</h2></div><div class="result-metrics"><div><span>Desplazamiento desde PMS</span><b>'+fmt(k.displacementFromTdcMm/factor,3)+' '+lu+'</b></div><div><span>Velocidad de corredera</span><b>'+fmt(k.sliderVelocityMmPerS/factor,3)+' '+lu+'/s</b></div><div><span>Aceleración de corredera</span><b>'+fmt(k.sliderAccelerationMmPerS2/factor,3)+' '+lu+'/s²</b></div><div><span>Carrera total</span><b>'+fmt(g.strokeMm/factor,3)+' '+lu+'</b></div></div>'+detail("Geometría y posición instantánea",[["Radio r",fmt(r.input.crankRadiusMm/factor,3)+" "+lu],["Biela l",fmt(r.input.rodLengthMm/factor,3)+" "+lu],["Relación l/r",fmt(g.rodCrankRatio,3)],["Ángulo de manivela",fmt(r.input.crankAngleDeg,2)+"°"],["Posición absoluta x",fmt(k.sliderXmm/factor,3)+" "+lu],["Ángulo de biela β",fmt(k.connectingRodAngleDeg,3)+"°"]])+detail("Movimiento instantáneo",[["Velocidad angular ω",fmt(g.angularSpeedRadPerS,4)+" rad/s"],["Aceleración angular α",fmt(r.input.angularAccelerationRadS2,4)+" rad/s²"],["Velocidad angular biela",fmt(k.rodAngularVelocityRadPerS,4)+" rad/s"],["Aceleración angular biela",fmt(k.rodAngularAccelerationRadPerS2,4)+" rad/s²"],["Periodo (α=0)",g.cyclePeriodS===null?"No definido (0 RPM)":fmt(g.cyclePeriodS,4)+" s"]])+detail("Extremos muestreados en 360°",[["|Velocidad| máxima",fmt(e.maxSampledAbsVelocityMmPerS/factor,3)+" "+lu+"/s"],["Ángulo de |velocidad| máxima",fmt(e.angleAtMaxVelocityDeg,1)+"°"],["|Aceleración| máxima",fmt(e.maxSampledAbsAccelerationMmPerS2/factor,3)+" "+lu+"/s²"],["Ángulo de |aceleración| máxima",fmt(e.angleAtMaxAccelerationDeg,1)+"°"]])+plot(r.diagram,"displacementFromTdcMm","Desplazamiento desde PMS",lu,factor)+plot(r.diagram,"sliderVelocityMmPerS","Velocidad lineal",lu+"/s",factor)+plot(r.diagram,"sliderAccelerationMmPerS2","Aceleración lineal",lu+"/s²",factor)+'<h3>Limitaciones del análisis</h3><div class="chain-warnings">'+r.warnings.map(t=>'<p>• '+esc(t)+'</p>').join("")+'</div>';
 }
 function invalidate(){last=null;$("#mcResult").innerHTML='<div class="chain-result-empty">Los datos cambiaron. Pulsa <b>Calcular y verificar</b> para actualizar los resultados.</div>';$("#mcError").hidden=true;}
 function calculate(){try{const result=analyzeSliderCrank(input());last=result;render(result);$("#mcError").hidden=true;notify("Cinemática actualizada.");}catch(e){last=null;$("#mcError").textContent=e.message;$("#mcError").hidden=false;$("#mcResult").innerHTML='<div class="chain-result-empty">Modelo no evaluable. Corrige los datos indicados.</div>';}}
 function changeUnit(next){if(unit===next)return;unit=next;displayChange();draw();if(last)render(last);}
 function setMode(next){mode=next;$("#mcGuided").classList.toggle("active",mode==="guided");$("#mcAdvanced").classList.toggle("active",mode==="advanced");$("#mcAdvancedFields").hidden=mode!=="advanced";}
 installFieldHelp(root,{
 mcRadius:{title:"Radio de manivela r",body:"Distancia entre el pivote O y el pasador A. Es la mitad de la carrera completa de la corredera."},
 mcRod:{title:"Longitud de biela l",body:"Distancia entre el pasador A y la unión B con la corredera. Debe ser estrictamente mayor que r para una vuelta completa."},
 mcAngle:{title:"Ángulo θ",body:"Posición angular respecto al eje horizontal +X. 0°: pistón en el punto muerto superior; 180°: punto muerto inferior. Valores fuera de una vuelta se normalizan."},
 mcRPM:{title:"Velocidad de entrada",body:"Revoluciones por minuto de la manivela. Positivas para giro antihorario, negativas para horario."},
 mcAlpha:{title:"Aceleración angular",body:"Cambio instantáneo de velocidad angular en rad/s²; se agrega al término de aceleración tangencial (dx/dθ)α. No es una simulación temporal."}
 });
 $("#mcRadius").addEventListener("input",()=>{currentLength("#mcRadius","r");invalidate();draw();});
 $("#mcRod").addEventListener("input",()=>{currentLength("#mcRod","l");invalidate();draw();});
 for(const id of ["mcAngle","mcRPM","mcAlpha"])$("#"+id).addEventListener("input",()=>{invalidate();draw();});
 $("#mcGuided").addEventListener("click",()=>setMode("guided"));$("#mcAdvanced").addEventListener("click",()=>setMode("advanced"));
 $("#mcMM").addEventListener("click",()=>changeUnit("mm"));$("#mcIN").addEventListener("click",()=>changeUnit("in"));
 $("#mcCalculate").addEventListener("click",calculate);
 draw();
}
