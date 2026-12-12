const finite=(v,name)=>{const n=Number(v);if(!Number.isFinite(n))throw new Error(`${name} debe ser un número finito.`);return n;};
const positive=(v,name)=>{const n=finite(v,name);if(n<=0)throw new Error(`${name} debe ser mayor que cero.`);return n;};
export function calculateSpurGearPair(input){
  const powerKW=positive(input.powerKW,"Potencia");
  const inputRPM=positive(input.inputRPM,"Velocidad de entrada");
  const z1=positive(input.pinonTeeth,"Número de dientes del piñón");
  const z2=positive(input.gearTeeth,"Número de dientes de la rueda");
  const module=positive(input.module,"Módulo");
  const faceWidth=positive(input.faceWidth,"Ancho de cara");
  const pressureAngle=positive(input.pressureAngleDeg??20,"Ángulo de presión");
  const serviceFactor=positive(input.serviceFactor??1,"Factor de servicio");
  const dynamicFactor=positive(input.dynamicFactor??1,"Factor dinámico");
  const loadDistributionFactor=positive(input.loadDistributionFactor??1,"Factor de distribución");
  if(!Number.isInteger(z1)||!Number.isInteger(z2))throw new Error("El número de dientes debe ser entero.");
  if(z1<6||z2<6)throw new Error("El modelo requiere al menos 6 dientes por engrane.");
  if(module>50||module<0.1)throw new Error("El módulo debe estar entre 0.1 y 50 mm.");
  if(faceWidth<module||faceWidth>20*module)throw new Error("El ancho de cara debe estar entre 1 y 20 veces el módulo.");
  if(pressureAngle!==20)throw new Error("Esta primera versión de resistencia Lewis está limitada a perfil estándar de 20°. Usa 20° para evaluar flexión.");
  const alpha=pressureAngle*Math.PI/180,ratio=z2/z1;
  const pitch1=module*z1,pitch2=module*z2;
  const base1=pitch1*Math.cos(alpha),base2=pitch2*Math.cos(alpha);
  const addendum=module,dedendum=1.25*module;
  const root1=pitch1-2*dedendum,root2=pitch2-2*dedendum;
  if(root1<=0||root2<=0)throw new Error("El diámetro de raíz calculado no es físico.");
  const outside1=pitch1+2*addendum,outside2=pitch2+2*addendum;
  const centerDistance=(pitch1+pitch2)/2;
  const torque1=9550*powerKW/inputRPM;
  const outputRPM=inputRPM/ratio,torque2=torque1*ratio;
  const tangential=2*torque1*1000/pitch1;
  const radial=tangential*Math.tan(alpha);
  const pitchVelocity=Math.PI*(pitch1/1000)*inputRPM/60;
  const pathOfContact=Math.sqrt(Math.max(0,(outside1/2)**2-(base1/2)**2))+Math.sqrt(Math.max(0,(outside2/2)**2-(base2/2)**2))-centerDistance*Math.sin(alpha);
  const basePitch=Math.PI*module*Math.cos(alpha);
  const contactRatio=pathOfContact/basePitch;
  const minTeeth=2/(Math.sin(alpha)**2);
  const undercutRisk1=z1<minTeeth,undercutRisk2=z2<minTeeth;
  const Y1=0.484-2.87/z1,Y2=0.484-2.87/z2;
  const K=serviceFactor*dynamicFactor*loadDistributionFactor;
  const designTangential=tangential*K;
  const bendingStress1=Y1>0?designTangential/(faceWidth*module*Y1):Infinity;
  const bendingStress2=Y2>0?designTangential/(faceWidth*module*Y2):Infinity;
  const allowable1=input.allowableBendingPinion===""||input.allowableBendingPinion==null?null:positive(input.allowableBendingPinion,"Esfuerzo admisible del piñón");
  const allowable2=input.allowableBendingGear===""||input.allowableBendingGear==null?null:positive(input.allowableBendingGear,"Esfuerzo admisible de la rueda");
  const fs1=allowable1===null?null:allowable1/bendingStress1;
  const fs2=allowable2===null?null:allowable2/bendingStress2;
  const requiredFS=positive(input.requiredSafetyFactor??1.5,"Factor de seguridad requerido");
  const bendingEvaluable=allowable1!==null&&allowable2!==null&&Number.isFinite(bendingStress1)&&Number.isFinite(bendingStress2);
  const checks={
    contactRatio:contactRatio>=1,
    undercut:!undercutRisk1&&!undercutRisk2,
    bending:bendingEvaluable?(fs1>=requiredFS&&fs2>=requiredFS):null
  };
  const warnings=[];
  if(undercutRisk1||undercutRisk2)warnings.push(`Riesgo geométrico de socavado: dientes mínimos aproximados ${minTeeth.toFixed(1)} para perfil estándar 20°.`);
  if(contactRatio<1)warnings.push("La relación de contacto calculada es menor que 1; la geometría no mantiene contacto continuo ideal.");
  if(!bendingEvaluable)warnings.push("Resistencia a flexión no evaluable: introduce esfuerzos admisibles de flexión para ambos engranes.");
  warnings.push("La ecuación Lewis es una estimación preliminar; no sustituye AGMA/ISO 6336 ni incluye fatiga, picadura, scuffing, lubricación, calidad real, error de montaje o concentración en raíz.");
  return {
    geometry:{ratio,pitch1,pitch2,base1,base2,outside1,outside2,root1,root2,centerDistance,contactRatio,minTeeth,undercutRisk1,undercutRisk2},
    kinematics:{inputRPM,outputRPM,torque1,torque2,pitchVelocity},
    forces:{tangential,radial,axial:0,designTangential},
    bending:{Y1,Y2,stressPinion:bendingStress1,stressGear:bendingStress2,allowablePinion:allowable1,allowableGear:allowable2,fsPinion:fs1,fsGear:fs2,requiredFS,K},
    checks,warnings,bendingEvaluable,passes:Object.values(checks).every(v=>v===true)
  };
}
