// Cinemática plana exacta de cuatro barras O2-A-B-O4. Cierre por intersección de círculos.
// Signo positivo: rotación antihoraria. Las ramas +/- corresponden a los lados de A->O4.
const deg=Math.PI/180;
const valid=(value,label)=>{
 if(value===null||value===undefined||value===""||!Number.isFinite(Number(value)))throw Error("Introduce un valor válido para "+label+".");
 return Number(value);
};
const J=p=>({x:-p.y,y:p.x});
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
const add=(a,b)=>({x:a.x+b.x,y:a.y+b.y});
const mul=(p,k)=>({x:p.x*k,y:p.y*k});
const cross=(a,b)=>a.x*b.y-a.y*b.x;
const solve=(u,v,rhs,scale)=>{
 const determinant=cross(u,v);
 if(Math.abs(determinant)<1e-9*scale*scale)return null;
 return {first:cross(rhs,v)/determinant,second:cross(u,rhs)/determinant};
};
function position({ground,input,coupler,output,branch},angle){
 const t=angle*deg,O2={x:0,y:0},O4={x:ground,y:0};
 const A={x:input*Math.cos(t),y:input*Math.sin(t)};
 const delta=sub(O4,A),dist=Math.hypot(delta.x,delta.y);
 const tol=1e-9*Math.max(ground,input,coupler,output);
 if(dist<=tol)return {valid:false,reason:"Pivotes de intersección coincidentes: cierre indeterminado."};
 if(dist>coupler+output+tol||dist<Math.abs(coupler-output)-tol)return {valid:false,reason:"La geometría no permite cerrar el mecanismo en este ángulo."};
 const along=(coupler*coupler-output*output+dist*dist)/(2*dist);
 const altitude=Math.sqrt(Math.max(0,coupler*coupler-along*along));
 const ex=mul(delta,1/dist),ey=J(ex);
 const B=add(A,add(mul(ex,along),mul(ey,branch*altitude)));
 const cVec=sub(B,A),dVec=sub(B,O4);
 const couplerAngleDeg=((Math.atan2(cVec.y,cVec.x)/deg)%360+360)%360;
 const outputAngleDeg=((Math.atan2(dVec.y,dVec.x)/deg)%360+360)%360;
 return {valid:true,O2,O4,A,B,cVec,dVec,closureDistanceMm:dist,transmissionAngleDeg:Math.acos(Math.max(-1,Math.min(1,(cVec.x*dVec.x+cVec.y*dVec.y)/(coupler*output))))/deg,couplerAngleDeg,outputAngleDeg,angleDeg:angle};
}
function at(config,theta,omega,alpha){
 const p=position(config,theta);
 if(!p.valid)return {...p,angleDeg:theta};
 const e=mul(p.cVec,1/config.coupler);
 const pointRelative=add(mul(e,config.pointAlongMm),mul(J(e),config.pointOffsetMm));
 const pointP=add(p.A,pointRelative);
  const b={x:config.input*Math.cos(theta*deg),y:config.input*Math.sin(theta*deg)};
 const vA=mul(J(b),omega);
 const u=J(p.cVec),v=mul(J(p.dVec),-1);
 const scale=Math.max(config.ground,config.input,config.coupler,config.output);
 const velocities=solve(u,v,mul(vA,-1),scale);
 if(!velocities)return {...p,pointP,pointRelative,valid:true,kinematicsEvaluable:false,reason:"Posición de punto muerto o singularidad: velocidades y aceleraciones angulares no evaluables."};
 const wc=velocities.first,wd=velocities.second;
 const aA=add(mul(J(b),alpha),mul(b,-omega*omega));
 const rhs=add(mul(aA,-1),add(mul(p.cVec,wc*wc),mul(p.dVec,-wd*wd)));
 const accels=solve(u,v,rhs,scale);
 const ac=accels.first,ad=accels.second;
 const vB=mul(J(p.dVec),wd);
 const aB=add(mul(J(p.dVec),ad),mul(p.dVec,-wd*wd));
 const pointVelocity=add(vA,mul(J(pointRelative),wc));
 const pointAcceleration=add(aA,add(mul(J(pointRelative),ac),mul(pointRelative,-wc*wc)));
 return {...p,pointP,pointRelative,pointVelocityMmPerS:pointVelocity,pointAccelerationMmPerS2:pointAcceleration,kinematicsEvaluable:true,inputAngularVelocityRadPerS:omega,inputAngularAccelerationRadPerS2:alpha,
  couplerAngularVelocityRadPerS:wc,outputAngularVelocityRadPerS:wd,couplerAngularAccelerationRadPerS2:ac,
  outputAngularAccelerationRadPerS2:ad,couplerPointVelocityMmPerS:vB,couplerPointAccelerationMmPerS2:aB,
  inputPointVelocityMmPerS:vA,inputPointAccelerationMmPerS2:aA};
}
export function analyzeFourBar(source){
 const ground=valid(source.groundMm,"eslabón fijo O₂O₄");
 const input=valid(source.inputMm,"manivela O₂A");
 const coupler=valid(source.couplerMm,"acoplador AB");
 const output=valid(source.outputMm,"balancín O₄B");
 const angle=valid(source.inputAngleDeg,"ángulo de entrada");
 const rpm=valid(source.speedRPM,"velocidad de entrada");
 const alpha=valid(source.angularAccelerationRadS2??0,"aceleración angular");
 const branch=source.branch==="crossed"?-1:source.branch==="open"?1:null;
 if(!branch)throw Error("Selecciona una configuración geométrica abierta o cruzada.");
 if([ground,input,coupler,output].some(n=>n<=0))throw Error("Todas las longitudes deben ser mayores que cero.");
 if(Math.max(...[ground,input,coupler,output])/Math.min(...[ground,input,coupler,output])>1e6)throw Error("La relación entre longitudes excede el rango numérico confiable.");
 if([ground,input,coupler,output].some(n=>n>1e9)||Math.abs(angle)>1e9||Math.abs(rpm)>1e7||Math.abs(alpha)>1e8)throw Error("Valores fuera de los límites numéricos del modelo.");
 const lengths=[ground,input,coupler,output].sort((a,b)=>a-b);
 const grashofDelta=lengths[0]+lengths[3]-(lengths[1]+lengths[2]);
 const tol=1e-9*Math.max(...lengths);
 const grashof=grashofDelta<-tol?"GRASHOF":grashofDelta>tol?"NO GRASHOF":"CASO LÍMITE";
 const theta=((angle%360)+360)%360,omega=rpm*2*Math.PI/60;
 const pointAlongMm=source.couplerPointAlongMm==null?coupler/2:valid(source.couplerPointAlongMm,"punto P: distancia sobre AB");
 const pointOffsetMm=source.couplerPointOffsetMm==null?0:valid(source.couplerPointOffsetMm,"punto P: desplazamiento normal");
 if(Math.max(Math.abs(pointAlongMm),Math.abs(pointOffsetMm))>1e9)throw Error("Coordenadas del punto P fuera del intervalo numérico seguro.");
 const config={ground,input,coupler,output,branch,pointAlongMm,pointOffsetMm};
 const current=at(config,theta,omega,alpha);
 if(!current.valid)throw Error(current.reason);
 const diagram=Array.from({length:721},(_,i)=>at(config,i/2,omega,alpha));
 const closedCount=diagram.filter(p=>p.valid).length;
 const singularCount=diagram.filter(p=>p.valid&&!p.kinematicsEvaluable).length;
 const fullRotation=closedCount===diagram.length;
 const warnings=[
  "Incluye punto P rígidamente asociado al acoplador (coordenadas a lo largo y normal a AB); sus velocidades y aceleraciones se calculan por relaciones de cuerpo rígido. No es trayectoria con deformación.",
  "Cinemática de eslabones rígidos en plano, pasadores ideales y pivotes fijos O₂ y O₄. No se evalúan fuerzas, resistencia, torque, interferencias ni vida útil.",
  "Las ramas abierta y cruzada se distinguen por el lado de la línea A–O₄ donde está B. La gráfica conserva esa rama y no modela cambios de ensamblaje.",
  "Los gráficos recorren ángulos manteniendo RPM y α como parámetros instantáneos; con α distinto de cero NO representan una simulación temporal.",
  "La condición de Grashof por longitudes no garantiza que específicamente el eslabón de entrada gire libremente en todas las configuraciones; revisar el barrido de 360°."
 ];
 if(!fullRotation)warnings.unshift("La manivela de entrada NO puede completar 360° con estas longitudes y esta configuración. El diagrama omite posiciones sin cierre.");
 if(singularCount||!current.kinematicsEvaluable)warnings.unshift("Existen posiciones singulares: cerca del punto muerto las velocidades y aceleraciones pueden divergir o dejar de ser evaluables.");
 return {
  input:{groundMm:ground,inputMm:input,couplerMm:coupler,outputMm:output,inputAngleDeg:theta,speedRPM:rpm,angularAccelerationRadS2:alpha,branch:source.branch,couplerPointAlongMm:pointAlongMm,couplerPointOffsetMm:pointOffsetMm},
  current,
  geometry:{grashof,grashofDeltaMm:grashofDelta,fullRotationGeometricallyPossible:fullRotation,validSamples:closedCount,totalSamples:diagram.length,singularSamples:singularCount,angularSpeedRadPerS:omega,periodS:rpm===0?null:60/Math.abs(rpm)},
  diagram,
  status:current.kinematicsEvaluable?"CINEMÁTICA CALCULADA · RESISTENCIA NO EVALUADA":"POSICIÓN CALCULADA · CINEMÁTICA NO EVALUABLE",
  warnings
 };
}
