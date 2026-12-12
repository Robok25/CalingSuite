const finite=(v,name)=>{const n=Number(v);if(!Number.isFinite(n))throw new Error(`${name} debe ser un número finito.`);return n;};
const positive=(v,name)=>{const n=finite(v,name);if(n<=0)throw new Error(`${name} debe ser mayor que cero.`);return n;};

// Shigley's Mechanical Engineering Design, 8th ed., Table 14-2.
// 20-degree, full-depth involute Lewis form factor Y (module form).
const LEWIS_20_FULL_DEPTH = [
  [12,0.245],[13,0.261],[14,0.277],[15,0.290],[16,0.296],
  [17,0.303],[18,0.309],[19,0.314],[20,0.322],[21,0.328],
  [22,0.331],[24,0.337],[26,0.346],[28,0.353],[30,0.359],
  [34,0.371],[38,0.384],[43,0.397],[50,0.409],[60,0.422],
  [75,0.435],[100,0.447],[150,0.460],[300,0.472],[400,0.480]
];

export function lewisFormFactor20FullDepth(teeth){
  if(!Number.isFinite(teeth)||teeth<12)return null;
  if(teeth>400)return 0.485; // rack limit in Table 14-2
  for(let i=0;i<LEWIS_20_FULL_DEPTH.length-1;i++){
    const [z0,y0]=LEWIS_20_FULL_DEPTH[i];
    const [z1,y1]=LEWIS_20_FULL_DEPTH[i+1];
    if(teeth<=z1)return y0+(teeth-z0)*(y1-y0)/(z1-z0);
  }
  return null;
}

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
  const Y1=lewisFormFactor20FullDepth(z1),Y2=lewisFormFactor20FullDepth(z2);
  const K=serviceFactor*dynamicFactor*loadDistributionFactor;
  const designTangential=tangential*K;
  const bendingStress1=Y1===null?null:designTangential/(faceWidth*module*Y1);
  const bendingStress2=Y2===null?null:designTangential/(faceWidth*module*Y2);
  const allowable1=input.allowableBendingPinion===""||input.allowableBendingPinion==null?null:positive(input.allowableBendingPinion,"Esfuerzo admisible del piñón");
  const allowable2=input.allowableBendingGear===""||input.allowableBendingGear==null?null:positive(input.allowableBendingGear,"Esfuerzo admisible de la rueda");
  const fs1=allowable1===null||bendingStress1===null?null:allowable1/bendingStress1;
  const fs2=allowable2===null||bendingStress2===null?null:allowable2/bendingStress2;
  const requiredFS=positive(input.requiredSafetyFactor??1.5,"Factor de seguridad a flexión requerido");\n  const requiredContactFS=positive(input.requiredContactSafetyFactor??requiredFS,"Factor de seguridad superficial requerido");
  // AGMA 2101-D04 contact-stress equation for external spur gears (SI).
  const E1=input.elasticModulusPinion===""||input.elasticModulusPinion==null?null:positive(input.elasticModulusPinion,"Módulo de elasticidad del piñón");
  const E2=input.elasticModulusGear===""||input.elasticModulusGear==null?null:positive(input.elasticModulusGear,"Módulo de elasticidad de la rueda");
  const nu1=input.poissonPinion===""||input.poissonPinion==null?null:finite(input.poissonPinion,"Poisson del piñón");
  const nu2=input.poissonGear===""||input.poissonGear==null?null:finite(input.poissonGear,"Poisson de la rueda");
  if(nu1!==null&&(nu1<=0||nu1>=0.5))throw new Error("Poisson del piñón debe estar entre 0 y 0.5.");
  if(nu2!==null&&(nu2<=0||nu2>=0.5))throw new Error("Poisson de la rueda debe estar entre 0 y 0.5.");
  const allowableContact1=input.allowableContactPinion===""||input.allowableContactPinion==null?null:positive(input.allowableContactPinion,"Esfuerzo admisible de contacto del piñón");
  const allowableContact2=input.allowableContactGear===""||input.allowableContactGear==null?null:positive(input.allowableContactGear,"Esfuerzo admisible de contacto de la rueda");
  const sizeFactor=positive(input.contactSizeFactor??1,"Factor de tamaño de contacto");
  const surfaceFactor=positive(input.surfaceConditionFactor??1,"Factor de condición superficial");
  const contactGeometry=Math.cos(alpha)*Math.sin(alpha)/2*(ratio/(ratio+1));
  const elasticComplete=E1!==null&&E2!==null&&nu1!==null&&nu2!==null;
  const elasticCoefficient=elasticComplete?Math.sqrt(1/(Math.PI*((1-nu1**2)/E1+(1-nu2**2)/E2))):null;
  const contactStress=elasticComplete&&contactRatio>=1&&contactRatio<=2?elasticCoefficient*Math.sqrt((tangential*K*sizeFactor)/(pitch1*faceWidth)*surfaceFactor/contactGeometry):null;
  const contactEvaluable=contactStress!==null&&allowableContact1!==null&&allowableContact2!==null;
  const contactFSPinion=contactEvaluable?allowableContact1/contactStress:null;
  const contactFSGear=contactEvaluable?allowableContact2/contactStress:null;
  const bendingEvaluable=allowable1!==null&&allowable2!==null&&Number.isFinite(bendingStress1)&&Number.isFinite(bendingStress2);
  const checks={
    contactRatio:contactRatio>=1,
    undercut:!undercutRisk1&&!undercutRisk2,
    bending:bendingEvaluable?(fs1>=requiredFS&&fs2>=requiredFS):null,
    contact:contactEvaluable?(contactFSPinion>=requiredContactFS&&contactFSGear>=requiredContactFS):null
  };
  const warnings=[];
  if(undercutRisk1||undercutRisk2)warnings.push(`Riesgo geométrico de socavado: dientes mínimos aproximados ${minTeeth.toFixed(1)} para perfil estándar 20°.`);
  if(contactRatio<1)warnings.push("La relación de contacto calculada es menor que 1; la geometría no mantiene contacto continuo ideal.");
  if(Y1===null||Y2===null)warnings.push("Flexión Lewis no evaluable: la tabla de referencia cubre de 12 dientes a cremallera; no se extrapola por debajo de 12 dientes.");
  if(!bendingEvaluable)warnings.push("Resistencia a flexión no evaluable: introduce esfuerzos admisibles para ambos engranes y confirma que sus factores Lewis estén dentro del intervalo tabulado.");
  if(contactRatio<1||contactRatio>2)warnings.push("La metodología AGMA de contacto no aplica a esta relación de contacto; se requiere revisar la geometría del perfil.");
  if(!elasticComplete)warnings.push("Esfuerzo de contacto AGMA no evaluable: introduce E y Poisson para ambos engranes.");
  else if(allowableContact1===null||allowableContact2===null)warnings.push("Factor de seguridad superficial no evaluable: introduce los esfuerzos admisibles de contacto de ambos engranes, respaldados por material, dureza, tratamiento y vida.");
  warnings.push("La verificación superficial implementa el esfuerzo de contacto AGMA fundamental; los admisibles de contacto son datos introducidos y aún no incorporan automáticamente factores de vida, dureza, temperatura ni confiabilidad.");
  warnings.push("La ecuación Lewis es una estimación preliminar; no sustituye AGMA/ISO 6336 ni incluye fatiga, picadura, scuffing, lubricación, calidad real, error de montaje o concentración en raíz.");
  return {
    geometry:{ratio,pitch1,pitch2,base1,base2,outside1,outside2,root1,root2,centerDistance,contactRatio,minTeeth,undercutRisk1,undercutRisk2},
    kinematics:{inputRPM,outputRPM,torque1,torque2,pitchVelocity},
    forces:{tangential,radial,axial:0,designTangential},
    bending:{Y1,Y2,stressPinion:bendingStress1,stressGear:bendingStress2,allowablePinion:allowable1,allowableGear:allowable2,fsPinion:fs1,fsGear:fs2,requiredFS,K},
    contact:{geometryFactor:contactGeometry,elasticCoefficient,stress:contactStress,allowablePinion:allowableContact1,allowableGear:allowableContact2,fsPinion:contactFSPinion,fsGear:contactFSGear,requiredFS:requiredContactFS,sizeFactor,surfaceFactor,evaluable:contactEvaluable},
    checks,warnings,bendingEvaluable,passes:Object.values(checks).every(v=>v===true)
  };
}
