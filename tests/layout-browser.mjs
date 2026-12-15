// QA visual geométrica: cada módulo disponible en escritorio, tablet y móvil.
import {chromium} from "playwright";
import assert from "node:assert/strict";
const base="http://127.0.0.1:8765/";
const pages=["shaft","bearings","fasteners","gears","chains","belts","springs","beam","welds","mechanisms","columns","plates","materials"];
const viewports=[{width:1440,height:900},{width:900,height:900},{width:390,height:844},{width:320,height:720}];
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
let failures=[];
try{
 for(const viewport of viewports){
  const page=await browser.newPage({viewport,deviceScaleFactor:1});
  const runtimeErrors=[];
  page.on("pageerror",e=>runtimeErrors.push(e.message));
  await page.goto(base,{waitUntil:"domcontentloaded"});
  for(const id of pages){
   await page.evaluate(()=>document.querySelector('[data-nav="mechanical"]').click());
   await page.locator('[data-tool-card="'+id+'"]').click();
   const names=id==="mechanisms"?["Biela-manivela","Cuatro barras"]:[id];
   for(const n of names){
    if(n==="Cuatro barras")await page.locator("#mechFourBar").click();
    const check=async(level)=>page.evaluate(()=>{
     const root=document.querySelector("#content"),viewport=document.documentElement.clientWidth;
     const offenders=[];
     for(const el of root.querySelectorAll('input,select,textarea')){
      if(el.getClientRects().length===0||el.disabled)continue;
      const b=el.getBoundingClientRect(),container=el.closest(".panel")||root,box=container.getBoundingClientRect();
      if((!(['checkbox','radio'].includes(el.type))&&b.width<35)||b.left<box.left-3||b.right>box.right+3||b.right>viewport+3)offenders.push({id:el.id,width:Math.round(b.width),left:Math.round(b.left),right:Math.round(b.right),parentRight:Math.round(box.right)});
     }
     return{documentWidth:document.documentElement.scrollWidth,viewport,offenders};
    });
    const result=await check("guided");
    if(result.documentWidth>result.viewport+3||result.offenders.length)failures.push({viewport:viewport.width,module:n==="Cuatro barras"?"fourbar":id,mode:"guided",...result});
    const advanced=page.locator('#content button').filter({hasText:/^Avanzado$/}).first();
    if(await advanced.count()){await advanced.click();const adv=await check("advanced");if(adv.documentWidth>adv.viewport+3||adv.offenders.length)failures.push({viewport:viewport.width,module:n==="Cuatro barras"?"fourbar":id,mode:"advanced",...adv});}
   }
  }
  await page.evaluate(()=>document.querySelector('[data-nav="pneumatic"]').click());
  await page.locator("#pnOpenCylinder").click();
  for(const mode of ["guided","advanced"]){
   if(mode==="advanced")await page.locator("#pnAdvanced").click();
   const pn=await page.evaluate(()=>{const root=document.querySelector("#content"),w=document.documentElement.clientWidth,offenders=[];
    for(const el of root.querySelectorAll("input,select,textarea")){if(el.getClientRects().length===0||el.disabled)continue;const b=el.getBoundingClientRect(),c=(el.closest(".panel")||root).getBoundingClientRect();if((!["checkbox","radio"].includes(el.type)&&b.width<35)||b.left<c.left-3||b.right>c.right+3||b.right>w+3)offenders.push({id:el.id,width:b.width,right:b.right});}
    return{viewport:w,documentWidth:document.documentElement.scrollWidth,offenders};});
   if(pn.documentWidth>pn.viewport+3||pn.offenders.length)failures.push({viewport:viewport.width,module:"pneumatic-cylinder",mode,...pn});
  }
  await page.evaluate(()=>document.querySelector('[data-nav="pneumatic"]').click());
  await page.locator("#pnOpenFlow").click();
  for(const mode of ["guided","advanced"]){
   if(mode==="advanced")await page.locator("#pvAdvanced").click();
   const result=await page.evaluate(()=>{const root=document.querySelector("#content"),w=document.documentElement.clientWidth,offenders=[];
    for(const el of root.querySelectorAll("input,select,textarea")){if(el.getClientRects().length===0||el.disabled)continue;const b=el.getBoundingClientRect(),c=(el.closest(".panel")||root).getBoundingClientRect();if((!["checkbox","radio"].includes(el.type)&&b.width<35)||b.left<c.left-3||b.right>c.right+3)offenders.push({id:el.id,width:b.width,right:b.right});}
    return{viewport:w,documentWidth:document.documentElement.scrollWidth,offenders};});
   if(result.documentWidth>result.viewport+3||result.offenders.length)failures.push({viewport:viewport.width,module:"pneumatic-flow",mode,...result});
   const schematic=await page.locator("#pvSymbolArea").evaluate(el=>{const b=el.getBoundingClientRect(),root=document.documentElement;return{right:b.right,areaWidth:b.width,bodyWidth:root.scrollWidth,viewport:root.clientWidth,svg:!!el.querySelector("svg[role='img']")};});
   if(!schematic.svg||schematic.right>schematic.viewport+3||schematic.bodyWidth>schematic.viewport+3)failures.push({viewport:viewport.width,module:"pneumatic-valve-symbol",mode,...schematic});
  }
  await page.locator("#pvZoomSymbol").click();
  const zoom=await page.locator("#pvSymbolArea").evaluate(el=>({ownScroll:el.scrollWidth>el.clientWidth,pageWidth:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}));
  if((zoom.viewport<760&&!zoom.ownScroll)||zoom.pageWidth>zoom.viewport+3)failures.push({viewport:viewport.width,module:"pneumatic-valve-zoom",...zoom});
  await page.evaluate(()=>document.querySelector('[data-nav="pneumatic"]').click());
  await page.locator("#pnOpenDistribution").click();
  for(const mode of ["guided","advanced"]){
   if(mode==="advanced")await page.locator("#pdAdvanced").click();
   const result=await page.evaluate(()=>{const root=document.querySelector("#content"),w=document.documentElement.clientWidth,offenders=[];
    for(const el of root.querySelectorAll("input,select,textarea")){if(el.getClientRects().length===0||el.disabled)continue;const b=el.getBoundingClientRect(),c=(el.closest(".panel")||root).getBoundingClientRect();if((!["checkbox","radio"].includes(el.type)&&b.width<35)||b.left<c.left-3||b.right>c.right+3)offenders.push({id:el.id,width:b.width,right:b.right});}
    return{viewport:w,documentWidth:document.documentElement.scrollWidth,offenders};});
   if(result.documentWidth>result.viewport+3||result.offenders.length)failures.push({viewport:viewport.width,module:"pneumatic-distribution",mode,...result});
  }
  await page.evaluate(()=>document.querySelector('[data-nav="pneumatic"]').click());
  await page.locator("#pnOpenStorage").click();
  for(const mode of ["guided","advanced"]){
   if(mode==="advanced")await page.locator("#psAdvanced").click();
   const result=await page.evaluate(()=>{const root=document.querySelector("#content"),w=document.documentElement.clientWidth,offenders=[];
    for(const el of root.querySelectorAll("input,select,textarea")){if(el.getClientRects().length===0||el.disabled)continue;const b=el.getBoundingClientRect(),c=(el.closest(".panel")||root).getBoundingClientRect();if((!["checkbox","radio"].includes(el.type)&&b.width<35)||b.left<c.left-3||b.right>c.right+3)offenders.push({id:el.id,width:b.width,right:b.right});}
    return{viewport:w,documentWidth:document.documentElement.scrollWidth,offenders};});
   if(result.documentWidth>result.viewport+3||result.offenders.length)failures.push({viewport:viewport.width,module:"pneumatic-storage",mode,...result});
  }
  // Auditoría transversal: E01-E06 en 4 anchos y niveles Guiado/Avanzado.
  for(const id of ["electrical-motor","electrical-cables","electrical-protection","electrical-starting","electrical-transformer","electrical-loads"]){
   await page.evaluate(()=>document.querySelector('[data-nav="electrical"]').click());
   await page.locator('[data-electrical-tool="'+id+'"]').click();
   for(const mode of ["Guiado","Avanzado"]){
    const modeButton=page.locator('#content button').filter({hasText:new RegExp('^'+mode+'$')}).first();
    if(await modeButton.count())await modeButton.click();
    const check=await page.evaluate(()=>{
     const root=document.querySelector("#content"),viewport=document.documentElement.clientWidth,offenders=[];
     for(const el of root.querySelectorAll("input,select,textarea,button")){
      if(!el.getClientRects().length||el.disabled)continue;
      const b=el.getBoundingClientRect(),container=(el.closest(".panel")||root).getBoundingClientRect();
      if(b.right>viewport+3||b.left<-3||(el.matches("input,select,textarea")&&(b.width<35||b.left<container.left-3||b.right>container.right+3)))offenders.push({id:el.id||el.textContent.slice(0,35),right:Math.round(b.right),left:Math.round(b.left)});
     }
     return {viewport,documentWidth:document.documentElement.scrollWidth,offenders};
    });
    if(check.documentWidth>check.viewport+3||check.offenders.length)failures.push({viewport:viewport.width,module:id,mode,...check});
   }
  }
  // Biblioteca C01-C06: campos, selectores, resultados y modos en cuatro tamaños.
  for(const id of ["sequence","io","sensors","analog","pid","interlocks"]){
   await page.evaluate(()=>document.querySelector('[data-nav="control"]').click());
   await page.locator('[data-control-tool="control-'+id+'"]').click();
   for(const mode of ["Guiado","Avanzado"]){
    await page.locator(mode==="Guiado"?"#ctGuided":"#ctAdvanced").click();
    const check=await page.evaluate(()=>{
     const root=document.querySelector("#content"),w=document.documentElement.clientWidth,offenders=[];
     for(const el of root.querySelectorAll("input,select,button")){
      if(!el.getClientRects().length||el.disabled)continue;
      const b=el.getBoundingClientRect(),c=(el.closest(".panel")||root).getBoundingClientRect();
      if(b.right>w+3||b.left<-3||(el.matches("input,select")&&(b.width<35||b.left<c.left-3||b.right>c.right+3)))offenders.push({id:el.id,right:Math.round(b.right)});
     }
     return{viewport:w,documentWidth:document.documentElement.scrollWidth,offenders};
    });
    if(check.documentWidth>check.viewport+3||check.offenders.length)failures.push({viewport:viewport.width,module:"control-"+id,mode,...check});
   }
  }
  if(runtimeErrors.length)failures.push({viewport:viewport.width,errors:runtimeErrors});
  await page.close();
 }
}finally{await browser.close();}
if(failures.length){console.error(JSON.stringify(failures,null,2));process.exitCode=1;}else{console.log("PASS: 13 módulos mecánicos, mecanismos, 4 neumáticos y 6 eléctricos · 4 anchos y dos niveles de cálculo.");}
