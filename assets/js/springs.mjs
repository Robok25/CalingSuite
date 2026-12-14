const finite=(v,n)=>{const x=Number(v);if(!Number.isFinite(x))throw new Error(`${n} debe ser un número válido.`);return x;};
const positive=(v,n)=>{const x=finite(v,n);if(x<=0)throw new Error(`${n} debe ser mayor que cero.`);return x;};
const END_TYPES={
 plain:{label:"Extremos simples",endCoils:0,solidOffset:1,pitch:(L,d,na,nt)=>(L-d)/na},
 "plain-ground":{label:"Extremos simples rectificados",endCoils:1,solidOffset:0,pitch:(L,d,na,nt)=>L/nt},
 squared:{label:"Cerrado / escuadrado",endCoils:2,solidOffset:1,pitch:(L,d,na,nt)=>(L-3*d)/na},
 "squared-ground":{label:"Cerrado, escuadrado y rectificado",endCoils:2,solidOffset:0,pitch:(L,d,na,nt)=>(L-2*d)/na}
};
const SUPPORTS={
 "fixed-fixed":{label:"Apoyada entre dos superficies planas",alpha:.5},
 "fixed-pivot":{label:"Un extremo fijo y otro articulado",alpha:.707},
 "pivot-pivot":{label:"Ambos extremos articulados",alpha:1},
 "fixed-free":{label:"Un extremo fijo y otro libre",alpha:2}
};
export function calculateCompressionSpring(input){
 const d=positive(input.wireDiameterMm,"Diámetro de alambre");
 const Do=positive(input.outerDiameterMm,"Diámetro exterior");
 const D=Do-d,Di=Do-2*d;
 if(D<=0||Di<=0)throw new Error("El diámetro exterior debe ser mayor que dos veces el diámetro de alambre.");
 const Na=positive(input.activeCoils,"Número de espiras activas");
 if(!Number.isInteger(Na)||Na<2)throw new Error("El número de espiras activas debe ser un entero igual o mayor que 2.");
 const L0=positive(input.freeLengthMm,"Longitud libre");
 const Lw=positive(input.workingLengthMm,"Longitud instalada");
 if(Lw>=L0)throw new Error("La longitud instalada debe ser menor que la longitud libre para generar compresión.");
 const G=positive(input.shearModulusMPa??79300,"Módulo de rigidez G");
 const E=positive(input.elasticModulusMPa??206000,"Módulo elástico E");
 if(E<=G)throw new Error("El módulo elástico E debe ser mayor que el módulo de rigidez G.");
 const targetFS=positive(input.targetSafetyFactor??1.2,"Factor de seguridad objetivo");
 const A=positive(input.tensileA,"Constante A del material");
 const m=positive(input.tensileExponent,"Exponente m del material");
 const shearYieldRatio=positive(input.shearYieldRatio,"Relación de fluencia a tracción");
 const end=END_TYPES[input.endType??"squared-ground"];
 if(!end)throw new Error("Tipo de extremos no reconocido.");
 const support=SUPPORTS[input.supportCondition??"fixed-fixed"];
 if(!support)throw new Error("Condición de apoyo no reconocida.");
 const C=D/d,Nt=Na+end.endCoils,Ls=d*(Nt+end.solidOffset),pitch=end.pitch(L0,d,Na,Nt);
 if(!(pitch>d))throw new Error("La longitud libre no permite un paso mayor que el diámetro del alambre para los extremos seleccionados.");
 if(Lw<=Ls)throw new Error("La longitud instalada alcanza o supera la altura sólida: las espiras estarían en contacto.");
 const compression=L0-Lw,springRate=G*d**4/(8*D**3*Na),force=springRate*compression,forceAtSolid=springRate*(L0-Ls);
 const wahl=(4*C-1)/(4*C-4)+.615/C;
 const stress=wahl*8*force*D/(Math.PI*d**3),stressAtSolid=wahl*8*forceAtSolid*D/(Math.PI*d**3);
 const Sut=A/Math.pow(d,m),shearYield=shearYieldRatio*Sut,safetyFactor=shearYield/stress,safetyFactorAtSolid=shearYield/stressAtSolid;
 const slenderness=L0/D,criticalSlenderness=(Math.PI/support.alpha)*Math.sqrt(2*(E-G)/(2*G+E)),bucklingRisk=slenderness>=criticalSlenderness;
 const clearance=Lw-Ls,reserveRatio=clearance/compression,energyJ=.5*springRate*compression**2/1000;
 const springIndexValid=C>=4&&C<=12,standardGeometryApplicable=d<=20&&Na>=2&&springIndexValid;
 const materialRangeValid=(input.materialMinWireMm==null||input.materialMaxWireMm==null)||(d>=Number(input.materialMinWireMm)&&d<=Number(input.materialMaxWireMm));
 const staticPass=safetyFactorAtSolid>=targetFS;
 let fatigue=null;
 if(input.fatigueEnabled===true){
  const Fmin=finite(input.fatigueMinForceN,"fuerza cíclica mínima"),Fmax=finite(input.fatigueMaxForceN,"fuerza cíclica máxima");
  if(Fmin<0||Fmax<=Fmin)throw new Error("La fuerza máxima cíclica debe superar a la mínima y ambas deben ser no negativas.");
  if(Fmax>=forceAtSolid)throw new Error("La fuerza máxima cíclica no debe alcanzar la altura sólida.");
  const tauMin=wahl*8*Fmin*D/(Math.PI*d**3),tauMax=wahl*8*Fmax*D/(Math.PI*d**3);
  const tauMean=(tauMax+tauMin)/2,tauAlternating=(tauMax-tauMin)/2;
  const staticAtPeakSafety=shearYield/tauMax,staticAtPeakPass=staticAtPeakSafety>=targetFS;
  const enduranceAvailable=input.fatigueEnduranceShearMPa!==""&&input.fatigueEnduranceShearMPa!=null;
  const ultimateAvailable=input.fatigueUltimateShearMPa!==""&&input.fatigueUltimateShearMPa!=null;
  if(enduranceAvailable&&ultimateAvailable){
   const Sse=positive(input.fatigueEnduranceShearMPa,"resistencia alternante en cortante Sse");
   const Ssu=positive(input.fatigueUltimateShearMPa,"resistencia última en cortante Ssu");
   const factor=1/(tauAlternating/Sse+tauMean/Ssu);
   fatigue={evaluated:true,minimumForceN:Fmin,maximumForceN:Fmax,minStressMPa:tauMin,maxStressMPa:tauMax,meanStressMPa:tauMean,amplitudeStressMPa:tauAlternating,enduranceShearMPa:Sse,ultimateShearMPa:Ssu,goodmanFactor:factor,staticAtPeakSafety,staticAtPeakPass,passes:factor>=targetFS&&staticAtPeakPass};
  }else{
   fatigue={evaluated:false,reason:"Faltan resistencias en cortante Sse y Ssu documentadas para la vida y estado superficial requeridos.",minimumForceN:Fmin,maximumForceN:Fmax,minStressMPa:tauMin,maxStressMPa:tauMax,meanStressMPa:tauMean,amplitudeStressMPa:tauAlternating,staticAtPeakSafety,staticAtPeakPass,passes:null};
  }
 }
 const preliminaryPass=staticPass&&!bucklingRisk&&clearance>0;
 const overallPass=standardGeometryApplicable&&materialRangeValid?(fatigue&&!fatigue.evaluated?null:(preliminaryPass&&(fatigue?fatigue.passes:true))):null;
 const warnings=[];
 if(!springIndexValid)warnings.push("Índice de resorte fuera del intervalo 4–12 de referencia para resortes cilíndricos de alambre redondo; revisar fabricación y método.");
 if(d>20)warnings.push("Diámetro de alambre fuera del alcance indicado para resortes conformados en frío en EN 13906-1.");
 if(!materialRangeValid)warnings.push("Diámetro de alambre fuera del intervalo de la correlación de resistencia del material seleccionado; no se evalúa el cumplimiento global.");
 if(!staticPass)warnings.push("NO CUMPLE · El factor de seguridad estático a altura sólida es inferior al objetivo indicado.");
 if(bucklingRisk)warnings.push("RIESGO DE PANDEO · La esbeltez supera el límite de cribado para la condición de apoyo seleccionada.");
 if(reserveRatio<.15)warnings.push("Reserva de recorrido inferior al 15% de la compresión de trabajo; revisar tolerancias y sobrecarrera.");
 if(fatigue){
  if(!fatigue.evaluated)warnings.push("FATIGA NO EVALUABLE: "+fatigue.reason);
  else if(!fatigue.passes)warnings.push("NO CUMPLE · Factor Goodman o fluencia máxima en ciclo inferior al FS objetivo.");
  else warnings.push("Fatiga Goodman · cribado preliminar con Sse/Ssu documentados por el usuario; NO equivale a vida por curva S-N, fiabilidad ni ensayo de lote.");
 }else warnings.push("Fatiga NO EVALUADA: habilita el ciclo de fuerza en Avanzado si el resorte trabajará repetidamente.");
 warnings.push("Relajación, temperatura, corrosión, resonancia, ciclo de vida S-N y vida dinámica detallada NO EVALUADAS.");
 return {
  geometry:{wireDiameterMm:d,outerDiameterMm:Do,meanDiameterMm:D,innerDiameterMm:Di,springIndex:C,activeCoils:Na,totalCoils:Nt,endCoils:end.endCoils,endType:end.label,pitchMm:pitch,freeLengthMm:L0,workingLengthMm:Lw,solidHeightMm:Ls,clearanceMm:clearance,compressionMm:compression},
  material:{shearModulusMPa:G,elasticModulusMPa:E,tensileStrengthMPa:Sut,shearYieldMPa:shearYield,shearYieldRatio},
  performance:{springRateNPerMm:springRate,forceN:force,forceAtSolidN:forceAtSolid,wahlFactor:wahl,shearStressMPa:stress,shearStressAtSolidMPa:stressAtSolid,safetyFactor,safetyFactorAtSolid,targetSafetyFactor:targetFS,storedEnergyJ:energyJ},
  fatigue,
  stability:{supportCondition:support.label,slenderness,criticalSlenderness,bucklingRisk},
  checks:{springIndexValid,standardGeometryApplicable,materialRangeValid,staticPass,fatiguePass:fatigue?fatigue.passes:null,bucklingPass:!bucklingRisk,overallPass,reserveRatio,reserveRecommended:reserveRatio>=.15},
  warnings,status:overallPass===null?"NO EVALUABLE · GEOMETRÍA O MATERIAL FUERA DE RANGO":overallPass?"CUMPLE · VERIFICACIÓN PARCIAL":"NO CUMPLE · VERIFICACIÓN PARCIAL"
 };
}
export const springMaterialCatalog=[
 {id:"A228",name:"Alambre musical · ASTM A228",A:2060,m:.163,shearYieldRatio:.45,G:79300,E:206000,minWireMm:.1,maxWireMm:6.5,range:"0.10–6.5 mm",group:"Acero al carbono estirado en frío"},
 {id:"A229",name:"Alambre templado en aceite · ASTM A229",A:1610,m:.193,shearYieldRatio:.45,G:79300,E:206000,minWireMm:.5,maxWireMm:12.7,range:"0.5–12.7 mm",group:"Acero al carbono estirado en frío"},
 {id:"A227",name:"Alambre duro estirado · ASTM A227",A:1510,m:.201,shearYieldRatio:.45,G:79300,E:206000,minWireMm:.7,maxWireMm:12.7,range:"0.7–12.7 mm",group:"Acero al carbono estirado en frío"},
 {id:"A232",name:"Cromo-vanadio · ASTM A232",A:1790,m:.155,shearYieldRatio:.50,G:79300,E:206000,minWireMm:.8,maxWireMm:11.1,range:"0.8–11.1 mm",group:"Acero aleado templado y revenido"},
 {id:"A401",name:"Cromo-silicio · ASTM A401",A:1960,m:.091,shearYieldRatio:.50,G:79300,E:206000,minWireMm:1.6,maxWireMm:9.5,range:"1.6–9.5 mm",group:"Acero aleado templado y revenido"}
];
