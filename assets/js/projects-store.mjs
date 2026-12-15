// CalingSuite · Proyecto local versionado. Nunca ejecuta código de archivos importados.
export const STORAGE_KEY="calingsuite.projects.v1";
export const FORMAT="calingsuite-projects";
export const VERSION=1;
const copy=x=>JSON.parse(JSON.stringify(x));
const string=(v,max=160)=>String(v??"").trim().slice(0,max);
const safeId=v=>typeof v==="string"&&/^[a-zA-Z0-9_-]{6,80}$/.test(v);
const iso=v=>typeof v==="string"&&!Number.isNaN(Date.parse(v));
const record=o=>o&&typeof o==="object"&&!Array.isArray(o);
const allowedTypes=new Set(["input","select","textarea"]);
export const moduleCategory=id=>id.startsWith("control-")?"Control":id.startsWith("electrical-")?"Eléctrica":id.startsWith("pneumatic-")?"Neumática":"Mecánica";
export function validateSnapshot(s){
 if(!record(s)||!safeId(s.id)||!(/^[a-z][a-z0-9-]{1,60}$/.test(s.moduleId))||!string(s.title,160)||!record(s.fields)||!iso(s.createdAt))throw Error("Cálculo guardado con formato inválido.");
 const entries=Object.entries(s.fields);if(entries.length>180)throw Error("El cálculo contiene demasiados campos.");
 for(const [id,field] of entries)if(!/^[a-zA-Z][\w:-]{0,100}$/.test(id)||!record(field)||!allowedTypes.has(field.kind)||typeof field.value!=="string"||field.value.length>6000)throw Error("Campo de cálculo inválido.");
 if(s.mode!=null&&!["Guiado","Avanzado"].includes(s.mode))throw Error("Modo de cálculo inválido.");
 return {id:s.id,moduleId:s.moduleId,title:string(s.title,160),fields:copy(s.fields),mode:s.mode||"Guiado",createdAt:s.createdAt,updatedAt:iso(s.updatedAt)?s.updatedAt:s.createdAt,notes:string(s.notes,2000),resultExcerpt:string(s.resultExcerpt,1500),status:"Recalcular al abrir"};
}
export function validateProject(p){
 if(!record(p)||!safeId(p.id)||!string(p.name,160)||!iso(p.createdAt))throw Error("Proyecto con formato inválido.");
 if(!Array.isArray(p.calculations)||p.calculations.length>250)throw Error("Cantidad de cálculos inválida.");
 const calculations=p.calculations.map(validateSnapshot);
 if(new Set(calculations.map(x=>x.id)).size!==calculations.length)throw Error("Identificadores de cálculo duplicados.");
 return {id:p.id,name:string(p.name,160),description:string(p.description,2000),createdAt:p.createdAt,updatedAt:iso(p.updatedAt)?p.updatedAt:p.createdAt,calculations};
}
export function validateDatabase(db){
 if(!record(db)||db.format!==FORMAT||db.version!==VERSION||!Array.isArray(db.projects)||db.projects.length>200)throw Error("Archivo incompatible con CalingSuite Proyectos v1.");
 const projects=db.projects.map(validateProject);
 if(new Set(projects.map(p=>p.id)).size!==projects.length)throw Error("Identificadores de proyecto duplicados.");
 return {format:FORMAT,version:VERSION,projects};
}
export const emptyDatabase=()=>({format:FORMAT,version:VERSION,projects:[]});
export function loadProjects(storage){
 const raw=storage.getItem(STORAGE_KEY);return raw?validateDatabase(JSON.parse(raw)):emptyDatabase();
}
export function saveProjects(storage,db){const value=validateDatabase(db);storage.setItem(STORAGE_KEY,JSON.stringify(value));return value;}
export function newProject(id,name,description="",time=new Date().toISOString()){
 return validateProject({id,name,description,createdAt:time,updatedAt:time,calculations:[]});
}
export function appendSnapshot(db,projectId,snapshot,time=new Date().toISOString()){
 const next=validateDatabase(db),project=next.projects.find(x=>x.id===projectId);
 if(!project)throw Error("Selecciona un proyecto existente.");
 const item=validateSnapshot(snapshot);if(project.calculations.some(x=>x.id===item.id))throw Error("Ya existe un cálculo con ese identificador.");
 project.calculations.push(item);project.updatedAt=time;return next;
}
export function replaceProjects(db,imported,mode="merge"){
 const base=validateDatabase(db),incoming=validateDatabase(imported);
 if(mode==="replace")return incoming;
 if(mode!=="merge")throw Error("Tipo de importación no admitido.");
 // No sobrescribir proyectos existentes ni sus cálculos; el usuario puede importar con sustitución explícita.
 const used=new Set(base.projects.map(x=>x.id));
 for(const p of incoming.projects)if(!used.has(p.id)){base.projects.push(p);used.add(p.id);}
 return base;
}
export const exportProjects=db=>JSON.stringify(validateDatabase(db),null,2);
