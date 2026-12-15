// Biblioteca ampliada de medidas dimensionales de referencia.
// NO implica existencia en inventario ni certificación de sección estructural.
// A, Ix y Sx de ángulos / canales / tubos se calculan sin radios al elegirlos.
export const extendedSource={
 ptr:"https://sqtech.com.mx/materiales/ptr",
 anglesChannels:"https://www.metric.com.mx/catalogo",
 pipe:"https://www.skfitting.com/en/standard-hub/asme-b36-10-pipe-dimensions/"
};
const dim=v=>Number(v.toFixed(2));
const inch=v=>dim(v*25.4);
const makePTR=({size,b,h,cal,t,mass,kind})=>({
 id:"MX-PTR-"+size.replace(/[^\dA-Za-z]/g,"-")+"-C"+cal,
 label:"PTR "+(kind==="square"?"cuadrado":"rectangular")+" · "+size+" in · "+dim(b)+" × "+dim(h)+" mm · cal "+cal+" · "+t.toFixed(2)+" mm",
 widthMm:b,depthMm:h,thicknessMm:t,massKgPerM:mass,family:kind,
 sourceUrl:extendedSource.ptr,sourceLabel:"SQ Tech · tabla PTR México · geometría nominal",verifiedDimensions:true
});
export const extraPTRProfiles=[
 ...[
 ["3/4x3/4",.75,16,1.5,.83],
 ["1x1",1,16,1.5,1.13],["1x1",1,14,1.9,1.40],
 ["1-1/4x1-1/4",1.25,16,1.5,1.42],["1-1/4x1-1/4",1.25,14,1.9,1.78],
 ["1-1/2x1-1/2",1.5,16,1.5,1.72],["1-1/2x1-1/2",1.5,14,1.9,2.16],
 ["2x2",2,16,1.5,2.32],["2x2",2,14,1.9,2.92],["2x2",2,11,3.05,4.57],
 ["2-1/2x2-1/2",2.5,16,1.5,2.92],["2-1/2x2-1/2",2.5,14,1.9,3.68],["2-1/2x2-1/2",2.5,11,3.05,5.79],
 ["3x3",3,16,1.5,3.52],["3x3",3,14,1.9,4.43],["3x3",3,11,3.05,7.01],["3x3",3,7,4.76,10.68],
 ["4x4",4,16,1.5,4.71],["4x4",4,14,1.9,5.95],["4x4",4,11,3.05,9.44],["4x4",4,7,4.76,14.47],
 ["5x5",5,16,1.5,5.91],["5x5",5,14,1.9,7.46],["5x5",5,11,3.05,11.87],["5x5",5,7,4.76,18.27],
 ["6x6",6,16,1.5,7.11],["6x6",6,14,1.9,8.98],["6x6",6,11,3.05,14.3],["6x6",6,7,4.76,22.07]
 ].map(([size,side,cal,t,mass])=>makePTR({size,b:inch(side),h:inch(side),cal,t,mass,kind:"square"})),
 ...[
 ["1x2",1,2,14,1.9,2.16],
 ["1-1/2x3",1.5,3,14,1.9,3.30],["1-1/2x3",1.5,3,11,3.05,5.18],
 ["2x3",2,3,14,1.9,3.68],["2x3",2,3,11,3.05,5.79],
 ["2x4",2,4,14,1.9,4.43],["2x4",2,4,11,3.05,7.01],["2x4",2,4,7,4.76,10.68],
 ["3x4",3,4,14,1.9,5.19],["3x4",3,4,11,3.05,8.22],["3x4",3,4,7,4.76,12.58],
 ["3x5",3,5,14,1.9,5.95],["3x5",3,5,11,3.05,9.44],
 ["4x6",4,6,14,1.9,7.46],["4x6",4,6,11,3.05,11.87],["4x6",4,6,7,4.76,18.27],
 ["4x8",4,8,14,1.9,8.98],["4x8",4,8,11,3.05,14.30],["4x8",4,8,7,4.76,22.07]
 ].map(([size,b,h,cal,t,mass])=>makePTR({size,b:inch(b),h:inch(h),cal,t,mass,kind:"rectangular"}))
];
export const angleProfiles=[
 ...[
 ["3/4",.75,.125,.88],["1",1,.125,1.19],["1-1/2",1.5,.125,1.83],
 ["2",2,.125,2.46],["1-1/2",1.5,.1875,2.68],["2",2,.1875,3.63],
 ["3",3,.1875,5.52],["2",2,.25,4.75],["3",3,.25,7.29],
 ["4",4,.25,9.90],["3",3,.375,10.72],["4",4,.375,14.6],
 ["4",4,.5,19.05],["6",6,.5,29.17]
 ].map(([size,a,t,mass])=>({
 id:"MX-L-"+size.replace(/[^\dA-Za-z]/g,"-")+"-T"+dim(inch(t)*100).toFixed(0),
 label:"Ángulo L "+size+" × "+size+" × "+t+" in · "+inch(a)+" × "+inch(a)+" × "+inch(t)+" mm",
 widthMm:inch(a),depthMm:inch(a),thicknessMm:inch(t),massKgPerM:mass,
 sourceUrl:extendedSource.anglesChannels,sourceLabel:"Metric · ángulo comercial · lados iguales",family:"equal-angle"
 })),
 ...[
 ["3x2",3,2,4.76,4.57],["3x2",3,2,6.35,6.70],
 ["4x3",4,3,6.35,8.63],["4x3",4,3,7.90,10.70],
 ["6x4",6,4,9.53,18.30],["6x4",6,4,12.70,24.11]
 ].map(([size,h,b,t,mass])=>({
 id:"MX-L-UNEQUAL-"+size+"-T"+Math.round(t*100),
 label:"Ángulo L desigual · "+size+" in · "+inch(h)+" × "+inch(b)+" × "+t+" mm",
 widthMm:inch(b),depthMm:inch(h),thicknessMm:t,massKgPerM:mass,
 sourceUrl:"https://aceromex.com/productos/angulo/angulos-lados-desiguales/",
 sourceLabel:"Aceromex · ángulo lados desiguales",family:"unequal-angle"
 }))
];
export const channelProfiles=[
 ...[
 ["3-6.1",3,6.1,36,7,4],["4-8.04",4,8.04,40,8,5],
 ["5-9.96",5,9.96,44,6,4],["6-12.2",6,12.2,49,9,5],
 ["6-15.63",6,15.63,52,9,8],["8-17.11",8,17.11,57,10,6],
 ["8-20.46",8,20.46,60,10,8],["10-22.76",10,22.76,66,11,6],
 ["10-29",10,29,70,11,10],["12-30.8",12,30.8,75,13,7],
 ["12-37.2",12,37.2,77,13,10],["15-50.4",15,50.4,86,16.5,10.2]
 ].map(([id,nps,mass,b,tf,tw])=>({
 id:"MX-CPS-"+id,label:"Canal CPS "+nps+" in · "+dim(inch(nps))+" mm · "+mass+" kg/m",
 depthMm:inch(nps),flangeWidthMm:b,flangeThicknessMm:tf,webThicknessMm:tw,massKgPerM:mass,
 sourceUrl:extendedSource.anglesChannels,sourceLabel:"Metric · Canal U / CPS",family:"hot-rolled-channel"
 }))
];
// ASME B36.10M: OD y espesor nominal por cédula; NO son tolerancias de tubería certificada.
export const roundPipeProfiles=[
 ...[
 ["1/2",21.34,2.77,3.73],["3/4",26.67,2.87,3.91],
 ["1",33.40,3.38,4.55],["1-1/4",42.16,3.56,4.85],
 ["1-1/2",48.26,3.68,5.08],["2",60.33,3.91,5.54],
 ["2-1/2",73.03,5.16,7.01],["3",88.90,5.49,7.62],
 ["4",114.30,6.02,8.56],["6",168.28,7.11,10.97]
 ].flatMap(([nps,od,t40,t80])=>[["40",t40],["80",t80]].map(([sch,t])=>({
 id:"ASME-PIPE-"+nps.replace(/[^\dA-Za-z]/g,"-")+"-S"+sch,
 label:"Tubo NPS "+nps+" · cédula "+sch+" · Ø"+od+" × "+t+" mm",
 diameterMm:od,thicknessMm:t,
 massKgPerM:Number((Math.PI*(od*od-(od-2*t)**2)/4*.00785).toFixed(3)),
 sourceUrl:extendedSource.pipe,sourceLabel:"ASME B36.10M · dimensiones nominales",family:"schedule-pipe"
 })))
];

