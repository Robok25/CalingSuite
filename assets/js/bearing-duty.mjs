// ISO 281 basic rating life with discrete variable dynamic-equivalent-load and RPM states.
// Revolutions weighting: Peq^p = sum(Pi^p * ni * ti) / sum(ni * ti).
// Original references: SKF bearing design, variable operating conditions (Load carrying capacity and life).
// Values Pi MUST already be catalog-equivalent dynamic bearing loads, not raw radial+axial loads.
export function calculateBearingDutyCycle({segments,exponent=3,capacityN}={}){
 const finite=(v,name)=>{
  if(v===null||v===undefined||v===""||!Number.isFinite(Number(v)))throw Error("Introduce un valor válido para "+name+".");
  return Number(v);
 };
 const p=finite(exponent,"exponente de vida");
 if(p!==3&&Math.abs(p-10/3)>1e-12)throw Error("El exponente de vida debe ser 3 (bolas) o 10/3 (rodillos).");
 if(!Array.isArray(segments)||segments.length<1||segments.length>30)throw Error("Define entre 1 y 30 etapas de operación.");
 const samples=segments.map((s,i)=>{
  const P=finite(s.dynamicEquivalentLoadN,"carga dinámica equivalente P de etapa "+(i+1));
  const n=finite(s.rpm,"rpm de etapa "+(i+1)),t=finite(s.timeFraction,"duración relativa de etapa "+(i+1));
  if(P<0||n<0||t<=0)throw Error("Cada etapa requiere P ≥ 0, rpm ≥ 0 y una duración positiva.");
  return {index:i+1,dynamicEquivalentLoadN:P,rpm:n,timeFraction:t};
 });
 const totalTime=samples.reduce((s,x)=>s+x.timeFraction,0);
 const revWeight=samples.reduce((s,x)=>s+x.rpm*x.timeFraction,0);
 if(!(revWeight>0)||!Number.isFinite(totalTime))throw Error("Debe existir al menos una etapa con rotación positiva.");
 const meanRPM=revWeight/totalTime;
 const equivalentLoadN=Math.pow(samples.reduce((s,x)=>s+Math.pow(x.dynamicEquivalentLoadN,p)*x.rpm*x.timeFraction,0)/revWeight,1/p);
 if(!Number.isFinite(equivalentLoadN))throw Error("Carga dinámica equivalente no representable numéricamente.");
 const result={segments:samples,exponent:p,meanRPM,equivalentLoadN,maxRPM:Math.max(...samples.map(x=>x.rpm)),maxEquivalentLoadN:Math.max(...samples.map(x=>x.dynamicEquivalentLoadN)),normalizedTimeShares:samples.map(x=>x.timeFraction/totalTime)};
 if(capacityN!==undefined){
  const C=finite(capacityN,"capacidad dinámica C");
  if(C<=0)throw Error("La capacidad dinámica C debe ser positiva.");
  result.capacityN=C;
  result.lifeMillionRevs=equivalentLoadN>0?Math.pow(C/equivalentLoadN,p):Infinity;
  result.lifeHours=result.lifeMillionRevs*1e6/(60*meanRPM);
 }
 return result;
}
