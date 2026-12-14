import {analyzeFourBar} from "./fourbar.mjs";
import {formatMechanismNumber as fmt} from "./mechanisms.mjs";
import {installFieldHelp} from "./field-help.js";
const inputNum=(v)=>Number.isFinite(v)?String(Number(v.toFixed(4))):"";
const esc=(s)=>String(s).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
export function mountFourBar(root,notify=()=>{}){
 root._fourBarController?.abort();const controller=new AbortController();root._fourBarController=controller;
 let mode="guided",unit="mm",last=null,exact={ground:180,input:50,coupler:160,output:120,pointAlong:80,pointOffset:0};
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / CINEMÁTICA</div><h1 class="view-title">Mecanismo de cuatro barras</h1><p class="view-copy">Análisis plano de cuatro eslabones articulados O₂–A–B–O₄. Posiciones, velocidades y aceleraciones instantáneas.</p></div><span class="banner-tag">MÓDULO 10</span></div>
 <div class="mechanical-banner"><div><b>Alcance del cálculo</b><p>Modelo exacto de cierre geométrico para las ramas abierta y cruzada, con identificación de posiciones singulares y verificación de un giro completo de la entrada. No evalúa fuerzas ni resistencia.</p></div><span class="banner-tag">CINEMÁTICA · ALCANCE PARCIAL</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button class="unit-option active" type="button" id="fbGuided">Guiado</button><button class="unit-option" type="button" id="fbAdvanced">Avanzado</button></div><span>Unidades</span><div class="unit-switch"><button class="unit-option active" type="button" id="fbMm">mm</button><button class="unit-option" type="button" id="fbIn">in</button></div><small>Ángulos en grados · RPM · velocidades en longitud/s</small></div>
 <div class="beam-layout">
  <section class="panel"><div class="section-head"><h2>01 · Longitudes de los eslabones</h2><small>ENTRADAS</small></div>
  <p class="hint">O₂ y O₄ son los pivotes fijos; la manivela O₂A impulsa el acoplador AB y el balancín O₄B.</p>
  <div class="field-grid bearing-fields">
   <label>Eslabón fijo O₂O₄ <span class="fb-unit">mm</span><input id="fbGround" type="number" step="any" min="0.0001" value="180"></label>
   <label>Manivela O₂A <span class="fb-unit">mm</span><input id="fbInput" type="number" step="any" min="0.0001" value="50"></label>
   <label>Acoplador AB <span class="fb-unit">mm</span><input id="fbCoupler" type="number" step="any" min="0.0001" value="160"></label>
   <label>Balancín O₄B <span class="fb-unit">mm</span><input id="fbOutput" type="number" step="any" min="0.0001" value="120"></label>
  </div></section>
  <section class="panel"><div class="section-head"><h2>02 · Posición y movimiento</h2><small>ENTRADAS</small></div>
   <div class="field-grid bearing-fields">
    <label>Ángulo de entrada θ₂ <span>° · DESDE +X</span><input id="fbAngle" type="number" step="any" value="60"></label>
    <label>Velocidad de entrada n <span>RPM · CON SIGNO</span><input id="fbRpm" type="number" step="any" value="120"></label>
    <label>Configuración geométrica <span>RAMA DE ENSAMBLE</span><select id="fbBranch"><option value="open">Abierta · B a un lado de A–O₄ (+)</option><option value="crossed">Cruzada · B al otro lado (−)</option></select></label>
   </div>
   <div class="beam-advanced" id="fbAdvancedFields" hidden><div class="section-head"><h2>Parámetros avanzados</h2><small>EDITABLES</small></div><div class="field-grid bearing-fields"><label>Aceleración angular α₂ <span>rad/s²</span><input id="fbAlpha" type="number" step="any" value="0"></label><label>Punto P · longitud desde A sobre AB <span class="fb-unit">mm</span><input id="fbPointAlong" type="number" step="any" value="80"></label><label>Punto P · offset normal a AB <span class="fb-unit">mm</span><input id="fbPointOffset" type="number" step="any" value="0"></label></div><p class="hint">α₂ es el valor instantáneo. Con α₂≠0 las curvas angulares no son una simulación temporal.</p></div>
   <p class="hint">Giro positivo antihorario. Los ángulos de acoplador θ₃ y balancín θ₄ se miden desde +X. En singularidades se muestra la posición, pero no se inventan velocidades o aceleraciones.</p>
  </section>
  <section class="panel beam-action"><div><b>Modelo cinemático</b><p>Cierre de cuatro barras por intersección de círculos y ecuaciones de velocidad y aceleración vectoriales.</p></div><button type="button" class="primary-btn" id="fbCalculate">CALCULAR Y VERIFICAR ↗</button><div class="chain-error" id="fbError" role="alert" hidden></div></section>
  <section class="panel beam-visual"><div class="section-head"><h2>03 · Esquema con cotas</h2><small>GEOMETRÍA PROPORCIONAL</small></div><div class="beam-diagram" id="fbDrawing" role="img" aria-label="Esquema de cuatro barras"></div><p class="hint">Puntos de articulación: O₂ (origen), A, B y O₄ (pivote fijo). Vista idealizada proporcional, sin interferencias ni espesores.</p></section>
 </div>
 <section class="panel beam-results" id="fbResults"><div class="section-head"><h2>04 · Resultados de cinemática</h2><small>ALCANCE PARCIAL</small></div><div id="fbResult"><div class="chain-result-empty">Introduce los datos y pulsa <b>Calcular y verificar</b>.</div></div></section>
 <section class="panel beam-method"><div class="section-head"><h2>05 · Método, hipótesis y referencias</h2><small>TRAZABILIDAD</small></div>
 <p><b>Cierre geométrico:</b> r₂(cos θ₂, sen θ₂)+r₃(cos θ₃, sen θ₃) = (r₁,0)+r₄(cos θ₄, sen θ₄). Se obtiene B como intersección de dos círculos: centro A y radio r₃, centro O₄ y radio r₄.</p><p><b>Punto P:</b> rAP = u·eAB + v·J(eAB); rP = rA+rAP; vP = vA+ω₃J(rAP); aP = aA+α₃J(rAP)−ω₃²rAP. En Guiado se utiliza el punto medio de AB; en Avanzado se pueden definir u y v.</p>
 <p><b>Velocidades:</b> ω₂ J(r₂)+ω₃ J(r₃)=ω₄ J(r₄), con J(x,y)=(-y,x). <b>Aceleraciones:</b> α₂ J(r₂)−ω₂²r₂+α₃ J(r₃)−ω₃²r₃ = α₄ J(r₄)−ω₄²r₄.</p>
 <p><b>Clasificación de Grashof:</b> s+l respecto a p+q, usando las cuatro longitudes ordenadas; es una condición geométrica general y NO certifica el giro completo de la manivela elegida. El barrido de 0 a 360° verifica adicionalmente el cierre de entrada, con muestras de 0.5°.</p>
 <p><b>Bibliografía:</b> Norton, <i>Design of Machinery</i>, análisis de posición, velocidad y aceleración de mecanismos planos; Myszka, <i>Machines and Mechanisms: Applied Kinematic Analysis</i>, relaciones de cierre y puntos muertos.</p>
 <p class="hint">No se evalúan fuerzas, potencia, par requerido, esfuerzos, fricción, interferencias, desgaste ni manufacturabilidad. En puntos singulares no se extrapolan resultados dinámicos de manera engañosa. Los gráficos muestran magnitudes instantáneas frente al ángulo, no una evolución temporal cuando α₂ es diferente de cero.</p></section>`;
 const $=s=>root.querySelector(s),fromMM=v=>unit==="mm"?v:v/25.4,toMM=v=>unit==="mm"?Number(v):Number(v)*25.4;
 const entries=[["fbGround","ground"],["fbInput","input"],["fbCoupler","coupler"],["fbOutput","output"],["fbPointAlong","pointAlong"],["fbPointOffset","pointOffset"]];
 function readLength(id,key){const el=$("#"+id);if(el.value===""){exact[key]=NaN;return;}const displayed=inputNum(fromMM(exact[key]));if(el.value!==displayed)exact[key]=toMM(el.value);}
 function input(){return {groundMm:exact.ground,inputMm:exact.input,couplerMm:exact.coupler,outputMm:exact.output,inputAngleDeg:$("#fbAngle").value,speedRPM:$("#fbRpm").value,angularAccelerationRadS2:$("#fbAlpha").value,branch:$("#fbBranch").value,couplerPointAlongMm:mode==="advanced"?exact.pointAlong:exact.coupler/2,couplerPointOffsetMm:mode==="advanced"?exact.pointOffset:0};}
 function drawing(){
  let r;try{r=analyzeFourBar(input());}catch(e){$("#fbDrawing").innerHTML='<div class="chain-result-empty">'+esc(e.message)+'</div>';return;}
  const p=r.current,pts=[p.O2,p.A,p.B,p.O4,p.pointP],minX=Math.min(...pts.map(z=>z.x)),maxX=Math.max(...pts.map(z=>z.x)),minY=Math.min(...pts.map(z=>z.y)),maxY=Math.max(...pts.map(z=>z.y));
  const scale=Math.min(780/Math.max(maxX-minX,1),175/Math.max(maxY-minY,1),3);
  const X=x=>110+(x-minX)*scale,Y=y=>225-(y-minY)*scale;
  const P=z=>fmt(X(z.x),2)+","+fmt(Y(z.y),2);
  const links=[[p.O2,p.A,"#ed934e"],[p.A,p.B,"#b3c7d5"],[p.B,p.O4,"#ed934e"],[p.O4,p.O2,"#5b889e"]];
  $("#fbDrawing").innerHTML='<svg viewBox="0 0 990 325" role="img" aria-label="Mecanismo cuatro barras"><line x1="70" y1="'+fmt(Y(0),2)+'" x2="943" y2="'+fmt(Y(0),2)+'" stroke="#708897" stroke-dasharray="5 5"/>'+links.map(([a,b,c],i)=>'<line x1="'+fmt(X(a.x),2)+'" y1="'+fmt(Y(a.y),2)+'" x2="'+fmt(X(b.x),2)+'" y2="'+fmt(Y(b.y),2)+'" stroke="'+c+'" stroke-width="'+(i===3?6:9)+'" stroke-linecap="round"/><text x="'+fmt((X(a.x)+X(b.x))/2,2)+'" y="'+fmt((Y(a.y)+Y(b.y))/2-13,2)+'" text-anchor="middle" class="beam-svg-small">'+["r₂","r₃","r₄","r₁"][i]+' = '+fmt(fromMM([exact.input,exact.coupler,exact.output,exact.ground][i]),2)+' '+unit+'</text>').join("")+pts.map((pt,i)=>'<circle cx="'+fmt(X(pt.x),2)+'" cy="'+fmt(Y(pt.y),2)+'" r="8" fill="#22394a" stroke="#e0eaf0" stroke-width="2"/><text x="'+fmt(X(pt.x)+13,2)+'" y="'+fmt(Y(pt.y)-12,2)+'" class="beam-svg-label">'+["O₂","A","B","O₄","P"][i]+'</text>').join("")+'<text x="90" y="28" class="beam-svg-label">θ₂ = '+fmt(r.input.inputAngleDeg,2)+'° · '+esc(r.input.branch==="open"?"ABIERTA":"CRUZADA")+'</text><text x="90" y="306" class="beam-svg-small">Eje +X hacia la derecha · coordenadas O₂ = (0, 0)</text></svg>';
 }
 function graph(r,key,title){
  const samples=r.diagram,nums=samples.filter(z=>z.valid&&z.kinematicsEvaluable).map(z=>z[key]),max=Math.max(.01,...nums.map(n=>Math.abs(n)));
  let d="",pen=false;
  samples.forEach((z,i)=>{if(!z.valid||!z.kinematicsEvaluable){pen=false;return;}const x=40+i/720*820,y=94-(z[key]/max)*72;d+=(pen?" L":" M")+x.toFixed(2)+" "+y.toFixed(2);pen=true;});
  return '<div class="beam-plot"><b>'+title+'</b><svg viewBox="0 0 900 195" role="img" aria-label="'+esc(title)+'"><line x1="40" y1="94" x2="860" y2="94" class="beam-plot-axis"/><path d="'+d+'" class="beam-plot-line"/><text x="40" y="16" class="beam-plot-label">±'+fmt(max,3)+'</text><text x="40" y="185" class="beam-plot-label">0°</text><text x="860" y="185" text-anchor="end" class="beam-plot-label">360°</text></svg></div>';
 }
 const detail=(heading,rows)=>'<h3>'+heading+'</h3><div class="beam-detail-grid">'+rows.map(([name,value])=>'<div><span>'+name+'</span><b>'+value+'</b></div>').join("")+'</div>';
 function render(r){
  const p=r.current,g=r.geometry,u=unit==="mm"?1:25.4;
  const degrees=v=>fmt(v,3)+"°",ang=v=>fmt(v,4)+" rad/s",acc=v=>fmt(v,4)+" rad/s²";
  const value=p.kinematicsEvaluable;
  const metrics=value?[["Ángulo acoplador θ₃",degrees(p.couplerAngleDeg)],["Ángulo balancín θ₄",degrees(p.outputAngleDeg)],["Velocidad balancín ω₄",ang(p.outputAngularVelocityRadPerS)],["Aceleración balancín α₄",acc(p.outputAngularAccelerationRadPerS2)]]:[["Ángulo acoplador θ₃",degrees(p.couplerAngleDeg)],["Ángulo balancín θ₄",degrees(p.outputAngleDeg)],["Velocidades","NO EVALUABLE"],["Aceleraciones","NO EVALUABLE"]];
  $("#fbResult").innerHTML='<div class="result-title"><span class="eyebrow">CINEMÁTICA PLANA · SIN VERIFICACIÓN RESISTENTE</span><h2>'+r.status+'</h2></div><div class="result-metrics">'+metrics.map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join("")+'</div>'+detail("Geometría del mecanismo",[["Configuración",r.input.branch==="open"?"Abierta":"Cruzada"],["Condición de Grashof",g.grashof],["Cierre de entrada 360°",g.fullRotationGeometricallyPossible?"SÍ · por muestreo":"NO · recorrido limitado"],["Muestras con cierre",g.validSamples+" / "+g.totalSamples],["Ángulo de transmisión",degrees(p.transmissionAngleDeg)],["Distancia A–O₄",fmt(p.closureDistanceMm/u,3)+" "+unit]])+detail("Coordenadas de las articulaciones",[["Punto A · X",fmt(p.A.x/u,3)+" "+unit],["Punto A · Y",fmt(p.A.y/u,3)+" "+unit],["Punto B · X",fmt(p.B.x/u,3)+" "+unit],["Punto B · Y",fmt(p.B.y/u,3)+" "+unit],["Punto P · X",fmt(p.pointP.x/u,3)+" "+unit],["Punto P · Y",fmt(p.pointP.y/u,3)+" "+unit],["Punto P · distancia sobre AB",fmt(r.input.couplerPointAlongMm/u,3)+" "+unit],["Punto P · desplazamiento normal",fmt(r.input.couplerPointOffsetMm/u,3)+" "+unit]])+(value?detail("Cinemática instantánea",[["ω₂",ang(g.angularSpeedRadPerS)],["α₂",acc(r.input.angularAccelerationRadS2)],["ω₃",ang(p.couplerAngularVelocityRadPerS)],["ω₄",ang(p.outputAngularVelocityRadPerS)],["α₃",acc(p.couplerAngularAccelerationRadPerS2)],["α₄",acc(p.outputAngularAccelerationRadPerS2)],["Velocidad punto B, X",fmt(p.couplerPointVelocityMmPerS.x/u,3)+" "+unit+"/s"],["Velocidad punto B, Y",fmt(p.couplerPointVelocityMmPerS.y/u,3)+" "+unit+"/s"],["Aceleración punto B, X",fmt(p.couplerPointAccelerationMmPerS2.x/u,3)+" "+unit+"/s²"],["Aceleración punto B, Y",fmt(p.couplerPointAccelerationMmPerS2.y/u,3)+" "+unit+"/s²"],["Velocidad P, X",fmt(p.pointVelocityMmPerS.x/u,3)+" "+unit+"/s"],["Velocidad P, Y",fmt(p.pointVelocityMmPerS.y/u,3)+" "+unit+"/s"],["Aceleración P, X",fmt(p.pointAccelerationMmPerS2.x/u,3)+" "+unit+"/s²"],["Aceleración P, Y",fmt(p.pointAccelerationMmPerS2.y/u,3)+" "+unit+"/s²"]]):'<p class="chain-error">'+esc(p.reason)+'</p>')+graph(r,"couplerAngularVelocityRadPerS","Velocidad angular del acoplador ω₃ · rad/s")+graph(r,"outputAngularVelocityRadPerS","Velocidad angular del balancín ω₄ · rad/s")+graph(r,"outputAngularAccelerationRadPerS2","Aceleración angular del balancín α₄ · rad/s²")+'<h3>Limitaciones y advertencias</h3><div class="chain-warnings">'+r.warnings.map(w=>'<p>• '+esc(w)+'</p>').join("")+'</div>';
 }
 function invalidate(){last=null;$("#fbResult").innerHTML='<div class="chain-result-empty">RESULTADOS DESACTUALIZADOS. Los datos cambiaron; pulsa <b>Calcular y verificar</b>.</div>';$("#fbError").hidden=true;}
 function calculate(){try{last=analyzeFourBar(input());$("#fbError").hidden=true;render(last);notify("Cinemática de cuatro barras actualizada.");}catch(e){last=null;$("#fbError").hidden=false;$("#fbError").textContent=e.message;$("#fbResult").innerHTML='<div class="chain-result-empty">Cálculo no evaluable. Revisa las entradas y la configuración.</div>';}}
 function unitChange(next){if(unit===next)return;unit=next;entries.forEach(([id,key])=>$("#"+id).value=inputNum(fromMM(exact[key])));root.querySelectorAll(".fb-unit").forEach(el=>el.textContent=unit);$("#fbMm").classList.toggle("active",unit==="mm");$("#fbIn").classList.toggle("active",unit==="in");drawing();if(last)render(last);}
 function modeChange(next){if(mode===next)return;mode=next;invalidate();drawing();$("#fbGuided").classList.toggle("active",mode==="guided");$("#fbAdvanced").classList.toggle("active",mode==="advanced");$("#fbAdvancedFields").hidden=mode!=="advanced";}
 entries.forEach(([id,key])=>$("#"+id).addEventListener("input",()=>{readLength(id,key);invalidate();drawing();}));
 ["fbAngle","fbRpm","fbAlpha"].forEach(id=>$("#"+id).addEventListener("input",()=>{invalidate();drawing();}));
 $("#fbBranch").addEventListener("change",()=>{invalidate();drawing();});
 $("#fbGuided").addEventListener("click",()=>modeChange("guided"));$("#fbAdvanced").addEventListener("click",()=>modeChange("advanced"));
 $("#fbMm").addEventListener("click",()=>unitChange("mm"));$("#fbIn").addEventListener("click",()=>unitChange("in"));
 $("#fbCalculate").addEventListener("click",calculate);
 installFieldHelp(root,{
  fbGround:{title:"Distancia entre pivotes O₂–O₄",body:"Eslabón fijo horizontal entre los centros de giro. Se representa sobre +X."},
  fbInput:{title:"Manivela O₂–A",body:"Eslabón que recibe el movimiento impuesto. Puede girar en sentido antihorario (RPM positivo) u horario (RPM negativo)."},
  fbCoupler:{title:"Acoplador A–B",body:"Biela articulada entre la manivela y el balancín; su posición se obtiene del cierre de dos círculos."},
  fbOutput:{title:"Balancín O₄–B",body:"Eslabón de salida articulado alrededor del pivote O₄."},
  fbAngle:{title:"Ángulo de entrada θ₂",body:"Ángulo de la manivela respecto a +X. Se normaliza a 0–360°. Algunas longitudes limitan los ángulos posibles."},
  fbRpm:{title:"Velocidad angular de entrada",body:"RPM con signo: positivo para giro antihorario, negativo para horario."},
  fbBranch:{title:"Rama geométrica",body:"Determina cuál de las dos intersecciones de círculos se selecciona para el punto B. Cambia la configuración ensamblada del mecanismo."},
  fbAlpha:{title:"Aceleración angular α₂",body:"Aceleración instantánea del eslabón de entrada. El barrido mantiene RPM y α constantes como parámetros, no simula evolución temporal."},fbPointAlong:{title:"Punto P · proyección sobre AB",body:"Distancia desde la articulación A a lo largo del acoplador hacia B. Puede estar fuera de la longitud AB para puntos de una extensión rígida."},fbPointOffset:{title:"Punto P · distancia normal a AB",body:"Distancia transversal con signo respecto al eje local del acoplador AB. Offset positivo hacia J(AB) en el plano."}
 });
 drawing();
}