// Soleras de acero: para la flexión de canto, h=ancho mayor y b=espesor.
// La orientación puede modificarse manualmente en modo Avanzado.
export const flatBarProfiles=[
 ...[
 ["1x1/8",1,.125,.63],["2x1/8",2,.125,1.27],["4x1/8",4,.125,2.62],
 ["2x3/16",2,.1875,1.9],["4x3/16",4,.1875,3.93],
 ["2x1/4",2,.25,2.53],["4x1/4",4,.25,5.06],["6x1/4",6,.25,7.6],
 ["4x3/8",4,.375,7.6],["8x3/8",8,.375,15.19],
 ["4x1/2",4,.5,10.13],["6x1/2",6,.5,15.19],
 ["4x3/4",4,.75,15.19],["8x3/4",8,.75,30.99]
 ].map(([size,width,thickness,mass])=>({
 id:"MX-FLAT-"+size.replace(/[^0-9A-Za-z]/g,"-"),
 label:"Solera "+size+" in · "+inch(width)+" × "+inch(thickness)+" mm · de canto",
 widthMm:inch(thickness),depthMm:inch(width),massKgPerM:mass,
 sourceUrl:extendedSource.anglesChannels,sourceLabel:"Metric · solera / barra plana",family:"flat-bar"
 }))
];

