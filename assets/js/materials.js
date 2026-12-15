import {materialCatalog,materialFamilies,materialMetrics,compareMaterials,materialUnits,exportMaterialRecord} from "./materials.mjs";
import {installFieldHelp} from "./field-help.js";
import {setSharedMaterial,getSharedMaterial,materialModuleCoverage} from "./material-link.mjs";
import {springMaterialCatalog} from "./springs.mjs";
import {GEAR_MATERIALS} from "./gear-materials.js";
import {boltPropertyClasses,boltCatalogSource,specializedEntry} from "./specialized-materials.mjs";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=(n,d=2)=>Number(n).toLocaleString("es-MX",{minimumFractionDigits:d,maximumFractionDigits:d});
const raw=n=>Number.isFinite(n)?String(Number(n.toFixed(8))):"";
const defaultCustom={id:"custom",name:"Material personalizado",family:"Personalizado",condition:"Ficha por confirmar",E:200000,Fy:250,Fu:400,nu:.3,rho:7850,alpha:12,sourceName:"",sourceUrl:"",kind:"Valores definidos por el usuario · validar"};
export function mountMaterials(root,notify=()=>{}){
 root._materialsController?.abort();
 const controller=new AbortController(),signal=controller.signal;
 root._materialsController=controller;
 let mode="guided",unit="SI",last=null,custom={...defaultCustom};
 const options=materialCatalog.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name)+'</option>').join("")+'<option value="custom">Personalizado · ficha técnica</option>';
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / MATERIALES</div><h1 class="view-title">Propiedades de materiales</h1><p class="view-copy">Consulta y compara propiedades para predimensionamiento mecánico. Catálogo de referencia con trazabilidad y material personalizado.</p></div><span class="banner-tag">MÓDULO 13</span></div>
 <div class="mechanical-banner"><div><b>Consulta técnica · no es certificado de material</b><p>Las propiedades pueden depender del espesor, forma de suministro, tratamiento, temperatura y norma. Los valores de referencia no sustituyen la ficha, el certificado del lote ni una verificación de diseño.</p></div><span class="banner-tag">REFERENCIA DOCUMENTADA</span></div>
 <div class="unit-toolbar"><span>Nivel de consulta</span><div class="unit-switch"><button type="button" class="unit-option active" id="mtGuided">Guiado</button><button type="button" class="unit-option" id="mtAdvanced">Avanzado</button></div><span>Unidades de propiedades</span><div class="unit-switch"><button type="button" class="unit-option active" id="mtSI">SI</button><button type="button" class="unit-option" id="mtUS">Imperial</button></div><small>Datos internos SI · resultados convertidos</small></div>
 <div class="beam-layout">
 <section class="panel"><div class="section-head"><h2>01 · Material de referencia</h2><small>CATÁLOGO · SELECCIÓN</small></div>
 <div class="field-grid bearing-fields">
 <label>Familia <span>FILTRO</span><select id="mtFamily">${materialFamilies.map(f=>'<option value="'+esc(f)+'">'+esc(f)+'</option>').join("")}</select></label>
 <label>Buscar material <span>DESIGNACIÓN</span><input type="search" id="mtSearch" placeholder="A36, 304, 6061-T6..."></label>
 <label>Material principal <span>SELECCIONA REFERENCIA</span><select id="mtPrimary">${options}</select></label>
 <label>Material para comparar <span>OPCIONAL</span><select id="mtSecondary">${options}</select></label>
 </div><p class="hint">En Guiado se muestran las propiedades principales, peso de ejemplo y comparativa. Avanzado ofrece constantes derivadas, expansión térmica y captura de materiales propios. El material personalizado no se guarda fuera de esta sesión.</p>
 <div id="mtCustomPanel" class="beam-advanced" hidden><div class="section-head"><h2>02 · Material personalizado</h2><small>AVANZADO · FICHA TÉCNICA</small></div>
 <div class="field-grid bearing-fields">
 <label>Nombre personalizado <span>IDENTIFICACIÓN</span><input type="text" id="mtCustomName" value="Material personalizado" maxlength="100"></label>
 <label>Condición o tratamiento <span>TRAZABILIDAD</span><input type="text" id="mtCondition" value="Ficha por confirmar" maxlength="120"></label>
 <label>Módulo elástico E <span class="mt-e-unit">MPa</span><input type="number" id="mtE" step="any" value="200000"></label>
 <label>Límite de fluencia Fy <span class="mt-stress-unit">MPa</span><input type="number" id="mtFy" step="any" value="250"></label>
 <label>Resistencia última Fu <span class="mt-stress-unit">MPa</span><input type="number" id="mtFu" step="any" value="400"></label>
 <label>Coeficiente de Poisson ν <span>ADIMENSIONAL</span><input type="number" id="mtNu" step="any" value="0.3"></label>
 <label>Densidad ρ <span class="mt-density-unit">kg/m³</span><input type="number" id="mtRho" step="any" value="7850"></label>
 <label>Expansión térmica α <span>µm/(m·°C)</span><input type="number" id="mtAlpha" step="any" value="12"></label>
 <label>Fuente de propiedades <span>OBLIGATORIA PARA USO DOCUMENTADO</span><input type="text" id="mtSource" placeholder="Fabricante · ficha · edición · página"></label>
 </div><p class="hint">Los valores personalizados pueden consultarse para predimensionamiento, pero se marcarán como NO DOCUMENTADOS hasta introducir su fuente. La resistencia Fu debe ser mayor o igual a Fy. El cambio de unidades no modifica la ficha interna SI.</p>
 </div></section>
 <section class="panel"><div class="section-head"><h2>03 · Ejemplo y comparación</h2><small>ENTRADAS</small></div>
 <div class="field-grid bearing-fields">
 <label>Volumen de pieza <span>cm³ · EJEMPLO</span><input type="number" id="mtVolume" value="1000" min="0.001" step="any"></label>
 <label>Variación de temperatura ΔT <span>°C · CON SIGNO</span><input type="number" id="mtDeltaT" value="30" step="any"></label>
 <label>Longitud inicial L <span>mm · DILATACIÓN LIBRE</span><input type="number" id="mtLength" value="1000" min="0.001" step="any"></label>
 </div>
 <div class="beam-advanced" id="mtAdvancedInfo" hidden><p class="hint">Constantes derivadas para material isótropo: G = E/[2(1+ν)] y K = E/[3(1−2ν)]. El peso y la dilatación se estiman sin considerar cavidades, fijaciones ni gradientes térmicos.</p></div>
 <div class="panel beam-action" style="margin-top:14px"><div><b>Comparación de propiedades</b><p>Relación de rigidez, fluencia, masa y expansión térmica. No es una selección automática de material.</p></div><button type="button" id="mtCalculate" class="primary-btn">CALCULAR Y VERIFICAR ↗</button><div class="chain-error" role="alert" id="mtError" hidden></div></div>
 </section></div>
 <section class="panel beam-results" id="mtResults"><div class="section-head"><h2>04 · Ficha y resultados</h2><small>COMPARACIÓN · REFERENCIA</small></div><div id="mtResult"><div class="chain-result-empty">Selecciona los materiales y pulsa <b>Calcular y verificar</b>.</div></div></section>
 <section class="panel beam-method"><div class="section-head"><h2>05 · Método, hipótesis y bibliografía</h2><small>TRAZABILIDAD</small></div>
 <p><b>Constantes isotrópicas:</b> G = E/[2(1+ν)] y K = E/[3(1−2ν)]. <b>Masa:</b> m = ρV. <b>Dilatación libre:</b> ΔL = α·L·ΔT, con α en 1/°C. <b>Índice comparativo de resistencia específica:</b> Fy/ρ; no es factor de seguridad.</p>
 <p><b>Aplicabilidad:</b> valores de referencia a temperatura ambiente, material idealizado isótropo y lineal hasta fluencia. No se evalúan fatiga, corrosión, soldabilidad, tratamientos, concentraciones de esfuerzo, costo, propiedades a temperatura elevada ni modos de falla de una pieza real.</p>
 <p class="hint">Fuentes individuales y condición de referencia se muestran dentro de la ficha del material. Los mínimos normativos dependen de especificación y espesor. Los valores típicos no son propiedades garantizadas. Verifica siempre certificado y edición del documento de fabricación.</p>
  <details class="hint"><summary><b>Compatibilidad con las 13 calculadoras</b> · ver transferencias permitidas</summary><div class="beam-detail-grid">${materialModuleCoverage.map(entry=>'<div><span>'+esc(entry.id+' · '+entry.module)+'</span><b>'+esc(entry.status==='linked'?'VINCULADO · '+entry.properties.join(', '):entry.status==='structural-only'?'SOLO A36 / A572 / A992 · '+entry.properties.join(', '):entry.status==='source'?'BIBLIOTECA CENTRAL':entry.status==='not-applicable'?'NO APLICA AL CÁLCULO ACTUAL':(['03','04','07'].includes(entry.id)?'CATÁLOGO ESPECIALIZADO · CONSULTABLE':'CATÁLOGO ESPECIALIZADO · NO VINCULADO'))+'</b></div>').join('')}</div><p>Una transferencia de propiedades no constituye aprobación normativa ni verificación integral. Los módulos especializados conservan sus propios datos y fuentes.</p></details>
 </section>
 <section class="panel beam-method"><div class="section-head"><h2>06 · Catálogos especializados</h2><small>RESORTES · TORNILLOS · ENGRANES</small></div>
 <p class="hint">Consulta las mismas referencias empleadas por los motores especializados. No se transfieren como una fluencia genérica ni se consideran certificados de lote.</p>
 <div class="field-grid bearing-fields"><label>Familia de elemento <span>CATÁLOGO ESPECIALIZADO</span><select id="mtSpecialFamily"><option value="spring">Alambre para resortes</option><option value="bolt">Tornillo ISO 898-1</option><option value="gear">Acero para engranes</option></select></label><label>Grado o condición <span>REFERENCIA</span><select id="mtSpecialGrade"></select></label></div>
 <div id="mtSpecialInfo" class="beam-detail-grid" aria-live="polite"></div><p class="hint" id="mtSpecialWarning">La verificación final depende de geometría, condición, norma y fuente del fabricante.</p>
 </section>`;
 const $=id=>root.querySelector(id);
 const specialGroups={spring:springMaterialCatalog.map(m=>({id:m.id,label:m.name})),bolt:Object.keys(boltPropertyClasses).map(id=>({id,label:"Clase "+id})),gear:Object.values(GEAR_MATERIALS).map(m=>({id:m.id,label:m.label}))};
 function renderSpecialGrade(){const family=$("#mtSpecialFamily").value,options=specialGroups[family];$("#mtSpecialGrade").innerHTML=options.map(o=>'<option value="'+esc(o.id)+'">'+esc(o.label)+'</option>').join("");renderSpecialInfo();}
 function renderSpecialInfo(){const family=$("#mtSpecialFamily").value,id=$("#mtSpecialGrade").value,m=specializedEntry(family,id,{springs:springMaterialCatalog,gears:GEAR_MATERIALS});let fields=[],warning="";
  if(family==="spring"){fields=[["Alambre",m.name],["G",m.G+" MPa"],["E",m.E+" MPa"],["Sut",m.A+" / d^"+m.m+" MPa (d en mm)"],["Rango de diámetro",m.range],["Relación de fluencia cortante/Sut",String(m.shearYieldRatio)]];warning="ASTM "+m.id+" · constantes empíricas orientativas de resistencia por diámetro; fatiga Sse/Ssu no incluida. Confirmar condición y proveedor.";}else if(family==="bolt"){fields=[["Clase ISO",m.id],["Rm",m.rm+" MPa"],["Rp0.2",m.ry+" MPa"],["Sp",m.proof+" MPa"]];warning=boltCatalogSource.standard+" · "+boltCatalogSource.note;}else{fields=[["Material",m.label],["E",m.elasticModulusMPa+" MPa"],["Poisson ν",String(m.poisson)],["Fluencia",m.yieldMPa||"NO EVALUABLE"],["Tracción",m.tensileMPa||"NO EVALUABLE"],["Dureza",m.hardness||"NO DOCUMENTADA"],["Procedencia",m.sourceLabel||"No documentada"]];warning=m.note+" No se infieren esfuerzos admisibles AGMA ni resistencia a fatiga.";}
  $("#mtSpecialInfo").innerHTML=fields.map(([name,value])=>'<div><span>'+esc(name)+'</span><b>'+esc(value)+'</b></div>').join("");$("#mtSpecialWarning").textContent=warning;
 }
 $("#mtSpecialFamily").addEventListener("change",renderSpecialGrade,{signal});$("#mtSpecialGrade").addEventListener("change",renderSpecialInfo,{signal});renderSpecialGrade();
 const stresses=id=>["mtFy","mtFu"].includes(id),convert=(id,number,toUS)=>id==="mtE"?(toUS?number/6894.757293168361:number*6894.757293168361):stresses(id)?(toUS?number*materialUnits.MPaToKsi:number/materialUnits.MPaToKsi):id==="mtRho"?(toUS?number*materialUnits.kgm3ToLbIn3:number/materialUnits.kgm3ToLbIn3):number;
 const selected=id=>$("#"+id).value==="custom"?custom:materialCatalog.find(m=>m.id===$("#"+id).value);
 function renderCustom(){const vals={mtCustomName:custom.name,mtCondition:custom.condition,mtE:custom.E,mtFy:custom.Fy,mtFu:custom.Fu,mtNu:custom.nu,mtRho:custom.rho,mtAlpha:custom.alpha,mtSource:custom.sourceName};for(const [id,v] of Object.entries(vals)){$("#"+id).value=typeof v==="number"?raw(unit==="US"?convert(id,v,true):v):v;}}
 function readCustom(){custom={...custom,name:$("#mtCustomName").value.trim()||"Material personalizado",condition:$("#mtCondition").value.trim()||"Condición no especificada",E:unit==="US"?convert("mtE",Number($("#mtE").value),false):Number($("#mtE").value),Fy:unit==="US"?convert("mtFy",Number($("#mtFy").value),false):Number($("#mtFy").value),Fu:unit==="US"?convert("mtFu",Number($("#mtFu").value),false):Number($("#mtFu").value),nu:$("#mtNu").value.trim()===""?"":Number($("#mtNu").value),rho:unit==="US"?convert("mtRho",Number($("#mtRho").value),false):Number($("#mtRho").value),alpha:$("#mtAlpha").value.trim()===""?"":Number($("#mtAlpha").value),sourceName:$("#mtSource").value.trim()};}
 function updateVisibility(){const customSelected=$("#mtPrimary").value==="custom"||$("#mtSecondary").value==="custom";$("#mtCustomPanel").hidden=mode!=="advanced"||!customSelected;$("#mtAdvancedInfo").hidden=mode!=="advanced";}
 function listMaterials(){const family=$("#mtFamily").value,q=$("#mtSearch").value.toLocaleLowerCase("es");for(const id of ["mtPrimary","mtSecondary"]){const node=$("#"+id),current=node.value;node.innerHTML=materialCatalog.filter(m=>(family==="Todas"||family===m.family)&&(m.name+" "+m.condition).toLocaleLowerCase("es").includes(q)).map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name)+'</option>').join("")+'<option value="custom">Personalizado · ficha técnica</option>';if([...node.options].some(o=>o.value===current))node.value=current;}updateVisibility();invalidate();}
 function invalidate(){last=null;$("#mtError").hidden=true;$("#mtResult").innerHTML='<div class="chain-result-empty">Los datos cambiaron. Pulsa <b>Calcular y verificar</b> para actualizar la comparación.</div>';}
 function units(next){if(unit===next)return;const customVisible=$("#mtCustomPanel").hidden===false;if(customVisible)readCustom();unit=next;$("#mtSI").classList.toggle("active",unit==="SI");$("#mtUS").classList.toggle("active",unit==="US");root.querySelectorAll(".mt-e-unit").forEach(x=>x.textContent=unit==="SI"?"MPa":"Msi");root.querySelectorAll(".mt-stress-unit").forEach(x=>x.textContent=unit==="SI"?"MPa":"ksi");root.querySelectorAll(".mt-density-unit").forEach(x=>x.textContent=unit==="SI"?"kg/m³":"lb/in³");renderCustom();if(last)render(last);}
 const details=(title,rows)=>'<h3>'+esc(title)+'</h3><div class="beam-detail-grid">'+rows.map(([name,value])=>'<div><span>'+esc(name)+'</span><b>'+esc(value)+'</b></div>').join("")+'</div>';
 const dim=(m)=>unit==="SI"?{E:fmt(m.E,1)+" MPa",Fy:fmt(m.Fy,1)+" MPa",Fu:fmt(m.Fu,1)+" MPa",rho:fmt(m.rho,1)+" kg/m³",G:fmt(m.E/(2*(1+m.nu)),1)+" MPa",K:fmt(m.E/(3*(1-2*m.nu)),1)+" MPa"}:{E:fmt(m.E/6894.757293168361,3)+" Msi",Fy:fmt(m.Fy*materialUnits.MPaToKsi,3)+" ksi",Fu:fmt(m.Fu*materialUnits.MPaToKsi,3)+" ksi",rho:fmt(m.rho*materialUnits.kgm3ToLbIn3,5)+" lb/in³",G:fmt(m.E/(2*(1+m.nu))/6894.757293168361,3)+" Msi",K:fmt(m.E/(3*(1-2*m.nu))/6894.757293168361,3)+" Msi"};
 function block(info,label){const m=info.material,d=dim(m);return details(label+" · "+m.name,[["Familia",m.family],["Condición",m.condition],["Módulo elástico E",d.E],["Fluencia Fy",d.Fy],["Resistencia última Fu",d.Fu],["Poisson ν",fmt(m.nu,3)],["Densidad ρ",d.rho],["Módulo cortante G",d.G],["Masa del volumen indicado",fmt(info.massKg,3)+" kg"],["Dilatación libre ΔL",fmt(info.elongationMm,4)+" mm"]])+(mode==="advanced"?details(label+" · propiedades avanzadas",[["Módulo volumétrico K",d.K],["Expansión térmica α",fmt(m.alpha,2)+" µm/(m·°C)"],["Índice Fy/ρ",fmt(info.specificYield,3)+" MPa/(g/cm³)"],["Deformación elástica Fy/E",fmt(info.elasticStrainAtYield*100,4)+" %"],["Fu/Fy",fmt(info.strengthRatio,3)] ]):"")+'<p class="hint"><b>Procedencia:</b> '+esc(m.kind||"Referencia")+'. '+(m.sourceUrl?'<a href="'+esc(m.sourceUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(m.sourceName)+'</a>':esc(m.sourceName||"FUENTE NO DOCUMENTADA"))+'.</p>';
 }
 function render(result){const c=result.comparison;$("#mtResult").innerHTML='<div class="result-title"><span class="eyebrow">CONSULTA Y COMPARACIÓN · NO CERTIFICACIÓN</span><h2 class="'+(result.documented?"pass":"warn")+'">'+(result.documented?"DATOS DE REFERENCIA · CONSULTA DISPONIBLE":"REFERENCIA NO DOCUMENTADA · VERIFICAR FUENTE")+'</h2><p class="hint">Las propiedades listadas no sustituyen certificados ni constituyen evaluación de una pieza.</p></div><div class="result-metrics"><div><span>Masa · material A</span><b>'+fmt(c.A.massKg,3)+' kg</b></div><div><span>Masa · material B</span><b>'+fmt(c.B.massKg,3)+' kg</b></div><div><span>Rigidez E(A)/E(B)</span><b>'+fmt(c.stiffnessRatio,3)+' ×</b></div><div><span>Relación fluencia Fy(A)/Fy(B)</span><b>'+fmt(c.yieldRatio,3)+' ×</b></div></div>'+block(c.A,"Material A")+block(c.B,"Material B")+details("Comparativa directa",[["Diferencia de masa A frente a B",fmt(c.massChangePct,2)+" %"],["Resistencia específica relativa A/B",fmt(c.specificYieldRatio,3)+" ×"],["Expansión α(A)/α(B)",fmt(c.thermalRatio,3)+" ×"],["Volumen supuesto",fmt(c.A.volumeCm3,1)+" cm³"],["Variación ΔT",fmt(c.A.deltaTC,1)+" °C"],["Longitud inicial",fmt(c.A.lengthMm,1)+" mm"]])+'<p class="hint">Interpretación: los índices comparativos NO significan que uno de los materiales cumpla automáticamente un estado límite. Se deben comprobar solicitaciones, geometría, vida, entorno, norma, fabricación y datos certificados.</p><button type="button" id="mtCopy" class="subtle-btn">COPIAR FICHA JSON ↗</button>';
 $("#mtCopy").addEventListener("click",async()=>{const payload=JSON.stringify({schema:"calingsuite.materials.comparison.v1",materialA:exportMaterialRecord(c.A.material),materialB:exportMaterialRecord(c.B.material),inputs:{volumeCm3:c.A.volumeCm3,deltaTC:c.A.deltaTC,lengthMm:c.A.lengthMm}},null,2);try{await navigator.clipboard.writeText(payload);notify("Ficha copiada en JSON; preparada para compartir propiedades entre módulos.");}catch{notify("El navegador no autorizó copiar al portapapeles.");}},{signal});}
 function calculate(){try{if($("#mtCustomPanel").hidden===false)readCustom();const A=selected("mtPrimary"),B=selected("mtSecondary");const c=compareMaterials(A,B,$("#mtVolume").value,$("#mtDeltaT").value,$("#mtLength").value);last={comparison:c,documented:[A,B].every(m=>m.id!=="custom"||Boolean(m.sourceName.trim()))};render(last);$("#mtError").hidden=true;if(A.id!=="custom"||String(A.sourceName||"").trim()){setSharedMaterial(A);$("#mtResult").insertAdjacentHTML("beforeend",'<p class="hint"><b>Material A vinculado:</b> disponible para Ejes, Vigas y Placas; en Columnas solo se admiten aceros estructurales del catálogo. La selección se mantiene al navegar dentro de esta sesión.</p>');notify("Material principal disponible en las calculadoras compatibles.");}else{$("#mtResult").insertAdjacentHTML("beforeend",'<p class="hint">Material personalizado SIN FUENTE: solo consulta local; añade su ficha técnica para transferirlo a otras calculadoras.</p>');notify("Ficha calculada sin compartir: falta fuente técnica.");}}catch(e){last=null;$("#mtError").textContent=e.message;$("#mtError").hidden=false;$("#mtResult").innerHTML='<div class="chain-result-empty">Consulta NO EVALUABLE: corrige las propiedades indicadas.</div>';}}
 function modeSwitch(next){mode=next;$("#mtGuided").classList.toggle("active",next==="guided");$("#mtAdvanced").classList.toggle("active",next==="advanced");updateVisibility();invalidate();}
 $("#mtPrimary").value="a36";$("#mtSecondary").value="6061t6";
 const remembered=getSharedMaterial();
 if(remembered){
  if(remembered.id==="custom"){custom={...remembered};$("#mtPrimary").value="custom";modeSwitch("advanced");}
  else if([...$("#mtPrimary").options].some(o=>o.value===remembered.id))$("#mtPrimary").value=remembered.id;
 }
 renderCustom();
 ["mtFamily","mtSearch"].forEach(id=>$("#"+id).addEventListener("input",listMaterials,{signal}));
 ["mtPrimary","mtSecondary"].forEach(id=>$("#"+id).addEventListener("change",()=>{if(($("#mtPrimary").value==="custom"||$("#mtSecondary").value==="custom")&&mode!=="advanced")modeSwitch("advanced");updateVisibility();invalidate();},{signal}));
 ["mtVolume","mtDeltaT","mtLength","mtCustomName","mtCondition","mtE","mtFy","mtFu","mtNu","mtRho","mtAlpha","mtSource"].forEach(id=>$("#"+id).addEventListener("input",invalidate,{signal}));
 $("#mtGuided").addEventListener("click",()=>modeSwitch("guided"),{signal});$("#mtAdvanced").addEventListener("click",()=>modeSwitch("advanced"),{signal});
 $("#mtSI").addEventListener("click",()=>units("SI"),{signal});$("#mtUS").addEventListener("click",()=>units("US"),{signal});
 $("#mtCalculate").addEventListener("click",calculate,{signal});
 installFieldHelp(root,{
 mtFamily:{title:"Familia de material",body:"Filtra el catálogo; no modifica las propiedades físicas. Incluye aceros estructurales, inoxidables, aluminio y material personalizado."},
 mtPrimary:{title:"Material principal",body:"Material A para consulta y comparación. Los valores de catálogo son referencias y pueden depender de forma, espesor y condición."},
 mtSecondary:{title:"Segundo material",body:"Material B con el que se comparan masa, rigidez y resistencia. Los dos se evalúan con el mismo volumen y ΔT."},
 mtVolume:{title:"Volumen de pieza",body:"Volumen neto de una pieza hipotética en cm³; 1000 cm³ = 0.001 m³. No incluye huecos no descontados."},
 mtDeltaT:{title:"Variación de temperatura",body:"Temperatura final menos inicial; valor negativo significa enfriamiento. No cambia las propiedades del material, solo la estimación de expansión lineal."},
 mtLength:{title:"Longitud de referencia",body:"Longitud inicial de la pieza en mm para estimar dilatación libre con temperatura uniforme."},
 mtE:{title:"Módulo de Young E",body:"Pendiente elástica esfuerzo-deformación en MPa o Msi; controla rigidez elástica. No es resistencia de fluencia."},
 mtFy:{title:"Límite de fluencia Fy",body:"Límite de inicio de plasticidad o Rp0.2, bajo condiciones de suministro conocidas."},
 mtFu:{title:"Resistencia última Fu",body:"Máximo nominal de tensión en ensayo; debe ser igual o mayor a Fy."},
 mtNu:{title:"Poisson ν",body:"Contracción transversal elástica; el cálculo de G y K supone material isótropo."},
 mtRho:{title:"Densidad ρ",body:"Masa por unidad de volumen. Permite calcular masa estimada de la pieza."},
 mtAlpha:{title:"Expansión térmica α",body:"Coeficiente lineal de dilatación aproximado expresado en µm/(m·°C); equivale a 10⁻⁶ /°C."},
 mtSource:{title:"Fuente verificable",body:"Identifica fabricante, ficha técnica, edición y página de donde proceden todas las propiedades de la ficha personalizada."}
 });
}
