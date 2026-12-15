// Orden y formato unificado para bibliotecas técnicas; no modifica referencias ni cálculos.
// El nombre de familia, la geometría, el espesor/calibre y la referencia se presentan siempre en el mismo orden.
const n=v=>Number(v);
const rounded=(v,d=2)=>Number(n(v).toFixed(d)).toLocaleString("en-US",{maximumFractionDigits:d});
const inches=v=>{const x=n(v)/25.4;const whole=Math.floor(x+1e-7),f=x-whole;const opts=[[0,""],[.125,"⅛"],[.25,"¼"],[.375,"⅜"],[.5,"½"],[.625,"⅝"],[.75,"¾"],[.875,"⅞"]];let closest=opts.reduce((best,c)=>Math.abs(c[0]-f)<Math.abs(best[0]-f)?c:best,opts[0]);if(Math.abs(closest[0]-f)>.018)return Number(x.toFixed(3)).toString();return whole?whole+(closest[1]?" "+closest[1]:""):closest[1]||"0";};
const numericSort=(a,b)=>a-b;
export const catalogNaturalCompare=(a,b)=>String(a).localeCompare(String(b),"es",{numeric:true,sensitivity:"base"});
export function sortCatalog(items,category="name"){
 const copy=[...items];const by=(a,b)=>a-b;
 if(category==="ptr")return copy.sort((a,b)=>by(Math.min(a.widthMm,a.depthMm),Math.min(b.widthMm,b.depthMm))||by(Math.max(a.widthMm,a.depthMm),Math.max(b.widthMm,b.depthMm))||by(a.thicknessMm,b.thicknessMm)||catalogNaturalCompare(a.id,b.id));
 if(category==="angle")return copy.sort((a,b)=>by(a.depthMm,b.depthMm)||by(a.widthMm,b.widthMm)||by(a.thicknessMm,b.thicknessMm));
 if(category==="channel")return copy.sort((a,b)=>by(a.depthMm,b.depthMm)||by(a.massKgPerM,b.massKgPerM));
 if(category==="pipe")return copy.sort((a,b)=>by(a.diameterMm,b.diameterMm)||by(a.thicknessMm,b.thicknessMm));
 if(category==="flat")return copy.sort((a,b)=>by(a.depthMm,b.depthMm)||by(a.widthMm,b.widthMm));
 if(category==="bearing")return copy.sort((a,b)=>by(a.d,b.d)||catalogNaturalCompare(a.designation,b.designation)||catalogNaturalCompare(a.brand,b.brand));
 if(category==="chain")return copy.sort((a,b)=>by(a.pitchMm,b.pitchMm)||catalogNaturalCompare(a.model,b.model));
 if(category==="belt")return copy.sort((a,b)=>catalogNaturalCompare(a.part,b.part));
 if(category==="bolt")return copy.sort((a,b)=>by(Number(String(a[0]).slice(1)),Number(String(b[0]).slice(1))));
 if(category==="materials"){const families=["Acero al carbono","Acero inoxidable","Aluminio","Polímeros de ingeniería","Personalizado"];return copy.sort((a,b)=>families.indexOf(a.family)-families.indexOf(b.family)||catalogNaturalCompare(a.name,b.name));}
 return copy.sort((a,b)=>catalogNaturalCompare(a.label||a.name||a.id,b.label||b.name||b.id));
}
const gauge=p=>String(p.label||"").match(/\bcal(?:ibre)?\s*(\d+)/i)?.[1];
export function formatProfileOption(p,type){
 if(type==="tube"||type==="squaretube"||type==="ptr"){
  const sides=[p.widthMm,p.depthMm].sort(numericSort),a=sides[0],b=sides[1],square=Math.abs(a-b)<.01;
  const gaugeText=gauge(p)?"cal "+gauge(p):"t "+rounded(p.thicknessMm)+" mm";
  return "PTR "+(square?"cuadrado":"rectangular")+" · "+inches(a)+" × "+inches(b)+" in · "+rounded(a)+" × "+rounded(b)+" mm · "+gaugeText+" · t "+rounded(p.thicknessMm)+" mm";
 }
 if(type==="angle")return "Ángulo L "+(p.family==="unequal-angle"?"desigual":"igual")+" · "+inches(p.widthMm)+" × "+inches(p.depthMm)+" in · "+rounded(p.widthMm)+" × "+rounded(p.depthMm)+" × "+rounded(p.thicknessMm)+" mm";
 if(type==="channel")return "Canal CPS / U · "+inches(p.depthMm)+" in · h "+rounded(p.depthMm)+" × b "+rounded(p.flangeWidthMm)+" mm · "+rounded(p.massKgPerM)+" kg/m";
 if(type==="roundtube")return "Tubo NPS "+String(p.label).match(/NPS\s+([^·]+)/)?.[1].trim()+" · cédula "+String(p.label).match(/cédula\s+(\d+)/)?.[1]+" · Ø"+rounded(p.diameterMm)+" × "+rounded(p.thicknessMm)+" mm";
 if(type==="flat"||type==="rectangle")return "Solera · "+inches(p.depthMm)+" × "+inches(p.widthMm)+" in · "+rounded(p.depthMm)+" × "+rounded(p.widthMm)+" mm · de canto";
 if(type==="catalog")return "Perfil W · "+p.id+" · h "+rounded(p.depthMm)+" mm · "+rounded(p.massKgPerM,2)+" kg/m";
 return p.label||p.designation||p.name||p.id;
}
const groupOrder={W:0,PTR:1,angle:2,channel:3,pipe:4,flat:5};
export function componentSortKey(item){
 const id=String(item.id||"");
 if(item.category==="bearings"){const brand=String(item.label).split(" ")[0],rank={SKF:0,FAG:1,NTN:2};const bore=Number((item.description.match(/d\\s+(\\d+(?:\\.\\d+)?)/)||[])[1]??0);return [0,rank[brand]??9,String(bore).padStart(4,"0")+" · "+item.label];}
 if(item.category==="chains")return [1,Number((item.description.match(/Paso\s+(\d+(?:\.\d+)?)/)||[])[1]??0),item.label];
 if(item.category==="belts")return [2,Number((id.match(/A(\d+)/)||[])[1]??0),item.label];
 const kind=id.startsWith("W")?0:id.startsWith("R-")||id.startsWith("MX-PTR")?1:id.startsWith("MX-L-")?2:id.startsWith("MX-CPS")?3:id.startsWith("ASME-PIPE")?4:id.startsWith("MX-FLAT")?5:6;
 return [3,kind,item.label];
}
export function sortedCommercialEntries(items){return [...items].sort((a,b)=>{const x=componentSortKey(a),y=componentSortKey(b);return x[0]-y[0]||(Number.isFinite(x[1])&&Number.isFinite(y[1])?x[1]-y[1]:0)||catalogNaturalCompare(String(x[2]),String(y[2]));});}

export const normalizeCatalogSearch=value=>String(value??"").toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s*[×x]\s*/g,"x").replace(/½/g,"1/2").replace(/¼/g,"1/4").replace(/¾/g,"3/4").replace(/\s+/g," ").trim();
export function organizedSelectOptions(select,{firstValues=[]}={}){
 if(!select)return;
 const current=select.value;
 const options=[...select.options],keep=options.filter(o=>firstValues.includes(o.value)),remaining=options.filter(o=>!firstValues.includes(o.value));
 remaining.sort((a,b)=>catalogNaturalCompare(a.textContent,b.textContent));
 for(const option of [...keep,...remaining])select.append(option);
 if(options.some(o=>o.value===current))select.value=current;
}
