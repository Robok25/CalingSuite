// Auditoría de rutas, identificadores M/N/E y transferencias reales entre módulos.
import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
const page=await browser.newPage({viewport:{width:390,height:844}});
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
const nav=id=>page.evaluate(id=>document.querySelector('[data-nav="'+id+'"]').click(),id);
const open=async(category,id,card)=>{
 await nav(category);
 await page.locator(card).click();
 assert.equal(await page.locator("#csModuleNavigation").count(),1,id+": botón de retorno");
 assert.match(await page.locator("#breadcrumb").innerText(),new RegExp(id));
 await page.locator("#csModuleNavigation button").click();
 assert.equal(await page.locator("#csModuleNavigation").count(),0,id+": retorno a biblioteca");
};
try{
 await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
 assert.match(await page.locator('[data-nav="electrical"]').innerText(),/ACTIVA/);
 for(const [i,id] of ["shaft","bearings","fasteners","gears","chains","belts","springs","beam","welds","mechanisms","columns","plates","materials"].entries()){
  await open("mechanical","M"+String(i+1).padStart(2,"0"),'[data-tool-card="'+id+'"]');
 }
 for(const [i,id] of ["pnOpenCylinder","pnOpenFlow","pnOpenDistribution","pnOpenStorage","pnOpenCycles","pnOpenCircuit"].entries()){
  await open("pneumatic","N"+String(i+1).padStart(2,"0"),"#"+id);
 }
 for(const [i,id] of ["electrical-motor","electrical-cables","electrical-protection","electrical-starting","electrical-transformer","electrical-loads"].entries()){
  await open("electrical","E"+String(i+1).padStart(2,"0"),'[data-electrical-tool="'+id+'"]');
 }
 // Transferencia E02 → E03 con cálculo real y navegación interna.
 await nav("electrical");
 await page.locator('[data-electrical-tool="electrical-cables"]').click();
 await page.locator("#elCalculate").click();
 await page.locator("#elNext").click();
 assert.match(await page.locator("#breadcrumb").innerText(),/E03/);
 await page.locator("#elImport").click();
 assert.equal(await page.locator("#el_loadA").inputValue(),"20");
 await page.locator("#elCalculate").click();
 await page.locator("#elNext").click();
 assert.match(await page.locator("#breadcrumb").innerText(),/E04/);
 await page.locator("#elNext").click();
 assert.match(await page.locator("#breadcrumb").innerText(),/E05/);
 // E05 → E06 y E06 → E02 conservan el flujo explícito.
 await page.locator("#elNext").click();
 assert.match(await page.locator("#breadcrumb").innerText(),/E06/);
 await page.locator("#elImport").click();
 assert.equal(await page.locator("#el_sourceKva").inputValue(),"75");
 assert.equal(await page.locator("#el_voltageV").inputValue(),"220");
 await page.locator("#elCalculate").click();
 await page.locator("#elNext").click();
 assert.match(await page.locator("#breadcrumb").innerText(),/E02/);
 await page.locator("#elAlternateImport").click();
 assert.ok(Number(await page.locator("#el_loadA").inputValue())>0);
 assert.deepEqual(errors,[],"Sin excepciones de JavaScript");
 console.log("PASS: 25 calculadoras M/N/E, retorno a biblioteca, E02→E03→E04→E05→E06→E02 y transferencias.");
}finally{await browser.close();}
