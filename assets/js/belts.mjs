const finite=(v,n)=>{const x=Number(v);if(!Number.isFinite(x))throw new Error(`${n} debe ser un número finito.`);return x;};
const positive=(v,n)=>{const x=finite(v,n);if(x<=0)throw new Error(`${n} debe ser mayor que cero.`);return x;};
const optionalPositive=(v,n)=>v===""||v==null?null:positive(v,n);

export function openBeltLength(centerMm,smallDatumMm,largeDatumMm){
 const C=positive(centerMm,"Distancia entre centros"),d=positive(smallDatumMm,"Diámetro de referencia menor"),D=positive(largeDatumMm,"Diámetro de referencia mayor");
 if(D<d)throw new Error("El diámetro mayor no puede ser menor que el diámetro menor.");
 if(C<=(D-d)/2)throw new Error("La distancia entre centros no permite una geometría abierta válida.");
 return 2*C+Math.PI/2*(D+d)+(D-d)**2/(4*C);
}
export function centerDistanceFromBeltLength(lengthMm,smallDatumMm,largeDatumMm){
 const L=positive(lengthMm,"Longitud de referencia"),d=positive(smallDatumMm,"Diámetro menor"),D=positive(largeDatumMm,"Diámetro mayor");
 if(D<d)throw new Error("El diámetro mayor no puede ser menor que el diámetro menor.");
 const K=L-Math.PI/2*(D+d),disc=K*K-2*(D-d)**2;
 if(disc<0)throw new Error("La longitud indicada no permite una distancia entre centros real.");
 const C=(K+Math.sqrt(disc))/4;
 if(C<=(D-d)/2)throw new Error("La distancia entre centros calculada no es válida.");
 return C;
}

const GATES_HP2={
 A:{K1:1.3948,K2:2.6198,K3:2.9043e-4,K4:.27041,Ksr:[0,.0249,.0499,.0748,.0995,.1245,.1495,.1741,.1992,.2240]},
 B:{K1:2.2149,K2:5.8478,K3:4.7867e-4,K4:.41948,Ksr:[0,.0556,.1113,.1670,.2222,.2779,.3336,.3887,.4447,.5000]},
 C:{K1:3.6653,K2:13.7060,K3:8.1326e-4,K4:.66836,Ksr:[0,.1303,.2608,.3914,.5208,.6514,.7819,.9110,1.0422,1.1719]},
 D:{K1:6.7891,K2:39.3520,K3:1.5676e-3,K4:1.18980,Ksr:[0,.3742,.7489,1.1239,1.4953,1.8703,2.2450,2.6156,2.9924,3.3648]}
};
const GATES_RATIO_RANGES=[[1.00,1.01],[1.02,1.03],[1.04,1.06],[1.07,1.08],[1.09,1.12],[1.13,1.16],[1.17,1.22],[1.23,1.32],[1.33,1.50],[1.51,Infinity]];
const GATES_ARC_FACTORS=[[0,1],[.1,.99],[.2,.97],[.3,.96],[.4,.94],[.5,.93],[.6,.91],[.7,.89],[.8,.87],[.9,.85],[1,.82],[1.1,.80]];
function gatesSpeedRatioFactor(profile,ratio){
 const i=GATES_RATIO_RANGES.findIndex(([lo,hi])=>ratio>=lo&&ratio<=hi);
 return i<0?null:GATES_HP2[profile].Ksr[i];
}
function gatesArcFactor(ratio){
 // Use the next higher tabulated (D-d)/C row: conservative, no optimistic interpolation.
 const row=GATES_ARC_FACTORS.find(([x])=>x>=ratio-1e-12);
 return row?.[1]??null;
}
export function calculateGatesHiPowerIIRating({profile,smallDatumMm,largeDatumMm,centerDistanceMm,inputRPM,datumLengthMm,lengthCorrectionFactor}){
 const p=GATES_HP2[profile];
 if(!p||!Number.isFinite(Number(datumLengthMm))||!Number.isFinite(Number(lengthCorrectionFactor)))return {evaluable:false,reason:"La sección o longitud no tiene parámetros Gates verificados para este cálculo."};
 const dDatum=positive(smallDatumMm,"Diámetro datum menor");
 const DDatum=positive(largeDatumMm,"Diámetro datum mayor");
 const C=positive(centerDistanceMm,"Distancia entre centros");
 const rpm=positive(inputRPM,"Velocidad de entrada");
 if(DDatum<dDatum)throw new Error("La polea mayor debe ser igual o mayor que la menor.");
 const ratio=DDatum/dDatum;
 const ksr=gatesSpeedRatioFactor(profile,ratio);
 const arcRatio=(DDatum-dDatum)/C;
 const kphi=gatesArcFactor(arcRatio);
 if(ksr===null)return {evaluable:false,reason:"La relación de velocidad queda fuera de los intervalos publicados en la tabla Gates D45."};
 if(kphi===null)return {evaluable:false,reason:"La geometría queda fuera del intervalo publicado en la tabla Gates D26."};
 // D34 uses pitch diameter. Gates D17 gives standard-depth A-section pitch diameter = datum + 0.25 in.
 const pitchDiameterIn=dDatum/25.4+(profile==="A"?.25:0);
 const r=rpm/1000;
 const k=p;
 const basicHP=pitchDiameterIn*r*(k.K1-k.K2/pitchDiameterIn-k.K3*(pitchDiameterIn*r)**2-k.K4*Math.log10(pitchDiameterIn*r));
 const ratioAdditionHP=ksr*r;
 const uncorrectedHP=basicHP+ratioAdditionHP;
 const lengthFactor=positive(lengthCorrectionFactor,"Factor de corrección por longitud");
 const ratedHPPerBelt=uncorrectedHP*kphi*lengthFactor;
 const ratedKWPerBelt=ratedHPPerBelt*.7457;
 if(!(ratedKWPerBelt>0))return {evaluable:false,reason:"La ecuación Gates no produjo una capacidad positiva para estas condiciones."};
 return {evaluable:true,profile,pitchDiameterIn,basicHP,ratioAdditionHP,uncorrectedHP,kSR:ksr,kPhi:kphi,kLength:lengthFactor,ratedHPPerBelt,ratedKWPerBelt,source:"Gates 14995-A, fórmula D34; tablas D17, D26, D40 y D45; factor KL de la referencia seleccionada, tabla 50."};
}

