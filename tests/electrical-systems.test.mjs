import test from "node:test";
import assert from "node:assert/strict";
import {calculateElectricalCable as cable,calculateElectricalProtection as protect,calculateMotorStarting as start,calculateTransformer as trans,calculateElectricalLoads as loads,publishElectrical,importedElectrical} from "../assets/js/electrical-systems.mjs";
const close=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
const c={phase:"three",material:"Cu",loadA:20,voltageV:230,lengthM:30,areaMm2:4,conductorTempC:70,powerFactor:.85,reactanceOhmKm:.08,maxDropPct:3,tableAmpacityA:28,tempCorrection:1,groupingCorrection:1,terminalLimitA:25};
test("E02: Cu cable R, reactance, voltage drop, ampacity and corrections independent",()=>{
 const r=cable(c);
 const rho=.017241*(1+.00393*50);
 const rr=rho/4;
 const resistanceV=Math.sqrt(3)*20*30*rr*.85;
 const reactanceV=Math.sqrt(3)*20*30*.08/1000*Math.sqrt(1-.85*.85);
 close(r.metrics.resistanceOhmPerM,rr);
 close(r.metrics.voltageDropV,resistanceV+reactanceV);
 close(r.metrics.voltageDropPct,100*(resistanceV+reactanceV)/230);
 close(r.metrics.effectiveAmpacityA,25);
 assert.equal(r.checks.ampacityPass,true);
 assert.equal(r.checks.voltageDropPass,true);
 assert.equal(r.checks.installationVerified,null);
});
test("E02: warnings reflect actual available manufacturer/installation data",()=>{
 const complete=cable(c);
 const fullText=complete.notes.join(" ");
 assert.doesNotMatch(fullText,/Falta reactancia por km|Falta el límite térmico de terminal|Sin ampacidad tabulada aplicable/);
 assert.match(fullText,/La reactancia ingresada/);
 assert.match(fullText,/La ampacidad efectiva combina/);
 const missing=cable({...c,reactanceOhmKm:"",tableAmpacityA:"",terminalLimitA:""});
 const missingText=missing.notes.join(" ");
 assert.match(missingText,/Falta reactancia por km/);
 assert.match(missingText,/Sin ampacidad tabulada aplicable/);
 const terminal=cable({...c,terminalLimitA:""});
 assert.match(terminal.notes.join(" "),/Falta el límite térmico de terminal/);
});
test("E02: AC with no reactance does not approve full voltage drop; DC can evaluate",()=>{
 const a=cable({...c,reactanceOhmKm:""});
 assert.equal(a.checks.voltageDropPass,null);
 assert.equal(a.metrics.voltageDropV,null);
 assert.ok(a.metrics.resistiveDropV>0);
 const dc=cable({...c,phase:"dc",reactanceOhmKm:"",powerFactor:1});
 close(dc.metrics.voltageDropV,2*20*30*dc.metrics.resistanceOhmPerM);
});
test("E02→E03 cannot transfer unconfirmed terminal ampacity as verified",()=>{
 const r=cable({...c,terminalLimitA:""});
 assert.equal(r.checks.ampacityPass,null);
 assert.equal(r.handoff.correctedAmpacityA,null);
 const sent=publishElectrical("E02",r);
 assert.equal(sent.correctedAmpacityA,null);
});
test("E02: absent terminal rating cannot approve ampacity",()=>{
 const r=cable({...c,terminalLimitA:""});
 assert.equal(r.checks.ampacityPass,null);
 assert.equal(r.metrics.correctedAmpacityA,28);
 assert.equal(r.checks.installationVerified,null);
});
test("E02: long feeder and derating produce independently failing criteria",()=>{
 const r=cable({...c,lengthM:150,tempCorrection:.7,groupingCorrection:.7,tableAmpacityA:28});
 assert.equal(r.checks.voltageDropPass,false);
 assert.equal(r.checks.ampacityPass,false);
 assert.match(r.status,/NO CUMPLE/);
 const missing=cable({...c,tableAmpacityA:"",terminalLimitA:""});
 assert.equal(missing.checks.ampacityPass,null);
 assert.equal(missing.checks.installationVerified,null);
});
test("E02: invalid lengths, missing mandatory fields, correction and power factor rejected",()=>{
 for(const d of [{phase:"other"},{material:"Steel"},{loadA:0},{voltageV:0},{lengthM:-1},{areaMm2:0},{powerFactor:1.3},{conductorTempC:200},{tempCorrection:1.6},{groupingCorrection:0}])
  assert.throws(()=>cable({...c,...d}),JSON.stringify(d));
});
const p={loadA:18,deviceNominalA:20,cableAmpacityA:25,voltageV:230,deviceRatedVoltageV:400,prospectiveFaultKa:6,breakingCapacityKa:10};
test("E03: Ib <= In <= Iz, voltage and short-circuit capacity independently pass",()=>{
 const r=protect(p);
 assert.equal(r.checks.ibIn,true);assert.equal(r.checks.inIz,true);
 assert.equal(r.checks.breaking,true);assert.equal(r.checks.voltage,true);
 assert.equal(r.checks.protectionVerified,null);
 close(r.metrics.faultBreakingMarginKa,4);
 assert.match(r.status,/VERIFICACIÓN PARCIAL/);
});
test("E03: cannot approve insufficient breaking capacity or missing prospective fault",()=>{
 const under=protect({...p,breakingCapacityKa:4});
 assert.equal(under.checks.breaking,false);assert.match(under.status,/NO CUMPLE/);
 const unknown=protect({...p,prospectiveFaultKa:""});
 assert.equal(unknown.checks.breaking,null);
 const overload=protect({...p,loadA:24,cableAmpacityA:19});
 assert.equal(overload.checks.ibIn,false);assert.equal(overload.checks.inIz,false);
});
test("E03: input validation rejects impossible device ratings",()=>{
 for(const d of [{loadA:-1},{deviceNominalA:0},{cableAmpacityA:-3},{voltageV:0},{breakingCapacityKa:-2}])
 assert.throws(()=>protect({...p,...d}),JSON.stringify(d));
});
const m={starter:"direct",ratedCurrentA:18,ratedTorqueNm:30,startCurrentMultiplier:6,startTorqueFactor:1.8,loadStartingTorqueNm:20,voltageV:230,voltageDipPct:"",allowedDipPct:10,loadInertiaKgM2:""};
test("E04: direct start computes declared current and static breakaway torque without acceleration claim",()=>{
 const r=start(m);close(r.metrics.estimatedLineStartA,108);close(r.metrics.estimatedStartTorqueNm,54);
 assert.equal(r.checks.loadTorquePass,true);assert.equal(r.checks.accelerationVerified,null);
 assert.equal(r.checks.voltageDropPass,null);
});
test("E04: star-delta divides ideal starting line current and torque by three",()=>{
 const a=start(m),b=start({...m,starter:"star-delta"});
 close(b.metrics.estimatedLineStartA,a.metrics.estimatedLineStartA/3);
 close(b.metrics.estimatedStartTorqueNm,a.metrics.estimatedStartTorqueNm/3);
 assert.equal(b.checks.loadTorquePass,false);
 assert.match(b.status,/NO CUMPLE/);
});
test("E04: VFD and soft-start are not guessed or approved",()=>{
 for(const starter of ["vfd","soft"]){const r=start({...m,starter});
 assert.equal(r.metrics.estimatedLineStartA,null);
 assert.equal(r.metrics.estimatedStartTorqueNm,null);
 assert.equal(r.checks.loadTorquePass,null);
 assert.equal(r.checks.accelerationVerified,null);}
});
test("E04: invalid parameter and impossible voltage dip rejected",()=>{
 for(const d of [{ratedCurrentA:0},{startCurrentMultiplier:.3},{starter:"invalid"},{startTorqueFactor:0},{voltageDipPct:100},{loadStartingTorqueNm:-1}])
 assert.throws(()=>start({...m,...d}),JSON.stringify(d));
});
const t={phase:"three",ratedKva:75,primaryV:13200,secondaryV:220,loadKva:50,efficiencyPct:97,powerFactor:.9,impedancePct:5};
test("E05: transformer phase factor, currents, impedance and load status",()=>{
 const r=trans(t);
 close(r.metrics.ratedPrimaryA,75000/(Math.sqrt(3)*13200));
 close(r.metrics.ratedSecondaryA,75000/(Math.sqrt(3)*220));
 close(r.metrics.loadPct,100*50/75);
 close(r.metrics.idealSecondaryFaultKa,r.metrics.ratedSecondaryA/.05/1000);
 assert.equal(r.checks.loadPass,true);assert.equal(r.checks.protectionVerified,null);
});
test("E05: overloaded transformer fails; no percent impedance means short-circuit NO EVALUABLE",()=>{
 const r=trans({...t,loadKva:80,impedancePct:""});
 assert.equal(r.checks.loadPass,false);
 assert.equal(r.metrics.idealSecondaryFaultKa,null);
 assert.match(r.status,/NO CUMPLE/);
 const single=trans({...t,phase:"single"});
 close(single.metrics.ratedSecondaryA,75000/220);
});
test("E05: reject inconsistent physical inputs",()=>{
 for(const d of [{phase:"dc"},{ratedKva:0},{primaryV:0},{secondaryV:0},{loadKva:-4},{efficiencyPct:101},{powerFactor:1.3},{impedancePct:-3}])
 assert.throws(()=>trans({...t,...d}),JSON.stringify(d));
});
const l={phase:"three",voltageV:230,powerFactor:.9,motorKw:15,motorFactor:.8,otherKw:8,otherFactor:.75,sourceKva:30};
test("E06: load aggregation, simultaneity and source capacity",()=>{
 const r=loads(l);
 close(r.metrics.totalActiveKw,18);
 close(r.metrics.totalKva,20);
 close(r.metrics.designCurrentA,20000/(Math.sqrt(3)*230));
 assert.equal(r.checks.sourcePass,true);assert.equal(r.checks.balanceVerified,null);
});
test("E06: overload or unknown source remain distinct",()=>{
 assert.equal(loads({...l,sourceKva:15}).checks.sourcePass,false);
 assert.match(loads({...l,sourceKva:15}).status,/NO CUMPLE/);
 assert.equal(loads({...l,sourceKva:""}).checks.sourcePass,null);
});
test("E06: cannot accept negative loads, wrong phases or factors above 1",()=>{
 for(const d of [{phase:"dc"},{voltageV:0},{powerFactor:0},{powerFactor:1.2},{motorKw:-1},{otherFactor:1.1},{sourceKva:-3}])
 assert.throws(()=>loads({...l,...d}),JSON.stringify(d));
});
test("E02-E06: explicit transfer is deep-cloned and preserves source IDs",()=>{
 const r=cable(c),a=publishElectrical("E02",r);
 assert.equal(a.source,"E02");assert.equal(a.loadA,20);
 a.loadA=800;assert.equal(importedElectrical("E02").loadA,20);
 assert.equal(importedElectrical("E99"),null);
 assert.throws(()=>publishElectrical("E02",{}),/Calcula/);
 const e05=publishElectrical("E05",trans(t));
 assert.equal(e05.ratedKva,75);
 assert.equal(e05.powerFactor,.9);
 const e06=publishElectrical("E06",loads(l));
 assert.equal(e06.powerFactor,.9);
 assert.equal(e06.loadA,loads(l).metrics.designCurrentA);
});
