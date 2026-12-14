// Catálogo Tsubaki inicial. Solo se cargan dimensiones/modelos trazables y las tablas de potencia incluidas explícitamente.
const tsubakiModels = [
  ...[
    ["RS05B",8],["RF06B",9.525],["RS08B",12.7],["RS10B",15.875],["RS12B",19.05],["RS16B",25.4],["RS20B",31.75],["RS24B",38.1],["RS28B",44.45],["RS32B",50.8],["RS40B",63.5],["RS48B",76.2],["RS56B",88.9]
   ].map(([model,pitchMm])=>({manufacturer:"Tsubaki",family:"bs-din",model,pitchMm,standard:"BS/DIN · ISO 606 B",availability:model==="RS56B"?"Bajo pedido": "Catálogo"})),
  ...[
    ["RS25",6.35],["RS35",9.525],["RS40",12.7],["RS50",15.875],["RS60",19.05],["RS80",25.4],["RS100",31.75],["RS120",38.1],["RS140",44.45],["RS160",50.8],["RS180",57.15],["RS200",63.5],["RS240",76.2]
  ].map(([model,pitchMm])=>({manufacturer:"Tsubaki",family:"ansi",model,pitchMm,standard:"ANSI"}))
];

const RS08B_RPM=[1000,1200,1400,1600,1800,2100,2400,2700,3000,3500,4000];
const RS08B_19T=[7.27,8.57,9.43,9.43,7.90,6.27,5.13,4.30,3.67,2.91,2.38];
const MULTI_STRAND_FACTOR={1:1,2:1.7,3:2.5};
const TSUBAKI_RS08B_SOURCE="Tsubaki, Drive Chains & Sprockets, Standard Roller Chains, BS/DIN, RS08B, tabla Maximum kilowatt ratings, fila 19 dientes, lubricación B; columna de rpm inmediatamente inferior o igual a la velocidad de entrada. Catálogo oficial: https://en.tsubaki.ph/assets/Tsubaki-Drive-Chains-and-Sprockets.pdf#page=62";

export function getTsubakiChainModels(family="bs-din"){
  return tsubakiModels.filter(item=>item.family===family);
}
export function getTsubakiChainModel(model,family){
  return tsubakiModels.find(item=>item.model===model&&(!family||item.family===family))??null;
}
export function lookupTsubakiChainPower({model,smallTeeth,inputRPM,lubrication,strands=1}){
  if(model!=="RS08B"||lubrication!=="B")return null;
  const z=Number(smallTeeth),rpm=Number(inputRPM),n=Number(strands);
  if(z!==19||!Number.isFinite(rpm)||rpm<1000||rpm>4000||!MULTI_STRAND_FACTOR[n])return null;
  let index=-1;
  for(let i=0;i<RS08B_RPM.length;i++){if(RS08B_RPM[i]<=rpm)index=i;else break;}
  if(index<0)return null;
  return {
    ratedPowerKW:RS08B_19T[index]*MULTI_STRAND_FACTOR[n],
    singleStrandPowerKW:RS08B_19T[index],
    multiStrandFactor:MULTI_STRAND_FACTOR[n],
    tableRPM:RS08B_RPM[index],
    lubrication:"B",
    source:TSUBAKI_RS08B_SOURCE
  };
}
export const chainCatalogMetadata={
  manufacturer:"Tsubaki",
  dimensionsSource:"https://tsubaki.es/productos/drive-chain/standard",
  ansiSource:"https://en.tsubaki.in/products/chain/attachment-chain/ansi-standard-attachment-chain/ansi-single-pitch-standard/",
  powerSource:"https://en.tsubaki.ph/assets/Tsubaki-Drive-Chains-and-Sprockets.pdf#page=62"
};
