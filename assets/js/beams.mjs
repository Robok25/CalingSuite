const EPS=1e-8;
function solveLinear(A,b){
 const n=b.length,m=A.map((row,i)=>[...row,b[i]]);
 for(let k=0;k<n;k++){
  let p=k;for(let i=k+1;i<n;i++)if(Math.abs(m[i][k])>Math.abs(m[p][k]))p=i;
  if(Math.abs(m[p][k])<1e-12)throw new Error("El sistema de apoyos es inestable o no restringe el movimiento de la viga.");
  [m[k],m[p]]=[m[p],m[k]];const pivot=m[k][k];
  for(let j=k;j<=n;j++)m[k][j]/=pivot;
  for(let i=0;i<n;i++)if(i!==k){const f=m[i][k];for(let j=k;j<=n;j++)m[i][j]-=f*m[k][j];}
 }
 return m.map(r=>r[n]);
}
function sectionProperties(s){
 const type=s.type||"rectangle",v=(k)=>Number(s[k]);
 let I,S,A,h,label,shearFactor=null,shearMethod="NO EVALUABLE";
 if(type==="rectangle"){
  const b=v("widthMm"),d=v("depthMm");
  if(!(b>0&&d>0))throw new Error("Introduce el ancho y peralte positivos de la sección.");
  I=b*d**3/12;S=I/(d/2);A=b*d;h=d;label="Rectangular maciza";shearFactor=1.5/A;shearMethod="Rectángulo · τmax = 3V/(2A)";
 }else if(type==="ibeam"){
  const d=v("depthMm"),b=v("flangeWidthMm"),tw=v("webThicknessMm"),tf=v("flangeThicknessMm");
  if(!(d>2*tf&&b>0&&tw>0&&tf>0&&b>=tw))throw new Error("Revisa la geometría de la sección I: el peralte debe superar dos espesores de ala.");
  const hw=d-2*tf;
  I=2*(b*tf**3/12+b*tf*(d/2-tf/2)**2)+tw*hw**3/12;
  S=I/(d/2);A=2*b*tf+tw*hw;h=d;label="Sección I idealizada (sin radios)";shearFactor=(b*tf*(d/2-tf/2)+tw*hw**2/8)/(I*tw);shearMethod="I idealizada · τ en eje neutro = VQ/(I tw)";
 }else if(type==="circle"){
  const d=v("diameterMm");if(!(d>0))throw new Error("Introduce un diámetro positivo.");
  I=Math.PI*d**4/64;S=I/(d/2);A=Math.PI*d*d/4;h=d;label="Circular maciza";shearFactor=4/(3*A);shearMethod="Círculo macizo · τmax = 4V/(3A)";
 }else if(type==="tube"){
  const b=v("widthMm"),d=v("depthMm"),t=v("thicknessMm");
  if(!(b>2*t&&d>2*t&&t>0))throw new Error("El espesor del tubo debe ser positivo y menor que la mitad de cada dimensión.");
  I=(b*d**3-(b-2*t)*(d-2*t)**3)/12;S=I/(d/2);A=b*d-(b-2*t)*(d-2*t);h=d;label="Tubo rectangular idealizado";shearFactor=(b*d*d-(b-2*t)*(d-2*t)**2)/(8*I*2*t);shearMethod="Tubo rectangular idealizado · τweb,neutro ≈ VQ/(I·2t); aproximación de paredes delgadas";
 }else if(type==="roundtube"){
  const d=v("diameterMm"),t=v("thicknessMm");
  if(!(d>2*t&&t>0))throw new Error("En tubo redondo el diámetro exterior debe superar dos veces el espesor.");
  const di=d-2*t;
  A=Math.PI*(d*d-di*di)/4;I=Math.PI*(d**4-di**4)/64;S=I/(d/2);h=d;
  label="Tubo circular hueco · sección anular idealizada";
  shearMethod="NO EVALUABLE · distribución transversal en tubo redondo";
 }else if(type==="angle"){
  const b=v("widthMm"),d=v("depthMm"),t=v("thicknessMm");
  if(!(b>t&&d>t&&t>0))throw new Error("En ángulo L ambos lados deben superar el espesor.");
  const a1=t*d,a2=b*t,a3=t*t,y1=d/2,y2=t/2,y3=t/2;
  A=a1+a2-a3;
  const yc=(a1*y1+a2*y2-a3*y3)/A;
  I=t*d**3/12+a1*(y1-yc)**2+b*t**3/12+a2*(y2-yc)**2-t**4/12-a3*(y3-yc)**2;
  S=I/Math.max(yc,d-yc);h=d;
  label="Ángulo L idealizado · eje horizontal centroidal";
  shearMethod="NO EVALUABLE · sección abierta no simétrica";
 }else if(type==="channel"){
  const d=v("depthMm"),b=v("flangeWidthMm"),tw=v("webThicknessMm"),tf=v("flangeThicknessMm");
  if(!(d>2*tf&&b>tw&&tw>0&&tf>0))throw new Error("En canal U revisa peralte, alas y espesores positivos.");
  const hw=d-2*tf;
  A=tw*hw+2*b*tf;I=tw*hw**3/12+2*(b*tf**3/12+b*tf*(d/2-tf/2)**2);
  S=I/(d/2);h=d;label="Canal U / CPS idealizado · sin radios ni inclinación de patines";
  shearMethod="NO EVALUABLE · sección abierta con centro de cortante desplazado";
 }else if(type==="custom"){
  I=v("inertiaMm4");S=v("sectionModulusMm3");h=v("depthMm");A=Number.isFinite(v("areaMm2"))?v("areaMm2"):null;
  if(!(I>0&&S>0&&h>0))throw new Error("Para un perfil comercial introduce Ix, Sx y peralte positivos desde su ficha técnica.");
  label=s.customLabel?.trim()||"Perfil con propiedades introducidas";
 }else throw new Error("Tipo de sección no reconocido.");
 return {type,label,inertiaMm4:I,sectionModulusMm3:S,areaMm2:A,depthMm:h,shearFactorPerN:shearFactor,shearMethod,source:s.source||"manual"};
}
export function analyzeBeam(input){
 const L=Number(input.lengthMm),E=Number(input.elasticModulusMPa),Sy=Number(input.yieldStrengthMPa),FS=Number(input.targetSafetyFactor),limit=Number(input.deflectionLimit);
 if(!(L>0&&E>0&&Sy>0&&FS>0&&limit>0))throw new Error("Longitud, módulo elástico, fluencia, factor de seguridad y límite de deflexión deben ser positivos.");
 const section=sectionProperties(input.section||{});
 const supports=(input.supports||[]).map(s=>({x:Number(s.x),type:s.type||"simple"}));
 const pointLoads=(input.pointLoads||[]).map(p=>({x:Number(p.x),forceN:Number(p.forceKN)*1000}));
 const distributedLoads=(input.distributedLoads||[]).map(q=>({start:Number(q.start),end:Number(q.end),intensity:Number(q.intensityKNm)}));
 const selfWeight=Number(input.selfWeightKgPerM??0);
 if(!Number.isFinite(selfWeight)||selfWeight<0)throw new Error("El peso propio lineal debe ser cero o positivo.");
 if(selfWeight>0)distributedLoads.push({start:0,end:L,intensity:selfWeight*9.80665/1000});
 if(supports.length<1||supports.some(s=>!Number.isFinite(s.x)||s.x<0||s.x>L||!["simple","fixed"].includes(s.type)))throw new Error("Define al menos un apoyo válido dentro de la longitud de la viga.");
 const sortedSupports=[...supports].sort((a,b)=>a.x-b.x);
 if(sortedSupports.some((s,i)=>i&&Math.abs(s.x-sortedSupports[i-1].x)<EPS))throw new Error("No puede haber dos apoyos en la misma posición.");
 if(!supports.some(s=>s.type==="fixed")&&supports.length<2)throw new Error("Una viga con un solo apoyo necesita un empotramiento; agrega otro apoyo o cambia el tipo.");
 if(pointLoads.some(p=>!Number.isFinite(p.x)||p.x<0||p.x>L||!Number.isFinite(p.forceN)))throw new Error("Revisa la posición y magnitud de las cargas puntuales.");
 if(pointLoads.every(p=>Math.abs(p.forceN)<EPS)&&distributedLoads.every(q=>Math.abs(q.intensity)<EPS))throw new Error("Introduce al menos una carga puntual, distribuida o peso propio para analizar la viga.");
 if(distributedLoads.some(q=>!Number.isFinite(q.start)||!Number.isFinite(q.end)||q.start<0||q.end>L||q.end<=q.start||!Number.isFinite(q.intensity)))throw new Error("Revisa el inicio, final y magnitud de cada carga distribuida.");
 const xs=[0,L,...supports.map(s=>s.x),...pointLoads.map(p=>p.x),...distributedLoads.flatMap(q=>[q.start,q.end])];
 // Divide cada tramo cargado en elementos cortos para representar con precisión la curvatura.
 distributedLoads.forEach(q=>{const n=Math.max(8,Math.ceil((q.end-q.start)/Math.min(100,L/30)));for(let i=1;i<n;i++)xs.push(q.start+(q.end-q.start)*i/n);});
 xs.sort((a,b)=>a-b);const nodes=xs.filter((x,i)=>!i||x-xs[i-1]>EPS),n=nodes.length,nd=2*n;
 const K=Array.from({length:nd},()=>Array(nd).fill(0)),F=Array(nd).fill(0);
 const EI=E*section.inertiaMm4,elements=[];
 for(let e=0;e<n-1;e++){
  const le=nodes[e+1]-nodes[e],k=EI/le**3;
  const ke=[[12*k,6*le*k,-12*k,6*le*k],[6*le*k,4*le*le*k,-6*le*k,2*le*le*k],[-12*k,-6*le*k,12*k,-6*le*k],[6*le*k,2*le*le*k,-6*le*k,4*le*le*k]];
  const ids=[2*e,2*e+1,2*e+2,2*e+3];
  ids.forEach((r,i)=>ids.forEach((c,j)=>K[r][c]+=ke[i][j]));
  const mid=(nodes[e]+nodes[e+1])/2;
  const q=distributedLoads.reduce((sum,item)=>sum+(mid>=item.start-EPS&&mid<=item.end+EPS?item.intensity:0),0);
  if(q){const fe=[q*le/2,q*le*le/12,q*le/2,-q*le*le/12];ids.forEach((id,i)=>F[id]+=fe[i]);}
  elements.push({x1:nodes[e],x2:nodes[e+1],ids});
 }
 pointLoads.forEach(p=>{const i=nodes.findIndex(x=>Math.abs(x-p.x)<EPS);F[2*i]+=p.forceN;});
 const fixed=[];supports.forEach(s=>{const i=nodes.findIndex(x=>Math.abs(x-s.x)<EPS);fixed.push(2*i);if(s.type==="fixed")fixed.push(2*i+1);});
 const free=Array.from({length:nd},(_,i)=>i).filter(i=>!fixed.includes(i)),u=Array(nd).fill(0);
 const uf=solveLinear(free.map(i=>free.map(j=>K[i][j])),free.map(i=>F[i]));free.forEach((id,i)=>u[id]=uf[i]);
 const residual=K.map((row,i)=>row.reduce((sum,k,j)=>sum+k*u[j],0)-F[i]);
 const reactions=supports.map(s=>{const i=nodes.findIndex(x=>Math.abs(x-s.x)<EPS);return {x:s.x,type:s.type,verticalN:-residual[2*i],momentNmm:s.type==="fixed"?-residual[2*i+1]:0};});
 const distributedForceAt=(q,x)=>q.intensity*Math.max(0,Math.min(x,q.end)-q.start);
 const distributedMomentAt=(q,x)=>{const a=q.start,b=Math.min(x,q.end);if(b<=a)return 0;return q.intensity*((x-a)**2-(x-b)**2)/2;};
 const sampleXs=new Set(nodes);
 for(let i=0;i<=300;i++)sampleXs.add(L*i/300);
 const diagram=[...sampleXs].sort((a,b)=>a-b).map(x=>{
  let shear=reactions.reduce((sum,r)=>sum+(r.x<=x+EPS?r.verticalN:0),0);
  // El momento del empotramiento es una reacción concentrada: debe incluirse en M(x).
   // Su salto tiene signo contrario al momento de reacción externo.
   let moment=reactions.reduce((sum,r)=>sum+(r.x<=x+EPS?r.verticalN*(x-r.x)-r.momentNmm:0),0);
  pointLoads.forEach(p=>{if(p.x<=x+EPS){shear-=p.forceN;moment-=p.forceN*(x-p.x);}});
  distributedLoads.forEach(q=>{shear-=distributedForceAt(q,x);moment-=distributedMomentAt(q,x);});
  return {x,shearN:shear,momentNmm:moment};
 });
 const deflection=[];
 elements.forEach(el=>{
  const le=el.x2-el.x1,[i1,r1,i2,r2]=el.ids,[v1,t1,v2,t2]=[u[i1],u[r1],u[i2],u[r2]];
  for(let j=0;j<=20;j++){
   if(el.x1>0&&j===0)continue;
   const z=j/20,z2=z*z,z3=z2*z;
   const N1=1-3*z2+2*z3,N2=le*(z-2*z2+z3),N3=3*z2-2*z3,N4=le*(-z2+z3);
   deflection.push({x:el.x1+z*le,deflectionMm:N1*v1+N2*t1+N3*v2+N4*t2});
  }
 });
 const maxAbs=key=>diagram.reduce((best,p)=>Math.abs(p[key])>Math.abs(best[key])?p:best,diagram[0]);
 const maxMomentPoint=maxAbs("momentNmm"),maxShearPoint=maxAbs("shearN"),maxDeflectionPoint=deflection.reduce((best,p)=>Math.abs(p.deflectionMm)>Math.abs(best.deflectionMm)?p:best,deflection[0]);
 const maxMomentNmm=Math.abs(maxMomentPoint.momentNmm),maxDeflectionMm=Math.abs(maxDeflectionPoint.deflectionMm),bendingStressMPa=maxMomentNmm/section.sectionModulusMm3,allowableStressMPa=Sy/FS,allowableDeflectionMm=L/limit;
 const shearStressMPa=section.shearFactorPerN===null?null:Math.abs(maxShearPoint.shearN)*section.shearFactorPerN;
 const allowableShearMPa=Sy/(Math.sqrt(3)*FS); // criterio preliminar por fluencia de von Mises; NO AISC nominal.
 const shearPass=shearStressMPa===null?null:shearStressMPa<=allowableShearMPa+1e-9;
 const stressPass=bendingStressMPa<=allowableStressMPa+1e-9,deflectionPass=maxDeflectionMm<=allowableDeflectionMm+1e-9,overallPass=(!stressPass||!deflectionPass||shearPass===false)?false:shearPass===null?null:true;
 const totalApplied=pointLoads.reduce((s,p)=>s+p.forceN,0)+distributedLoads.reduce((s,q)=>s+q.intensity*(q.end-q.start),0);
 const totalReaction=reactions.reduce((s,r)=>s+r.verticalN,0);
 const warnings=["Verificación elástica de flexión y deflexión solamente. No equivale a diseño completo conforme a AISC, CISC, Eurocódigo u otra norma.","No se verifican pandeo lateral-torsional, pandeo local, aplastamiento del alma, conexiones, vibración, fatiga ni cargas sísmicas."];
 if(shearPass===null)warnings.push("Cortante NO EVALUABLE: sección comercial manual sin geometría ni propiedades de cortante. Comprobar cortante con ficha técnica y norma antes de aceptar el diseño.");
 if(shearPass===false)warnings.push("NO CUMPLE · Esfuerzo cortante transversal superior al límite preliminar Fy/(√3·FS).");
 if(shearPass!==null)warnings.push("Cortante: "+section.shearMethod+". Resistencia admisible preliminar Fy/(√3·FS), no sustituta de AISC G ni revisión de pandeo/aplastamiento del alma.");
 if(section.type==="ibeam")warnings.push("La sección I idealizada no incluye radios de laminación ni detalles reales de laminado; para diseño de un perfil comercial utiliza sus propiedades tabuladas.");
 if(section.type==="tube")warnings.push("El tubo rectangular se modela con esquinas vivas; no incluye radios de conformado ni reducciones de espesor propias del perfil comercial.");
 if(["roundtube","angle","channel"].includes(section.type))warnings.push("Geometría idealizada sin radios ni tolerancias: área, Ix y Sx no son valores certificados por fabricante.");
 if(["angle","channel"].includes(section.type))warnings.push("En perfiles abiertos el modelo de flexión en un solo plano no considera excentricidad del centro de cortante, torsión, acoplamiento flexión-torsión ni pandeo lateral; se requiere verificación de la orientación real.");
 if(section.type==="roundtube")warnings.push("Tubería por cédula con diámetro y espesor nominal: confirmar espesor mínimo, tolerancias, especificación del material y condiciones de suministro.");
 if(section.type==="custom"&&String(section.source).includes("Beamchart"))warnings.push("Perfil W de tabla secundaria de referencia: confirmar Ix, Sx, área, masa y límites de aplicación con AISC v16.0 o ficha oficial; el área derivada de la masa es estimada.");
 else if(section.type==="custom"&&section.source!=="AISC Shapes Database v16.0")warnings.push("Las propiedades de sección fueron introducidas manualmente; confirma eje de flexión, unidades y referencia del perfil.");
 return {
  section,geometry:{lengthMm:L,elasticModulusMPa:E,yieldStrengthMPa:Sy,targetSafetyFactor:FS,deflectionLimit:limit,allowableDeflectionMm},
  reactions,diagram,deflection,loads:{pointCount:pointLoads.length,distributedCount:distributedLoads.length,totalAppliedN:totalApplied,totalReactionN:totalReaction,equilibriumErrorN:totalReaction-totalApplied},
  performance:{maxMomentNmm,maxMomentKNm:maxMomentNmm/1e6,maxMomentPositionMm:maxMomentPoint.x,maxShearN:Math.abs(maxShearPoint.shearN),maxShearPositionMm:maxShearPoint.x,maxDeflectionMm,maxDeflectionPositionMm:maxDeflectionPoint.x,bendingStressMPa,allowableStressMPa,shearStressMPa,allowableShearMPa,shearUtilization:shearStressMPa===null?null:shearStressMPa/allowableShearMPa*100,stressSafetyFactor:bendingStressMPa>0?Sy/bendingStressMPa:Infinity},
  checks:{stressPass,deflectionPass,shearPass,overallPass},warnings,status:overallPass===null?"VERIFICACIÓN PARCIAL · CORTANTE NO EVALUABLE":overallPass?"CUMPLE · VERIFICACIÓN ELÁSTICA PARCIAL":"NO CUMPLE · VERIFICACIÓN ELÁSTICA PARCIAL"
 };
}
