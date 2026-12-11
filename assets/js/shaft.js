const $ = (s, root=document) => root.querySelector(s);
const state = { loads:[{x:500,fy:500,fz:0,torque:20,axial:0}], supports:[100,900] };
const num = (v, fallback=0) => Number.isFinite(Number(v)) ? Number(v) : fallback;
const fmt = (v,d=2) => Number(v).toLocaleString('es-MX',{maximumFractionDigits:d,minimumFractionDigits:d});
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
 const fixed=supports.map(s=>2*xs.findIndex(x=>Math.abs(x-s.x)<1e-6)), free=Array.from({length:nd},(_,i)=>i).filter(i=>!fixed.includes(i));
 const u=Array(nd).fill(0), uf=solve(free.map(i=>free.map(j=>K[i][j])),free.map(i=>F[i]));free.forEach((id,i)=>u[id]=uf[i]);
 const reactions= fixed.map(id=>({x:xs[Math.floor(id/2)],r:K[id].reduce((v,k,j)=>v+k*u[j],0)-F[id]}));
 let maxDef=0,maxMoment=0;
 for(let i=0;i<n;i++)maxDef=Math.max(maxDef,Math.abs(u[2*i]));
 for(let e=0;e<n-1;e++){
  const le=xs[e+1]-xs[e], k=E*I/(le**3), ue=[u[2*e],u[2*e+1],u[2*e+2],u[2*e+3]], ke=[[12,6*le,-12,6*le],[6*le,4*le*le,-6*le,2*le*le],[-12,-6*le,12,-6*le],[6*le,2*le*le,-6*le,4*le]].map(row=>row.map(v=>v*k));
  const q=ke.map(row=>row.reduce((v,x,j)=>v+x*ue[j],0));maxMoment=Math.max(maxMoment,Math.abs(q[1]),Math.abs(q[3]));
 }
 return {maxDef,maxMoment,reactions,xs};
}
export function mountShaft(root,notify){
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">MECÁNICA / ELEMENTOS MECÁNICOS</div><h1 class="view-title">Diseño y verificación de ejes</h1><p class="view-copy">Modelo estático de eje sobre múltiples apoyos, con cargas en dos planos, torsión y carga axial.</p></div><span class="banner-tag">VERSIÓN INICIAL</span></div>
 <div class="shaft-grid">
 <section class="panel shaft-inputs"><h2>01 · Geometría y material</h2><div class="field-grid">
 <label>Longitud del eje <span>mm</span><input id="shL" type="number" min="1" value="1000"></label>
 <label>Diámetro uniforme <span>mm</span><input id="shD" type="number" min="1" value="30"></label>
 <label>Módulo de elasticidad E <span>GPa</span><input id="shE" type="number" min="1" value="200"></label>
 <label>Fluencia Sy <span>MPa</span><input id="shSy" type="number" min="1" value="250"></label>
 <label>Factor de seguridad objetivo <span>—</span><input id="shN" type="number" min="1" step=".1" value="2"></label>
 </div><p class="hint">La versión inicial considera sección circular maciza y diámetro constante. El módulo elástico se usa para la deformación.</p></section>
 <section class="panel"><h2>02 · Apoyos / rodamientos</h2><p class="hint">Posición medida desde el extremo izquierdo. Se permiten dos o más apoyos.</p><div id="supportRows"></div><button class="subtle-btn" id="addSupport">＋ Agregar apoyo</button></section>
 <section class="panel"><h2>03 · Cargas aplicadas</h2><p class="hint">Fuerzas Fy y Fz en N; torque en N·m; fuerza axial en N. Convención de signos: positiva hacia +Y, +Z y +X.</p><div class="table-wrap"><table class="shaft-table"><thead><tr><th>X (mm)</th><th>Fy (N)</th><th>Fz (N)</th><th>T (N·m)</th><th>Fx (N)</th><th></th></tr></thead><tbody id="loadRows"></tbody></table></div><button class="subtle-btn" id="addLoad">＋ Agregar carga</button></section>
 <section class="panel shaft-action"><div><b>Modelo de análisis</b><p>Viga Euler–Bernoulli en dos planos independientes. Los apoyos restringen desplazamiento radial y permiten giro.</p></div><button class="primary-btn" id="runShaft">CALCULAR Y VERIFICAR ↗</button></section>
 </div><div id="shaftResults"></div>`;
 const renderRows=()=>{
  $('#supportRows',root).innerHTML=state.supports.map((x,i)=>`<div class="row-input"><label>Apoyo ${i+1} · X (mm)<input type="number" min="0" data-support="${i}" value="${x}"></label><button class="remove-btn" data-rsupport="${i}" aria-label="Eliminar apoyo">×</button></div>`).join('');
  $('#loadRows',root).innerHTML=state.loads.map((l,i)=>`<tr><td><input type="number" min="0" data-load="${i}" data-key="x" value="${l.x}"></td><td><input type="number" data-load="${i}" data-key="fy" value="${l.fy}"></td><td><input type="number" data-load="${i}" data-key="fz" value="${l.fz}"></td><td><input type="number" data-load="${i}" data-key="torque" value="${l.torque}"></td><td><input type="number" data-load="${i}" data-key="axial" value="${l.axial}"></td><td><button class="remove-btn" data-rload="${i}">×</button></td></tr>`).join('');
 };
 renderRows();
 root.addEventListener('click',e=>{
  if(e.target.id==='addSupport'){state.supports.push(750);renderRows()}
  if(e.target.id==='addLoad'){state.loads.push({x:500,fy:0,fz:0,torque:0,axial:0});renderRows()}
  if(e.target.dataset.rsupport!==undefined){state.supports.splice(+e.target.dataset.rsupport,1);renderRows()}
  if(e.target.dataset.rload!==undefined){state.loads.splice(+e.target.dataset.rload,1);renderRows()}
  if(e.target.id==='runShaft')calculate();
 });
 root.addEventListener('change',e=>{
  if(e.target.dataset.support!==undefined)state.supports[+e.target.dataset.support]=num(e.target.value);
  if(e.target.dataset.load!==undefined)state.loads[+e.target.dataset.load][e.target.dataset.key]=num(e.target.value);
 });
 function calculate(){
  try{
   const L=num($('#shL',root).value),d=num($('#shD',root).value),E=num($('#shE',root).value)*1000,Sy=num($('#shSy',root).value),N=num($('#shN',root).value);
   if(!(L>0&&d>0&&E>0&&Sy>0&&N>0))throw Error('Revisa los valores de geometría y material; deben ser mayores que cero.');
   if(state.supports.length<2)throw Error('Se requieren al menos dos apoyos.');
   const validX=x=>x>=0&&x<=L;
   if(!state.supports.every(s=>validX(s))||!state.loads.every(l=>validX(l.x)))throw Error('Todas las posiciones X deben estar entre 0 y la longitud del eje.');
   if(new Set(state.supports).size!==state.supports.length)throw Error('Hay apoyos en posiciones duplicadas.');
   const sup=state.supports.map(x=>({x})), loads=state.loads.map(l=>({x:l.x,fy:l.fy,fz:l.fz}));
   const y=beam(L,E,d,sup,loads.map((l,i)=>({...l,fy:state.loads[i].fy})).map(l=>({...l,fy:l.fy})), 'fy');
   const z=beam(L,E,d,sup,loads.map(l=>({...l,fz:l.fz})), 'fz');
   const M=Math.hypot(y.maxMoment,z.maxMoment), T=Math.max(0,...state.loads.map(l=>Math.abs(l.torque)))*1000, Ax=Math.max(0,...state.loads.map(l=>Math.abs(l.axial)));
   const mm=d, moment=M*1000, torque=T, area=Math.PI*mm*mm/4, I=Math.PI*mm**4/64, J=Math.PI*mm**4/32;
   const sigmaB=32*moment/(Math.PI*mm**3),tau=16*torque/(Math.PI*mm**3),sigmaA=Ax/area,vm=Math.sqrt((sigmaB+sigmaA)**2+3*tau*tau),fos=Sy/vm;
   const allowable=Sy/N, status=vm<=allowable?'CUMPLE':'NO CUMPLE';
   const def=Math.max(y.maxDef,z.maxDef);
   const reactionRows=[...y.reactions.map((r,i)=>({name:'Apoyo '+(i+1),x:r.x,fy:r.r,fz:z.reactions[i]?.r||0}))];
   $('#shaftResults',root).innerHTML=`<section class="panel result-panel"><div class="result-title"><div><div class="eyebrow">04 · RESULTADOS DEL ANÁLISIS</div><h2>Resumen de verificación</h2></div><span class="result-status ${status==='CUMPLE'?'ok':'bad'}">${status}</span></div>
   <div class="result-metrics"><div><small>Esfuerzo equivalente von Mises</small><b>${fmt(vm)} MPa</b></div><div><small>Factor de seguridad estático</small><b>${fmt(fos)}</b></div><div><small>Deflexión radial máxima</small><b>${fmt(def,4)} mm</b></div><div><small>Momento flector resultante máx.</small><b>${fmt(M/1000)} N·m</b></div></div>
   <h3>Desglose de esfuerzos nominales</h3><div class="result-lines"><span>Flexión: <b>${fmt(sigmaB)} MPa</b></span><span>Torsión: <b>${fmt(tau)} MPa</b></span><span>Axial: <b>${fmt(sigmaA)} MPa</b></span><span>Esfuerzo admisible Sy / n: <b>${fmt(allowable)} MPa</b></span></div>
   <h3>Reacciones en apoyos</h3><div class="table-wrap"><table class="shaft-table"><thead><tr><th>Apoyo</th><th>X (mm)</th><th>Ry (N)</th><th>Rz (N)</th></tr></thead><tbody>${reactionRows.map(r=>`<tr><td>${r.name}</td><td>${fmt(r.x,1)}</td><td>${fmt(r.fy)}</td><td>${fmt(r.fz)}</td></tr>`).join('')}</tbody></table></div>
   <p class="hint">Conclusión limitada al esfuerzo estático nominal y a la deflexión elástica del modelo. No incluye concentraciones de esfuerzo, chaveteros, hombros, fatiga, velocidad crítica, deformación por cortante ni verificación de rodamientos.</p></section>`;
   $('#shaftResults',root).scrollIntoView({behavior:'smooth',block:'start'});
  }catch(err){notify(err.message)}
 }
}