export function calculateVBeltDrive(input){
 const powerKW=positive(input.powerKW,"Potencia transmitida");
 const inputRPM=positive(input.inputRPM,"Velocidad de entrada");
 const smallDatumMm=positive(input.smallDatumMm,"Diámetro de referencia de polea menor");
 const largeDatumMm=positive(input.largeDatumMm,"Diámetro de referencia de polea mayor");
 if(largeDatumMm<smallDatumMm)throw new Error("El diámetro de la polea mayor debe ser igual o mayor que el de la menor.");
 const driverSheave=input.driverSheave??"small";
 if(!["small","large"].includes(driverSheave))throw new Error("Selecciona qué polea es motriz: menor o mayor.");
 const serviceFactor=positive(input.serviceFactor??1.3,"Factor de servicio");
 const beltCount=positive(input.beltCount??1,"Número de bandas");
 if(!Number.isInteger(beltCount)||beltCount>50)throw new Error("El número de bandas debe ser un entero entre 1 y 50.");
 const centerInput=optionalPositive(input.centerDistanceMm,"Distancia entre centros");
 const lengthInput=optionalPositive(input.beltLengthMm,"Longitud de referencia de banda");
 if(centerInput===null&&lengthInput===null)throw new Error("Indica la distancia entre centros o la longitud de referencia de la banda.");
 let centerDistanceMm,beltLengthMm;
 if(lengthInput!==null){beltLengthMm=lengthInput;centerDistanceMm=centerDistanceFromBeltLength(lengthInput,smallDatumMm,largeDatumMm);}
 else{centerDistanceMm=centerInput;beltLengthMm=openBeltLength(centerDistanceMm,smallDatumMm,largeDatumMm);}
 const ratio=largeDatumMm/smallDatumMm;
 const smallSheaveRPM=driverSheave==="small"?inputRPM:inputRPM*ratio;
 const outputRPM=driverSheave==="small"?inputRPM/ratio:inputRPM*ratio;
 const beltSpeed=Math.PI*(smallDatumMm/1000)*smallSheaveRPM/60;
 const torqueInput=9550*powerKW/inputRPM;
 const torqueOutput=9550*powerKW/outputRPM;
 const tangentialForce=powerKW*1000/beltSpeed;
 const wrapSmallRad=Math.PI-2*Math.asin((largeDatumMm-smallDatumMm)/(2*centerDistanceMm));
 const wrapSmallDeg=wrapSmallRad*180/Math.PI;
 const designPowerKW=powerKW*serviceFactor;
 const minimumSheaveMm=optionalPositive(input.minimumSheaveMm,"Diámetro mínimo recomendado de polea");
 const minimumSheavePass=minimumSheaveMm===null?null:smallDatumMm>=minimumSheaveMm;
 const catalogProduct=input.catalogPart?{datumLengthMm:Number(input.catalogDatumLengthMm),lengthCorrectionFactor:Number(input.catalogLengthCorrectionFactor),lengthToleranceMm:Number(input.catalogLengthToleranceMm)}:null;
 const catalogProductValid=catalogProduct&&catalogProduct.datumLengthMm>0&&catalogProduct.lengthCorrectionFactor>0;
 const catalogCenterDistance=catalogProductValid?centerDistanceFromBeltLength(catalogProduct.datumLengthMm,smallDatumMm,largeDatumMm):null;
 const catalogLengthCompatible=catalogProductValid&&Number.isFinite(catalogProduct.lengthToleranceMm)&&catalogProduct.lengthToleranceMm>0?Math.abs(centerDistanceMm-catalogCenterDistance)<=catalogProduct.lengthToleranceMm:null;
 const catalogRating=input.catalogPart&&input.catalogProfile==="A"&&catalogProductValid?calculateGatesHiPowerIIRating({profile:input.catalogProfile,smallDatumMm,largeDatumMm,centerDistanceMm,inputRPM:smallSheaveRPM,datumLengthMm:catalogProduct.datumLengthMm,lengthCorrectionFactor:catalogProduct.lengthCorrectionFactor}):null;
 const manualRating=optionalPositive(input.ratedPowerPerBeltKW,"Potencia admisible corregida por banda");
 const ratedPerBelt=catalogRating?.evaluable?catalogRating.ratedKWPerBelt:manualRating;
 const ratingSource=String(input.ratingSource??catalogRating?.source??"").trim();
 const catalogFitEvaluable=!input.catalogPart||catalogLengthCompatible===true;
 const capacityEvaluable=ratedPerBelt!==null&&ratingSource.length>0&&catalogFitEvaluable;
 const totalRatedPowerKW=capacityEvaluable?ratedPerBelt*beltCount:null;
 const capacityPass=capacityEvaluable?totalRatedPowerKW>=designPowerKW:null;
 const warnings=[];
 if(minimumSheaveMm!==null&&!minimumSheavePass)warnings.push("NO CUMPLE · La polea menor está por debajo del mínimo recomendado de "+minimumSheaveMm.toFixed(2)+" mm.");
 if(minimumSheaveMm!==null&&minimumSheavePass)warnings.push("Diámetro mínimo recomendado: CUMPLE ("+smallDatumMm.toFixed(2)+" ≥ "+minimumSheaveMm.toFixed(2)+" mm).");
 if(wrapSmallDeg<120)warnings.push("El ángulo de contacto de la polea menor es inferior a 120°. Revisa la selección y el factor de corrección del fabricante.");
 if(beltSpeed>30)warnings.push("La velocidad de banda supera 30 m/s; confirma el límite específico del producto y el balanceo de las poleas.");
 if(catalogLengthCompatible===false)warnings.push("NO CUMPLE · La referencia de catálogo no coincide con la geometría actual dentro de la tolerancia de centros publicada por Gates. Ajusta el diseño o selecciona otra longitud.");
 if(input.catalogPart&&catalogLengthCompatible===null)warnings.push("CAPACIDAD NO EVALUABLE · No hay tolerancia de centro publicada para confirmar el ajuste de esta longitud.");
 if(!capacityEvaluable&&!input.catalogPart)warnings.push("Capacidad NO EVALUABLE: falta una potencia admisible corregida con fuente de fabricante aplicable.");
 if(!capacityEvaluable&&input.catalogPart&&catalogLengthCompatible===false)warnings.push("La potencia por banda está calculada, pero no se declara capacidad total mientras la referencia no sea compatible con la geometría.");
 if(capacityEvaluable&&!capacityPass&&catalogLengthCompatible!==false)warnings.push("La capacidad total documentada es menor que la potencia de diseño.");
 warnings.push("La capacidad Gates calculada corresponde a la fórmula de potencia de diseño del fabricante y a sus factores tabulados; no verifica tensión de montaje, carga radial, alineación, tolerancias de ranura ni vida útil.");
 return {
  geometry:{ratio,driverSheave,smallDatumMm,largeDatumMm,centerDistanceMm,centerDistanceInput:centerInput,beltLengthMm,wrapSmallDeg},
  kinematics:{inputRPM,smallSheaveRPM,outputRPM,beltSpeed,torqueInput,torqueOutput},
  loads:{powerKW,serviceFactor,designPowerKW,beltCount,tangentialForce},
  capacity:{ratedPowerPerBeltKW:ratedPerBelt,totalRatedPowerKW,capacityEvaluable,passes:capacityPass,ratingSource,catalogRating,catalogLengthCompatible,catalogCenterDistanceMm:catalogCenterDistance},
  checks:{geometry:true,minimumSheave:minimumSheavePass,capacity:capacityPass,catalogLength:catalogLengthCompatible},
  sheave:{minimumRecommendedMm:minimumSheaveMm,passes:minimumSheavePass},
  warnings,
  conclusion:catalogLengthCompatible===false?"REFERENCIA COMERCIAL NO COMPATIBLE":input.catalogPart&&catalogLengthCompatible===null?"LONGITUD SIN TOLERANCIA · CAPACIDAD NO EVALUABLE":!capacityEvaluable?"GEOMETRÍA CALCULADA · CAPACIDAD NO EVALUABLE":capacityPass?"CAPACIDAD CUMPLE":"CAPACIDAD NO CUMPLE"
 };
}
