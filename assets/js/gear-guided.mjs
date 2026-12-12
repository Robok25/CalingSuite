export function deriveGuidedGearPair({targetRatio,pinionTeeth}){
 const ratio=Number(targetRatio),z1=Number(pinionTeeth);
 if(!Number.isFinite(ratio)||ratio<=0)throw new Error('La relación deseada debe ser mayor que cero.');
 if(!Number.isInteger(z1)||z1<12||z1>400)throw new Error('El piñón debe tener entre 12 y 400 dientes enteros para esta propuesta.');
 const z2=Math.round(ratio*z1);
 if(!Number.isInteger(z2)||z2<12||z2>10000)throw new Error('La rueda propuesta queda fuera del intervalo permitido.');
 const actualRatio=z2/z1;
 return {pinionTeeth:z1,gearTeeth:z2,targetRatio:ratio,actualRatio,deviationPercent:Math.abs(actualRatio-ratio)/ratio*100};
}
