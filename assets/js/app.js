import {specialties,mechanicalCategories,mechanicalTools} from './data.js';
import {mountShaft} from './shaft.js';
import {mountBearings} from './bearings.js';
import {mountFasteners} from './fasteners.js';
import {mountGears} from './gears.js';
import {mountChains} from './chains.js';
import {mountBelts} from './belts.js';
import {mountSprings} from './springs.js';
import {mountBeams} from './beams.js';
import {mountWelds} from './welds.js?v=193';
import {mountWeldSymbolAssistant} from './weld-symbol-assistant.js?v=193';
import {mountMechanismsHub} from './mechanisms-hub.js';
import {mountColumns} from './columns.js';
import {mountPlates} from './plates.js';
import {mountMaterials} from './materials.js';
import {mountPneumatics} from './pneumatics.js';
import {mountPneumaticFlow} from './pneumatic-flow.js';
import {mountPneumaticDistribution} from './pneumatic-distribution.js';
import {mountPneumaticStorage} from './pneumatic-storage.js';
import {mountPneumaticCycles} from './pneumatic-cycles.js';
import {mountPneumaticCircuit} from './pneumatic-circuit.js';
import {mountElectricalMotor} from './electrical-motor.js';
import {mountElectricalTool} from './electrical-systems.js';
import {mountControlTool,controlModules} from './control-systems.js';
import {mountProjects,mountProjectBar,restoreProjectCalculation} from './projects-ui.js';
const $=s=>document.querySelector(s),content=$('#content'),breadcrumb=$('#breadcrumb'),sidebar=$('#sidebar'),toast=$('#toast');
let currentCategory='all',searchTerm='';

// Aviso global de resultados desactualizados: aplica a todos los módulos actuales y futuros.
const freshnessSelectors=['#shaftResults','#bearingResults','#fastenerResults','#gearResults','#chainResult','#beltResult','#spResult'];
let freshnessResultNode=null,freshnessCalculated=false;
function currentResultNode(){return freshnessSelectors.map(selector=>content.querySelector(selector)).find(Boolean)||null;}
function syncFreshnessTarget(){
 const node=currentResultNode();
 if(node!==freshnessResultNode){freshnessResultNode=node;freshnessCalculated=false;content.querySelector('#calculationStaleNotice')?.remove();}
 return node;
}
function showStaleCalculationNotice(){
 const result=syncFreshnessTarget();
 if(!result||!freshnessCalculated)return;
 let notice=content.querySelector('#calculationStaleNotice');
 if(!notice){
  notice=document.createElement('div');
  notice.id='calculationStaleNotice';
  notice.className='calculation-stale-notice';
  notice.setAttribute('role','status');
  notice.innerHTML='<strong>RESULTADOS DESACTUALIZADOS</strong><span>Los datos cambiaron. Pulsa <b>Calcular y verificar</b> para actualizar los resultados.</span>';
  result.parentElement.insertBefore(notice,result);
 }
 notice.hidden=false;
}
content.addEventListener('input',event=>{
 const field=event.target;
 if(!(field instanceof HTMLInputElement||field instanceof HTMLSelectElement||field instanceof HTMLTextAreaElement))return;
 if(field instanceof HTMLInputElement&&['button','submit','search','checkbox','radio'].includes(field.type))return;
 showStaleCalculationNotice();
});
content.addEventListener('change',event=>{
 const field=event.target;
 if(field instanceof HTMLInputElement||field instanceof HTMLSelectElement||field instanceof HTMLTextAreaElement)showStaleCalculationNotice();
});
content.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!button)return;
 const action=(button.id+' '+button.textContent).toLocaleLowerCase('es');
 if(!action.includes('calculate')&&!action.includes('calcular'))return;
 const result=syncFreshnessTarget();
 if(result){freshnessCalculated=true;content.querySelector('#calculationStaleNotice')?.remove();}
});

