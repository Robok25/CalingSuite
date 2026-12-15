import {STORAGE_KEY,FORMAT,VERSION,emptyDatabase,loadProjects,saveProjects,newProject,appendSnapshot,replaceProjects,exportProjects,moduleCategory} from "./projects-store.mjs";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const makeId=()=>("p"+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"_"+Math.random().toString(36).slice(2))).replace(/[^\w-]/g,"");
const time=()=>new Date().toISOString();
const pretty=s=>new Date(s).toLocaleString("es-MX",{dateStyle:"medium",timeStyle:"short"});
const activeKey="calingsuite.active-project.v1";
let selectedCalculation=null;
let pending=null;
const getDb=()=>loadProjects(localStorage);
const commit=db=>saveProjects(localStorage,db);
const getActive=()=>localStorage.getItem(activeKey)||"";
const setActive=id=>localStorage.setItem(activeKey,id);
const safeErr=(err,notify)=>notify("No se pudo guardar: "+(err?.message||"verifica el almacenamiento local."));
export function captureCalculation(root,moduleId){
 const fields={};
 for(const element of root.querySelectorAll("input[id],select[id],textarea[id]")){
  if(element.closest("#csProjectBar")||element.disabled||element.readOnly||element.type==="file"||["button","submit","hidden"].includes(element.type))continue;
  const kind=element.tagName==="SELECT"?"select":element.tagName==="TEXTAREA"?"textarea":"input";
  if(element.type==="checkbox"||element.type==="radio")continue;
  fields[element.id]={kind,value:String(element.value)};
 }
 const mode=root.querySelector(".unit-option.active,.mode-option.active")?.textContent?.trim()==="Avanzado"?"Avanzado":"Guiado";
 const title=root.querySelector(".view-title")?.textContent?.trim()||moduleId;
 const result=root.querySelector(".result-title,#ctResult,#elResult,#emResults,#shaftResults,#bearingResults,#fastenerResults,#gearResults,#chainResult,#beltResult,#spResult,#bmResult,#pnResult")?.textContent?.trim().slice(0,1500)||"";
 return {id:makeId(),moduleId,title,fields,mode,createdAt:time(),updatedAt:time(),notes:"",resultExcerpt:result,status:"Recalcular al abrir"};
}
export function queueProjectCalculation(snapshot){pending=snapshot;}
export function restoreProjectCalculation(root,moduleId,notify=()=>{}){
 if(!pending||pending.moduleId!==moduleId)return;
 const item=pending;pending=null;
 if(item.mode==="Avanzado"){
  const advanced=[...root.querySelectorAll("button")].find(b=>b.textContent.trim()==="Avanzado");
  advanced?.click();
 }
 let applied=0;
 for(const [id,field] of Object.entries(item.fields)){
  const el=root.querySelector("#"+CSS.escape(id));
  if(!el||el.closest("#csProjectBar")||el.disabled||el.readOnly||!["INPUT","SELECT","TEXTAREA"].includes(el.tagName))continue;
  if(el.tagName==="SELECT"&&![...el.options].some(o=>o.value===field.value))continue;
  el.value=field.value;el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));applied++;
 }
 // Los resultados antiguos nunca se presentan como verificados: el usuario debe recalcular.
 const calc=[...root.querySelectorAll("button")].find(b=>/CALCULAR Y VERIFICAR/i.test(b.textContent));
 if(calc){calc.click();notify("Se restauraron "+applied+" campos. Verifica condiciones y alcance del nuevo cálculo.");}
 else notify("Datos restaurados ("+applied+" campos). Recalcula antes de utilizar los resultados.");
}
export function mountProjectBar(root,moduleId,openProjects,notify){
 const bar=document.createElement("div");bar.id="csProjectBar";bar.className="cs-project-bar";
 bar.innerHTML='<div><b>Guardar en proyecto</b><span>El cálculo se guarda en este dispositivo. Abre el registro para recalcular.</span></div><select aria-label="Proyecto para guardar" id="csTargetProject"></select><button type="button" class="subtle-btn" id="csSaveCalculation">GUARDAR CÁLCULO</button>';
 const select=bar.querySelector("#csTargetProject");
 let db;try{db=getDb();}catch(e){bar.innerHTML='<p role="alert">Los proyectos locales no pueden leerse: '+esc(e.message)+'</p>';root.prepend(bar);return;}
 select.innerHTML='<option value="">Selecciona un proyecto</option>'+db.projects.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("");
 if(db.projects.some(p=>p.id===getActive()))select.value=getActive();
 select.addEventListener("change",()=>{if(select.value)setActive(select.value);});
 bar.querySelector("#csSaveCalculation").addEventListener("click",()=>{
  if(!select.value){notify("Primero crea o selecciona un proyecto.");openProjects();return;}
  try{
   const item=captureCalculation(root,moduleId);
   const newDb=appendSnapshot(getDb(),select.value,item);
   commit(newDb);setActive(select.value);notify("Cálculo guardado como revisión independiente. Abre Proyectos para consultarlo.");
  }catch(e){safeErr(e,notify);}
 });
 root.prepend(bar);
}
export function mountProjects(root,openModule,notify){
 const state={selected:getActive(),search:""};
 const refresh=()=>{
  let db;try{db=getDb();}catch(e){
   root.innerHTML='<section class="panel" role="alert"><h2>No se puede leer Proyectos</h2><p>'+esc(e.message)+'</p><p>El archivo local no se ha modificado. Recupera un respaldo válido o revisa el almacenamiento del navegador.</p></section>';return;
  }
  if(!db.projects.some(p=>p.id===state.selected))state.selected=db.projects[0]?.id||"";
  const project=db.projects.find(p=>p.id===state.selected);
  const visible=db.projects.filter(p=>(p.name+" "+p.description).toLocaleLowerCase("es").includes(state.search.toLocaleLowerCase("es")));
  root.innerHTML='<div class="shaft-head"><div><div class="eyebrow">WORKSPACE / PROYECTOS</div><h1 class="view-title">Mis proyectos</h1><p class="view-copy">Agrupa cálculos de las cuatro especialidades, conserva revisiones y genera respaldos locales sin necesidad de una cuenta.</p></div><span class="banner-tag">GUARDADO LOCAL</span></div>'+
  '<div class="mechanical-banner"><div><b>Los proyectos se guardan únicamente en este navegador</b><p>No existe sincronización automática. Exporta un respaldo JSON antes de borrar datos del navegador, cambiar de equipo o reinstalar la PWA. Los resultados importados requieren recalcular.</p></div><span class="banner-tag">SIN NUBE</span></div>'+
  '<section class="panel"><div class="section-head"><h2>01 · Crear un proyecto</h2><small>DATOS GENERALES</small></div><form id="csCreateProject" class="cs-form"><label>Nombre del proyecto<input id="csProjectName" required maxlength="160" placeholder="Transportador CBM-001"></label><label>Descripción (opcional)<textarea id="csProjectDescription" rows="2" maxlength="2000" placeholder="Aplicación, dimensiones principales y objetivo del diseño"></textarea></label><button class="primary-btn" type="submit">CREAR PROYECTO ↗</button></form></section>'+
  '<section class="panel"><div class="section-head"><h2>02 · Proyectos guardados</h2><small>'+db.projects.length+' PROYECTOS</small></div><div class="cs-project-actions"><input id="csProjectSearch" type="search" placeholder="Buscar proyecto..." aria-label="Buscar proyecto" value="'+esc(state.search)+'"><button type="button" class="subtle-btn" id="csExportProjects" '+(!db.projects.length?"disabled":"")+'>EXPORTAR RESPALDO JSON ↓</button><label class="cs-import-label" for="csImportProjects">IMPORTAR RESPALDO JSON<input id="csImportProjects" type="file" accept=".json,application/json"></label></div><p class="hint">Importar combina proyectos nuevos sin sobrescribir IDs existentes. Para sustituir todos los proyectos se requiere confirmación explícita.</p><div class="cs-project-grid">'+(visible.length?visible.map(p=>'<button type="button" class="cs-project-card '+(p.id===state.selected?"selected":"")+'" data-project="'+esc(p.id)+'"><strong>'+esc(p.name)+'</strong><small>'+esc(p.description||"Sin descripción")+'</small><span>'+p.calculations.length+' cálculos · '+esc(pretty(p.updatedAt))+'</span></button>').join(""):'<div class="empty">No hay proyectos con ese criterio.</div>')+'</div></section>'+
  (project?'<section class="panel"><div class="section-head"><h2>03 · '+esc(project.name)+'</h2><small>PROYECTO SELECCIONADO</small></div><p class="hint">'+esc(project.description||"Sin descripción.")+'</p><div class="cs-project-actions"><button type="button" class="subtle-btn" id="csRenameProject">EDITAR NOMBRE / DESCRIPCIÓN</button><button type="button" class="subtle-btn" id="csDuplicateProject">DUPLICAR PROYECTO</button><button type="button" class="subtle-btn" id="csDeleteProject">ELIMINAR PROYECTO</button></div><div class="section-head"><h2>Cálculos guardados</h2><small>'+project.calculations.length+' REGISTROS</small></div><div class="cs-records">'+(project.calculations.length?project.calculations.map(item=>'<article class="cs-record"><div><b>'+esc(item.title)+'</b><small>'+esc(moduleCategory(item.moduleId))+' · '+esc(item.mode)+' · '+esc(pretty(item.createdAt))+'</small><span>RECALCULAR AL ABRIR · Registro de entradas, no memoria certificada</span></div><div class="cs-record-buttons"><button type="button" class="subtle-btn" data-open-record="'+esc(item.id)+'">ABRIR CÁLCULO ↗</button><button type="button" class="subtle-btn" data-delete-record="'+esc(item.id)+'">ELIMINAR</button></div></article>').join(""):'<div class="empty">Todavía no guardas cálculos. Abre un módulo, selecciona este proyecto y pulsa Guardar cálculo.</div>')+'</div></section>':'<section class="panel"><div class="empty">Crea tu primer proyecto para empezar a guardar cálculos.</div></section>');
  const create=root.querySelector("#csCreateProject");
  create.addEventListener("submit",e=>{e.preventDefault();try{const p=newProject(makeId(),root.querySelector("#csProjectName").value,root.querySelector("#csProjectDescription").value);db.projects.unshift(p);commit(db);state.selected=p.id;setActive(p.id);notify("Proyecto creado y seleccionado.");refresh();}catch(err){safeErr(err,notify);}});
  root.querySelector("#csProjectSearch").addEventListener("input",e=>{state.search=e.target.value;const pos=e.target.selectionStart;refresh();const node=root.querySelector("#csProjectSearch");node.focus();node.setSelectionRange(pos,pos);});
  root.querySelectorAll("[data-project]").forEach(button=>button.addEventListener("click",()=>{state.selected=button.dataset.project;setActive(state.selected);refresh();}));
  root.querySelector("#csExportProjects").addEventListener("click",()=>{
   try{const blob=new Blob([exportProjects(getDb())],{type:"application/json;charset=utf-8"}),url=URL.createObjectURL(blob);
    const a=document.createElement("a");a.href=url;a.download="Calingsuite-proyectos-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    notify("Respaldo JSON generado. Consérvalo en una ubicación segura.");
   }catch(e){safeErr(e,notify);}
  });
  root.querySelector("#csImportProjects").addEventListener("change",async e=>{
   const file=e.target.files?.[0];if(!file)return;
   if(file.size>3_000_000){notify("El respaldo supera el límite de 3 MB.");return;}
   try{const incoming=JSON.parse(await file.text());const choice=confirm("Se agregarán proyectos que no existan en este navegador. ¿Importar sin sobrescribir los actuales?");if(!choice)return;
    const next=replaceProjects(getDb(),incoming,"merge");commit(next);notify("Respaldo importado sin sobrescribir proyectos existentes.");refresh();
   }catch(err){notify("Respaldo inválido: "+(err.message||"no se pudo leer."));}
  });
  if(project){
   root.querySelector("#csRenameProject").addEventListener("click",()=>{const name=prompt("Nombre del proyecto",project.name);if(name===null)return;const description=prompt("Descripción del proyecto",project.description);if(description===null)return;try{const next=getDb(),p=next.projects.find(p=>p.id===project.id);p.name=name.trim();p.description=description.trim();p.updatedAt=time();commit(next);refresh();}catch(err){safeErr(err,notify);}});
   root.querySelector("#csDuplicateProject").addEventListener("click",()=>{try{const next=getDb(),p=next.projects.find(p=>p.id===project.id);const newId=makeId(),stamp=time();const newP={...p,id:newId,name:p.name+" · copia",createdAt:stamp,updatedAt:stamp,calculations:p.calculations.map(item=>({...item,id:makeId(),createdAt:stamp,updatedAt:stamp}))};next.projects.unshift(newP);commit(next);state.selected=newId;setActive(newId);refresh();notify("Proyecto duplicado.");}catch(err){safeErr(err,notify);}});
   root.querySelector("#csDeleteProject").addEventListener("click",()=>{if(!confirm("¿Eliminar definitivamente este proyecto y todos sus registros locales? Exporta un respaldo antes de continuar."))return;try{const next=getDb();next.projects=next.projects.filter(p=>p.id!==project.id);commit(next);state.selected=next.projects[0]?.id||"";setActive(state.selected);refresh();notify("Proyecto eliminado.");}catch(err){safeErr(err,notify);}});
   root.querySelectorAll("[data-delete-record]").forEach(button=>button.addEventListener("click",()=>{if(!confirm("¿Eliminar este cálculo guardado?"))return;try{const next=getDb(),p=next.projects.find(p=>p.id===project.id);p.calculations=p.calculations.filter(x=>x.id!==button.dataset.deleteRecord);p.updatedAt=time();commit(next);refresh();}catch(err){safeErr(err,notify);}}));
   root.querySelectorAll("[data-open-record]").forEach(button=>button.addEventListener("click",()=>{
    const record=project.calculations.find(x=>x.id===button.dataset.openRecord);if(!record)return;
    queueProjectCalculation(record);openModule(record.moduleId);
   }));
  }
 };
 refresh();
}
