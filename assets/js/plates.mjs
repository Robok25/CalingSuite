// Placa rectangular delgada con 4 bordes simplemente apoyados, presión uniforme.
// Solución de Navier para Kirchhoff–Love: presión total uniforme o sobre un parche rectangular.
// Referencias metodológicas: Timoshenko & Woinowsky-Krieger, Theory of Plates and Shells;
// Roark's Formulas for Stress and Strain, placas rectangulares apoyadas.
const positive=(value,label,{zero=false}={})=>{
 if(value===null||value===undefined||value===""||!Number.isFinite(Number(value)))throw Error("Introduce un valor numérico válido para "+label+".");
 const n=Number(value);
 if((zero?n<0:n<=0))throw Error(label+" debe ser "+(zero?"mayor o igual a cero.":"mayor que cero."));
 return n;
};
export const plateMaterials=[
 {id:"a36",label:"Acero estructural ASTM A36 · referencia",EMPa:200000,FyMPa:250,nu:.3},
 {id:"a572",label:"Acero ASTM A572 Grado 50 · referencia",EMPa:200000,FyMPa:345,nu:.3},
 {id:"al6061",label:"Aluminio 6061-T6 · referencia",EMPa:69000,FyMPa:276,nu:.33},
 {id:"custom",label:"Personalizado · ficha técnica",EMPa:200000,FyMPa:250,nu:.3}
];
export function analyzePlate(source){
 const a=positive(source.lengthMm,"Longitud a");
 const b=positive(source.widthMm,"Ancho b");
 const t=positive(source.thicknessMm,"Espesor t");
 const pressureKPa=positive(source.pressureKPa,"Presión uniforme p",{zero:true});
 const E=positive(source.EMPa,"Módulo de elasticidad E");
 const Fy=positive(source.FyMPa,"Fluencia Fy");
 const FS=positive(source.safetyFactor??1.5,"Factor de seguridad requerido");
 const limit=positive(source.deflectionRatio??200,"Denominador del límite de flecha");
 const nu=positive(source.poisson,"Coeficiente de Poisson ν",{zero:true});
 if(nu>=.5)throw Error("El coeficiente de Poisson debe ser menor que 0.5 para el material isótropo considerado.");
 if(t>=Math.min(a,b))throw Error("El espesor debe ser menor que las dimensiones en planta.");
 if(Math.max(a,b)>1e7||E>1e9||Fy>1e8||pressureKPa>1e9||FS>100||limit>1e6)throw Error("Los datos exceden el intervalo numérico del modelo.");
 const terms=source.terms===undefined?21:positive(source.terms,"Número de términos");
 if(!Number.isInteger(terms)||terms<5||terms>61||terms%2===0)throw Error("El número máximo de armónicos debe ser impar entre 5 y 61.");
 const q=pressureKPa/1000; // 1 kPa = 0.001 N/mm2
 const loadRegion=source.loadRegion??"full";
 if(!["full","patch"].includes(loadRegion))throw Error("Selecciona una distribución de presión reconocida.");
 const finite=(v,name)=>{
  if(v===null||v===undefined||v===""||!Number.isFinite(Number(v)))throw Error("Introduce un valor válido para "+name+".");
  return Number(v);
 };
 let patch={x1:0,x2:a,y1:0,y2:b};
 if(loadRegion==="patch"){
  const x1=finite(source.patchX1Mm,"Inicio X de la carga"),x2=finite(source.patchX2Mm,"Fin X de la carga");
  const y1=finite(source.patchY1Mm,"Inicio Y de la carga"),y2=finite(source.patchY2Mm,"Fin Y de la carga");
  if(x1<0||y1<0||x2>a||y2>b||x1>=x2||y1>=y2)throw Error("La zona cargada debe tener área positiva y estar completamente dentro de la placa.");
  patch={x1,x2,y1,y2};
 }
 const patchArea=(patch.x2-patch.x1)*(patch.y2-patch.y1);
 const D=E*t*t*t/(12*(1-nu*nu));
 const coeff=[];
 for(let m=1;m<=terms;m+=(loadRegion==="full"?2:1))for(let n=1;n<=terms;n+=(loadRegion==="full"?2:1)){
  const kx=m*Math.PI/a,ky=n*Math.PI/b;
  // Rectangular patch Fourier coefficient: 4/(ab) ∫∫ q sin(kx·x)sin(ky·y) dxdy.
  const qmn=loadRegion==="full"?
   16*q/(Math.PI*Math.PI*m*n):
   (4*q/(a*b*kx*ky))*(Math.cos(kx*patch.x1)-Math.cos(kx*patch.x2))*(Math.cos(ky*patch.y1)-Math.cos(ky*patch.y2));
  if(Math.abs(qmn)<1e-20)continue;
  const weight=qmn/(D*(kx*kx+ky*ky)**2);
  coeff.push({kx,ky,weight});
 }
 const evaluate=(x,y)=>{
  let w=0,wxx=0,wyy=0,wxy=0;
  for(const z of coeff){
   const sx=Math.sin(z.kx*x),sy=Math.sin(z.ky*y);
   const ss=z.weight*sx*sy;
   w+=ss;wxx-=ss*z.kx*z.kx;wyy-=ss*z.ky*z.ky;
   wxy+=z.weight*z.kx*z.ky*Math.cos(z.kx*x)*Math.cos(z.ky*y);
  }
  const mx=-D*(wxx+nu*wyy),my=-D*(wyy+nu*wxx),mxy=-D*(1-nu)*wxy;
  const sx=6*mx/(t*t),sy=6*my/(t*t),txy=6*mxy/(t*t);
  const vm=Math.sqrt(Math.max(0,sx*sx-sx*sy+sy*sy+3*txy*txy));
  return {x,y,deflectionMm:w,momentX_N:mx,momentY_N:my,twistingMoment_N:mxy,sigmaXMPa:sx,sigmaYMPa:sy,tauXYMPa:txy,vonMisesMPa:vm};
 };
 const center=evaluate(a/2,b/2);
 const gridSteps=32;
 let maxStress=center,maxDeflection=center;
 for(let i=0;i<=gridSteps;i++)for(let j=0;j<=gridSteps;j++){
  const pt=evaluate(a*i/gridSteps,b*j/gridSteps);
  if(pt.vonMisesMPa>maxStress.vonMisesMPa)maxStress=pt;
  if(Math.abs(pt.deflectionMm)>Math.abs(maxDeflection.deflectionMm))maxDeflection=pt;
 }
 const span=Math.min(a,b),thinness=span/t;
 const ratio=thinness>=20,smallDeflection=Math.abs(maxDeflection.deflectionMm)/t<=.5;
 const withinTheory=ratio&&smallDeflection;
 const allowStress=Fy/FS,allowDeflection=span/limit;
 const stressPass=maxStress.vonMisesMPa<=allowStress,deflectionPass=Math.abs(maxDeflection.deflectionMm)<=allowDeflection;
 const status=!withinTheory?"FUERA DE ALCANCE · TEORÍA DE PLACA DELGADA":stressPass&&deflectionPass?"CUMPLE · VERIFICACIÓN PARCIAL":"NO CUMPLE · VERIFICACIÓN PARCIAL";
 return {
  input:{lengthMm:a,widthMm:b,thicknessMm:t,pressureKPa,EMPa:E,FyMPa:Fy,poisson:nu,safetyFactor:FS,deflectionRatio:limit,terms,loadRegion,patch},
  geometry:{areaMm2:a*b,volumeMm3:a*b*t,totalLoadN:q*patchArea,loadedAreaMm2:patchArea,rigidityNmm:D,thinness,spanMm:span},
  center,maxStress,maxDeflection,
  result:{allowableStressMPa:allowStress,allowableDeflectionMm:allowDeflection,stressUtilization:maxStress.vonMisesMPa/allowStress*100,deflectionUtilization:Math.abs(maxDeflection.deflectionMm)/allowDeflection*100,stressPass,deflectionPass,thinPlateValid:ratio,smallDeflectionValid:smallDeflection,withinTheory,status},
  deflectionProfile:Array.from({length:41},(_,i)=>evaluate(a*i/40,b/2)),
  warnings:[
   "Modelo de placa delgada de Kirchhoff–Love, material isótropo elástico lineal, espesor constante, presión uniforme perpendicular y cuatro bordes simplemente apoyados. No se incluyen ménsulas, cargas puntuales ni empotramientos.",
   "Cálculo por serie de Navier truncada a "+terms+" armónicos máximos por dirección"+(loadRegion==="full"?" (impares para presión uniforme completa)":" (incluye pares por carga parcial)")+". Los máximos de esfuerzo y flecha se buscan sobre una malla de "+(gridSteps+1)+" × "+(gridSteps+1)+" puntos: son máximos muestreados, no extremos certificados.",
   "Se comprueba como guía: dimensión menor / t ≥ 20 para placa delgada y |wmax|/t ≤ 0.5 para pequeñas deflexiones. Si no se satisfacen, el estado es FUERA DE ALCANCE y no debe usarse el criterio CUMPLE.",
   "El esfuerzo equivalente se calcula a partir de los momentos de flexión y torsión en las superficies. No se comprueba cortante transversal, concentraciones de esfuerzo, contacto, apoyo real, pandeo, fatiga, soldaduras ni conexiones.",
   "Los límites de esfuerzo Fy/FS y flecha L/n son criterios preliminares elegidos por el usuario, NO sustituyen un código de diseño aplicable ni una revisión de elementos finitos cuando sea necesaria."
  ]
 };
}
