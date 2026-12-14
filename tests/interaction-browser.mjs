// Integración real en Chromium de las ampliaciones recientes, sin validación manual.
import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
const page=await browser.newPage({viewport:{width:390,height:844}});
const errors=[];
let moduleUnderTest="dashboard";
page.on("pageerror",error=>errors.push({module:moduleUnderTest,stack:error.stack}));
const open=async(id)=>{
 moduleUnderTest=id;
 await page.evaluate(()=>document.querySelector('[data-nav="mechanical"]').click());
 await page.locator('[data-tool-card="'+id+'"]').click();
};
const adv=async()=>{
 const button=page.locator("#content button").filter({hasText:/^Avanzado$/}).first();
 assert.equal(await button.count(),1,"Cada módulo debe tener un modo Avanzado");
 await button.click();
};
try{
 await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
 await open("plates");
 assert.equal(await page.locator("#plLoadRegion").isVisible(),true,"El selector de distribución debe verse también en Guiado");
 await page.locator("#plLoadRegion").selectOption("patch");
 assert.equal(await page.locator("#plAdvancedFields").isVisible(),true,"La carga parcial debe activar Avanzado");
 assert.equal(await page.locator("#plPatchX1").isVisible(),true,"Las coordenadas de la zona cargada deben aparecer");
 await page.locator("#plCalculate").click();
 assert.match(await page.locator("#plResult").innerText(),/Área cargada/);
 assert.match(await page.locator("#plResult").innerText(),/37,500/);

 await open("columns");await adv();
 await page.locator("#clKy").fill("2");
 await page.locator("#clCalculate").click();
 assert.match(await page.locator("#clResults").innerText(),/Ky/);
 assert.ok(!(await page.locator("#clResults").innerText()).includes("ERROR DE CÁLCULO"));

 await open("belts");await adv();
 await page.locator("#btDriver").selectOption("large");
 await page.locator("#beltCalculate").click();
 assert.match(await page.locator("#beltResult").innerText(),/2,900\.0 rpm/);

 await open("springs");await adv();
 await page.locator("#spFatigueMode").selectOption("on");
 await page.locator("#spSse").fill("400");
 await page.locator("#spSsu").fill("900");
 await page.locator("#spCalculate").click();
 assert.match(await page.locator("#spResult").innerText(),/Goodman/);

 await open("welds");await adv();
 await page.locator("#wdMoment").fill("100");
 await page.locator("#wdSpacing").fill("50");
 await page.locator("#wdCalculate").click();
 assert.match(await page.locator("#wdResult").innerText(),/Momento en plano Mz|Inercia polar grupo J/);

 await open("fasteners");await adv();
 await page.locator("#ftGroupMethod").selectOption("rectangle");
 await page.locator("#ftCount").fill("4");
 await page.locator("#ftMz").fill("100");
 await page.locator("#fastenerCalculate").click();
 assert.match(await page.locator("#fastenerResults").innerText(),/Grupo rectangular · reparto de cortante/);

 await open("bearings");await adv();
 await page.locator("#brDutyMode").selectOption("two");
 await page.locator("#brDutySource").fill("Fuente de cargas equivalentes por etapa / fabricante");
 await page.locator("#bearingCalculate").click();
 assert.match(await page.locator("#bearingResults").innerText(),/Espectro de servicio/);

 await open("chains");await adv();
 await page.locator("#chMeasured").fill("1280");
 await page.locator("#chWearLimit").fill("0.5");
 await page.locator("#chWearSource").fill("Manual del fabricante para aplicación");
 await page.locator("#chainCalculate").click();
 assert.match(await page.locator("#chainResult").innerText(),/NO CUMPLE · LÍMITE DE DESGASTE SUPERADO/);

 await open("beam");await adv();
 await page.locator("#bmCalculate").click();
 assert.match(await page.locator("#bmResult").innerText(),/Esfuerzo cortante transversal/);

 await open("mechanisms");
 moduleUnderTest="fourbar";
 await page.locator("#mechFourBar").click();
 await adv();
 await page.locator("#fbPointAlong").fill("60");
 await page.locator("#fbPointOffset").fill("20");
 await page.locator("#fbCalculate").click();
 assert.match(await page.locator("#fbResult").innerText(),/Punto P · X/);

 assert.deepEqual(errors,[],"No debe haber excepciones de JavaScript en ningún módulo");
 console.log("PASS: 10 flujos de integración Avanzado en Chromium móvil; cálculos y resultados nuevos accesibles.");
}finally{await browser.close();}
