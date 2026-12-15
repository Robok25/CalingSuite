// Datos temporales de cálculo, sin persistencia y sin transmitir resultados de ingeniería
// no evaluados. Todos los valores están en unidades SI explícitas.
let snapshot=null;
const copy=value=>value==null?null:JSON.parse(JSON.stringify(value));
const finite=(v,name)=>{if(v===""||v==null||!Number.isFinite(Number(v)))throw Error(name+" debe ser un número finito.");return Number(v);};
const nonnegative=(v,name)=>{const n=finite(v,name);if(n<0)throw Error(name+" no puede ser negativo.");return n;};
const positive=(v,name)=>{const n=finite(v,name);if(n<=0)throw Error(name+" debe ser mayor que cero.");return n;};
export function publishEngineeringLink(input){
 if(!input||!["shaft-reactions","chain-load","belt-load"].includes(input.kind))throw Error("Origen de transferencia incompatible.");
 let result;
 if(input.kind==="shaft-reactions"){
  if(!Array.isArray(input.reactions)||!input.reactions.length)throw Error("Primero calcula las reacciones de los apoyos.");
  const diameterMm=input.diameterMm==null?null:positive(input.diameterMm,"Diámetro de eje");
  const reactions=input.reactions.map((r,i)=>({index:i+1,xMm:nonnegative(r.xMm,"Posición"),fyN:finite(r.fyN,"Reacción Y"),fzN:finite(r.fzN,"Reacción Z"),frN:Math.hypot(finite(r.fyN,"Reacción Y"),finite(r.fzN,"Reacción Z")),type:r.type==="simple"?"simple":"fixed"}));
  result={kind:input.kind,source:"01 · Ejes",reactions,diameterMm,rpm:input.rpm==null?null:positive(input.rpm,"RPM"),note:"Solo reacciones radiales estáticas nominales; Fa, velocidad, orientación real de rodamientos y distribución axial deben verificarse."};
 }else{
  const forceN=positive(input.forceN,"Fuerza tangencial"),torqueNm=positive(input.torqueNm,"Torque de entrada");
  const rpm=positive(input.rpm,"RPM"),diameterMm=positive(input.diameterMm,"Diámetro primitivo o datum");
  result={kind:input.kind,source:input.kind==="chain-load"?"05 · Cadenas":"06 · Bandas",forceN,torqueNm,rpm,diameterMm,note:input.kind==="belt-load"?"Fuerza tangencial ideal T1−T2; NO equivale a carga radial total T1+T2 ni incluye pretensado.":"Fuerza tangencial ideal de cadena; NO incluye tensión del ramal flojo, servicio transitorio ni fuerza radial total."};
 }
 snapshot=copy(result);return copy(snapshot);
}
export function getEngineeringLink(){return copy(snapshot);}
export function invalidateEngineeringLink(kind){if(snapshot?.kind===kind){snapshot=null;return true;}return false;}
export function prepareBearingFromShaft(source,index=0){
 if(source?.kind!=="shaft-reactions")throw Error("No existe un análisis de Ejes para rodamientos.");
 const row=source.reactions[index];if(!row)throw Error("El apoyo seleccionado no existe.");
 if(row.type!=="simple")throw Error("El apoyo es un empotramiento idealizado, no un rodamiento simple. Modela el apoyo real antes de transferirlo.");
 return {frN:row.frN,faN:0,rpm:source.rpm??null,diameterMm:source.diameterMm??null,support:row.index,scope:"Fa = 0 es solo un dato provisional: confirma carga axial, sentido, ajuste, velocidad y tipo de rodamiento."};
}
export function prepareShaftFromTransmission(source,{xMm=500,axis="y"}={}){
 if(!source||!["chain-load","belt-load"].includes(source.kind))throw Error("No hay transmisión transferible.");
 const x=nonnegative(xMm,"Posición de la carga");
 if(!["y","z"].includes(axis))throw Error("Dirección de carga no reconocida.");
 return {xMm:x,fyN:axis==="y"?-source.forceN:0,fzN:axis==="z"?-source.forceN:0,torqueNm:source.torqueNm,axialN:0,scope:source.note+" Requiere verificación de sentido, plano y otros torques externos; el par no representa automáticamente un diagrama torsional completo."};
}
