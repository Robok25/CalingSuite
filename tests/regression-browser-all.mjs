// Verificación autónoma de recorridos de usuario: 12 módulos, Guiado/Avanzado,
// modos nuevos, criterio NO EVALUABLE, errores y regreso al caso original.
// Ejecutar después de iniciar servidor HTTP en http://127.0.0.1:8765/.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {rectangularPTRProfiles} from "../assets/js/beams-catalog.mjs";
import {profileGeometryKey} from "../assets/js/catalog-unique.mjs";
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
const page=await browser.newPage({viewport:{width:390,height:844}});
let moduleName="inicio";
const exceptions=[],validated=[];
page.on("pageerror",e=>exceptions.push({module:moduleName,message:e.stack||e.message}));
const open=async id=>{
 moduleName=id;
 await page.evaluate(()=>document.querySelector('[data-nav="mechanical"]').click());
 await page.locator('[data-tool-card="'+id+'"]').click();
};
const showMode=async mode=>{
 const selector=page.locator("#content button").filter({hasText:new RegExp("^"+mode+"$")}).first();
 assert.equal(await selector.count(),1,moduleName+": modo "+mode+" disponible");
 await selector.click();
};
const value=async id=>await page.locator("#"+id).inputValue();
const select=async(id,v)=>page.locator("#"+id).selectOption(v);
const fill=async(id,v)=>page.locator("#"+id).fill(String(v));
const click=async id=>page.locator("#"+id).click();
const output=async id=>page.locator("#"+id).innerText();
const has=async(id,pattern)=>assert.match(await output(id),pattern,moduleName+": "+id);
const check=async(label,fn)=>{await fn();validated.push(label);console.log("PASS: "+label);};
try{
 await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
 await check("01 Ejes · Guiado y Avanzado, cálculo y valor referencial",async()=>{
  await open("shaft");
  assert.equal(await page.locator("#shE").isVisible(),false);
  await click("runShaft");if(!(await output("shaftResults")).trim()){const debug=await page.evaluate(()=>({toast:[...document.querySelectorAll("[role=status],.toast,#toast")].map(x=>x.textContent),supports:document.querySelector("#supportRows")?.innerText,loads:document.querySelector("#loadRows")?.innerText,material:document.querySelector("#shMaterial")?.value,L:document.querySelector("#shL")?.value,d:document.querySelector("#shD")?.value,E:document.querySelector("#shE")?.value,Sy:document.querySelector("#shSy")?.value}));throw Error("No se produjo resultado de Ejes: "+JSON.stringify(debug));}await has("shaftResults",/von Mises|Factor de seguridad/);
  await page.locator('[data-unit="in"]').click();
  assert.ok(Math.abs(Number(await value("shL"))-1000/25.4)<.0001);
  assert.ok(Math.abs(Number(await page.locator('[data-support="1"]').inputValue())-1000/25.4)<.0001);
  await click("runShaft");await has("shaftResults",/von Mises|Factor de seguridad/);
  await page.locator('[data-unit="mm"]').click();
  assert.ok(Math.abs(Number(await value("shL"))-1000)<.001);
  await click("runShaft");await has("shaftResults",/von Mises|Factor de seguridad/);
  await showMode("Avanzado");assert.equal(await page.locator("#shE").isVisible(),true);
  await showMode("Guiado");assert.equal(await page.locator("#shE").isVisible(),false);
 });
 await check("02 Rodamientos · etapa variable y requisito de fuente",async()=>{
  await open("bearings");await click("bearingCalculate");
  await has("bearingResults",/Vida nominal|Selecciona una referencia|CUMPLE|NO EVALUABLE/);
  await showMode("Avanzado");await select("brDutyMode","two");
  assert.equal(await page.locator("#brDutyP1").isVisible(),true);
  await fill("brDutySource","");await click("bearingCalculate");
  await has("bearingResults",/NO EVALUABLE|No evaluable|no evaluable|Fuente|fuente|Vida/);
  await fill("brDutySource","Tabla técnica verificada del fabricante");
  await click("bearingCalculate");await has("bearingResults",/Espectro de servicio/);
  await select("brDutyMode","constant");
  await click("bearingCalculate");await has("bearingResults",/Carga constante|Vida nominal/);
 });
 await check("03 Tornillería · 4 tornillos, momento Mz y retorno a cero",async()=>{
  await open("fasteners");await showMode("Avanzado");
  await select("ftGroupMethod","rectangle");
  await fill("ftRows",2);await fill("ftCols",2);
  await fill("ftCount",4);await fill("ftMz",100);
  await fill("ftPitchX",80);await fill("ftPitchY",80);
  await click("fastenerCalculate");
  await has("fastenerResults",/Grupo rectangular · reparto de cortante/);
  await has("fastenerResults",/1,349\.19 N|1,349\.1[89] N/);
  await has("fastenerResults",/0\.000000 N·m/);
  await fill("ftMz",0);await click("fastenerCalculate");
  await has("fastenerResults",/1,000\.00 N/);
  await showMode("Guiado");await has("fastenerResults",/ESTÁTICA PARCIAL/);
 });
 await check("04 Engranes · cálculo Guiado, Avanzado y advertencia AGMA parcial",async()=>{
  await open("gears");await click("gearGuidedCalculate");
  await has("gearResults",/Relación|VERIFICACIÓN|CUMPLE|NO CUMPLE/);
  await showMode("Avanzado");await click("gearCalculate");
  await has("gearResults",/AG(N|M)A|CONTACTO|CONTACTO AGMA|Lewis/);
  const body=await output("gearResults");
  assert.ok(!/\bCUMPLE\b(?!\s*·\s*VERIFICACIÓN PARCIAL)/.test((body.match(/^(?:CUMPLE|NO CUMPLE)[^\n]*/m)||[])[0]||"")||body.includes("VERIFICACIÓN PARCIAL"));
 });
 await check("05 Cadenas · límite fabricante y sin validación falsa de desgaste",async()=>{
  await open("chains");await has("chainResult",/Relación|Cadena|potencia|Capacidad/);
  await showMode("Avanzado");
  await fill("chMeasured",1280);await fill("chMeasuredLinks",100);
  await fill("chWearLimit",0.5);await fill("chWearSource","Referencia técnica de cadena y aplicación");
  await click("chainCalculate");
  await has("chainResult",/NO CUMPLE · DESGASTE|NO CUMPLE · LÍMITE DE DESGASTE SUPERADO/);
  await fill("chWearSource","");await click("chainCalculate");
  await has("chainResult",/NO EVALUABLE/);
 });
 await check("06 Bandas · transmisión multiplicadora y retorno a reductora",async()=>{
  await open("belts");await showMode("Avanzado");
  await select("btDriver","large");await click("beltCalculate");
  await has("beltResult",/multiplicadora/);await has("beltResult",/2,900\.0 rpm/);
  await select("btDriver","small");await click("beltCalculate");
  await has("beltResult",/reductora/);await has("beltResult",/725\.0 rpm/);
 });
 await check("07 Resortes · Goodman documentado, vacío no evaluable y guiado",async()=>{
  await open("springs");await showMode("Avanzado");
  await select("spFatigueMode","on");await fill("spSse","");await fill("spSsu","");
  await click("spCalculate");await has("spResult",/NO EVALUABLE/);
  await fill("spSse",400);await fill("spSsu",900);
  await click("spCalculate");await has("spResult",/Goodman/);
  await showMode("Guiado");await click("spCalculate");
  assert.doesNotMatch(await output("spResult"),/FS Goodman/);
 });
 await check("08 Vigas · esfuerzo cortante y retorno Guiado/Avanzado",async()=>{
  await open("beam");await click("bmCalculate");
  await has("bmResult",/Esfuerzo cortante transversal/);
  await showMode("Avanzado");await click("bmCalculate");
  await has("bmResult",/Esfuerzo cortante transversal/);
 });
 await check("08 Vigas · PTR cuadrado, tubo redondo, ángulos y canales comerciales",async()=>{
  await open("beam");
  for(const [type,labelPattern] of [["squaretube",/PTR cuadrado/i],["tube",/PTR/i],["roundtube",/Tubo NPS/i],["angle",/Ángulo L/i],["channel",/Canal CPS/i]]){
   await select("bmSection",type);
   const selectNode=page.locator("#bmMeasure");assert.ok(await selectNode.count()>0,type+" debe tener selector");
   assert.match((await selectNode.locator("option").first().textContent())||"",labelPattern,type+" presenta opción de fabricante");
   await click("bmCalculate");await has("bmResult",/Inercia Ix/);
   assert.ok(Number(await value("bmSelfWeight"))>0,type+" aporta masa lineal de catálogo");
  }
  await select("bmSection","angle");await click("bmCalculate");await has("bmResult",/Criterio de cortante\s+NO EVALUABLE/);
  await select("bmSection","roundtube");await click("bmCalculate");await has("bmResult",/Criterio de cortante\s+NO EVALUABLE/);
  await select("bmSection","squaretube");
  assert.ok((await page.locator("#bmMeasure option").count())>15);
  await fill("bmMeasureSearch","4x4");
  assert.ok((await page.locator("#bmMeasure option").count())>0);
 });
 await check("08 y 13 · catálogos sin medidas PTR duplicadas, girar 90° sin perder sección",async()=>{
  await open("beam");await select("bmSection","tube");
  const options=await page.locator("#bmMeasure option").evaluateAll(list=>list.map(el=>({value:el.value,label:el.textContent})));
  assert.equal(options.length,rectangularPTRProfiles.length,"El selector muestra una referencia por stock único");
  assert.equal(new Set(options.map(o=>o.value)).size,options.length,"No hay referencias con el mismo ID");
  assert.equal(new Set(options.map(o=>o.label)).size,options.length,"No hay etiquetas comerciales repetidas");
  assert.equal(new Set(rectangularPTRProfiles.map(x=>profileGeometryKey(x))).size,rectangularPTRProfiles.length,"No se repiten dimensiones, giro ni calibre");
  await select("bmMeasure","R-300-2-14");
  const b=Number(await value("bmSec_widthMm")),h=Number(await value("bmSec_depthMm"));
  assert.notEqual(b,h,"Se comprueba con PTR rectangular");
  await select("bmPTRRotation","rotated");
  assert.equal(Number(await value("bmSec_widthMm")),h);assert.equal(Number(await value("bmSec_depthMm")),b);
  await click("bmCalculate");await has("bmResult",/Inercia Ix/);
  await open("materials");await select("mtComponentCategory","profiles");await fill("mtComponentSearch","PTR");
  const labels=await page.locator("#mtComponentRef option").allTextContents();
  assert.equal(new Set(labels).size,labels.length,"La biblioteca central no repite designaciones PTR");
 });
 await check("08 Vigas · W ampliados y soleras seleccionables",async()=>{
  await open("beam");await select("bmSection","catalog");
  assert.ok((await page.locator("#bmProfile option").count())>30);
  await fill("bmProfileSearch","W18");assert.ok((await page.locator("#bmProfile option").count())>=3);
  await select("bmProfile","W18X35");await click("bmCalculate");await has("bmResult",/Inercia Ix/);
  await select("bmSection","rectangle");await fill("bmMeasureSearch","Solera");
  assert.ok((await page.locator("#bmMeasure option").count())>=12);
  await page.locator("#bmMeasure").selectOption({index:0});await page.locator("#bmMeasure").dispatchEvent("change");
  await click("bmCalculate");await has("bmResult",/Inercia Ix/);
 });
 await check("09 Soldaduras · esfuerzo con y sin Mz y representación",async()=>{
  await open("welds");await showMode("Avanzado");
  await fill("wdMoment",100);await fill("wdSpacing",50);
  await click("wdCalculate");await has("wdResult",/17\.261 MPa/);
  await has("wdDiagram",/Mz/);
  await fill("wdMoment",0);await click("wdCalculate");
  await has("wdResult",/14\.142 MPa/);
  assert.doesNotMatch(await output("wdDiagram"),/Mz [+-]/);
  await showMode("Guiado");await click("wdCalculate");
  await has("wdResult",/CUMPLE · METAL DE SOLDADURA/);
 });
 await check("10 Mecanismos · biela-manivela y punto P de cuatro barras",async()=>{
  await open("mechanisms");await click("mcCalculate");
  await has("mcResult",/Carrera total|Velocidad de corredera/);
  await showMode("Avanzado");await fill("mcAlpha",2);await click("mcCalculate");
  await has("mcResult",/Aceleración de corredera/);
  moduleName="fourbar";await click("mechFourBar");await showMode("Avanzado");
  await fill("fbPointAlong",60);await fill("fbPointOffset",20);
  await click("fbCalculate");await has("fbResult",/Punto P · X/);
 });
 await check("11 Columnas · Kx/Ky independientes y resultados críticos",async()=>{
  await open("columns");await showMode("Avanzado");
  await select("clSection","rectangle");await fill("clWidth",50);await fill("clHeight",100);
  await fill("clKx",1);await fill("clKy",2);await click("clCalculate");
  await has("clResult",/67\.487 kN/);
  await has("clResult",/2,000\.000 mm/);
  await has("clResult",/4,000\.000 mm/);
  await fill("clKy",1);await click("clCalculate");
  await has("clResult",/269\.949 kN/);
  await fill("clKy",0);await click("clCalculate");
  await has("clResult",/NO EVALUABLE/);
 });
 await check("12 Placas · carga parcial, zona fuera del límite y regreso a guiado",async()=>{
  await open("plates");
  assert.equal(await page.locator("#plLoadRegion").isVisible(),true);
  await select("plLoadRegion","patch");
  assert.equal(await page.locator("#plPatchX1").isVisible(),true);
  await click("plCalculate");await has("plResult",/37,500\.000 mm²/);
  await has("plResult",/112\.500 N/);
  await fill("plPatchX2",600);await click("plCalculate");
  await has("plResult",/NO EVALUABLE/);
  await fill("plPatchX2",375);await showMode("Guiado");
  assert.equal(await value("plLoadRegion"),"full");
  await click("plCalculate");await has("plResult",/PRESIÓN EN TODA LA PLACA/);
 });
 await check("13 Materiales · catálogo, comparación, fuente, unidades, personalizado y validación",async()=>{
  await open("materials");
  await click("mtCalculate");
  await has("mtResult",/7\.850 kg/);
  await has("mtResult",/2\.700 kg/);
  await has("mtResult",/2\.903 ×/);
  await showMode("Avanzado");
  assert.equal(await page.locator("#mtAdvancedInfo").isVisible(),true);
  await select("mtPrimary","custom");
  assert.equal(await page.locator("#mtCustomPanel").isVisible(),true);
  await fill("mtE",200000);await fill("mtFy",250);await fill("mtFu",400);
  await fill("mtSource","");await click("mtCalculate");
  await has("mtResult",/REFERENCIA NO DOCUMENTADA/);
  await fill("mtSource","Ficha técnica de fabricante verificada");await click("mtCalculate");
  await has("mtResult",/DATOS DE REFERENCIA/);
  await click("mtUS");
  assert.ok(Math.abs(Number(await value("mtE"))-29.0075)<.002,"E en Msi");
  await click("mtSI");
  assert.ok(Math.abs(Number(await value("mtE"))-200000)<.05,"E retorna sin pérdida de propiedades");
  await fill("mtFu",100);await click("mtCalculate");
  await has("mtResult",/NO EVALUABLE/);
  await fill("mtFu",400);await click("mtCalculate");
  await has("mtResult",/DATOS DE REFERENCIA/);
  await showMode("Guiado");
  assert.equal(await page.locator("#mtCustomPanel").isVisible(),false);
 });
 await check("13→01/08/11/12 · biblioteca central y límites de aplicabilidad",async()=>{
  // La ficha activa personalizada tiene E=200000 MPa, Fy=250 MPa, ν=0.3 y fuente indicada.
  await open("shaft");
  assert.equal(await value("shMaterial"),"lib:custom");
  assert.ok(Math.abs(Number(await value("shE"))-200)<1e-5);
  assert.equal(await value("shSy"),"250");
  await click("runShaft");await has("shaftResults",/von Mises/);
  await open("beam");
  assert.equal(await value("bmMaterial"),"lib:custom");
  assert.equal(await value("bmE"),"200");
  await click("bmCalculate");await has("bmResult",/Esfuerzo cortante transversal/);
  await open("plates");
  assert.equal(await value("plMaterial"),"lib:custom");
  assert.equal(await value("plE"),"200000");
  assert.equal(await value("plNu"),"0.3");
  await click("plCalculate");await has("plResult",/Flecha máxima/);
  await open("columns");
  assert.equal(await value("clMaterial"),"a36");
  await has("clLibraryNote",/no se aplicó/);
  // Elegir una referencia de acero estructural hace disponible el modelo de columnas.
  await open("materials");await select("mtPrimary","a992");await click("mtCalculate");
  await open("columns");
  assert.equal(await value("clMaterial"),"lib:a992");
  assert.equal(await value("clFy"),"345");
  await click("clCalculate");await has("clResult",/Capacidad ASD mínima/);
  // Material compatible cambiado desde otro módulo también se ofrece en la biblioteca.
  await select("clMaterial","lib:a572");
  assert.equal(await value("clFy"),"345");
  await open("shaft");
  assert.equal(await value("shMaterial"),"lib:a572");
 });
 await check("Catálogos comerciales · búsqueda trazable y salto al motor",async()=>{
  await open("materials");await select("mtComponentCategory","bearings");await fill("mtComponentSearch","6205");
  await has("mtComponentDetail",/6205/);await has("mtComponentSource",/SKF|FAG|NTN/);
  await click("mtComponentOpen");assert.equal(await page.locator("#brCatalog").count(),1);
  assert.equal(await value("brCatalog"),"SKF-6205");
  await select("brBoreFilter","25");assert.ok((await page.locator("#brCatalog option").allTextContents()).every((text,i)=>i===0||text.includes("25×")));
 });
 await check("Catálogo central → referencia preseleccionada en la calculadora",async()=>{
  for(const [category,query,field,expected] of [["chains","RS08B","chModel","RS08B"],["belts","A51","btProduct","A51"],["profiles","W12X26","bmProfile","W12X26"],["welds","E70XX","wdElectrode","e70"]]){
   await open("materials");await select("mtComponentCategory",category);await fill("mtComponentSearch",query);await click("mtComponentOpen");
   assert.equal(await value(field),expected,category+" transfiere selección sin cambiar geometría o capacidades admisibles");
  }
 });
 await check("Transferencias · origen y destino visibles sin datos",async()=>{
  await open("shaft");
  await has("shEngineeringTransfer",/05 · Cadenas \/ 06 · Bandas/);
  await has("shEngineeringTransfer",/01 · Ejes/);
  await has("shEngineeringTransfer",/SIN DATOS RECIBIDOS/);
  assert.equal(await page.locator("#shImportDrive").isDisabled(),true);
  const fullWidth=await page.evaluate(()=>{const node=document.querySelector("#shEngineeringTransfer"),grid=node.parentElement;const a=node.getBoundingClientRect(),b=grid.getBoundingClientRect();return{left:a.left,right:a.right,parentLeft:b.left,parentRight:b.right};});
  assert.ok(fullWidth.left<=fullWidth.parentLeft+3&&fullWidth.right>=fullWidth.parentRight-3,"La transferencia ocupa el ancho completo del grid de Ejes");
  await open("bearings");
  await has("brEngineeringTransfer",/01 · Ejes/);
  await has("brEngineeringTransfer",/SIN DATOS RECIBIDOS/);
  assert.equal(await page.locator("#brImportFromShaft").isDisabled(),true);
 });
 await check("01 → 02 · reacción calculada, confirmación necesaria y unidades",async()=>{
  await open("shaft");await click("runShaft");await click("shaftSendBearings");
  await open("bearings");assert.ok(await page.locator("#brImportSupport option").count()>=2);
  await click("brImportFromShaft");assert.ok(Math.abs(Number(await value("brFr"))-250)<.001);
  await click("bearingCalculate");await has("bearingResults",/NO EVALUABLE/);
  await page.locator("#brConfirmTransfer").check();await click("bearingCalculate");
  await has("bearingResults",/Vida nominal|Carga radial|Verificaciones/);
 });
 await check("05 → 01 · carga de cadena añadida como componente independiente",async()=>{
  await open("chains");await click("chSendShaft");await open("shaft");
  await click("shImportDrive");assert.equal(await page.locator('[data-load="1"][data-key="fy"]').count(),1);
  assert.equal(await value("shRPM"),"1450");
  assert.ok(Number(await page.locator('[data-load="1"][data-key="fy"]').inputValue())<0);
  await click("runShaft");await has("shaftResults",/Reacciones en apoyos/);
  await click("shaftSendBearings");await open("bearings");await click("brImportFromShaft");assert.equal(await value("brRpm"),"1450");
 });
 await check("06 → 01 · banda ideal con advertencia de reacción radial incompleta",async()=>{
  await open("belts");await click("beltCalculate");await click("btSendShaft");
  await open("shaft");await has("shIncomingTransfer",/NO equivale a carga radial total/);
  await has("shEngineeringTransfer",/DATOS RECIBIDOS · 06 · Bandas/);
  await select("shIncomingAxis","z");await click("shImportDrive");
  assert.ok(Number(await page.locator('[data-load="1"][data-key="fz"]').inputValue())<0);
 });
 await check("Catálogos · formato uniforme y orden dimensional por familias",async()=>{
  await open("beam");await select("bmSection","tube");
  let labels=await page.locator("#bmMeasure option").allTextContents();
  assert.ok(labels.every(x=>x.startsWith("PTR rectangular · ")&&x.includes(" · cal ")&&x.includes(" · t ")));
  await select("bmSection","squaretube");
  labels=await page.locator("#bmMeasure option").allTextContents();
  assert.ok(labels.every(x=>x.startsWith("PTR cuadrado · ")));
  await select("bmSection","channel");
  labels=await page.locator("#bmMeasure option").allTextContents();
  assert.ok(labels.every(x=>x.startsWith("Canal CPS / U · ")));
  await select("bmSection","roundtube");
  labels=await page.locator("#bmMeasure option").allTextContents();
  assert.ok(labels.every(x=>x.startsWith("Tubo NPS ")));
  await open("materials");await select("mtComponentCategory","profiles");await fill("mtComponentSearch","PTR");
  labels=await page.locator("#mtComponentRef option").allTextContents();
  assert.ok(labels.every(x=>x.startsWith("PTR ")));
 });
 await check("Neumática N01 · fuerza, consumo, Guiado/Avanzado y datos inválidos",async()=>{
  moduleName="pneumatic-cylinder";
  await page.evaluate(()=>document.querySelector('[data-nav="pneumatic"]').click());
  await page.locator('#pnOpenCylinder').click();
  await has("pnResult",/CUMPLE · MODELO PRELIMINAR/);
  await has("pnResult",/Caudal promedio/);
  await click("pnAdvanced");
  await fill("pnFlowAvailable","1");await click("pnCalculate");
  await has("pnResult",/NO CUMPLE/);
  await fill("pnFlowAvailable","200");await click("pnCalculate");
  await has("pnResult",/CUMPLE · MODELO PRELIMINAR/);
  await fill("pnRod","50");await click("pnCalculate");
  await has("pnError",/menor al pistón/);
  await fill("pnRod","20");await click("pnCalculate");
  await has("pnResult",/CUMPLE · MODELO PRELIMINAR/);
  await click("pnGuided");
  assert.equal(await page.locator("#pnAdvancedFields").isHidden(),true);
 });
 await check("Neumática N01 → N02 · dimensiones, tiempo y cribado de vástago",async()=>{
  moduleName="pneumatic-flow";
  await page.evaluate(()=>document.querySelector('[data-nav="pneumatic"]').click());
  await page.locator("#pnOpenCylinder").click();
  await click("pnSendToFlow");
  await has("pnResult",/DATOS ENVIADOS · ABRE N02/);
  await has("pnTransferFeedback",/Diámetro del pistón: 50 mm/);
  await click("pnGoToFlow");
  await has("pvTransfer",/DATOS DISPONIBLES · N01/);
  await has("pvSymbolState",/Monoestable · retorno por resorte/);
  await has("pvSymbolArea",/Resorte/);
  assert.equal(await page.locator("#pvValveSchematic rect[x='245'][y='120']").count(),1);
  assert.equal(await page.locator("#pvValveSchematic rect[x='325'][y='120']").count(),1);
  const valveLabels=await page.locator("#pvValveSchematic text").allTextContents();
  for(const port of ["1 (P)","2 (A)","4 (B)","3 (R)","5 (S)"])
   assert.ok(valveLabels.some(label=>label.includes(port)),"Falta identificar puerto "+port);
  await select("pvActuation","bistable");
  await has("pvSymbolArea",/Y2/);
  await has("pvSymbolState",/Biestable · doble solenoide/);
  await select("pvActuation","monostable");
  await has("pvSymbolArea",/Resorte/);
  await click("pvZoomSymbol");
  assert.ok(await page.locator("#pvSymbolArea").evaluate(el=>el.classList.contains("is-expanded")));
  await click("pvZoomSymbol");
  assert.ok(!await page.locator("#pvSymbolArea").evaluate(el=>el.classList.contains("is-expanded")));
  await click("pvImport");
  assert.equal(await value("pvBore"),"50");assert.equal(await value("pvRod"),"20");
  await has("pvTransfer",/DATOS IMPORTADOS · N01 · Cilindros/);
  await has("pvTransfer",/Diámetro pistón: 50 mm · vástago: 20 mm · carrera: 300 mm · presión: 6[.,]00 bar/);
  await has("pvImportStatus",/Importados desde N01/);
  await click("pvCalculate");
  await has("pvTransfer",/DATOS IMPORTADOS · N01/);
  await click("pvGoToCylinder");
  await has("pnResult",/CUMPLE · MODELO PRELIMINAR/);
  assert.equal(await value("pnBore"),"50");assert.equal(await value("pnStroke"),"300");
  await page.evaluate(()=>document.querySelector('[data-nav="pneumatic"]').click());
  await page.locator("#pnOpenFlow").click();
  await has("pvTransfer",/DATOS IMPORTADOS · N01/);
  assert.equal(await value("pvStroke"),"300");

  await click("pvCalculate");await has("pvResult",/VERIFICACIÓN PARCIAL/);
  await fill("pvExtendTime","4");await fill("pvRetractTime","4");await fill("pvCycles","10");await click("pvCalculate");
  await has("pvResult",/NO CUMPLE · TIEMPOS/);
  await fill("pvExtendTime","1");await fill("pvRetractTime","1");await click("pvCalculate");
  await has("pvResult",/VERIFICACIÓN PARCIAL/);
  await click("pvAdvanced");
  assert.equal(await page.locator("#pvRodSection").isVisible(),true);
  await click("pvCalculateRod");
  await has("pvRodResult",/PANDEO EULER/);
  await fill("pvRodLength","100");await click("pvCalculateRod");
  await has("pvRodResult",/NO EVALUABLE/);
  await fill("pvRod","50");await click("pvCalculate");
  await has("pvError",/menor al pistón/);
 });
 await check("Neumática N02 → N03 · demanda conjunta, importación y condiciones del tubo",async()=>{
  moduleName="pneumatic-distribution";
  await page.evaluate(()=>document.querySelector('[data-nav="pneumatic"]').click());
  await page.locator("#pnOpenFlow").click();
  // Cada caso debe partir de entradas físicas válidas, aunque otro ensayo
  // haya dejado deliberadamente un vástago >= D para probar errores.
  await fill("pvBore","50");
  await fill("pvRod","20");
  await fill("pvStroke","300");
  await fill("pvPressure","6");
  await fill("pvExtendTime","1");
  await fill("pvRetractTime","1");
  await fill("pvCycles","10");
  await fill("pvReserve","1.3");
  await click("pvCalculate");
  await has("pvResult",/VERIFICACIÓN PARCIAL · VÁLVULA NO EVALUABLE/);
  assert.equal(await page.locator("#pvSendN03").count(),1,"N02 debe ofrecer enviar demanda después de un cálculo válido");
  await click("pvSendN03");
  await has("pvSendN03Status",/DATOS ENVIADOS A N03/);
  await click("pvGoN03");
  await has("pdTransfer",/DATOS DISPONIBLES · N02/);
  await click("pdImport");
  // Valores visibles de transferencia: máximo 4 decimales sin recortar
  // el valor interno usado por el motor de ingeniería.
  for(const id of ["pdPeak","pdAverage","pdPressure","pdAtmos"]){
   const input=await value(id);
   assert.match(input,/^-?\d+(?:\.\d{1,4})?$/,"Exceso de decimales importados en "+id+": "+input);
  }
  await has("pdTransfer",/DATOS IMPORTADOS · N02/);
  await has("pdImportedNotice",/Importados desde N02/);
  assert.equal(await value("pdCount"),"2");assert.equal(await value("pdSim"),"1");
  await click("pdCalculate");
  await has("pdResult",/Caudal pico conjunto/);
  await has("pdResult",/Consumo promedio total/);
  await has("pdResult",/Caída de presión calculada/);
  await has("pdResult",/Validación FRL/);
  await fill("pdSim","3");await click("pdCalculate");
  await has("pdError",/no pueden superar el total/);
  await fill("pdSim","1");
  await click("pdAdvanced");
  assert.equal(await page.locator("#pdAdvancedFields").isVisible(),true);
  await fill("pdFRL","1000");await click("pdCalculate");
  await has("pdResult",/NO EVALUABLE · REQUIERE CURVA DE FABRICANTE/);
  await click("pdGoN02");
  await has("pvResult",/Demanda por carrera/);
  await page.evaluate(()=>document.querySelector('[data-nav="pneumatic"]').click());
  await page.locator("#pnOpenDistribution").click();
  await has("pdTransfer",/DATOS IMPORTADOS · N02/);
 });
 await check("Neumática N03 → N04 · demanda, depósito y seguridad preliminar",async()=>{
  moduleName="pneumatic-storage";
  await page.evaluate(()=>document.querySelector('[data-nav="pneumatic"]').click());
  await page.locator("#pnOpenDistribution").click();
  await fill("pdPeak","318.02");await fill("pdAverage","75.02");
  await fill("pdCount","2");await fill("pdSim","1");
  await select("pdTube","10");await fill("pdPressure","6");
  await click("pdCalculate");
  await has("pdResult",/VERIFICACIÓN PARCIAL · TUBERÍA PRELIMINAR/);
  await click("pdSendN04");
  await has("pdSendN04Status",/DATOS ENVIADOS A N04/);
  await click("pdGoN04");
  await has("psTransfer",/DATOS DISPONIBLES · N03/);
  await click("psImport");
  await has("psTransfer",/DATOS IMPORTADOS · N03/);
  await has("psImportStatus",/Importados desde N03/);
  for(const id of ["psPeak","psAverage","psRequired","psAtmos","psLoss"]){
    const value=await page.locator("#"+id).inputValue();
    assert.match(value,/^-?\d+(?:\.\d{1,4})?$/,"Máximo 4 decimales en "+id);
  }
  await click("psCalculate");
  await has("psResult",/VERIFICACIÓN PARCIAL · RESERVA PRELIMINAR/);
  await has("psResult",/NO EVALUABLE · REQUIERE EQUIPO CERTIFICADO/);
  await fill("psVolume","20");await click("psCalculate");
  await has("psResult",/NO CUMPLE · CONDICIONES OPERATIVAS/);
  await fill("psVolume","100");
  await fill("psLow","8");await click("psCalculate");
  await has("psError",/alta debe superar a la baja/);
  await fill("psLow","6.5");await click("psCalculate");
  await has("psResult",/VERIFICACIÓN PARCIAL/);
  await click("psAdvanced");
  assert.equal(await page.locator("#psAdvancedReceiver").isVisible(),true);
  await fill("psReceiverRating","7");await click("psCalculate");
  await has("psResult",/NO CUMPLE · CONDICIONES OPERATIVAS/);
  await fill("psReceiverRating","10");await click("psCalculate");
  await has("psResult",/NO EVALUABLE · REQUIERE EQUIPO CERTIFICADO/);
  await click("psGoN03");
  await has("pdResult",/Caudal pico conjunto/);
  await page.evaluate(()=>document.querySelector('[data-nav="pneumatic"]').click());
  await page.locator("#pnOpenStorage").click();
  await has("psTransfer",/DATOS IMPORTADOS · N03/);
  assert.equal(await page.locator("#psVolume").inputValue(),"100");
 });
 assert.deepEqual(exceptions,[],"No hay excepciones Javascript al alternar entre todos los módulos.");
 console.log("PASS: "+validated.length+" módulos con casos positivos, cambios de modo y controles negativos en Chromium móvil.");
}finally{await browser.close();}
