import {calculateVBeltDrive,centerDistanceFromBeltLength} from './belts.mjs';
import {getVBeltProfiles,getVBeltSeries,getVBeltMinimumSheave,getVerifiedVBeltProducts} from './belts-catalog.mjs';
import {sortCatalog} from './catalog-presentation.mjs';
import {publishEngineeringLink,invalidateEngineeringLink} from './engineering-links.mjs';
import {selectedCommercialComponent} from './component-catalogs.mjs';
const fmt=(v,d=2)=>Number(v).toLocaleString('es-MX',{minimumFractionDigits:d,maximumFractionDigits:d});
export function mountBelts(root,notify=()=>{}){
 root._beltsController?.abort();const controller=new AbortController();root._beltsController=controller;const signal=controller.signal;
 let mode='guided';
 root.innerHTML=`
 <div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / TRANSMISIÓN DE POTENCIA</div><h1 class="view-title">Bandas y poleas</h1><p class="view-copy">Predimensionamiento de transmisiones abiertas con bandas trapezoidales.</p></div><span class="banner-tag">MÓDULO 06</span></div>
 <div class="mechanical-banner"><div><b>Alcance de esta etapa</b><p>Bandas trapezoidales clásicas y estrechas, dos poleas, ejes paralelos y geometría idealizada. Las bandas síncronas/dentadas y Poly-V se incorporarán con métodos y tablas independientes.</p></div><span class="banner-tag">PREDIMENSIONAMIENTO</span></div>
 <div class="unit-toolbar"><span>Nivel de cálculo</span><div class="unit-switch"><button type="button" class="unit-option active" id="beltGuided">Guiado</button><button type="button" class="unit-option" id="beltAdvanced">Avanzado</button></div><small>Diámetros y centros en mm · potencia en kW · velocidad en rpm</small></div>
 <div class="chain-layout belt-layout">
 <section class="panel shaft-inputs"><div class="section-head"><h2>01 · Datos de la transmisión</h2><small>ENTRADAS</small></div>
 <p class="chain-intro">Indica la potencia, velocidad, diámetros de referencia de las poleas y espacio disponible. Usa diámetros datum o de referencia compatibles con la banda seleccionada; no uses automáticamente el diámetro exterior.</p>
 <div class="chain-catalog-box">
 <div class="section-head"><h2>Selección de banda</h2><small>FAMILIA Y PERFIL</small></div>
 <div class="field-grid bearing-fields chain-catalog-fields">
  <label>Fabricante <span>CATÁLOGO / MANUAL</span><select id="btManufacturer"><option value="gates" selected>Gates</option><option value="optibelt">Optibelt</option><option value="manual">Manual / otro fabricante</option></select></label>
  <label>Familia / línea <span>PRODUCTO COMERCIAL</span><select id="btSeries"></select></label>
  <label>Perfil / sección <span>SEGÚN FABRICANTE</span><select id="btProfile"></select></label>
  <label>Tamaño / referencia de catálogo <span>GATES · OPCIONAL</span><select id="btProduct"><option value="">Sin seleccionar</option></select></label>
  <label>Referencia manual / SKU <span>OTRO TAMAÑO O FABRICANTE</span><input id="btPart" type="text" placeholder="Código de pedido del fabricante"></label>
 </div>
 <p class="hint">El selector ofrece tamaños Gates Hi-Power II A con longitud datum y factor de corrección documentados. A51/A52 incluyen además SKU y ficha comercial. La longitud efectiva publicada se mantiene separada de la longitud datum; selecciona el tamaño, comprueba la compatibilidad de centros y confirma el recorrido de montaje antes de comprar.</p><div class="hint" id="btProductDetail" aria-live="polite"></div>
 </div>
 <div class="field-grid bearing-fields">
  <label>Potencia transmitida <span>kW</span><input id="btPower" type="number" min=".001" step="any" value="2.2"></label>
  <label>Polea motriz <span>SENTIDO DE TRANSMISIÓN</span><select id="btDriver"><option value="small">Polea menor · reductora</option><option value="large">Polea mayor · multiplicadora</option></select></label>
  <label>Velocidad del eje motriz <span>rpm</span><input id="btRPM" type="number" min=".1" step="any" value="1450"></label>
  <label>Diámetro de referencia menor <span>mm</span><input id="btSmall" type="number" min=".1" step="any" value="100"></label>
  <label>Diámetro de referencia mayor <span>mm</span><input id="btLarge" type="number" min=".1" step="any" value="200"></label>
  <label>Distancia entre centros <span>mm</span><input id="btCenter" type="number" min=".1" step="any" value="500"></label>
  <label>Tipo de servicio <span>FACTOR PROPUESTO</span><select id="btDuty"><option value="1.1">Suave · Ks 1.10</option><option value="1.3" selected>Normal · Ks 1.30</option><option value="1.6">Severo · Ks 1.60</option></select></label>
  <label>Número de bandas <span>PROPUESTO · EDITABLE</span><input id="btCountGuided" type="number" min="1" max="50" step="1" value="1"></label>
 </div>
 <div class="chain-advanced-fields" id="beltAdvancedFields" hidden>
  <div class="section-head"><h2>02 · Parámetros avanzados</h2><small>MODO AVANZADO</small></div>
  <div class="field-grid bearing-fields">
   <label>Factor de servicio Ks <span>—</span><input id="btService" type="number" min=".1" step=".01" value="1.3"></label>
   <label>Longitud de referencia datum <span>mm · opcional</span><input id="btLength" type="number" min=".1" step="any" placeholder="Si ya conoces la longitud"></label>
   <label>Potencia admisible corregida por banda <span>kW</span><input id="btRating" type="number" min=".001" step="any" placeholder="Dato de fabricante"></label>
  </div>
  <label class="chain-source-label">Referencia / fuente de capacidad <span>REQUERIDA PARA EVALUAR CUMPLE</span><input id="btSource" type="text" placeholder="Fabricante, catálogo, perfil, longitud y tabla de potencia corregida"></label>
  <p class="hint">Introduce únicamente la potencia admisible ya corregida para diámetro menor, rpm, longitud, ángulo de contacto, perfil y condiciones de servicio. La longitud aquí solicitada es datum; no copies la longitud efectiva comercial. No se aplica una corrección universal. Sin tabla aplicable y fuente trazable, la capacidad permanece NO EVALUABLE.</p>
 </div>
 <div class="form-actions"><button type="button" class="primary-btn" id="beltCalculate">Calcular y verificar</button></div>
 <div id="beltError" class="chain-error" hidden></div>
 </section>
 <section class="panel chain-visual-panel"><div class="section-head"><h2>03 · Esquema de transmisión</h2><small>GEOMETRÍA IDEALIZADA</small></div>
 <div class="chain-svg-wrap"><svg id="beltDiagram" viewBox="0 0 620 270" role="img" aria-label="Geometría proporcional de dos poleas y banda trapezoidal"></svg></div>
 <div class="chain-visual-legend"><span><i class="chain-dot"></i>Banda trapezoidal</span><span><i class="chain-dot chain-dot-metal"></i>Poleas acanaladas</span></div>
 <div class="chain-result" id="beltResult" aria-live="polite"><div class="chain-result-empty">Introduce los datos y pulsa <b>Calcular y verificar</b>.</div></div>
 </section></div>
 <section class="panel chain-method-panel"><div class="section-head"><h2>04 · Método, hipótesis y referencias</h2><small>TRAZABILIDAD</small></div>
 <p><b>Geometría abierta:</b> L = 2C + π(D+d)/2 + (D−d)²/(4C). El ángulo de contacto en la polea menor se calcula con θ = 180° − 2 asin((D−d)/(2C)).</p>
 <p><b>Cinemática:</b> i = D/d = n₁/n₂; v = πdn₁/60; T = 9550P/n; Ft = 1000P/v.</p>
 <p><b>Capacidad:</b> Pd = P·Ks. Solo se compara con potencia admisible corregida por banda cuando la fuente corresponde a la combinación exacta. La potencia nominal sin correcciones no basta para declarar CUMPLE.</p>
 <ul class="chain-ref-list">
  <li><a href="https://www.iso.org/standard/88704.html" target="_blank" rel="noopener">ISO 4184:2025</a> — bandas trapezoidales clásicas y estrechas; longitudes en sistema datum.</li>
  <li><a href="https://www.iso.org/standard/88705.html" target="_blank" rel="noopener">ISO 4183:2026</a> — dimensiones principales de poleas acanaladas para perfiles clásicos y estrechos.</li>
  <li><a href="https://www.gates.com/content/dam/documents-library/operating-manuals/preventive-maintenance-manual-en.pdf" target="_blank" rel="noopener">Gates · identificación de bandas industriales</a> — secciones clásicas Z–E, estrechas SPZ–SPC y 3V/5V/8V, además de líneas de producto.</li>
  <li><a href="https://www.gates.com/content/dam/documents-library/catalogs/heavy-duty-vbelt-drive-design-manual-en.pdf" target="_blank" rel="noopener">Gates · Heavy Duty V-Belt Drive Design Manual</a> — procedimiento de selección, factores, longitudes y capacidades de bandas industriales.</li>
  <li><a href="https://www.gates.com/content/dam/documents-library/catalogs/power-transmission-catalog.pdf" target="_blank" rel="noopener">Gates · Industrial Power Transmission Catalog</a> — referencias de producto Truflex 2L, 3L, 4L y 5L.</li>
  <li><a href="https://www.gates.com/content/dam/documents-library/catalogs/light-power-and-precision-manual.pdf" target="_blank" rel="noopener">Gates · Light Power & Precision Drive Design Manual</a> — referencia para la futura etapa de bandas síncronas y dentadas.</li>
  <li><a href="https://pdf.directindustry.com/pdf/optibelt/technical-manual-v-belts/14255-469045.html" target="_blank" rel="noopener">Optibelt · Technical Manual V-Belts</a> — método de cálculo, tensión y cargas de eje.</li>
  <li><a href="https://media-pim.rubix.com/medias/technical_datasheet/96/53/1300000135396/Optibelt_V_Belt_2.pdf?attachment=true&v=230512223902+0200" target="_blank" rel="noopener">Optibelt · perfiles y dimensiones de sección</a> — designaciones clásicas Y/6, Z/10, A/13, B/17, C/22, D/32, E/40 y estrechas SPZ–SPC.</li>
 </ul>
 <p class="hint">Esta etapa no evalúa tensión inicial, carga radial completa en ejes/rodamientos, deslizamiento, creep, fatiga, temperatura, contaminación, vibración, tolerancias, alineación ni seguridad de máquina. No equivale a una selección final del fabricante.</p></section>`;

 const $=s=>root.querySelector(s);
 function drawBeltDiagram(d,D){
  const x1=145,x2=475,y=135,scale=76/D,R=D*scale,r=d*scale,C=x2-x1,a=Math.asin((R-r)/C);
  const sx=x1+r*Math.sin(a),sy=y-r*Math.cos(a),lx=x2+R*Math.sin(a),ly=y-R*Math.cos(a);
  const lxb=x2-R*Math.sin(a),lyb=y+R*Math.cos(a),sxb=x1-r*Math.sin(a),syb=y+r*Math.cos(a);
  const svg=$('#beltDiagram');
  svg.innerHTML='<path d="M '+sx+' '+sy+' L '+lx+' '+ly+' A '+R+' '+R+' 0 0 1 '+lxb+' '+lyb+' L '+sxb+' '+syb+' A '+r+' '+r+' 0 0 1 '+sx+' '+sy+'" fill="none" stroke="#f59a61" stroke-width="9" stroke-linejoin="round"/>'+
   '<circle cx="'+x1+'" cy="'+y+'" r="'+r+'" fill="#1a2b39" stroke="#7890a2" stroke-width="3"/><circle cx="'+x2+'" cy="'+y+'" r="'+R+'" fill="#1a2b39" stroke="#7890a2" stroke-width="3"/>'+
   '<circle cx="'+x1+'" cy="'+y+'" r="5" fill="#f59a61"/><circle cx="'+x2+'" cy="'+y+'" r="5" fill="#f59a61"/>'+
   '<path d="M '+x1+' 38 V 18 M '+x2+' 38 V 18 M '+x1+' 12 H '+x2+'" stroke="#91a7b8" fill="none"/>'+
   '<text x="310" y="9" text-anchor="middle" fill="#b6c5d1" font-size="12">C · CENTROS</text>'+
   '<path d="M '+x1+' '+(y-r-8)+' V '+(y-r-22)+' M '+(x1-5)+' '+(y-r-22)+' H '+(x1+5)+'" stroke="#91a7b8" fill="none"/>'+
   '<text x="'+x1+'" y="245" text-anchor="middle" fill="#f2f5f8" font-size="13">d = '+d.toFixed(1)+' mm</text>'+
   '<text x="'+x2+'" y="245" text-anchor="middle" fill="#f2f5f8" font-size="13">D = '+D.toFixed(1)+' mm</text>'+
   '<text x="310" y="263" text-anchor="middle" fill="#91a1b0" font-size="10">Diámetros proporcionales · transmisión abierta</text>';
 }

 function fillSeries(){
  const list=getVBeltSeries($('#btManufacturer').value).series;
  $('#btSeries').innerHTML=list.map(x=>'<option value="'+x.id+'">'+x.label+'</option>').join('');
  fillProfiles();
 }
 function fillProducts(){const ps=sortCatalog(getVerifiedVBeltProducts($('#btManufacturer').value,$('#btSeries').value,$('#btProfile').value),'belt');$('#btProduct').innerHTML='<option value="">Sin seleccionar</option>'+ps.map(p=>'<option value="'+p.part+'">'+p.part+' · datum '+p.datumLengthMm.toFixed(2)+' mm</option>').join('');$('#btProductDetail').textContent='';}
 function fillProfiles(){
  const series=getVBeltSeries($('#btManufacturer').value).series.find(x=>x.id===$('#btSeries').value);
  const list=getVBeltProfiles($('#btManufacturer').value,series?.family??'all',$('#btSeries').value);
  $('#btProfile').innerHTML=list.map(p=>'<option value="'+p.id+'">'+p.label+'</option>').join('');fillProducts();
 }
 fillSeries();
 $('#btManufacturer').addEventListener('change',fillSeries,{signal});
 $('#btSeries').addEventListener('change',fillProfiles,{signal});
 $('#btProfile').addEventListener('change',fillProducts,{signal});
 $('#btProduct').addEventListener('change',()=>{const p=getVerifiedVBeltProducts($('#btManufacturer').value,$('#btSeries').value,$('#btProfile').value).find(x=>x.part===$('#btProduct').value);if(!p){$('#btProductDetail').textContent='';return;}let html='<b>'+p.part+' · Gates Hi-Power II</b><br>Longitud datum: '+p.datumLengthMm.toFixed(2)+' mm · factor KL: '+p.lengthCorrectionFactor.toFixed(2);if(p.productNumber)html+='<br>Número de producto: '+p.productNumber;if(p.insideLengthMm!==null)html+='<br>Longitud interior: '+p.insideLengthMm+' mm · efectiva: '+p.effectiveLengthMm+' mm · exterior: '+p.outsideLengthMm+' mm';html+='<br><small>'+p.datumSource+'</small>';if(p.url)html+='<br><a href="'+p.url+'" target="_blank" rel="noopener">Ficha oficial del fabricante</a>';$('#btProductDetail').innerHTML=html;},{signal});
 const commercialChoice=selectedCommercialComponent("belts");
 const chosenPart=commercialChoice?.id.startsWith("belt-")?commercialChoice.id.slice(5):null;
 if(chosenPart){$('#btManufacturer').value='gates';fillSeries();$('#btSeries').value='hi-power-ii';fillProfiles();$('#btProfile').value='A';fillProducts();if([...$('#btProduct').options].some(x=>x.value===chosenPart)){$('#btProduct').value=chosenPart;$('#btProduct').dispatchEvent(new Event('change'));}}
 function setMode(next){mode=next;$('#beltGuided').classList.toggle('active',mode==='guided');$('#beltAdvanced').classList.toggle('active',mode==='advanced');$('#beltAdvancedFields').hidden=mode!=='advanced';}
 $('#beltGuided').addEventListener('click',()=>setMode('guided'),{signal});
 $('#beltAdvanced').addEventListener('click',()=>setMode('advanced'),{signal});
 // No reutilizar un resultado de transmisión después de cambiar sus entradas.
 const invalidateTransferOnChange=e=>{if(e.target.matches('input,select')){invalidateEngineeringLink('belt-load');$('#btSendShaft')?.remove();}};
 root.addEventListener('input',invalidateTransferOnChange,{signal});
 root.addEventListener('change',invalidateTransferOnChange,{signal});
 $('#beltCalculate').addEventListener('click',()=>{
  try{
   const serviceFactor=mode==='guided'?Number($('#btDuty').value):Number($('#btService').value);
   const beltCount=Number($('#btCountGuided').value||1);
   const result=calculateVBeltDrive({powerKW:$('#btPower').value,inputRPM:$('#btRPM').value,driverSheave:$('#btDriver').value,smallDatumMm:$('#btSmall').value,largeDatumMm:$('#btLarge').value,centerDistanceMm:$('#btCenter').value,beltLengthMm:mode==='advanced'?$('#btLength').value:'',serviceFactor,beltCount,ratedPowerPerBeltKW:mode==='advanced'?$('#btRating').value:'',ratingSource:mode==='advanced'?$('#btSource').value:'',minimumSheaveMm:getVBeltMinimumSheave($('#btManufacturer').value,$('#btSeries').value,$('#btProfile').value)?.diameterMm??'',catalogPart:$('#btProduct').value,catalogProfile:$('#btProfile').value,catalogDatumLengthMm:getVerifiedVBeltProducts($('#btManufacturer').value,$('#btSeries').value,$('#btProfile').value).find(x=>x.part===$('#btProduct').value)?.datumLengthMm??'',catalogLengthCorrectionFactor:getVerifiedVBeltProducts($('#btManufacturer').value,$('#btSeries').value,$('#btProfile').value).find(x=>x.part===$('#btProduct').value)?.lengthCorrectionFactor??'',catalogLengthToleranceMm:getVerifiedVBeltProducts($('#btManufacturer').value,$('#btSeries').value,$('#btProfile').value).find(x=>x.part===$('#btProduct').value)?.catalogLengthToleranceMm??''});
   drawBeltDiagram(result.geometry.smallDatumMm,result.geometry.largeDatumMm);
   const profile=$('#btProfile').value,manufacturer=$('#btManufacturer').selectedOptions[0].textContent,series=$('#btSeries').selectedOptions[0].textContent,product=getVerifiedVBeltProducts($('#btManufacturer').value,$('#btSeries').value,profile).find(x=>x.part===$('#btProduct').value),part=product?.part||$('#btPart').value.trim();
   const productCenterMm=product?centerDistanceFromBeltLength(product.datumLengthMm,result.geometry.smallDatumMm,result.geometry.largeDatumMm):null;
   const productLengthDeltaMm=product?result.geometry.beltLengthMm-product.datumLengthMm:null;
   const capacity=result.capacity.capacityEvaluable?result.capacity.passes?'CUMPLE':'NO CUMPLE':'NO EVALUABLE';
   const state=result.capacity.capacityEvaluable?(result.capacity.passes?'good':'bad'):'warn';
   $('#beltResult').innerHTML=`
   <div class="chain-summary-title"><span>RESULTADO DEL ANÁLISIS</span><b class="chain-state ${state}">CAPACIDAD ${capacity}</b></div>
   <div class="chain-kpis"><div><small>Relación de transmisión</small><strong>${fmt(result.geometry.ratio,3)} : 1</strong></div><div><small>Velocidad de salida</small><strong>${fmt(result.kinematics.outputRPM,1)} rpm</strong></div></div>
   <div class="chain-result-grid">
    <div><span>Polea motriz y tipo de relación</span><b>${result.geometry.driverSheave==="small"?"Menor · reductora":"Mayor · multiplicadora"}</b></div><div><span>RPM de polea menor (capacidad)</span><b>${fmt(result.kinematics.smallSheaveRPM,1)} rpm</b></div>
    <div><span>Fabricante / línea / sección</span><b>${manufacturer} · ${series} · ${profile}</b></div>
    <div><span>Referencia comercial</span><b>${part||"No especificada · sección únicamente"}</b></div>
    <div><span>Longitud geométrica aproximada · datum</span><b>${fmt(result.geometry.beltLengthMm)} mm</b></div>
    <div><span>Distancia entre centros</span><b>${fmt(result.geometry.centerDistanceMm)} mm</b></div>
    <div><span>Ángulo de contacto menor</span><b>${fmt(result.geometry.wrapSmallDeg,1)}°</b></div>
    <div><span>Diámetro mínimo recomendado</span><b>${result.sheave.minimumRecommendedMm===null?"NO DOCUMENTADO":fmt(result.sheave.minimumRecommendedMm)+" mm · "+(result.sheave.passes?"CUMPLE":"NO CUMPLE")}</b></div>
    ${product?`<div><span>Longitud datum de catálogo Gates</span><b>${fmt(product.datumLengthMm)} mm · ${product.part}</b><small>Fuente: ${product.datumSource}</small></div><div><span>Diferencia vs. longitud geométrica</span><b>${productLengthDeltaMm>=0?"+":""}${fmt(productLengthDeltaMm)} mm</b><small>Comparación nominal; no representa tolerancia dimensional.</small></div><div><span>Centros teóricos para ${product.part}</span><b>${fmt(productCenterMm)} mm</b><small>Distancia calculada usando la longitud datum de catálogo y los diámetros actuales.</small></div>${product.effectiveLengthMm?`<div><span>Longitud efectiva comercial · ficha Gates</span><b>${fmt(product.effectiveLengthMm)} mm · ${product.part}</b><small>Medida publicada por separado; no se usa en la ecuación datum.</small></div>`:""}<div><span>Compatibilidad nominal de longitud</span><b>${result.capacity.catalogLengthCompatible===null?'NO EVALUADA':result.capacity.catalogLengthCompatible?'DENTRO DE TOLERANCIA':'FUERA DE TOLERANCIA'}</b><small>Gates D21: ±8.89 mm de centro para esta longitud; aún requiere recorrido de montaje y tensado.</small></div>`:""}
    <div><span>Velocidad de banda</span><b>${fmt(result.kinematics.beltSpeed,2)} m/s</b></div>
    <div><span>Fuerza tangencial ideal</span><b>${fmt(result.loads.tangentialForce,1)} N</b></div>
    <div><span>Par de entrada</span><b>${fmt(result.kinematics.torqueInput)} N·m</b></div>
    <div><span>Par de salida ideal</span><b>${fmt(result.kinematics.torqueOutput)} N·m</b></div>
    <div><span>Potencia transmitida</span><b>${fmt(result.loads.powerKW,3)} kW</b></div>
    <div><span>Factor de servicio Ks</span><b>${fmt(result.loads.serviceFactor,2)}</b></div>
    <div><span>Potencia de diseño</span><b>${fmt(result.loads.designPowerKW,3)} kW</b></div>
    <div><span>Número de bandas</span><b>${result.loads.beltCount}</b></div>
    <div><span>Potencia admisible corregida por banda</span><b>${result.capacity.ratedPowerPerBeltKW===null?'NO EVALUABLE':fmt(result.capacity.ratedPowerPerBeltKW,3)+' kW'}</b></div><div><span>Capacidad total documentada</span><b>${result.capacity.totalRatedPowerKW===null?'NO EVALUABLE':fmt(result.capacity.totalRatedPowerKW,3)+' kW'}</b></div>${result.capacity.catalogRating?`<div><span>Factores Gates aplicados</span><b>Kφ ${fmt(result.capacity.catalogRating.kPhi,2)} · KL ${fmt(result.capacity.catalogRating.kLength,2)}</b><small>Fórmula D34 · factores D26/D45 · longitud A51/A52.</small></div>`:""}
   </div>
   <div class="chain-warnings">${result.warnings.map(w=>'<p>'+w+'</p>').join('')}</div>
   <p class="chain-formula-note">La geometría y la cinemática son de predimensionamiento. La capacidad Gates se calcula automáticamente para tamaños A43–A83 de la sección A, dentro de los rangos y condiciones documentados. Para A85–A180 se calcula la potencia por banda, pero la capacidad final permanece NO EVALUABLE por falta de tolerancia de centro aplicable. Otros perfiles y fabricantes requieren rating corregido y fuente trazable.</p>`;
   $('#beltResult').insertAdjacentHTML('beforeend','<section class="panel engineering-transfer engineering-transfer-compact"><div class="section-head"><h2>Enviar datos a otra calculadora</h2><small>CONEXIÓN ENTRE MÓDULOS · OPCIONAL</small></div><div class="engineering-transfer-route"><strong>06 · Bandas</strong><span aria-hidden="true">→</span><span>01 · Ejes</span></div><p class="hint">Envía a la sesión Ft = T₁−T₂ (N), torque de entrada (N·m) y RPM. Después abre <b>01 · Ejes → Transferencia entre calculadoras</b>, indica posición y plano de fuerza y pulsa <b>Importar carga</b>. Hasta entonces no se modifica el eje.</p><button type="button" class="subtle-btn engineering-transfer-action" id="btSendShaft">ENVIAR CARGA IDEAL A EJES · M01</button><p class="hint">Alcance parcial: la carga radial real depende de T₁+T₂, pretensión y ángulo; la fuerza transferida es solo una aproximación tangencial.</p></section>');
   $('#btSendShaft').addEventListener('click',()=>{try{publishEngineeringLink({kind:'belt-load',forceN:result.loads.tangentialForce,torqueNm:result.kinematics.torqueInput,rpm:Number($('#btRPM').value),diameterMm:result.geometry.driverSheave==='small'?result.geometry.smallDatumMm:result.geometry.largeDatumMm});$('#btSendShaft').textContent='CARGA ENVIADA · ABRE EJES (M01)';notify('Carga ideal de banda publicada. Abre Ejes y verifica el plano y la carga radial completa.');}catch(e){notify(e.message);}},{signal});
   $('#beltError').hidden=true;notify('Cálculo de bandas actualizado.');
  }catch(error){$('#beltError').textContent=error.message;$('#beltError').hidden=false;}
 },{signal});
}
