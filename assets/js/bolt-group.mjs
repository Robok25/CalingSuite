// Grupo rectangular de tornillos sometido a cortante y momento torsor EN SU PLANO.
// Método vectorial elástico: F_i = F_total/n + (Mz/J)·(-y_i, x_i); J=Σ(x_i²+y_i²).
// Reparto de corte entre pernos, NO resistencia de la placa, agujeros, roscas ni precarga.
export function analyzeRectangularBoltGroup(source){
 const numeric=(v,label)=>{
  if(v===null||v===undefined||v===""||!Number.isFinite(Number(v)))throw Error("Introduce un valor válido para "+label+".");
  return Number(v);
 };
 const rows=numeric(source.rows,"filas"),cols=numeric(source.cols,"columnas");
 if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||cols<1||rows*cols>1000)
  throw Error("Indica una cuadrícula de 1 a 1000 tornillos, con filas y columnas enteras.");
 const pitchXmm=numeric(source.pitchXmm??0,"separación horizontal"),pitchYmm=numeric(source.pitchYmm??0,"separación vertical");
 if(pitchXmm<0||pitchYmm<0||(cols>1&&pitchXmm===0)||(rows>1&&pitchYmm===0))
  throw Error("Las separaciones deben ser positivas en cada dirección con más de un tornillo.");
 const shearN=numeric(source.shearN,"fuerza cortante"),shearAngleDeg=numeric(source.shearAngleDeg??0,"dirección del corte");
 const momentNm=numeric(source.inPlaneMomentNm??0,"momento Mz");
 if(shearN<0)throw Error("Introduce una fuerza cortante no negativa y define su dirección mediante el ángulo.");
 if(Math.abs(shearAngleDeg)>1e9||Math.abs(momentNm)>1e12||Math.max(pitchXmm,pitchYmm)>1e9)
  throw Error("Parámetros del grupo fuera del intervalo numérico confiable.");
 const n=rows*cols,theta=shearAngleDeg*Math.PI/180,Fx=shearN*Math.cos(theta),Fy=shearN*Math.sin(theta);
 const points=[];
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)points.push({row:r+1,col:c+1,xMm:(c-(cols-1)/2)*pitchXmm,yMm:(r-(rows-1)/2)*pitchYmm});
 const polarSumMm2=points.reduce((s,p)=>s+p.xMm*p.xMm+p.yMm*p.yMm,0);
 if(momentNm!==0&&polarSumMm2===0)throw Error("Un tornillo único o grupo sin brazo de palanca no puede resistir el momento Mz en este modelo.");
 const boltLoads=points.map(p=>{
  const dx=momentNm===0?0:-momentNm*1000*p.yMm/polarSumMm2;
  const dy=momentNm===0?0:momentNm*1000*p.xMm/polarSumMm2;
  const fxN=Fx/n+dx,fyN=Fy/n+dy;
  return {...p,fxN,fyN,shearN:Math.hypot(fxN,fyN)};
 });
 const critical=boltLoads.reduce((a,b)=>b.shearN>a.shearN?b:a,boltLoads[0]);
 const sumX=boltLoads.reduce((s,b)=>s+b.fxN,0),sumY=boltLoads.reduce((s,b)=>s+b.fyN,0);
 const sumMz=boltLoads.reduce((s,b)=>s+(b.xMm*b.fyN-b.yMm*b.fxN),0)/1000;
 return {
  input:{rows,cols,pitchXmm,pitchYmm,shearN,shearAngleDeg,inPlaneMomentNm:momentNm},
  geometry:{count:n,polarSumMm2,centroidXmm:0,centroidYmm:0},
  boltLoads,critical,
  equilibrium:{forceXN:sumX,forceYN:sumY,momentNm:sumMz,errorForceXN:sumX-Fx,errorForceYN:sumY-Fy,errorMomentNm:sumMz-momentNm},
  warnings:[
   "Reparto elástico de cortante en grupo rectangular de tornillos idénticos en un plano; se supone placa rígida, deformaciones compatibles y cargas transmitidas sin deslizamiento fuera del modelo.",
   "Solo se calcula la fuerza cortante máxima por tornillo. No se evalúan aplastamiento del agujero, distancia al borde, desgarramiento, flexión de placa, capacidad de rosca, fatiga, precarga, fricción ni interacción de fuerzas fuera del plano.",
   "Un momento externo Mz debe ser el momento del sistema de fuerzas alrededor del centroide del grupo (incluyendo excentricidad). No introduzcas el mismo momento dos veces."
  ]
 };
}
