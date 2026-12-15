// Identificadores semánticos para limpiar LISTAS, no para cambiar propiedades de cálculo.
// Una dimensión exterior repetida NO es duplicado si cambia espesor/calibre,
// serie comercial, norma, marca o condición de material.
const number=(value)=>Number(value).toFixed(2);
const gauge=(item)=>String(item.label||"").match(/\bcal(?:ibre)?\s*(\d+)\b/i)?.[1]||null;
export function profileGeometryKey(item,family="ptr"){
 if(family==="ptr"){
  const a=Number(item.widthMm),b=Number(item.depthMm),t=Number(item.thicknessMm);
  if(![a,b,t].every(Number.isFinite)||a<=0||b<=0||t<=0)throw Error("PTR sin dimensiones y espesor válido.");
  const [short,long]=[a,b].sort((x,y)=>x-y);
  // La diferencia 3.04 / 3.05 mm es redondeo entre tablas para calibre 11,
  // no dos productos distintos. El calibre 14 y 11 sí son diferentes.
  return "PTR:"+number(short)+"x"+number(long)+":cal"+(gauge(item)||"t"+number(t));
 }
 if(family==="w")return "W:"+String(item.id).toUpperCase().replace(/\s+/g,"");
 if(family==="pipe")return "PIPE:"+number(item.diameterMm)+":t"+number(item.thicknessMm);
 if(family==="angle")return "ANGLE:"+number(Math.min(item.widthMm,item.depthMm))+"x"+number(Math.max(item.widthMm,item.depthMm))+":t"+number(item.thicknessMm);
 if(family==="channel")return "CHANNEL:"+number(item.depthMm)+":"+number(item.flangeWidthMm)+":"+number(item.flangeThicknessMm)+":"+number(item.webThicknessMm);
 if(family==="flat")return "FLAT:"+number(item.widthMm)+":"+number(item.depthMm);
 throw Error("Familia de perfil no reconocida.");
}
export function uniqueCatalog(items,keyOf){
 const seen=new Set(),unique=[],duplicates=[];
 for(const item of items){const key=String(keyOf(item));if(seen.has(key)){duplicates.push({key,item});continue;}seen.add(key);unique.push(item);}
 return {unique,duplicates};
}
export function catalogCollisions(items,keyOf){return uniqueCatalog(items,keyOf).duplicates;}
