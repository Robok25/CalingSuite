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

const GATES_A_B25={
 diametersIn:[3.0,3.2,3.4,3.6,3.8,4.0,4.2,4.4,4.6,4.8,5.0,5.2,5.4,5.6,5.8,6.0],
 rows:[
 [200,[.07,.08,.09,.10,.11,.12,.13,.14,.15,.17,.18,.19,.20,.21,.22,.23],[0,0,0,0,0,.01,.01,.01,.02,.03,.04]],
 [400,[.10,.11,.12,.13,.14,.15,.16,.17,.18,.20,.21,.22,.23,.24,.25,.26],[0,0,0,.01,.01,.01,.02,.02,.03,.04,.06]],
 [600,[.13,.14,.16,.17,.18,.20,.21,.22,.24,.25,.27,.28,.30,.31,.32,.34],[0,0,0,.01,.01,.02,.02,.03,.04,.06,.09]],
 [800,[.16,.18,.20,.21,.23,.25,.27,.28,.30,.32,.34,.36,.38,.40,.42,.44],[0,0,0,.01,.01,.02,.02,.03,.04,.06,.10]],
 [950,[1.40,1.62,1.83,2.04,2.25,2.46,2.67,2.88,3.08,3.29,3.49,3.69,3.89,4.09,4.29,4.49],[0,.02,.03,.05,.07,.09,.12,.17,.23,.32,.51]],
 [1000,[.19,.21,.23,.25,.27,.29,.31,.33,.35,.37,.39,.41,.43,.45,.47,.49],[0,0,0,.01,.01,.02,.02,.03,.04,.07,.11]],
 [1160,[1.61,1.87,2.13,2.38,2.63,2.88,3.13,3.37,3.62,3.86,4.11,4.34,4.57,4.81,5.04,5.27],[0,.03,.04,.06,.08,.10,.13,.18,.25,.35,.56]],
 [1200,[.22,.25,.27,.29,.31,.34,.36,.38,.40,.43,.45,.47,.50,.52,.54,.56],[0,0,0,.01,.01,.02,.03,.03,.05,.07,.12]],
 [1400,[.25,.28,.31,.33,.36,.39,.41,.44,.46,.49,.52,.54,.57,.59,.62,.64],[0,0,0,.01,.01,.02,.03,.04,.05,.08,.13]],
 [1425,[1.82,2.16,2.47,2.77,3.07,3.37,3.66,3.95,4.24,4.53,4.81,5.09,5.37,5.64,5.91,6.18],[0,.04,.05,.07,.09,.11,.14,.20,.27,.38,.60]],
 [1600,[.28,.31,.34,.37,.40,.43,.46,.49,.52,.55,.58,.61,.64,.67,.70,.73],[0,0,0,.01,.01,.02,.03,.04,.06,.08,.14]],
 [1750,[2.13,2.53,2.87,3.21,3.57,3.92,4.26,4.60,4.94,5.28,5.61,5.94,6.26,6.58,6.90,7.21],[0,.05,.06,.08,.11,.13,.17,.23,.31,.43,.67]],
 [1800,[.31,.35,.38,.41,.45,.48,.52,.55,.58,.62,.65,.68,.72,.75,.78,.81],[0,0,0,.01,.01,.02,.03,.04,.06,.09,.15]],
 [2000,[.34,.38,.42,.46,.50,.54,.58,.62,.66,.70,.74,.78,.82,.86,.90,.94],[0,0,0,.01,.01,.02,.03,.04,.06,.09,.16]],
 [2200,[.37,.41,.46,.50,.55,.59,.63,.68,.72,.76,.81,.85,.89,.93,.97,1.01],[0,0,0,.01,.01,.02,.03,.04,.06,.09,.17]],
 [2400,[.40,.45,.49,.54,.59,.64,.69,.73,.78,.83,.88,.92,.97,1.02,1.06,1.11],[0,0,0,.01,.01,.02,.03,.04,.06,.10,.18]],
 [2600,[.43,.48,.53,.58,.63,.68,.73,.78,.83,.88,.93,.98,1.03,1.08,1.13,1.18],[0,0,0,.01,.01,.02,.03,.04,.06,.10,.19]],
 [2800,[.46,.51,.57,.62,.68,.73,.79,.84,.89,.95,1.00,1.05,1.11,1.16,1.21,1.26],[0,0,0,.01,.01,.02,.03,.04,.06,.10,.20]],
 [2850,[2.58,3.01,3.43,3.85,4.27,4.69,5.10,5.51,5.92,6.32,6.72,7.11,7.50,7.89,8.27,8.65],[0,.06,.07,.10,.13,.16,.20,.27,.36,.50,.77]],
 [3000,[.49,.55,.60,.66,.72,.78,.84,.89,.95,1.01,1.07,1.12,1.18,1.24,1.29,1.35],[0,0,0,.01,.01,.02,.03,.04,.06,.11,.21]],
 [3200,[.52,.58,.64,.70,.76,.82,.88,.94,1.00,1.06,1.12,1.18,1.24,1.30,1.36,1.42],[0,0,0,.01,.01,.02,.03,.04,.06,.11,.22]],
 [3450,[3.01,3.49,3.96,4.43,4.90,5.37,5.83,6.29,6.74,7.19,7.63,8.07,8.50,8.93,9.36,9.78],[0,.07,.09,.12,.16,.19,.24,.32,.43,.60,.91]]
 ],
 ratioRanges:[[1,1.01],[1.02,1.03],[1.04,1.05],[1.06,1.07],[1.08,1.09],[1.10,1.12],[1.13,1.16],[1.17,1.22],[1.23,1.32],[1.33,1.50],[1.51,Infinity]]
};
const GATES_ARC_FACTORS=[[0,1],[.1,.99],[.2,.97],[.3,.96],[.4,.94],[.5,.93],[.6,.91],[.7,.89],[.8,.87],[.9,.85],[1,.82],[1.1,.80]];
function interpolate(x,x1,x2,y1,y2){return y1+(y2-y1)*(x-x1)/(x2-x1);}
function interpolateB25(rpm,datumDiameterIn){
 const rows=GATES_A_B25.rows;
 if(rpm<rows[0][0]||rpm>rows.at(-1)[0]||datumDiameterIn<3||datumDiameterIn>6)return null;
 let lo=rows[0],hi=rows.at(-1);
 for(let i=0;i<rows.length-1;i++){if(rpm>=rows[i][0]&&rpm<=rows[i+1][0]){lo=rows[i];hi=rows[i+1];break;}}
 const ds=GATES_A_B25.diametersIn;
 let j=ds.findIndex((x,i)=>i<ds.length-1&&datumDiameterIn>=x&&datumDiameterIn<=ds[i+1]);
 if(j<0)j=ds.length-2;
 const atDiameter=row=>interpolate(datumDiameterIn,ds[j],ds[j+1],row[j],row[j+1]);
 const basicLo=atDiameter(lo[1]),basicHi=atDiameter(hi[1]);
 const basic=lo===hi?basicLo:interpolate(rpm,lo[0],hi[0],basicLo,basicHi);
 const ratioLo=lo[2],ratioHi=hi[2];
 const ratioValues=ratioLo.map((v,i)=>lo===hi?v:interpolate(rpm,lo[0],hi[0],v,ratioHi[i]));
 return {basicHP:basic,ratioAdditionsHP:ratioValues,rpmLow:lo[0],rpmHigh:hi[0]};
}
export function calculateGatesHiPowerIIRating({profile,smallDatumMm,largeDatumMm,centerDistanceMm,inputRPM,datumLengthMm,lengthCorrectionFactor}){
 if(profile!=="A"||!Number.isFinite(Number(datumLengthMm))||!Number.isFinite(Number(lengthCorrectionFactor)))return {evaluable:false,reason:"La tabla de potencia integrada está verificada únicamente para Hi-Power II sección A y las referencias A51/A52."};
 const dMm=positive(smallDatumMm,"Diámetro datum menor");
 const DMm=positive(largeDatumMm,"Diámetro datum mayor");
 const C=positive(centerDistanceMm,"Distancia entre centros");
 const rpm=positive(inputRPM,"Velocidad de entrada");
 if(DMm<dMm)throw new Error("La polea mayor debe ser igual o mayor que la menor.");
 const ratio=DMm/dMm;
 const ratioIndex=GATES_A_B25.ratioRanges.findIndex(([a,b])=>ratio>=a&&ratio<=b);
 if(ratioIndex<0)return {evaluable:false,reason:"La relación de velocidad no coincide con un intervalo de la tabla Gates B25."};
 const datumDiameterIn=dMm/25.4;
 const table=interpolateB25(rpm,datumDiameterIn);
 if(!table)return {evaluable:false,reason:"La velocidad o el diámetro datum menor está fuera del rango de la tabla Gates B25."};
 const arcRatio=(DMm-dMm)/C;
 const arcRow=GATES_ARC_FACTORS.find(([x])=>x>=arcRatio-1e-12);
 if(!arcRow)return {evaluable:false,reason:"La geometría queda fuera del intervalo publicado en la tabla Gates D26."};
 const kPhi=arcRow[1],kLength=positive(lengthCorrectionFactor,"Factor de corrección por longitud");
 const basicHP=table.basicHP,ratioAdditionHP=table.ratioAdditionsHP[ratioIndex];
 const uncorrectedHP=basicHP+ratioAdditionHP;
 const ratedHPPerBelt=uncorrectedHP*kPhi*kLength;
 const ratedKWPerBelt=ratedHPPerBelt*.7457;
 if(!(ratedKWPerBelt>0))return {evaluable:false,reason:"La tabla Gates no produjo una capacidad positiva para estas condiciones."};
 return {evaluable:true,profile,datumDiameterIn,basicHP,ratioAdditionHP,uncorrectedHP,kPhi,kLength,ratedHPPerBelt,ratedKWPerBelt,rpmLow:table.rpmLow,rpmHigh:table.rpmHigh,ratioRange:GATES_A_B25.ratioRanges[ratioIndex],source:"Gates 14995-A, tabla B25 (interpolación lineal en rpm y diámetro datum), tabla D26 y tabla 50 para A51/A52."};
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
 const catalogProducts={A51:{datumLengthMm:1328.42,lengthCorrectionFactor:.92},A52:{datumLengthMm:1353.82,lengthCorrectionFactor:.92}};
 const catalogProduct=catalogProducts[input.catalogPart];
 const catalogCenterDistance=catalogProduct?centerDistanceFromBeltLength(catalogProduct.datumLengthMm,smallDatumMm,largeDatumMm):null;
 const catalogLengthCompatible=catalogProduct?Math.abs(centerDistanceMm-catalogCenterDistance)<=8.89:null;
 const catalogRating=input.catalogPart&&input.catalogProfile==="A"?calculateGatesHiPowerIIRating({profile:input.catalogProfile,smallDatumMm,largeDatumMm,centerDistanceMm,inputRPM,datumLengthMm:catalogProduct?.datumLengthMm,lengthCorrectionFactor:catalogProduct?.lengthCorrectionFactor}):null;
 const manualRating=optionalPositive(input.ratedPowerPerBeltKW,"Potencia admisible corregida por banda");
 const ratedPerBelt=catalogRating?.evaluable?catalogRating.ratedKWPerBelt:manualRating;
 const ratingSource=String(input.ratingSource??catalogRating?.source??"").trim();
 const capacityEvaluable=ratedPerBelt!==null&&ratingSource.length>0;
 const totalRatedPowerKW=capacityEvaluable?ratedPerBelt*beltCount:null;

 const capacityPass=capacityEvaluable?totalRatedPowerKW>=designPowerKW&&catalogLengthCompatible!==false:null;
 const warnings=[];
 if(minimumSheaveMm!==null&&!minimumSheavePass)warnings.push("NO CUMPLE · La polea menor está por debajo del mínimo recomendado de "+minimumSheaveMm.toFixed(2)+" mm.");
 if(minimumSheaveMm!==null&&minimumSheavePass)warnings.push("Diámetro mínimo recomendado: CUMPLE ("+smallDatumMm.toFixed(2)+" ≥ "+minimumSheaveMm.toFixed(2)+" mm).");
 if(wrapSmallDeg<120)warnings.push("El ángulo de contacto de la polea menor es inferior a 120°. Revisa la selección y el factor de corrección del fabricante.");
 if(beltSpeed>30)warnings.push("La velocidad de banda supera 30 m/s; confirma el límite específico del producto y el balanceo de las poleas.");
 if(catalogLengthCompatible===false)warnings.push("NO CUMPLE · La referencia comercial seleccionada no coincide con la geometría actual dentro de la tolerancia de centros publicada por Gates. Ajusta el diseño o selecciona otra longitud.");
 if(!capacityEvaluable)warnings.push("Capacidad NO EVALUABLE: falta una potencia admisible corregida con fuente de fabricante aplicable.");
 if(capacityEvaluable&&!capacityPass&&catalogLengthCompatible!==false)warnings.push("La capacidad total documentada es menor que la potencia de diseño.");
 warnings.push("La capacidad Gates calculada corresponde a la fórmula de potencia de diseño del fabricante y a sus factores tabulados; no verifica tensión de montaje, carga radial, alineación, tolerancias de ranura ni vida útil.");
 return {
  geometry:{ratio,smallDatumMm,largeDatumMm,centerDistanceMm,centerDistanceInput:centerInput,beltLengthMm,wrapSmallDeg},
  kinematics:{inputRPM,outputRPM,beltSpeed,torqueInput,torqueOutput},
  loads:{powerKW,serviceFactor,designPowerKW,beltCount,tangentialForce},
  capacity:{ratedPowerPerBeltKW:ratedPerBelt,totalRatedPowerKW,capacityEvaluable,passes:capacityPass,ratingSource,catalogRating,catalogLengthCompatible,catalogCenterDistanceMm:catalogCenterDistance},
  checks:{geometry:true,minimumSheave:minimumSheavePass,capacity:capacityPass,catalogLength:catalogLengthCompatible},
  sheave:{minimumRecommendedMm:minimumSheaveMm,passes:minimumSheavePass},
  warnings,
  conclusion:!capacityEvaluable?"GEOMETRÍA CALCULADA · CAPACIDAD NO EVALUABLE":catalogLengthCompatible===false?"REFERENCIA COMERCIAL NO COMPATIBLE":capacityPass?"CAPACIDAD CUMPLE":"CAPACIDAD NO CUMPLE"
 };
}
