// Módulo 11 · Columnas: pandeo flexional global y resistencia axial preliminar (ASD).
// Modelo prismático, lineal, carga axial centrada. No se evalúa pandeo local, torsional o flexotorsional.
const val=(v,name)=>{if(v===null||v===undefined||v===""||!Number.isFinite(Number(v)))throw Error("Introduce un valor válido para "+name+".");return Number(v);};
const positive=(v,name)=>{const n=val(v,name);if(n<=0)throw Error(name+" debe ser mayor que cero.");return n;};
export const columnSupportTypes=[
 {id:"pinned",label:"Articulada – articulada",K:1,description:"Ambos extremos permiten giro; traslación lateral impedida."},
 {id:"fixed-pinned",label:"Empotrada – articulada",K:0.7,description:"Idealización aproximada; depende de la rigidez real de los apoyos."},
 {id:"fixed",label:"Empotrada – empotrada",K:0.5,description:"Valor teórico para extremos perfectamente empotrados y sin desplazamiento lateral."},
 {id:"cantilever",label:"Empotrada – libre",K:2,description:"Voladizo ideal con el extremo libre sin arriostramiento."}
];
export const columnMaterials=[
 {id:"a36",label:"Acero estructural ASTM A36 · referencia",EMPa:200000,FyMPa:250},
 {id:"a572",label:"Acero ASTM A572 Grado 50 · referencia",EMPa:200000,FyMPa:345},
 {id:"custom",label:"Personalizado · ficha técnica",EMPa:200000,FyMPa:250}
];
export function analyzeColumn(input){
 const L=positive(input.lengthMm,"Longitud no arriostrada L");
 const E=positive(input.EMPa,"Módulo elástico E");
 const Fy=positive(input.FyMPa,"Fluencia Fy");
 const load=val(input.loadKN,"Carga axial de compresión");
 if(load<0)throw Error("La carga de compresión debe ser mayor o igual a cero.");
 const omega=positive(input.omega??1.67,"Factor ASD Ωc");
 if(omega<1)throw Error("El factor ASD Ωc no debe ser inferior a 1.");
 const preset=columnSupportTypes.find(t=>t.id===input.support);
 if(!preset)throw Error("Selecciona una condición de apoyo válida.");
 const K=positive(input.K??preset.K,"Factor de longitud efectiva K");
 const Kx=positive(input.Kx??K,"Factor Kx en el eje X"),Ky=positive(input.Ky??K,"Factor Ky en el eje Y");
 const section=input.section;
 let A,Ix,Iy,sectionLabel;
 if(section==="rectangle"){
  const b=positive(input.widthMm,"Ancho b"),h=positive(input.heightMm,"Alto h");
  A=b*h;Ix=b*h**3/12;Iy=h*b**3/12;sectionLabel="Rectangular maciza";
 }else if(section==="circle"){
  const d=positive(input.diameterMm,"Diámetro d");
  A=Math.PI*d*d/4;Ix=Iy=Math.PI*d**4/64;sectionLabel="Redonda maciza";
 }else if(section==="tube"){
  const b=positive(input.widthMm,"Ancho exterior b"),h=positive(input.heightMm,"Alto exterior h"),t=positive(input.thicknessMm,"Espesor t");
  if(2*t>=Math.min(b,h))throw Error("El espesor debe ser menor a la mitad de la dimensión exterior mínima.");
  A=b*h-(b-2*t)*(h-2*t);
  Ix=(b*h**3-(b-2*t)*(h-2*t)**3)/12;
  Iy=(h*b**3-(h-2*t)*(b-2*t)**3)/12;
  sectionLabel="PTR rectangular idealizado · esquinas rectas";
 }else if(section==="manual"){
  A=positive(input.areaMm2,"Área A");Ix=positive(input.inertiaXmm4,"Inercia Ix");Iy=positive(input.inertiaYmm4,"Inercia Iy");
  sectionLabel="Sección comercial · propiedades manuales";
 }else throw Error("Selecciona un tipo de sección válido.");
 if(![A,Ix,Iy].every(Number.isFinite)||Math.min(A,Ix,Iy)<=0)throw Error("La geometría produce propiedades no válidas.");
 if(Math.max(K,Kx,Ky)>10||L>1e9||E>1e9||Fy>1e8||Math.max(Ix,Iy)>1e30)throw Error("Parámetros fuera del rango numérico confiable.");
 const rx=Math.sqrt(Ix/A),ry=Math.sqrt(Iy/A);
 const x={axis:"X",I:Ix,r:rx,K:Kx},y={axis:"Y",I:Iy,r:ry,K:Ky};
 const axes=[x,y].map(a=>{
  const slenderness=a.K*L/a.r,Fe=Math.PI**2*E/slenderness**2;
  const Fcr=Fy/Fe<=2.25?Math.pow(.658,Fy/Fe)*Fy:.877*Fe;
  const PeN=Math.PI**2*E*a.I/(a.K*L)**2;
  const PnN=Fcr*A;
  return {...a,slenderness,FeMPa:Fe,FcrMPa:Fcr,eulerKN:PeN/1000,nominalKN:PnN/1000,allowableKN:PnN/1000/omega,regime:Fy/Fe<=2.25?"INELÁSTICO · CURVA E3":"ELÁSTICO · CURVA E3"};
 });
 const critical=axes.reduce((a,b)=>a.allowableKN<b.allowableKN?a:b);
 const Pallow=critical.allowableKN;
 // Empate numérico de capacidades: ambos ejes gobiernan, no elegir arbitrariamente Y.
 const axesTied=Math.abs(axes[0].allowableKN-axes[1].allowableKN)<=1e-9*Math.max(1,Pallow);
 const governingAxis=axesTied?"X / Y · capacidad idéntica":critical.axis;
 const capacityFactor=load===0?null:Pallow/load;
 return {
  input:{lengthMm:L,EMPa:E,FyMPa:Fy,loadKN:load,omega,support:preset.id,K,Kx,Ky,section,sectionLabel},
  geometry:{areaMm2:A,inertiaXmm4:Ix,inertiaYmm4:Iy,radiusXmm:rx,radiusYmm:ry,effectiveLengthMm:K*L,effectiveLengthXmm:Kx*L,effectiveLengthYmm:Ky*L},
  axes,critical,
  result:{eulerCriticalKN:Math.min(...axes.map(a=>a.eulerKN)),nominalKN:critical.nominalKN,allowableKN:Pallow,loadKN:load,utilization:load/Pallow*100,margin:capacityFactor,stressMPa:load*1000/A,axis:governingAxis,passes:load<=Pallow,status:load<=Pallow?"CUMPLE · PANDEO FLEXIONAL GLOBAL":"NO CUMPLE · PANDEO FLEXIONAL GLOBAL"},
  warnings:[
   "Alcance parcial: modelo de miembro prismático a compresión axial concéntrica; se revisa únicamente pandeo flexional global en X e Y con curva de resistencia AISC E3 (ASD).",
   "NO se verifica pandeo local, flexotorsional o torsional, interacción flexión-compresión, imperfecciones, excentricidad, tensiones residuales particulares ni efectos de segundo orden P-Δ/P-δ.",
   "Los factores de longitud efectiva Kx/Ky se verifican por separado según el arriostramiento de cada plano; dependen de la rigidez real de la estructura. Los valores guiados son idealizaciones: no sustituyen el análisis de estabilidad del marco.",
   "Perfiles PTR idealizados sin radios de esquina ni reducción de espesor de diseño. Revisar clasificación de elementos esbeltos, especificación de producto y propiedades reales antes de aceptar un diseño.",
   "El estado CUMPLE se refiere SOLO al cribado de pandeo flexional global. No constituye aprobación de la columna completa."
  ]
 };
}
