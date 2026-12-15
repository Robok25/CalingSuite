import test from "node:test";
import assert from "node:assert/strict";
import {STORAGE_KEY,FORMAT,VERSION,emptyDatabase,newProject,saveProjects,loadProjects,appendSnapshot,validateSnapshot,validateDatabase,replaceProjects,exportProjects} from "../assets/js/projects-store.mjs";
const store=()=>{let m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
const when="2026-12-15T12:00:00.000Z";
const project=newProject("project_001","Transportador CBM-001","Diseño preliminar",when);
const snap={id:"calc_001",moduleId:"control-sequence",title:"C01 · Secuencias",fields:{ct_cylinders:{kind:"input",value:"2"},ct_sequence:{kind:"input",value:"A+, B+, B-, A-"}},mode:"Guiado",createdAt:when,updatedAt:when,status:"Recalcular al abrir"};
test("Proyectos v1: guardar y recuperar localmente, sin perder caracteres especiales",()=>{
 const storage=store(),db=emptyDatabase();db.projects.push(project);
 saveProjects(storage,db);
 assert.ok(storage.getItem(STORAGE_KEY).includes("CBM-001"));
 const recovered=loadProjects(storage);
 assert.equal(recovered.projects[0].description,"Diseño preliminar");
 assert.notEqual(recovered.projects,db.projects);
});
test("Proyectos v1: añade cálculo y restaura entradas de revisión sin afirmar resultados",()=>{
 const db={format:FORMAT,version:VERSION,projects:[project]};
 const saved=appendSnapshot(db,"project_001",snap,when);
 assert.equal(saved.projects[0].calculations.length,1);
 assert.equal(saved.projects[0].calculations[0].fields.ct_sequence.value,"A+, B+, B-, A-");
 assert.equal(saved.projects[0].calculations[0].status,"Recalcular al abrir");
 assert.equal(db.projects[0].calculations.length,0);
 assert.throws(()=>appendSnapshot(saved,"project_001",snap,when),/existe/);
});
test("Proyectos v1: importación no sobrescribe registros con mismo id",()=>{
 const baseline={format:FORMAT,version:VERSION,projects:[project]};
 const colliding={...project,name:"Nombre exterior modificado"};
 const second=newProject("project_002","Otro equipo","",when);
 const merged=replaceProjects(baseline,{format:FORMAT,version:VERSION,projects:[colliding,second]});
 assert.equal(merged.projects.length,2);
 assert.equal(merged.projects[0].name,"Transportador CBM-001");
 assert.equal(merged.projects[1].id,"project_002");
 assert.equal(replaceProjects(baseline,{format:FORMAT,version:VERSION,projects:[colliding]},"replace").projects[0].name,"Nombre exterior modificado");
});
test("Proyectos v1: JSON de respaldo mantiene versión y reversibilidad",()=>{
 const original=appendSnapshot({format:FORMAT,version:VERSION,projects:[project]},"project_001",snap,when);
 assert.deepEqual(validateDatabase(JSON.parse(exportProjects(original))),validateDatabase(original));
});
test("Proyectos v1: rechaza formatos peligrosos, campos enormes, duplicados y JSON incompatible",()=>{
 for(const field of [
  {kind:"script",value:"alert(1)"},
  {kind:"input",value:"x".repeat(6001)},
  {kind:"input",value:1}
 ])assert.throws(()=>validateSnapshot({...snap,fields:{ct_sequence:field}}));
 assert.throws(()=>validateSnapshot({...snap,moduleId:"javascript:alert(1)"}));
 assert.throws(()=>validateDatabase({format:FORMAT,version:99,projects:[]}));
 assert.throws(()=>validateDatabase({format:FORMAT,version:VERSION,projects:[project,project]}));
 assert.throws(()=>validateDatabase({format:FORMAT,version:VERSION,projects:[{...project,calculations:[snap,snap]}]}));
});
