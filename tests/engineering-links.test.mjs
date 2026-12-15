import test from "node:test";
import assert from "node:assert/strict";
import {publishEngineeringLink,getEngineeringLink,invalidateEngineeringLink,prepareBearingFromShaft,prepareShaftFromTransmission} from "../assets/js/engineering-links.mjs";
test("shaft to bearing uses vector magnitude of signed plane reactions, never negative radial load",()=>{
 const out=publishEngineeringLink({kind:"shaft-reactions",reactions:[{xMm:0,fyN:-300,fzN:400,type:"simple"},{xMm:1000,fyN:300,fzN:-400,type:"simple"}]});
 assert.equal(out.kind,"shaft-reactions");assert.equal(out.reactions[0].frN,500);assert.equal(prepareBearingFromShaft(out,0).frN,500);
 assert.equal(prepareBearingFromShaft(out,1).frN,500);assert.equal(prepareBearingFromShaft(out,0).faN,0);
 assert.equal(prepareBearingFromShaft(out,0).rpm,null);
 assert.match(prepareBearingFromShaft(out,0).scope,/provisional/);
 out.reactions[0].frN=999;assert.equal(getEngineeringLink().reactions[0].frN,500);
 assert.throws(()=>prepareBearingFromShaft(out,5),/no existe/);
});
test("drive to shaft uses SI input and requires explicit force direction and position",()=>{
 const r=publishEngineeringLink({kind:"chain-load",forceN:377.4,torqueNm:14.5,rpm:1450,diameterMm:77.16});
 assert.deepEqual(prepareShaftFromTransmission(r,{xMm:500,axis:"y"}),{xMm:500,fyN:-377.4,fzN:0,torqueNm:14.5,axialN:0,scope:r.note+" Requiere verificación de sentido, plano y otros torques externos; el par no representa automáticamente un diagrama torsional completo."});
 const transverse=prepareShaftFromTransmission(r,{xMm:200,axis:"z"});
 assert.equal(transverse.fyN,0);assert.equal(transverse.fzN,-377.4);
 assert.throws(()=>prepareShaftFromTransmission(r,{axis:"x"}),/Dirección/);
 assert.throws(()=>prepareShaftFromTransmission(r,{xMm:-3}),/no puede ser negativo/);
});
test("belt tangential load is never misrepresented as whole shaft bearing load",()=>{
 const r=publishEngineeringLink({kind:"belt-load",forceN:289.8,torqueNm:14.49,rpm:1450,diameterMm:100});
 assert.match(r.note,/NO equivale a carga radial total/);
 assert.equal(prepareShaftFromTransmission(r).fyN,-289.8);
 assert.throws(()=>prepareBearingFromShaft(r),/No existe/);
 assert.throws(()=>publishEngineeringLink({...r,forceN:0}),/mayor que cero/);
 assert.throws(()=>publishEngineeringLink({...r,rpm:""}),/número finito/);
 assert.throws(()=>publishEngineeringLink({kind:"unknown"}),/incompatible/);
});

test("shaft bearing transfer preserves bore dimension and refuses ideal fixed supports",()=>{
 const r=publishEngineeringLink({kind:"shaft-reactions",diameterMm:30,reactions:[{xMm:0,fyN:250,fzN:0,type:"simple"},{xMm:1000,fyN:0,fzN:250,type:"fixed"}]});
 assert.equal(prepareBearingFromShaft(r,0).diameterMm,30);
 assert.throws(()=>prepareBearingFromShaft(r,1),/empotramiento/);
 assert.equal(invalidateEngineeringLink("belt-load"),false);
 assert.ok(getEngineeringLink());
 assert.equal(invalidateEngineeringLink("shaft-reactions"),true);
 assert.equal(getEngineeringLink(),null);
 assert.throws(()=>publishEngineeringLink({kind:"shaft-reactions",diameterMm:-1,reactions:[{xMm:0,fyN:250,fzN:0}]}),/mayor que cero/);
});
