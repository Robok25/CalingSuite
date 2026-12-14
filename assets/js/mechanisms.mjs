// Módulo 10 · biela-manivela en línea. Movimiento plano, conjunto rígido, sin holguras.
// Redondeo exclusivo de presentación: evita "-0.000" sin alterar la física.
export const formatMechanismNumber=(value,decimals=2)=>{const rounded=Number(Number(value).toFixed(decimals));return (rounded===0?0:rounded).toLocaleString("es-MX",{minimumFractionDigits:decimals,maximumFractionDigits:decimals});};
const num=(v,label,nonnegative=false)=>{
 if(v===null||v===undefined||v===""||!Number.isFinite(Number(v))||(nonnegative&&Number(v)<0))
   throw new Error("Introduce un valor numérico válido para "+label+".");
 return Number(v);
};
const rad=Math.PI/180;
function stateAt(r,l,thetaDeg,omega,alpha){
 const t=thetaDeg*rad,s=Math.sin(t),c=Math.cos(t);
 const y=r*s,under=l*l-y*y;
 if(under<=0)throw new Error("Configuración singular: la longitud de biela debe superar el radio de manivela.");
 const q=Math.sqrt(under);
 const x=r*c+q;
 const dx=-r*s-(r*r*s*c)/q;
 const d2x=-r*c-r*r*(c*c-s*s)/q-(r**4*s*s*c*c)/(q**3);
 const beta=Math.asin(y/l);
 // beta > 0 cuando el pasador está por arriba del eje de la corredera.
 const betaPrime=r*c/q;
 const betaSecond=-r*s/q+(r**3*s*c*c)/(q**3);
 return {
  angleDeg:thetaDeg,crankPinXmm:r*c,crankPinYmm:y,sliderXmm:x,
  displacementFromTdcMm:r+l-x,connectingRodAngleDeg:beta/rad,
  sliderVelocityMmPerS:dx*omega,
  sliderAccelerationMmPerS2:d2x*omega*omega+dx*alpha,
  rodAngularVelocityRadPerS:betaPrime*omega,
  rodAngularAccelerationRadPerS2:betaSecond*omega*omega+betaPrime*alpha
 };
}
export function analyzeSliderCrank(input){
 const r=num(input.crankRadiusMm,"radio de manivela",true);
 const l=num(input.rodLengthMm,"longitud de biela",true);
 const theta=num(input.crankAngleDeg,"ángulo de manivela");
 const rpm=num(input.speedRPM,"velocidad de giro");
 const alpha=num(input.angularAccelerationRadS2??0,"aceleración angular");
 if(r<=0||l<=0)throw new Error("Las longitudes de manivela y biela deben ser mayores que cero.");
 if(l<=r)throw new Error("La longitud de biela debe ser mayor que el radio de manivela para permitir una vuelta completa sin singularidades.");
 if(Math.abs(theta)>1e9||Math.abs(rpm)>1e7||Math.abs(alpha)>1e8)throw new Error("Los valores introducidos exceden los límites numéricos de este modelo.");
 const phase=((theta%360)+360)%360;
 const omega=rpm*2*Math.PI/60;
 const current=stateAt(r,l,phase,omega,alpha);
 const stroke=2*r;
 // Diagrama de una vuelta usando la velocidad y aceleración angular INSTANTÁNEAS ingresadas.
 // Si alpha != 0, la gráfica representa una exploración a omega fijo, NO una historia temporal de velocidad variable.
 const diagram=Array.from({length:721},(_,i)=>stateAt(r,l,i/2,omega,alpha));
 const maxBy=(key)=>diagram.reduce((a,b)=>Math.abs(b[key])>Math.abs(a[key])?b:a);
 const maxVelocity=maxBy("sliderVelocityMmPerS"),maxAcceleration=maxBy("sliderAccelerationMmPerS2");
 return {
  input:{crankRadiusMm:r,rodLengthMm:l,crankAngleDeg:phase,speedRPM:rpm,angularAccelerationRadS2:alpha},
  kinematics:current,
  geometry:{strokeMm:stroke,rodCrankRatio:l/r,sliderAtTdcMm:l+r,sliderAtBdcMm:l-r,angularSpeedRadPerS:omega,cyclePeriodS:rpm===0?null:60/Math.abs(rpm)},
  extremes:{maxSampledAbsVelocityMmPerS:Math.abs(maxVelocity.sliderVelocityMmPerS),angleAtMaxVelocityDeg:maxVelocity.angleDeg,maxSampledAbsAccelerationMmPerS2:Math.abs(maxAcceleration.sliderAccelerationMmPerS2),angleAtMaxAccelerationDeg:maxAcceleration.angleDeg},
  diagram,
  status:"CINEMÁTICA CALCULADA · RESISTENCIA NO EVALUADA",
  warnings:[
    "Es un análisis cinemático geométrico, no una verificación de resistencia, fuerza, potencia o vida útil. NO EVALUABLE para aceptación mecánica.",
    "Hipótesis: biela y manivela rígidas, corredera colineal con el centro del cigüeñal, sin fricción, holguras ni desplazamiento lateral de guía.",
    "Las velocidades y aceleraciones de la curva representan el mismo valor instantáneo de RPM y aceleración angular aplicado a todos los ángulos. Si la velocidad varía durante el giro, la curva NO es una simulación temporal.",
    "Extremos obtenidos por muestreo de 0.5°; no se presentan como máximos analíticos exactos."
  ]
 };
}