// Todos los módulos comparten #content: desconecta sus listeners antes de navegar.
function unmountEngineeringModule(){
 const keys=['_shaftController','_bearingsController','_bearingController','_fastenerController','_chainsController','_beltsController','_springsController','_beamsController','_weldsController','_columnsController','_platesController','_mechanismsController','_fourBarController','_materialsController','_pneumaticController','_pneumaticFlowController','_pneumaticDistributionController','_pneumaticStorageController','_pneumaticCyclesController','_pneumaticCircuitController','_electricalMotorController','_electricalSystemsController','_controlController'];
 for(const key of keys){const c=content[key];if(c&&typeof c.abort==='function')c.abort();content[key]=null;}
}
function notify(message){toast.textContent=message;toast.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>toast.classList.remove('show'),2600)}
function setActive(id){document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===id))}
function dashboard(){unmountEngineeringModule();breadcrumb.textContent='PANEL PRINCIPAL';setActive('dashboard');content.innerHTML=`
<section class="hero"><div><div class="eyebrow">ENGINEERING WORKSPACE / INICIO</div><h1>Centro de ingeniería</h1><p>Calcula, dimensiona y verifica tus diseños con herramientas técnicas organizadas por especialidad.</p></div><div class="date">${new Intl.DateTimeFormat('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date())}</div></section>
<div class="searchbar"><span>⌕</span><input id="globalSearch" type="search" placeholder="Buscar especialidad o calculadora..." autocomplete="off"></div>
<div class="section-head"><h2>Especialidades</h2><small>4 ESPECIALIDADES ACTIVAS</small></div>
<div class="specialty-grid">${specialties.map(s=>`<button class="specialty ${s.active?'':'disabled'}" data-specialty="${s.id}"><div class="specialty-icon">${s.icon}</div><h3>${s.name}</h3><p>${s.description}</p><div class="card-foot"><span class="specialty-status ${s.active?'status-ready':'status-pending'}">${s.active?'DISPONIBLE':'PENDIENTE'}</span><b>↗</b></div></button>`).join('')}</div>
<div class="dashboard-bottom"><section class="panel"><h2>Herramientas de diseño mecánico</h2><div class="quick-list">
<button class="quick-item" data-tool="shaft"><span class="quick-icon">⟷</span><span><strong>Diseño y verificación de ejes</strong><small>Torsión · flexión · esfuerzos · diámetro</small></span><span class="quick-arrow">↗</span></button>
<button class="quick-item" data-tool="bearings"><span class="quick-icon">◎</span><span><strong>Selección de rodamientos</strong><small>Cargas · vida L10 · velocidad</small></span><span class="quick-arrow">↗</span></button>
<button class="quick-item" data-tool="beam"><span class="quick-icon">⌗</span><span><strong>Vigas y perfiles estructurales</strong><small>Reacciones · esfuerzos · deflexión</small></span><span class="quick-arrow">↗</span></button></div></section>
<section class="panel"><h2>Enfoque de la suite</h2><div class="stats"><div class="stat"><strong>${specialties.filter(s=>s.active).length.toString().padStart(2,'0')}</strong><span>Especialidades activas</span></div><div class="stat"><strong>${mechanicalTools.length}</strong><span>Herramientas mecánicas planeadas</span></div></div><div class="status-line">Base de la suite preparada</div><p class="muted-note">CalingSuite se enfocará en cálculos generales de ingeniería y verificación de diseño. Las aplicaciones especializadas permanecerán independientes.</p></section></div>`;
$('#globalSearch').addEventListener('input',e=>{const q=e.target.value.toLocaleLowerCase('es');document.querySelectorAll('[data-specialty]').forEach(el=>{const s=specialties.find(x=>x.id===el.dataset.specialty);el.hidden=!(s.name+' '+s.description).toLocaleLowerCase('es').includes(q)});});
content.querySelectorAll('[data-specialty]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.specialty)));
content.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>toolNotice(b.dataset.tool)));
}
function mechanical(){unmountEngineeringModule();breadcrumb.textContent='INGENIERÍA MECÁNICA';setActive('mechanical');currentCategory='all';searchTerm='';content.innerHTML=`
<div class="eyebrow">ESPECIALIDAD / 01</div><h1 class="view-title">Ingeniería mecánica</h1><p class="view-copy">Herramientas para calcular, dimensionar y verificar máquinas, mecanismos y componentes. El objetivo es respaldar el diseño desde el predimensionamiento hasta la comprobación técnica.</p>
<div class="mechanical-banner"><div><b>Biblioteca de cálculo y verificación</b><p>Cada herramienta incluirá datos de entrada, unidades, ecuaciones, procedimiento, resultados, criterios de aceptación y referencias técnicas.</p></div><span class="banner-tag">MÓDULO ACTIVO</span></div>
<div class="section-head"><h2>Biblioteca de herramientas</h2><small id="toolCount">${mechanicalTools.length} MÓDULOS</small></div>
<div class="category-row" id="categories">${mechanicalCategories.map(c=>`<button class="filter-chip ${c.id==='all'?'active':''}" data-category="${c.id}">${c.label}</button>`).join('')}</div>
<div class="searchbar"><span>⌕</span><input id="toolSearch" type="search" placeholder="Buscar cálculo o componente..." autocomplete="off"></div><div class="tool-grid" id="toolGrid"></div>`;
$('#categories').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{currentCategory=b.dataset.category;$('#categories').querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));renderTools()}));
$('#toolSearch').addEventListener('input',e=>{searchTerm=e.target.value.toLocaleLowerCase('es');renderTools()});renderTools();}
function renderTools(){const items=mechanicalTools.filter(t=>(currentCategory==='all'||t.category===currentCategory)&&(t.name+' '+t.description).toLocaleLowerCase('es').includes(searchTerm));$('#toolCount').textContent=items.length+' MÓDULOS';$('#toolGrid').innerHTML=items.length?items.map(t=>`<button type="button" class="specialty tool-card" data-tool-card="${t.id}"><div class="tool-top"><span class="specialty-icon tool-icon">${t.icon}</span><span class="tool-status ${t.status==='DISPONIBLE'?'status-ready':t.status==='PLANIFICADO'?'status-pending':'status-progress'}">${t.status}</span></div><h3>${"M"+String(mechanicalTools.indexOf(t)+1).padStart(2,"0")} · ${t.name}</h3><p>${t.description}</p>${t.status==='DISPONIBLE'?'<div class="tool-coverage">CÁLCULO DISPONIBLE · ALCANCE DOCUMENTADO</div>':''}<div class="card-foot"><span class="tool-foot-status ${t.status==='DISPONIBLE'?'status-ready':t.status==='PLANIFICADO'?'status-pending':'status-progress'}">${t.status==='DISPONIBLE'?'ABRIR CALCULADORA':t.status==='PLANIFICADO'?'PENDIENTE':'EN DESARROLLO'}</span><b>↗</b></div></button>`).join(''):'<div class="empty">No encontramos herramientas con esos términos.</div>';$('#toolGrid').querySelectorAll('[data-tool-card]').forEach(card=>card.addEventListener('click',()=>toolNotice(card.dataset.toolCard)))}
function mountTool(id){unmountEngineeringModule();if(id==='shaft'){sidebar.classList.remove('open');breadcrumb.textContent='DISEÑO Y VERIFICACIÓN DE EJES';setActive('mechanical');mountShaft(content,notify);return;}if(id==='bearings'){sidebar.classList.remove('open');breadcrumb.textContent='SELECCIÓN Y VERIFICACIÓN DE RODAMIENTOS';setActive('mechanical');mountBearings(content,notify);return;}if(id==='fasteners'){sidebar.classList.remove('open');breadcrumb.textContent='TORNILLERÍA Y UNIONES';setActive('mechanical');mountFasteners(content,notify);return;}if(id==='gears'){sidebar.classList.remove('open');breadcrumb.textContent='ENGRANES CILÍNDRICOS RECTOS';setActive('mechanical');mountGears(content,notify);return;}if(id==='chains'){sidebar.classList.remove('open');breadcrumb.textContent='CADENAS DE TRANSMISIÓN';setActive('mechanical');mountChains(content,notify);return;}if(id==='belts'){sidebar.classList.remove('open');breadcrumb.textContent='BANDAS Y POLEAS';setActive('mechanical');mountBelts(content,notify);return;}if(id==='springs'){sidebar.classList.remove('open');breadcrumb.textContent='RESORTES';setActive('mechanical');mountSprings(content,notify);return;}if(id==='beam'){sidebar.classList.remove('open');breadcrumb.textContent='VIGAS Y PERFILES ESTRUCTURALES';setActive('mechanical');mountBeams(content,notify);return;}if(id==='welds'){sidebar.classList.remove('open');breadcrumb.textContent='UNIONES SOLDADAS';setActive('mechanical');mountWelds(content,notify);mountWeldSymbolAssistant(content);return;}if(id==='mechanisms'){sidebar.classList.remove('open');breadcrumb.textContent='MECANISMOS Y CINEMÁTICA';setActive('mechanical');mountMechanismsHub(content,notify);return;}if(id==='columns'){sidebar.classList.remove('open');breadcrumb.textContent='COLUMNAS Y PANDEO';setActive('mechanical');mountColumns(content,notify);return;}if(id==='plates'){sidebar.classList.remove('open');breadcrumb.textContent='PLACAS Y SOPORTES';setActive('mechanical');mountPlates(content,notify);return;}if(id==='materials'){sidebar.classList.remove('open');breadcrumb.textContent='PROPIEDADES DE MATERIALES';setActive('mechanical');mountMaterials(content,notify);return;}if(id==='pneumatic-cylinder'){sidebar.classList.remove('open');breadcrumb.textContent='NEUMÁTICA / N01 · CILINDROS';setActive('pneumatic');mountPneumatics(content,notify);return;}if(id==='pneumatic-flow'){sidebar.classList.remove('open');breadcrumb.textContent='NEUMÁTICA / N02 · CAUDAL Y VÁLVULAS';setActive('pneumatic');mountPneumaticFlow(content,notify);return;}if(id==='pneumatic-distribution'){sidebar.classList.remove('open');breadcrumb.textContent='NEUMÁTICA / N03 · DISTRIBUCIÓN';setActive('pneumatic');mountPneumaticDistribution(content,notify);return;}if(id==='pneumatic-storage'){sidebar.classList.remove('open');breadcrumb.textContent='NEUMÁTICA / N04 · COMPRESOR Y DEPÓSITO';setActive('pneumatic');mountPneumaticStorage(content,notify);return;}if(id==='pneumatic-cycles'){sidebar.classList.remove('open');breadcrumb.textContent='NEUMÁTICA / N05 · CICLOS';setActive('pneumatic');mountPneumaticCycles(content,notify);return;}if(id==='pneumatic-circuit'){sidebar.classList.remove('open');breadcrumb.textContent='NEUMÁTICA / N06 · CIRCUITOS';setActive('pneumatic');mountPneumaticCircuit(content,notify);return;}if(id==='electrical-motor'){sidebar.classList.remove('open');breadcrumb.textContent='ELÉCTRICA / E01 · MOTOR TRIFÁSICO';setActive('electrical');mountElectricalMotor(content,notify);return;}if(['cables','protection','starting','transformer','loads'].some(t=>id==='electrical-'+t)){sidebar.classList.remove('open');breadcrumb.textContent='ELÉCTRICA / '+({cables:'E02 · CONDUCTORES',protection:'E03 · PROTECCIONES',starting:'E04 · ARRANQUE',transformer:'E05 · TRANSFORMADORES',loads:'E06 · DEMANDA'}[id.replace('electrical-','')]||id);setActive('electrical');mountElectricalTool(content,notify,id.replace('electrical-',''));return;}if(id.startsWith('control-')&&controlModules.some(t=>'control-'+t.id===id)){sidebar.classList.remove('open');const c=controlModules.find(t=>'control-'+t.id===id);breadcrumb.textContent='CONTROL / '+c.code+' · '+c.name.toLocaleUpperCase('es');setActive('control');mountControlTool(content,notify,c.id);return;}const tool=mechanicalTools.find(t=>t.id===id);notify(tool?tool.name+' — calculadora pendiente de desarrollo.':'Este módulo estará disponible en una siguiente etapa.')}
// Navegación consistente entre calculadoras: retorno a la biblioteca sin recargar la PWA.
const mechanicalIds=mechanicalTools.map(x=>x.id);
const pneumaticIds=['pneumatic-cylinder','pneumatic-flow','pneumatic-distribution','pneumatic-storage','pneumatic-cycles','pneumatic-circuit'];
const electricalIds=['electrical-motor','electrical-cables','electrical-protection','electrical-starting','electrical-transformer','electrical-loads'];
const controlIds=controlModules.map(m=>'control-'+m.id);
function toolNotice(id){
 mountTool(id);
 const specialty=mechanicalIds.includes(id)?'mechanical':pneumaticIds.includes(id)?'pneumatic':electricalIds.includes(id)?'electrical':controlIds.includes(id)?'control':null;
 if(!specialty)return;
 const number=(specialty==='mechanical'?mechanicalIds:specialty==='pneumatic'?pneumaticIds:specialty==='electrical'?electricalIds:controlIds).indexOf(id)+1;
 const prefix=(specialty==='mechanical'?'M':specialty==='pneumatic'?'N':specialty==='electrical'?'E':'C')+String(number).padStart(2,'0');
 if(!breadcrumb.textContent.includes(prefix))breadcrumb.textContent=prefix+' · '+breadcrumb.textContent;
 if(content.querySelector('#csModuleNavigation'))return;
 const bar=document.createElement('nav');bar.id='csModuleNavigation';bar.className='cs-module-navigation';
 bar.setAttribute('aria-label','Navegación del módulo');
 const back=document.createElement('button');back.type='button';back.className='subtle-btn';back.textContent='← VOLVER A BIBLIOTECA';back.addEventListener('click',()=>navigate(specialty));
 const label=document.createElement('span');label.className='cs-module-id';label.textContent=prefix+' · '+(specialty==='mechanical'?'MECÁNICA':specialty==='pneumatic'?'NEUMÁTICA':specialty==='electrical'?'ELÉCTRICA':'CONTROL');
 bar.append(back,label);content.prepend(bar);
 mountProjectBar(content,id,()=>navigate('projects'),notify);
 restoreProjectCalculation(content,id,notify);
}
function controlHome(){
 unmountEngineeringModule();breadcrumb.textContent='CONTROL Y AUTOMATIZACIÓN';setActive('control');
 content.innerHTML='<div class="eyebrow">ESPECIALIDAD / 04</div><h1 class="view-title">Control y automatización</h1><p class="view-copy">Herramientas de lógica secuencial, dimensionamiento PLC, instrumentación y control con verificación preliminar.</p><div class="mechanical-banner"><div><b>Seis módulos de control conectados</b><p>Modelos didácticos y preliminares: no generan software PLC operativo ni validan seguridad de máquinas.</p></div><span class="banner-tag">ALCANCE PARCIAL</span></div><div class="section-head"><h2>Biblioteca de control</h2><small>06 MÓDULOS DISPONIBLES</small></div><div class="tool-grid">'+controlModules.map((t,i)=>'<button type="button" class="specialty tool-card" data-control-tool="control-'+t.id+'"><div class="tool-top"><span class="specialty-icon tool-icon">⌁</span><span class="tool-status status-ready">DISPONIBLE</span></div><h3>'+t.code+' · '+t.name+'</h3><p>'+t.description+'</p><div class="card-foot"><span class="tool-foot-status status-ready">ABRIR CALCULADORA</span><b>↗</b></div></button>').join('')+'</div>';
 content.querySelectorAll('[data-control-tool]').forEach(b=>b.addEventListener('click',()=>toolNotice(b.dataset.controlTool)));
}
function pneumaticHome(){unmountEngineeringModule();breadcrumb.textContent='INGENIERÍA NEUMÁTICA';setActive('pneumatic');content.innerHTML=`
<div class="eyebrow">ESPECIALIDAD / 02</div><h1 class="view-title">Ingeniería neumática</h1><p class="view-copy">Dimensionamiento inicial de actuadores y consumo de aire, con resultados trazables y alcances técnicos explícitos.</p>
<div class="mechanical-banner"><div><b>Seis calculadoras neumáticas conectadas</b><p>Cilindros (N01), caudal (N02), distribución (N03), suministro (N04), ciclos (N05) y circuitos (N06), con transferencia explícita y alcance preliminar documentado.</p></div><span class="banner-tag">ETAPA INICIAL</span></div>
<div class="section-head"><h2>Biblioteca neumática</h2><small>06 MÓDULOS DISPONIBLES</small></div>
<div class="tool-grid"><button type="button" class="specialty tool-card" id="pnOpenCylinder"><div class="tool-top"><span class="specialty-icon tool-icon">◉</span><span class="tool-status status-ready">DISPONIBLE</span></div><h3>N01 · Cilindros neumáticos de doble efecto</h3><p>Diámetro, carrera, presión, fuerzas de avance y retroceso, FS y consumo teórico en NL/min.</p><div class="card-foot"><span class="tool-foot-status status-ready">ABRIR CALCULADORA</span><b>↗</b></div></button><button type="button" class="specialty tool-card" id="pnOpenFlow"><div class="tool-top"><span class="specialty-icon tool-icon">⇢</span><span class="tool-status status-ready">DISPONIBLE</span></div><h3>N02 · Caudal, válvulas y velocidad</h3><p>Tiempo de carrera, caudal de aire necesario, comparación orientativa y revisión Euler de vástago.</p><div class="card-foot"><span class="tool-foot-status status-ready">ABRIR CALCULADORA</span><b>↗</b></div></button><button type="button" class="specialty tool-card" id="pnOpenDistribution"><div class="tool-top"><span class="specialty-icon tool-icon">≋</span><span class="tool-status status-ready">DISPONIBLE</span></div><h3>N03 · Preparación y distribución de aire</h3><p>Demanda simultánea, consumo total, tubería, caída de presión y selección preliminar FRL.</p><div class="card-foot"><span class="tool-foot-status status-ready">ABRIR CALCULADORA</span><b>↗</b></div></button><button type="button" class="specialty tool-card" id="pnOpenStorage"><div class="tool-top"><span class="specialty-icon tool-icon">◫</span><span class="tool-status status-ready">DISPONIBLE</span></div><h3>N04 · Compresor y depósito de aire</h3><p>Capacidad útil FAD, demanda promedio y pico, presiones de trabajo y reserva de almacenamiento.</p><div class="card-foot"><span class="tool-foot-status status-ready">ABRIR CALCULADORA</span><b>↗</b></div></button><button type="button" class="specialty tool-card" id="pnOpenCycles"><div class="tool-top"><span class="specialty-icon tool-icon">↻</span><span class="tool-status status-ready">DISPONIBLE</span></div><h3>N05 · Ciclos de consumo y recuperación</h3><p>Demanda repetitiva, reserva mínima, presión y balance de FAD en ciclos sucesivos.</p><div class="card-foot"><span class="tool-foot-status status-ready">ABRIR CALCULADORA</span><b>↗</b></div></button><button type="button" class="specialty tool-card" id="pnOpenCircuit"><div class="tool-top"><span class="specialty-icon tool-icon">◇</span><span class="tool-status status-ready">DISPONIBLE</span></div><h3>N06 · Circuitos neumáticos</h3><p>Secuencias de cilindros, fuerzas, simultaneidad, válvulas y verificación preliminar del suministro.</p><div class="card-foot"><span class="tool-foot-status status-ready">ABRIR CALCULADORA</span><b>↗</b></div></button></div>`;
content.querySelector('#pnOpenCylinder').addEventListener('click',()=>toolNotice('pneumatic-cylinder'));
content.querySelector('#pnOpenFlow').addEventListener('click',()=>toolNotice('pneumatic-flow'));
content.querySelector('#pnOpenDistribution').addEventListener('click',()=>toolNotice('pneumatic-distribution'));
content.querySelector('#pnOpenStorage').addEventListener('click',()=>toolNotice('pneumatic-storage'));content.querySelector('#pnOpenCycles').addEventListener('click',()=>toolNotice('pneumatic-cycles'));content.querySelector('#pnOpenCircuit').addEventListener('click',()=>toolNotice('pneumatic-circuit'));}
function electricalHome(){
 unmountEngineeringModule();breadcrumb.textContent='INGENIERÍA ELÉCTRICA';setActive('electrical');
 const tools=[
  ['motor','E01 · Motor de inducción trifásico','Potencia, corriente nominal, par y comprobación preliminar de potencia.', 'electrical-motor'],
  ['cables','E02 · Conductores y caída de tensión','Caída de tensión y ampacidad documentada de conductores.', 'electrical-cables'],
  ['protection','E03 · Protecciones y coordinación preliminar','Comparaciones Ib/In/Iz, tensión y poder de corte.', 'electrical-protection'],
  ['starting','E04 · Arranque de motores','Arranque DOL, estrella-triángulo, suave y VFD con alcances.', 'electrical-starting'],
  ['transformer','E05 · Transformadores','Corrientes, relación de transformación, carga y cortocircuito ideal.', 'electrical-transformer'],
  ['loads','E06 · Demanda y cargas eléctricas','Agrupación de cargas, simultaneidad y capacidad de fuente.', 'electrical-loads']
 ];
 content.innerHTML=`<div class="eyebrow">ESPECIALIDAD / 03</div><h1 class="view-title">Ingeniería eléctrica</h1><p class="view-copy">Cálculos eléctricos interconectados, documentados y con alcances preliminares explícitos.</p><div class="mechanical-banner"><div><b>Seis módulos eléctricos disponibles</b><p>Motores E01, conductores E02, protecciones E03, arranque E04, transformadores E05 y demanda E06. Los cálculos normativos de instalación y las capacidades reales exigen fichas y condiciones documentadas.</p></div><span class="banner-tag">ALCANCE PARCIAL</span></div><div class="section-head"><h2>Biblioteca eléctrica</h2><small>06 MÓDULOS DISPONIBLES</small></div><div class="tool-grid">${tools.map(t=>`<button type="button" class="specialty tool-card" data-electrical-tool="${t[3]}"><div class="tool-top"><span class="specialty-icon tool-icon">ϟ</span><span class="tool-status status-ready">DISPONIBLE</span></div><h3>${t[1]}</h3><p>${t[2]}</p><div class="card-foot"><span class="tool-foot-status status-ready">ABRIR CALCULADORA</span><b>↗</b></div></button>`).join('')}</div>`;
 content.querySelectorAll("[data-electrical-tool]").forEach(button=>button.addEventListener("click",()=>toolNotice(button.dataset.electricalTool)));
}
function future(id){unmountEngineeringModule();const s=specialties.find(x=>x.id===id);breadcrumb.textContent=s.name.toLocaleUpperCase('es');setActive(id);content.innerHTML=`<div class="eyebrow">HOJA DE RUTA / ESPECIALIDAD</div><h1 class="view-title">${s.name}</h1><p class="view-copy">${s.description} Esta especialidad está planificada para la siguiente etapa de desarrollo.</p><div class="future-grid"><section class="future-card"><b>Área reservada</b><p>La navegación y la estructura están preparadas para integrar esta especialidad sin reconstruir la aplicación.</p><span class="badge-soon">PRÓXIMA ETAPA</span></section><section class="future-card"><b>Estándar técnico común</b><p>Las calculadoras compartirán unidades, documentación, resultados, criterios de verificación y trazabilidad.</p><span class="badge-soon">PLANIFICADO</span></section></div>`}
function navigate(id){unmountEngineeringModule();sidebar.classList.remove('open');if(id==='dashboard')dashboard();else if(id==='mechanical')mechanical();else if(id==='pneumatic')pneumaticHome();else if(id==='electrical')electricalHome();else if(id==='control')controlHome();else if(id==='calculators'){breadcrumb.textContent='BIBLIOTECA DE CÁLCULOS';setActive(id);content.innerHTML='<div class="eyebrow">BIBLIOTECA TÉCNICA</div><h1 class="view-title">Biblioteca de cálculos</h1><p class="view-copy">Explora las herramientas disponibles por especialidad.</p><button class="specialty" data-specialty="mechanical"><div class="specialty-icon">⚙</div><h3>Ingeniería mecánica</h3><p>Cálculo, dimensionamiento y verificación de diseño.</p><div class="card-foot"><span>ABRIR BIBLIOTECA</span><b>↗</b></div></button><button class="specialty" data-specialty="pneumatic"><div class="specialty-icon">◉</div><h3>Ingeniería neumática</h3><p>Seis módulos: cilindros, caudal, distribución, almacenamiento, ciclos y circuitos.</p><div class="card-foot"><span>ABRIR BIBLIOTECA</span><b>↗</b></div></button><button class="specialty" data-specialty="electrical"><div class="specialty-icon">ϟ</div><h3>Ingeniería eléctrica</h3><p>Seis módulos: motores, conductores, protecciones, arranque, transformadores y demanda.</p><div class="card-foot"><span>ABRIR BIBLIOTECA</span><b>↗</b></div></button><button class="specialty" data-specialty="control"><div class="specialty-icon">⌁</div><h3>Control y automatización</h3><p>Seis módulos: secuencias, PLC, sensores, señales, PID y permisivos.</p><div class="card-foot"><span>ABRIR BIBLIOTECA</span><b>↗</b></div></button>';content.querySelectorAll('[data-specialty]').forEach(button=>button.addEventListener('click',()=>navigate(button.dataset.specialty)))}else if(id==='projects'){breadcrumb.textContent='PROYECTOS';setActive(id);mountProjects(content,id=>{if(mechanicalIds.includes(id)||pneumaticIds.includes(id)||electricalIds.includes(id)||controlIds.includes(id))toolNotice(id);else notify('Módulo guardado no disponible en esta versión.');},notify)}else future(id)}
document.querySelectorAll('[data-nav]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.nav)));
// Desde la biblioteca central, abrir el motor correcto sin recargar ni perder las transferencias temporales.
window.addEventListener('calingsuite:open-tool',event=>{const id=event.detail?.id;if(mechanicalTools.some(tool=>tool.id===id)||id==='pneumatic-cylinder'||id==='pneumatic-flow'||id==='pneumatic-distribution'||id==='pneumatic-storage'||id==='pneumatic-cycles'||id==='pneumatic-circuit'||id==='electrical-motor'||['electrical-cables','electrical-protection','electrical-starting','electrical-transformer','electrical-loads'].includes(id)||controlIds.includes(id))toolNotice(id);});
$('#menuToggle').addEventListener('click',()=>sidebar.classList.toggle('open'));
// Selecciona el valor completo de los campos numéricos al enfocarlos o hacer clic.
function selectNumericValue(event){
 const field=event.target;
 if(!(field instanceof HTMLInputElement)||field.type!=='number'||field.readOnly||field.disabled)return;
 requestAnimationFrame(()=>{if(document.activeElement===field){try{field.select()}catch{}}});
}
document.addEventListener('focusin',selectNumericValue);
document.addEventListener('pointerup',selectNumericValue);
document.addEventListener('keydown',e=>{if(e.key==='Escape')sidebar.classList.remove('open')});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
dashboard();
window.__calingsuiteReady=true;