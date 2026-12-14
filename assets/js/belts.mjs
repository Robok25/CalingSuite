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
export function calculateVBeltDrive(input){
 const powerKW=positive(input.powerKW,"Potencia transmitida");
 const inputRPM=positive(input.inputRPM,"Velocidad de entrada");
 const smallDatumMm=positive(input.smallDatumMm,"Diámetro de referencia de polea menor");
 const largeDatumMm=positive(input.largeDatumMm,"Diámetro de referencia de polea mayor");
 if(largeDatumMm<smallDatumMm)throw new Error("La polea conducida debe tener diámetro igual o mayor que la motriz en esta configuración reductora.");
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
 const outputRPM=inputRPM/ratio;
 const beltSpeed=Math.PI*(smallDatumMm/1000)*inputRPM/60;
 const torqueInput=9550*powerKW/inputRPM;
 const torqueOutput=9550*powerKW/outputRPM;
 const tangentialForce=powerKW*1000/beltSpeed;
 const wrapSmallRad=Math.PI-2*Math.asin((largeDatumMm-smallDatumMm)/(2*centerDistanceMm));
 const wrapSmallDeg=wrapSmallRad*180/Math.PI;
 const designPowerKW=powerKW*serviceFactor;
 const minimumSheaveMm=optionalPositive(input.minimumSheaveMm,"Diámetro mínimo recomendado de polea");
 const minimumSheavePass=minimumSheaveMm===null?null:smallDatumMm>=minimumSheaveMm;
 const ratedPerBelt=optionalPositive(input.ratedPowerPerBeltKW,"Potencia admisible corregida por banda");
 const ratingSource=String(input.ratingSource??"").trim();
 const capacityEvaluable=ratedPerBelt!==null&&ratingSource.length>0;
 const totalRatedPowerKW=capacityEvaluable?ratedPerBelt*beltCount:null;
 const capacityPass=capacityEvaluable?totalRatedPowerKW>=designPowerKW:null;
 const warnings=[];
 if(minimumSheaveMm!==null&&!minimumSheavePass)warnings.push("NO CUMPLE · La polea menor está por debajo del mínimo recomendado de "+minimumSheaveMm.toFixed(2)+" mm.");
 if(minimumSheaveMm!==null&&minimumSheavePass)warnings.push("Diámetro mínimo recomendado: CUMPLE ("+smallDatumMm.toFixed(2)+" ≥ "+minimumSheaveMm.toFixed(2)+" mm).");
 if(wrapSmallDeg<120)warnings.push("El ángulo de contacto de la polea menor es inferior a 120°. Revisa la selección y el factor de corrección del fabricante.");
 if(beltSpeed>30)warnings.push("La velocidad de banda supera 30 m/s; confirma el límite específico del producto y el balanceo de las poleas.");
 if(!capacityEvaluable)warnings.push("Capacidad NO EVALUABLE: falta la potencia admisible corregida por banda y su fuente de fabricante.");
 if(capacityEvaluable&&!capacityPass)warnings.push("La capacidad total introducida es menor que la potencia de diseño.");
 warnings.push("La potencia admisible introducida debe ser la capacidad corregida para el perfil, diámetro menor, velocidad, longitud, ángulo de contacto y condiciones reales. No introduzcas la potencia base sin sus correcciones.");
 return {
  geometry:{ratio,smallDatumMm,largeDatumMm,centerDistanceMm,centerDistanceInput:centerInput,beltLengthMm,wrapSmallDeg},
  kinematics:{inputRPM,outputRPM,beltSpeed,torqueInput,torqueOutput},
  loads:{powerKW,serviceFactor,designPowerKW,beltCount,tangentialForce},
  capacity:{ratedPowerPerBeltKW:ratedPerBelt,totalRatedPowerKW,capacityEvaluable,passes:capacityPass,ratingSource},
  checks:{geometry:true,minimumSheave:minimumSheavePass,capacity:capacityPass},
  sheave:{minimumRecommendedMm:minimumSheaveMm,passes:minimumSheavePass},
  warnings,
  conclusion:capacityEvaluable?(capacityPass?"CAPACIDAD CUMPLE":"CAPACIDAD NO CUMPLE"):"GEOMETRÍA CALCULADA · CAPACIDAD NO EVALUABLE"
 };
}
