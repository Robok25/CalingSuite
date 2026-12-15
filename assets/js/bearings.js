import {installFieldHelp} from './field-help.js';
import {bearingCatalog, bearingBrands} from './bearing-catalog.js';
import {sortCatalog} from './catalog-presentation.mjs';
import {installTechnicalVisual} from './technical-visuals.js';
import {isGuidedBearingLifeEvaluable} from './bearing-guided.mjs';
import {calculateBearingDutyCycle} from './bearing-duty.mjs';
import {getEngineeringLink,prepareBearingFromShaft} from './engineering-links.mjs';
import {selectedCommercialComponent} from './component-catalogs.mjs';
const $ = (root, selector) => root.querySelector(selector);
const num = (root, id) => Number($(root, '#' + id).value);
const fmt = (value, digits = 2) => Number(value).toLocaleString('es-MX', {minimumFractionDigits:digits, maximumFractionDigits:digits});
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function mountBearings(root, notify = () => {}) {
  root.innerHTML = [
  '<div class="shaft-head"><div><div class="eyebrow">INGENIERÍA MECÁNICA / ELEMENTOS MECÁNICOS</div><h1 class="view-title">Selección y verificación de rodamientos</h1><p class="view-copy">Evalúa la capacidad dinámica, vida nominal, capacidad estática y velocidad de un rodamiento a partir de sus datos de catálogo.</p></div><span class="banner-tag">MÓDULO 02</span></div>',
  '<div class="mechanical-banner"><div><b>Modelo de vida nominal ISO 281</b><p>Utiliza las capacidades y factores X, Y, X₀, Y₀ publicados por el fabricante para el rodamiento seleccionado.</p></div><span class="banner-tag">CÁLCULO BASE</span></div>',
  '<div class="bearing-mode-switch"><div><b>Nivel de uso</b><small>Elige cuánta información técnica deseas controlar.</small></div><div class="mode-switch-buttons"><button type="button" class="mode-option active" id="bearingGuidedMode" aria-pressed="true">Guiado</button><button type="button" class="mode-option" id="bearingAdvancedMode" aria-pressed="false">Avanzado</button></div></div>',
  '<section class="panel bearing-guided-intro" id="bearingGuidedIntro"><b>Verifica un rodamiento para tu aplicación</b><p>Indica las cargas que recibe, su velocidad y la vida que necesitas. Después selecciona una referencia del catálogo para revisar su capacidad.</p><p class="hint">El criterio inicial de seguridad estática es s₀ = 1.5. Es una hipótesis de partida, no un valor universal; puedes revisarlo en Avanzado según las condiciones de servicio.</p></section>',
  '<div class="unit-toolbar"><span>Unidades de carga</span><div class="unit-switch"><button type="button" class="unit-option active" data-load-unit="N">N</button><button type="button" class="unit-option" data-load-unit="kN">kN</button></div><small>Las capacidades de catálogo se capturan en kN y las cargas se muestran en la unidad elegida.</small></div>',
  '<div class="shaft-grid bearing-grid">',
  '<section class="panel shaft-inputs"><div class="section-head"><h2>01 · Condiciones de operación</h2><small>DATOS DE LA APLICACIÓN</small></div><div class="field-grid bearing-fields">',
  '<label><span>Carga radial Fr (<b class="bearing-load-unit">N</b>)</span><input id="brFr" type="number" min="0" step="any" value="2500"></label>',
  '<label><span>Carga axial Fa (<b class="bearing-load-unit">N</b>)</span><input id="brFa" type="number" min="0" step="any" value="0"></label>',
  '<label><span>Velocidad de giro (rpm)</span><input id="brRpm" type="number" min="0" step="any" value="1450"></label>',
  '<label><span>Vida requerida (h)</span><input id="brHours" type="number" min="0" step="any" value="2000"></label>',
  '<label class="bearing-advanced-only"><span>Seguridad estática mínima s₀</span><input id="brS0req" type="number" min="0" step="any" value="1.5"></label></div><p class="hint">Introduce las cargas Fr y Fa máximas que actúan simultáneamente para el cálculo estático. En Avanzado puedes especificar dos condiciones de servicio para calcular la vida L₁₀ con carga variable.</p>',
  '<div class="bearing-advanced-only" id="brDutySettings"><div class="section-head"><h2>Espectro de servicio</h2><small>AVANZADO · VIDA NOMINAL</small></div><div class="field-grid bearing-fields">',
  '<label>Tipo de carga <span>OPERACIÓN</span><select id="brDutyMode"><option value="constant">Constante · Fr/Fa de arriba</option><option value="two">Dos condiciones · P equivalente y RPM</option></select></label></div>',
  '<div id="brDutyExtra" hidden><div class="field-grid bearing-fields">',
  '<label>P₁ · carga equivalente dinámica <span>kN · DEL FABRICANTE</span><input id="brDutyP1" type="number" min="0" step="any" value="2.5"></label>',
  '<label>Velocidad n₁ <span>rpm</span><input id="brDutyRPM1" type="number" min="0" step="any" value="1450"></label>',
  '<label>Tiempo relativo t₁ <span>% · DEL CICLO</span><input id="brDutyTime1" type="number" min="0.001" step="any" value="50"></label>',
  '<label>P₂ · carga equivalente dinámica <span>kN · DEL FABRICANTE</span><input id="brDutyP2" type="number" min="0" step="any" value="1"></label>',
  '<label>Velocidad n₂ <span>rpm</span><input id="brDutyRPM2" type="number" min="0" step="any" value="1450"></label>',
  '<label>Tiempo relativo t₂ <span>% · DEL CICLO</span><input id="brDutyTime2" type="number" min="0.001" step="any" value="50"></label>',
  '<label>Fuente de P₁ / P₂ <span>FICHA / TABLA / PROCEDIMIENTO</span><input id="brDutySource" type="text" placeholder="Fabricante, factores X/Y y referencia"></label>',
  '</div><p class="hint">P₁ y P₂ son cargas dinámicas equivalentes ya calculadas para cada etapa, NO fuerzas radiales sin convertir. P equivalente = [Σ(Pᵢᵖ·nᵢ·tᵢ)/Σ(nᵢ·tᵢ)]^(1/p). Las cargas Fr/Fa superiores deben representar el peor caso estático, no el promedio; se conserva la advertencia de verificación parcial.</p></div></div></section>',
  '<section class="panel shaft-inputs"><div class="section-head"><h2>02 · Selección del rodamiento</h2><small>CATÁLOGO DEL FABRICANTE</small></div><div class="field-grid bearing-fields">',
  '<label><span>Fabricante</span><select id="brBrand">'+bearingBrands.map(b=>'<option value="'+b+'">'+b+'</option>').join('')+'</select></label>',
  '<label><span>Buscar por modelo o diámetro del eje</span><input id="brCatalogSearch" type="search" placeholder="Ej. 6205 o diámetro 25 mm"></label>',
  '<label><span>Diámetro del eje d (mm)</span><select id="brBoreFilter"><option value="">Todos los diámetros</option>'+[...new Set(bearingCatalog.map(item=>item.d))].sort((a,b)=>a-b).map(d=>'<option value="'+d+'">'+d+' mm</option>').join('')+'</select></label>',
  '<label><span>Designación de catálogo</span><select id="brCatalog"><option value="">Selecciona una referencia</option></select></label>',
  '<label class="bearing-advanced-only"><span>Familia de rodamiento</span><select id="brFamily"><option value="ball">Bolas · ranura profunda</option></select></label>',
  '<label class="bearing-advanced-only"><span>Juego radial</span><select id="brClearance"><option value="CN">Normal (CN)</option><option value="C3">C3</option><option value="C4">C4</option></select></label>',
  '<label class="bearing-advanced-only"><span>Factor de cálculo f₀</span><input id="brF0" type="number" min="0" step="any" value="14"></label>',
  '<label class="bearing-advanced-only"><span>Designación / referencia</span><input id="brDesignation" type="text" placeholder="Ej. 6205 / NU205"></label>',
  '<label class="bearing-advanced-only"><span>Capacidad dinámica C (kN)</span><input id="brC" type="number" min="0" step="any" value="14.8"></label>',
  '<label class="bearing-advanced-only"><span>Capacidad estática C₀ (kN)</span><input id="brC0" type="number" min="0" step="any" value="7.8"></label>',
  '<label class="bearing-advanced-only"><span>Velocidad límite (rpm)</span><input id="brNlim" type="number" min="0" step="any" value="18000"></label>',
  '<label class="bearing-advanced-only"><span>Velocidad de referencia (rpm)</span><input id="brNref" type="number" min="0" step="any" value="28000" readonly></label></div>',
  '<div class="bearing-dimensions" id="brDimensions"><span>Diámetro interior d: <b>25 mm</b></span><span>Diámetro exterior D: <b>52 mm</b></span><span>Ancho B: <b>15 mm</b></span></div><p class="hint" id="brSpeedNote"></p><p class="hint" id="brCatalogSource">Selecciona una referencia para cargar sus datos dimensionales y capacidades. También puedes introducir datos manualmente.</p></section>',
  '<section class="panel shaft-inputs bearing-advanced-only"><div class="section-head"><h2>03 · Factores de carga del fabricante</h2><small>PARA CARGAS COMBINADAS</small></div><div class="field-grid bearing-fields">',
  '<label><span>Modo de factores</span><select id="brFactorMode"><option value="auto">Automático · catálogo</option><option value="manual">Manual</option></select></label>',
  '<label><span>Factor dinámico X</span><input id="brX" type="number" min="0" step="any" value="1"></label>',
  '<label><span>Factor dinámico Y</span><input id="brY" type="number" min="0" step="any" value="0"></label>',
  '<label><span>Factor estático X₀</span><input id="brX0" type="number" min="0" step="any" value="1"></label>',
  '<label><span>Factor estático Y₀</span><input id="brY0" type="number" min="0" step="any" value="0"></label>',
  '<div class="field-note"><b>Importante</b><span>Los factores X/Y dependen del fabricante, tipo, juego y relación de cargas. La automatización solo se habilita cuando existe una tabla documentada para la referencia.</span></div><div class="field-note" id="brFactorNote"><b>Factores</b><span>Selecciona una referencia para conocer el método disponible.</span></div><label><span>Fuente de factores manuales</span><input id="brFactorSource" type="text" placeholder="Fabricante, catálogo, tabla y página"></label></div></section>',
  '<section class="panel shaft-action"><div><b>Verificación del rodamiento</b><p>Calcula vida nominal, seguridad estática y límite de velocidad.</p></div><button type="button" class="primary-btn" id="bearingCalculate">CALCULAR Y VERIFICAR ↗</button></section></div><div id="bearingResults" aria-live="polite"></div>'
  ].join('');
  const transferPanel=document.createElement('section');
  transferPanel.className='panel engineering-transfer engineering-transfer-compact';transferPanel.id='brEngineeringTransfer';
  transferPanel.innerHTML='<div class="section-head"><h2>Importar reacciones desde Ejes</h2><small>CONEXIÓN ENTRE MÓDULOS · OPCIONAL</small></div>'+
   '<p class="hint engineering-transfer-intro">Este apartado <b>recibe reacciones del M01 · Ejes</b>. Primero calcula el eje y pulsa <b>Enviar reacciones a Rodamientos</b>; después vuelve aquí. Si conoces Fr y Fa, puedes capturarlas directamente sin importar datos.</p>'+
   '<div class="engineering-transfer-route"><span>01 · Ejes</span><span aria-hidden="true">→</span><strong>02 · Rodamientos</strong></div>'+
   '<div id="brImportNote" class="engineering-transfer-source" role="status" aria-live="polite"><b>SIN DATOS RECIBIDOS</b><span>Primero calcula los apoyos en Ejes y publica sus reacciones.</span></div>'+
   '<div class="engineering-transfer-fields"><label>Apoyo de origen <span>REACCIÓN RADIAL CALCULADA</span><select id="brImportSupport"></select></label></div>'+
   '<button type="button" class="subtle-btn engineering-transfer-action" id="brImportFromShaft">IMPORTAR REACCIÓN RADIAL</button>'+
   '<label class="engineering-transfer-checkbox"><input id="brConfirmTransfer" type="checkbox"> Confirmé carga axial Fa, velocidad de giro, montaje y correspondencia del apoyo real.</label>'+
   '<p class="hint">Se importa Fr = √(Ry² + Rz²) y, cuando existen, diámetro del eje y RPM. Fa = 0 es provisional. El diámetro, la carga axial y el montaje deben confirmarse antes de verificar vida o capacidad.</p>';
  root.querySelector('.bearing-guided-intro').after(transferPanel);
  let importedBearingPending=false;
  const linkedShaft=getEngineeringLink();const shaftRows=linkedShaft?.kind==='shaft-reactions'?linkedShaft.reactions:[];
  $(root,'#brImportSupport').innerHTML=shaftRows.length?shaftRows.map((r,i)=>'<option value="'+i+'">Apoyo '+r.index+' · '+r.xMm.toFixed(2)+' mm · '+r.frN.toFixed(2)+' N</option>').join(''):'<option value="">Sin apoyos publicados</option>';
  $(root,'#brImportFromShaft').disabled=!shaftRows.length;
  if(shaftRows.length)$(root,'#brImportNote').innerHTML='<b>DATOS RECIBIDOS · M01 · EJES</b><span>'+shaftRows.length+' apoyos calculados. Selecciona el apoyo real antes de importar.</span><small>Confirma RPM, Fa y montaje.</small>';
  $(root,'#brImportFromShaft').addEventListener('click',()=>{try{const d=prepareBearingFromShaft(linkedShaft,Number($(root,'#brImportSupport').value));setLoadUnit('N');$(root,'#brFr').value=String(Number(d.frN.toFixed(4)));$(root,'#brFa').value='0';importedBearingPending=true;$(root,'#brConfirmTransfer').checked=false;if(d.rpm!=null)$(root,'#brRpm').value=String(d.rpm);if(d.diameterMm!=null){const matching=bearingCatalog.filter(item=>item.d===d.diameterMm);const preferred=matching.find(item=>item.brand===$(root,'#brBrand').value)||matching[0];if(preferred){$(root,'#brBrand').value=preferred.brand;$(root,'#brCatalogSearch').value='';$(root,'#brBoreFilter').value=String(d.diameterMm);refreshCatalog();$(root,'#brCatalog').value=preferred.id;loadBearing(preferred.id);}else{$(root,'#brCatalog').value='';$(root,'#brC').value='';$(root,'#brC0').value='';$(root,'#brImportNote').textContent='No existe rodamiento documentado para d='+d.diameterMm+' mm. Selecciona ficha compatible o modifica el diseño.';}}$(root,'#brImportNote').innerHTML='<b>REACCIÓN IMPORTADA · M01 · EJES</b><span>Apoyo '+d.support+' · Fr = '+d.frN.toFixed(2)+' N</span><small>Fa = 0 provisional. Confirma RPM, orientación y montaje antes de verificar.</small>';$(root,'#bearingResults').innerHTML='';notify('Reacción importada. Confirma Fa, RPM y catálogo; vuelve a calcular.');}catch(e){notify(e.message);} });
  installTechnicalVisual(root,'bearing');
  let experienceMode='guided';
  const guidedButton=$(root,'#bearingGuidedMode'), advancedButton=$(root,'#bearingAdvancedMode'), guidedIntro=$(root,'#bearingGuidedIntro');
  function setExperienceMode(next){experienceMode=next;const advanced=next==='advanced';root.querySelectorAll('.bearing-advanced-only').forEach(el=>{el.hidden=!advanced;});guidedIntro.hidden=advanced;guidedButton.classList.toggle('active',!advanced);advancedButton.classList.toggle('active',advanced);guidedButton.setAttribute('aria-pressed',String(!advanced));advancedButton.setAttribute('aria-pressed',String(advanced));root.classList.toggle('bearing-guided',!advanced);root.classList.toggle('bearing-advanced',advanced);}
  $(root,'#brDutyMode').addEventListener('change',()=>{$(root,'#brDutyExtra').hidden=$(root,'#brDutyMode').value!=='two';});
    guidedButton.addEventListener('click',()=>setExperienceMode('guided'));
  advancedButton.addEventListener('click',()=>setExperienceMode('advanced'));
  setExperienceMode('guided');

  installFieldHelp(root,{
   brFr:{title:'Carga radial (Fr)',body:'Fuerza perpendicular al eje del rodamiento. Introduce la carga que actúa sobre el rodamiento, no la carga total de toda la máquina si se reparte entre varios apoyos.'},
   brFa:{title:'Carga axial (Fa)',body:'Fuerza que actúa paralela al eje del rodamiento. Usa el valor simultáneo con la carga radial.'},
   brRpm:{title:'Velocidad de giro',body:'Revoluciones por minuto del rodamiento durante la condición de operación evaluada.'},
   brHours:{title:'Vida requerida',body:'Cantidad de horas de funcionamiento que debe alcanzar como mínimo la vida nominal calculada.'},
   brS0req:{title:'Seguridad estática mínima (s₀)',body:'Relación mínima exigida entre la capacidad estática del rodamiento y la carga estática equivalente. El valor depende de la aplicación y de las recomendaciones del fabricante.'},
   brF0:{title:'Factor de cálculo (f₀)',body:'Factor publicado por el fabricante para determinar los factores de carga combinada en rodamientos de bolas. Consulta el catálogo de la referencia seleccionada.'},
   brC:{title:'Capacidad dinámica (C)',body:'Capacidad básica dinámica indicada en el catálogo del rodamiento. Se utiliza para calcular la vida nominal L₁₀.'},
   brC0:{title:'Capacidad estática (C₀)',body:'Capacidad básica estática indicada en el catálogo. Se utiliza para revisar la carga estática equivalente y la seguridad estática.'},
   brNlim:{title:'Velocidad límite',body:'Velocidad máxima indicada por el fabricante para las condiciones especificadas. No debe confundirse con la velocidad de referencia.'},
   brNref:{title:'Velocidad de referencia',body:'Valor de catálogo relacionado con las condiciones térmicas de operación. Se muestra como dato informativo y no sustituye la velocidad límite.'},
   brX:{title:'Factor radial (X)',body:'Factor del fabricante que pondera la carga radial en la carga dinámica equivalente P.'},
   brY:{title:'Factor axial (Y)',body:'Factor del fabricante que pondera la carga axial en la carga dinámica equivalente P.'},
   brX0:{title:'Factor radial estático (X₀)',body:'Factor de catálogo utilizado para calcular la carga estática equivalente P₀.'},
   brY0:{title:'Factor axial estático (Y₀)',body:'Factor de catálogo utilizado para calcular la carga estática equivalente P₀.'}
  });
  const brandSelect = $(root,'#brBrand');
  const catalogSelect = $(root,'#brCatalog');
  const catalogSearch = $(root,'#brCatalogSearch');
  const sourceNote = $(root,'#brCatalogSource');
  function refreshCatalog() {
    const brand = brandSelect.value;
    const query = catalogSearch.value.trim().toLowerCase();
    const bore = $(root,'#brBoreFilter').value;
    const items = sortCatalog(bearingCatalog.filter(item => item.brand === brand && (!bore || item.d===Number(bore)) && (!query || [item.designation,item.description,String(item.d),String(item.D),String(item.B)].some(value => value.toLowerCase().includes(query)))),"bearing");
    catalogSelect.innerHTML = '<option value="">'+(items.length ? 'Selecciona una referencia ('+items.length+')' : 'Sin coincidencias')+'</option>' + items.map(item => '<option value="'+esc(item.id)+'">'+esc(item.designation)+' · '+item.d+'×'+item.D+'×'+item.B+' mm · '+esc(item.clearance)+' · '+esc(item.description)+'</option>').join('');
    if (!items.length) sourceNote.textContent = 'No hay coincidencias en este fabricante. Prueba otra designación o medida, o captura los datos manualmente.';
  }
  function updateFactorModeAvailability(item) {
    const mode = $(root,'#brFactorMode');
    const supported = !!item && item.brand === 'SKF' && item.family === 'ball' && item.f0 > 0;
    mode.value = supported ? 'auto' : 'manual';
    mode.querySelector('option[value="auto"]').disabled = !supported;
    ['brX','brY'].forEach(id => { $(root,'#'+id).readOnly = supported && mode.value === 'auto'; });
    $(root,'#brF0').value = item?.f0 ?? '';
    $(root,'#brClearance').value = item?.clearance || 'CN';
    const note = $(root,'#brFactorNote');
    note.textContent = supported
      ? 'Factores automáticos SKF para rodamientos rígidos de bolas: interpolación de tabla del fabricante según f₀·Fa/C₀ y juego radial seleccionado. Puedes cambiar a modo manual.'
      : 'Para esta referencia no hay una tabla de factores X/Y del fabricante incorporada. Se requiere captura manual; no se aplicarán factores genéricos.';
  }
  function loadBearing(id) {
    const item = bearingCatalog.find(entry => entry.id === id);
    if (!item) { sourceNote.textContent = 'Modo manual: captura las capacidades y velocidades directamente desde la ficha técnica del fabricante.'; return; }
    $(root,'#brFamily').value = item.family;
    $(root,'#brDesignation').value = item.designation;
    $(root,'#brC').value = item.C;
    $(root,'#brC0').value = item.C0;
    $(root,'#brNlim').value = item.limitSpeed;
    $(root,'#brNref').value = item.referenceSpeed ?? '';
    $(root,'#brSpeedNote').textContent = item.applicationNote || item.speedNote || (item.referenceSpeed ? 'Velocidad de referencia y límite según ficha de catálogo.' : 'Velocidad de referencia no publicada para esta referencia.');
    $(root,'#brDimensions').innerHTML = '<span>Diámetro interior d: <b>'+item.d+' mm</b></span><span>Diámetro exterior D: <b>'+item.D+' mm</b></span><span>Ancho B: <b>'+item.B+' mm</b></span>';
    updateFactorModeAvailability(item);
    sourceNote.innerHTML = 'Datos de catálogo: <a href="'+esc(item.source)+'" target="_blank" rel="noopener">'+esc(item.sourceLabel)+'</a>. Los factores automáticos solo se aplican cuando la tabla del fabricante está incorporada; en los demás casos se solicita captura manual.';
  }
  brandSelect.addEventListener('change', () => { refreshCatalog(); updateFactorModeAvailability(null); $('#brFactorSource').value=''; });
  catalogSearch.addEventListener('input', refreshCatalog);
  $(root,'#brBoreFilter').addEventListener('change',refreshCatalog);
  catalogSelect.addEventListener('change', () => loadBearing(catalogSelect.value));
  refreshCatalog();
  const choice=selectedCommercialComponent("bearings");
  const selectedBearing=bearingCatalog.find(item=>item.id===choice?.id);
  if(selectedBearing){brandSelect.value=selectedBearing.brand;catalogSearch.value=selectedBearing.designation;$(root,'#brBoreFilter').value=String(selectedBearing.d);refreshCatalog();catalogSelect.value=selectedBearing.id;loadBearing(selectedBearing.id);}
  else{catalogSelect.value='SKF-6205';loadBearing(catalogSelect.value);}

  $(root,'#brFactorMode').addEventListener('change', () => { const auto = $(root,'#brFactorMode').value === 'auto'; ['brX','brY'].forEach(id => { $(root,'#'+id).readOnly = auto; }); });
  $(root,'#brFactorMode').dispatchEvent(new Event('change'));
  const factorTable = {
    CN:[[0.172,0.19,0.56,2.30],[0.345,0.22,0.56,1.99],[0.689,0.26,0.56,1.71],[1.03,0.28,0.56,1.55],[1.38,0.30,0.56,1.45],[2.07,0.34,0.56,1.31],[3.45,0.38,0.56,1.15],[5.17,0.42,0.56,1.04],[6.89,0.44,0.56,1.00]],
    C3:[[0.172,0.29,0.46,1.88],[0.345,0.32,0.46,1.71],[0.689,0.36,0.46,1.52],[1.03,0.38,0.46,1.41],[1.38,0.40,0.46,1.34],[2.07,0.44,0.46,1.23],[3.45,0.49,0.46,1.10],[5.17,0.54,0.46,1.01],[6.89,0.54,0.46,1.00]],
    C4:[[0.172,0.38,0.44,1.47],[0.345,0.40,0.44,1.40],[0.689,0.43,0.44,1.30],[1.03,0.46,0.44,1.23],[1.38,0.47,0.44,1.19],[2.07,0.50,0.44,1.12],[3.45,0.55,0.44,1.02],[5.17,0.56,0.44,1.00],[6.89,0.56,0.44,1.00]]
  };
  function interpolateFactors(ratio, clearance) {
    const rows = factorTable[clearance] || factorTable.CN;
    if (ratio <= rows[0][0]) return rows[0].slice(1);
    if (ratio >= rows[rows.length-1][0]) return rows[rows.length-1].slice(1);
    for (let i=1;i<rows.length;i++) if (ratio <= rows[i][0]) {
      const a=rows[i-1], b=rows[i], t=(ratio-a[0])/(b[0]-a[0]);
      return [1,2,3].map(k=>a[k]+(b[k]-a[k])*t);
    }
    return rows[rows.length-1].slice(1);
  }
  let loadUnit = 'N';
  const unitButtons = root.querySelectorAll('[data-load-unit]');
  function setLoadUnit(next) {
    if (next === loadUnit) return;
    const factor = next === 'kN' ? 0.001 : 1000;
    ['brFr','brFa'].forEach(id => { const el = $(root,'#'+id); el.value = el.value === '' ? '' : String(Number(el.value) * factor); });
    loadUnit = next;
    unitButtons.forEach(b => b.classList.toggle('active', b.dataset.loadUnit === next));
    root.querySelectorAll('.bearing-load-unit').forEach(el => el.textContent = next);
  }
  unitButtons.forEach(b => b.addEventListener('click', () => setLoadUnit(b.dataset.loadUnit)));
  const calculateButton = root.querySelector('#bearingCalculate');
  const resultsContainer = root.querySelector('#bearingResults');
  const runCalculation = () => {
    try {
      if(importedBearingPending&&linkedShaft?.diameterMm!=null){const actual=bearingCatalog.find(item=>item.id===$(root,'#brCatalog').value);if(!actual||actual.d!==linkedShaft.diameterMm){resultsContainer.innerHTML='<section class="panel result-panel"><h2>DIÁMETRO INTERIOR INCOMPATIBLE</h2><span class="result-status pending">NO EVALUABLE</span><p class="hint">El eje tiene diámetro '+linkedShaft.diameterMm+' mm; selecciona una referencia de rodamiento con d igual y confirma la ficha.</p></section>';return;}}
      if(importedBearingPending&&!$(root,'#brConfirmTransfer').checked){resultsContainer.innerHTML='<section class="panel result-panel"><h2>TRANSFERENCIA PENDIENTE DE CONFIRMACIÓN</h2><span class="result-status pending">NO EVALUABLE</span><p class="hint">La reacción importada corresponde al modelo estático del eje. Confirma explícitamente Fa, RPM y la disposición real del rodamiento antes de verificar vida o capacidad.</p></section>';return;}
      calculate();
    } catch (error) {
      console.error('CalingSuite · error en cálculo de rodamientos:', error);
      resultsContainer.innerHTML = '<section class="panel result-panel"><div class="result-title"><h2>No se pudo completar el cálculo</h2><span class="result-status bad">ERROR DE CÁLCULO</span></div><p class="hint">Ocurrió un error al procesar los datos. Revisa los campos e inténtalo nuevamente. Si persiste, comparte esta pantalla para corregirlo.</p></section>';
    }
  };
  calculateButton.addEventListener('click', event => {
    event.preventDefault();
    calculateButton.classList.remove('is-pressed');
    void calculateButton.offsetWidth;
    calculateButton.classList.add('is-pressed');
    window.setTimeout(() => calculateButton.classList.remove('is-pressed'), 520);
    runCalculation();
  });
  runCalculation();

  function calculate() {
    const factorToN = loadUnit === 'kN' ? 1000 : 1;
    const Fr = num(root,'brFr') * factorToN, Fa = num(root,'brFa') * factorToN;
    const rpm = num(root,'brRpm'), targetHours = num(root,'brHours'), s0req = num(root,'brS0req');
    const C = num(root,'brC') * 1000, C0 = num(root,'brC0') * 1000, nLimit = num(root,'brNlim');
    const X = num(root,'brX'), Y = num(root,'brY'), X0 = num(root,'brX0'), Y0 = num(root,'brY0');
    const family = $(root,'#brFamily').value, p = ['cylindrical','tapered','spherical'].includes(family) ? 10/3 : 3;
    const designation = $(root,'#brDesignation').value.trim();
    const errors = [];
    if (!Number.isFinite(Fr) || !Number.isFinite(Fa) || Fr < 0 || Fa < 0 || Fr + Fa <= 0) errors.push('Las cargas radial y axial deben ser válidas y al menos una debe ser mayor que cero.');
    if (!(rpm > 0)) errors.push('La velocidad de giro debe ser mayor que cero.');
    if (!(targetHours > 0)) errors.push('La vida requerida debe ser mayor que cero.');
    if (!(C > 0) || !(C0 > 0) || !(nLimit > 0)) errors.push('C, C₀ y la velocidad límite deben ser mayores que cero.');
    if (!(s0req > 0) || [X,Y,X0,Y0].some(v => !Number.isFinite(v) || v < 0)) errors.push('Revisa la seguridad estática y los factores de carga.');
    const out = $(root,'#bearingResults');
    if (errors.length) {
      out.innerHTML = '<section class="panel result-panel"><div class="result-title"><h2>Revisa los datos de entrada</h2><span class="result-status bad">DATOS INVÁLIDOS</span></div><ul class="bearing-errors">' + errors.map(e=>'<li>'+esc(e)+'</li>').join('') + '</ul></section>';
      return;
    }
    let appliedX=X, appliedY=Y, threshold=null, factorExplanation='Factores X/Y capturados manualmente.';
    let P = X*Fr + Y*Fa;
    const factorMode = $(root,'#brFactorMode').value;
    const factorSource = $(root,'#brFactorSource').value.trim();
    if (factorMode === 'manual' && factorSource) factorExplanation += ' Fuente: ' + factorSource + '.';
    const selectedItem = bearingCatalog.find(item => item.id === catalogSelect.value);
    if (factorMode === 'auto' && selectedItem?.brand === 'SKF' && selectedItem.family === 'ball' && Number($(root,'#brF0').value)>0) {
      const f0 = num(root,'brF0'), ratio = f0*Fa/C0, vals = interpolateFactors(ratio,$(root,'#brClearance').value);
      [threshold,appliedX,appliedY]=vals;
      P = (Fr > 0 && Fa/Fr <= threshold) ? Fr : appliedX*Fr + appliedY*Fa;
      const loadRatio = Fr > 0 ? Fa/Fr : Infinity;
      const branch = Fr > 0 && loadRatio <= threshold ? 'Fa/Fr ≤ e: P = Fr (la carga axial no incrementa P en esta región)' : 'Fa/Fr > e: P = X·Fr + Y·Fa';
      factorExplanation = 'SKF Tabla 9 · Fr = '+fmt(Fr/1000,3)+' kN; Fa = '+fmt(Fa/1000,3)+' kN; C₀ = '+fmt(C0/1000,3)+' kN; f₀ = '+fmt(f0,3)+'; juego = '+esc($(root,'#brClearance').value)+'. Relación f₀Fa/C₀ = '+fmt(ratio,4)+'; e = '+fmt(threshold,4)+'; X = '+fmt(appliedX,4)+'; Y = '+fmt(appliedY,4)+'; Fa/Fr = '+(Number.isFinite(loadRatio)?fmt(loadRatio,4):'∞')+'. '+branch+'. P = '+fmt(P/1000,4)+' kN. Factores obtenidos por interpolación lineal de la tabla.';
      $(root,'#brX').value=fmt(appliedX,4); $(root,'#brY').value=fmt(appliedY,4);
    }
    const P0 = family === 'ball' ? Math.max(Fr, 0.6*Fr + 0.5*Fa) : Math.max(Fr, X0*Fr + Y0*Fa);
    const dutyEnabled=experienceMode==='advanced'&&$(root,'#brDutyMode').value==='two';
    const dutySource=$(root,'#brDutySource').value.trim();
    let duty=null;
    if(dutyEnabled){
      try{
        duty=calculateBearingDutyCycle({exponent:p,capacityN:C,segments:[
          {dynamicEquivalentLoadN:$(root,'#brDutyP1').value===''?'':Number($(root,'#brDutyP1').value)*1000,rpm:$(root,'#brDutyRPM1').value,timeFraction:$(root,'#brDutyTime1').value},
          {dynamicEquivalentLoadN:$(root,'#brDutyP2').value===''?'':Number($(root,'#brDutyP2').value)*1000,rpm:$(root,'#brDutyRPM2').value,timeFraction:$(root,'#brDutyTime2').value}
        ]});
        if(!(duty.equivalentLoadN>0))throw Error('El espectro debe tener carga dinámica positiva durante alguna etapa con rotación.');
        P=duty.equivalentLoadN;
        factorExplanation='Ciclo variable: P equivalente = [Σ(Pᵢᵖ·nᵢ·tᵢ)/Σ(nᵢ·tᵢ)]^(1/p). P₁='+fmt(duty.segments[0].dynamicEquivalentLoadN/1000,3)+' kN; P₂='+fmt(duty.segments[1].dynamicEquivalentLoadN/1000,3)+' kN; RPM media='+fmt(duty.meanRPM,2)+'. Fuente: '+(dutySource?esc(dutySource):'NO DOCUMENTADA')+'.';
      }catch(error){
        out.innerHTML='<section class="panel result-panel"><div class="result-title"><h2>Espectro de servicio inválido</h2><span class="result-status bad">NO EVALUABLE</span></div><p class="hint">'+esc(error.message)+'</p></section>';
        return;
      }
    }
    const effectiveRPM=duty?duty.meanRPM:rpm;
    if (!(P > 0) || !(P0 > 0)) {
      out.innerHTML = '<section class="panel result-panel"><div class="result-title"><h2>Factores de carga no válidos</h2><span class="result-status bad">REVISAR FACTORES</span></div><p class="hint">La carga equivalente calculada es cero. Revisa X, Y, X₀ y Y₀ conforme al catálogo del fabricante.</p></section>';
      return;
    }
    const L10 = Math.pow(C/P,p), L10h = L10*1e6/(60*effectiveRPM);
    const requiredRevsMillion = 60*effectiveRPM*targetHours/1e6;
    const requiredC = P*Math.pow(requiredRevsMillion,1/p);
    const s0 = C0/P0;
    const lifeEvaluable = duty ? dutySource.length>0 : isGuidedBearingLifeEvaluable({radialLoad:Fr,axialLoad:Fa,mode:experienceMode,factorMode,manufacturer:selectedItem?.brand,family:selectedItem?.family,f0:Number($(root,'#brF0').value),factorSource});
    const lifeOK = lifeEvaluable && L10h >= targetHours, staticOK = s0 >= s0req, speedOK = (duty?Math.max(rpm,duty.maxRPM):rpm) <= nLimit;
    const allOK = lifeEvaluable && lifeOK && staticOK && speedOK, ratio = lifeEvaluable ? L10h/targetHours*100 : 0;
    const status = (ok,label) => '<span class="check-pill '+(ok?'pass':'fail')+'">'+(ok?'CUMPLE':'NO CUMPLE')+' · '+label+'</span>';
    const bearingLabel = designation ? esc(designation) : 'Rodamiento sin designación';
    const warn = (duty ? '<div class="bearing-warning"><b>Espectro variable:</b> la vida L₁₀ se obtiene de cargas dinámicas equivalentes P₁/P₂ previamente determinadas y documentadas. La verificación estática se basa solo en Fr/Fa introducidas arriba; confirma que representen la condición estática más severa. No se comprueban automáticamente las condiciones de cada etapa.</div>' : '') + (Fa > 0 && factorMode === 'manual' && Y === 0 ? '<div class="bearing-warning"><b>Revisar factores axiales:</b> hay carga axial, pero Y está en cero. Confirma los factores del fabricante.</div>' : '') + (family === 'ball' && Fr === 0 && Fa > 0.5*C0 ? '<div class="bearing-warning"><b>Revisar carga axial pura:</b> supera el límite de 0.5·C₀ indicado para rodamientos rígidos de bolas SKF. Se requiere revisar la aplicación y el catálogo.</div>' : '');
    out.innerHTML = [
      '<section class="panel result-panel"><div class="result-title"><div><div class="eyebrow">04 · RESULTADOS DEL ANÁLISIS</div><h2>Resumen de verificación · '+bearingLabel+'</h2></div><span class="result-status '+(lifeEvaluable?(allOK?'ok':'bad'):'pending')+'">'+(!lifeEvaluable?'NO EVALUABLE':allOK?'CUMPLE':'NO CUMPLE')+'</span></div>',
      '<div class="result-metrics bearing-metrics"><div><small>Vida nominal básica L₁₀</small><b>'+(lifeEvaluable?fmt(L10,2)+' Mrev':'NO EVALUABLE')+'</b></div><div><small>Vida nominal L₁₀h</small><b>'+(lifeEvaluable?fmt(L10h,0)+' h':'—')+'</b></div><div><small>Carga dinámica equivalente P</small><b>'+(lifeEvaluable?fmt(P/1000,3)+' kN':'—')+'</b></div><div><small>Seguridad estática s₀</small><b>'+fmt(s0,2)+'</b></div></div>',
      '<h3>Verificaciones</h3><div class="bearing-checks">'+(lifeEvaluable?status(lifeOK,'Vida nominal'):'<span class="check-pill pending">NO EVALUABLE · Vida nominal (faltan factores X/Y del fabricante)</span>')+' '+status(staticOK,'Capacidad estática')+' '+status(speedOK,'Velocidad límite')+'</div>'+warn, 
      '<div class="bearing-life-track"'+(lifeEvaluable?'':' hidden')+'><div><span>Vida calculada respecto a la requerida</span><b>'+fmt(ratio,0)+'%</b></div><div class="track"><i style="width:'+ratio+'%"></i></div></div>',
      '<h3 class="bearing-detail-heading">Desglose de cálculo</h3><div class="result-lines"><div>Espectro de servicio: <b>'+(duty?'2 etapas · P equivalente por revoluciones':'Carga constante')+'</b></div><div>RPM promedio de vida: <b>'+fmt(effectiveRPM,2)+' rpm</b></div><div>RPM máxima del ciclo: <b>'+fmt(duty?duty.maxRPM:rpm,2)+' rpm</b></div><div>Carga radial Fr pico para comprobación estática: <b>'+fmt(Fr/1000,3)+' kN</b></div><div>Carga axial Fa: <b>'+fmt(Fa/1000,3)+' kN</b></div><div>Carga estática equivalente P₀: <b>'+fmt(P0/1000,3)+' kN</b></div><div>Capacidad dinámica requerida Creq: <b>'+(lifeEvaluable?fmt(requiredC/1000,3)+' kN':'NO EVALUABLE')+'</b></div><div>Exponente de vida p: <b>'+fmt(p,4)+'</b></div><div>Velocidad límite catálogo: <b>'+fmt(nLimit,0)+' rpm</b></div></div>',
      '<h3 class="bearing-detail-heading">Procedimiento y ecuaciones</h3><div class="bearing-formulas"><p><b>Carga dinámica equivalente:</b> '+esc(factorExplanation)+' P = '+(lifeEvaluable?fmt(P/1000,3)+' kN':'NO EVALUABLE')+'</p><p><b>Carga estática equivalente:</b> '+(family==='ball'?'P₀ = máx(Fr, 0.6·Fr + 0.5·Fa)':'P₀ = máx(Fr, X₀·Fr + Y₀·Fa)')+' = '+fmt(P0/1000,3)+' kN</p><p><b>Vida nominal:</b> '+(lifeEvaluable?'L₁₀ = (C / P)ᵖ = '+fmt(L10,2)+' millones de revoluciones':'NO EVALUABLE: faltan factores dinámicos documentados')+'</p><p><b>Vida en horas:</b> '+(lifeEvaluable?'L₁₀h = (10⁶ · L₁₀) / (60 · nmedia) = '+fmt(L10h,0)+' h':'NO EVALUABLE')+'</p><p><b>Seguridad estática:</b> s₀ = C₀ / P₀ = '+fmt(s0,2)+' · Requerida: '+fmt(s0req,2)+'</p><p><b>Capacidad dinámica requerida:</b> '+(lifeEvaluable?'Creq = P · (60 · nmedia · Lh / 10⁶)^(1/p) = '+fmt(requiredC/1000,3)+' kN':'NO EVALUABLE')+'</p></div>',
      '<p class="bearing-conclusion">'+(!lifeEvaluable?'La vida nominal no se puede verificar porque faltan factores dinámicos X/Y aplicables y trazables para la carga axial introducida. En Avanzado, captura los factores y registra su fabricante, catálogo, tabla y página.':allOK?'El rodamiento cumple los criterios introducidos de vida nominal, capacidad estática y velocidad límite.':'El rodamiento no cumple uno o más criterios. Revisa las verificaciones marcadas y selecciona una referencia con capacidad suficiente.')+'</p>',
      '<p class="hint">Alcance: vida básica L₁₀ (confiabilidad nominal del 90 %) según el modelo ISO 281. No incluye vida modificada por confiabilidad, lubricación, contaminación, desalineación, precarga, temperatura, montaje, cargas variables ni validación de catálogo. La velocidad límite y los factores X/Y/X₀/Y₀ deben obtenerse del fabricante.</p></section>',
      '<button type="button" class="subtle-btn bearing-detail-toggle" id="bearingDetailToggle">Ver desarrollo técnico completo</button>',
    ].join('');
    const detailToggle=$(root,'#bearingDetailToggle');
    detailToggle.addEventListener('click',()=>{const show=out.classList.toggle('show-detail');detailToggle.textContent=show?'Ocultar desarrollo técnico':'Ver desarrollo técnico completo';});
  }
}