// Selección ampliada de geometrías tabuladas W según el listado de datos AISC v16.0.
// A(mm²) se ESTIMA desde kg/m÷0.00785; NO es el área certificada del perfil.
const extraWData=[
 ["W6X9",13.5,150,6.83,91.1],["W6X12",18,153,9.2,120],["W6X15",22.5,152,12.1,159],["W6X20",29.8,157,17.2,220],
 ["W8X10",15,200,12.8,128],["W8X13",19.3,203,16.5,162],["W8X15",22.5,206,20,193],["W8X21",31.3,210,31.3,298],["W8X24",35.9,201,34.4,342],["W8X31",46.1,203,45.8,451],
 ["W10X12",17.9,251,22.4,179],["W10X15",22.3,254,28.7,226],["W10X17",25.3,257,34.1,265],["W10X19",28.4,259,40.1,308],["W10X26",38.5,262,59.9,457],["W10X30",44.8,267,70.8,531],["W10X33",49.1,247,71.2,574],
 ["W12X14",21,302,36.9,244],["W12X16",23.8,305,42.9,280],["W12X19",28.3,310,54.1,349],["W12X22",32.7,312,64.9,416],["W12X30",44.5,312,99.1,633],["W12X35",52,318,119,747],["W12X40",60,302,128,844],
 ["W14X22",32.9,348,82.8,475],["W14X26",39,353,102,578],["W14X30",44,351,121,688],["W14X34",51,356,142,796],
 ["W16X26",38.8,399,125,629],["W16X31",46.1,404,156,773],["W16X36",53,404,186,926],["W16X40",60,406,216,1060],
 ["W18X35",52,450,212,944],["W18X40",60,455,255,1120],["W18X46",68,460,296,1290],["W18X50",74,457,333,1460],
 ["W21X44",66,526,351,1340],["W21X48",72,523,399,1520],["W21X50",74,528,410,1550]
];
export const extraAiscWProfiles=extraWData.map(([id,massKgPerM,depthMm,IxMillion,SxThousand])=>({
 id,designation:id,depthMm,massKgPerM,
 inertiaXmm4:IxMillion*1e6,sectionModulusXmm3:SxThousand*1e3,
 areaMm2:Math.round(massKgPerM/.00785),
 areaEstimated:true,
 sourceUrl:"https://beamchart.com/wide-flange-beam-sizes-metric/",
 sourceLabel:"Beamchart · tabla W referenciada a AISC v16.0 · verificar ficha AISC"
}));
