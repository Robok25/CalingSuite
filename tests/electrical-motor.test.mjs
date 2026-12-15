import test from "node:test";
import assert from "node:assert/strict";
import {calculateThreePhaseMotor} from "../assets/js/electrical-motor.mjs";
const data={ratedOutputKw:5.5,lineVoltageV:230,frequencyHz:60,poles:4,ratedSpeedRpm:1750,efficiencyPct:90,powerFactor:.85,requiredLoadKw:4,designFactor:1.15,ratedPlateCurrentA:"",availableRunningCurrentA:"",startMultiplier:""};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test("E01 motor 5.5kW 230V 60Hz 4 poles: nominal current, input, torque and slip",()=>{
 const r=calculateThreePhaseMotor(data);
 close(r.electrical.inputKw,5.5/.9);
 close(r.electrical.lineCurrentA,18.04732299257142);
 close(r.electrical.apparentKva,7.18954248366013);
 close(r.mechanical.ratedTorqueNm,30.014285714285716);
 close(r.mechanical.synchronousSpeedRpm,1800);
 close(r.mechanical.slipPct,100*50/1800);
 close(r.mechanical.loadDesignKw,4.6);
 close(r.mechanical.powerMarginKw,.9);
 assert.equal(r.checks.mechanicalPass,true);
 assert.equal(r.checks.currentAvailabilityPass,null);
 assert.equal(r.checks.protectionVerified,false);
 assert.match(r.status,/VERIFICACIÓN PARCIAL/);
});
test("E01 must not approve a motor with insufficient shaft power",()=>{
 const r=calculateThreePhaseMotor({...data,requiredLoadKw:5.2});
 assert.equal(r.checks.mechanicalPass,false);
 assert.match(r.status,/NO CUMPLE/);
 close(r.electrical.lineCurrentA,18.04732299257142);
});
test("E01 optional documented feeder capacity can be checked but never means protection approved",()=>{
 const low=calculateThreePhaseMotor({...data,availableRunningCurrentA:17});
 const high=calculateThreePhaseMotor({...data,availableRunningCurrentA:20});
 assert.equal(low.checks.currentAvailabilityPass,false);
 assert.equal(high.checks.currentAvailabilityPass,true);
 assert.equal(high.checks.protectionVerified,false);
});
test("E01 optional plate data and starting factor remain diagnostic",()=>{
 const r=calculateThreePhaseMotor({...data,ratedPlateCurrentA:18,startMultiplier:6});
 close(r.electrical.estimatedStartCurrentA,6*r.electrical.lineCurrentA);
 close(r.electrical.plateCurrentDifferencePct,100*(r.electrical.lineCurrentA-18)/18);
 assert.equal(r.checks.startingVerified,false);
 assert.equal(r.checks.plateCurrentAgreementVerified,false);
 assert.match(r.warnings.join(" "),/NO permite seleccionar protecciones/);
});
test("E01 undefined load and available current are NO EVALUABLE",()=>{
 const r=calculateThreePhaseMotor({...data,requiredLoadKw:"",availableRunningCurrentA:""});
 assert.equal(r.checks.mechanicalPass,null);
 assert.equal(r.checks.currentAvailabilityPass,null);
 assert.match(r.status,/VERIFICACIÓN PARCIAL/);
});
test("E01 rejects impossible and contradictory motor nameplate data",()=>{
 for(const change of [
  {ratedOutputKw:0},{lineVoltageV:""},{frequencyHz:-60},{poles:3},{poles:26},
  {ratedSpeedRpm:1800},{ratedSpeedRpm:1900},{efficiencyPct:101},{efficiencyPct:0},
  {powerFactor:1.01},{powerFactor:0},{designFactor:.99},{requiredLoadKw:-1},
  {startMultiplier:.8},{availableRunningCurrentA:-4}
 ])assert.throws(()=>calculateThreePhaseMotor({...data,...change}),JSON.stringify(change));
});
test("E01 scales current with voltage and losses with efficiency",()=>{
 const a=calculateThreePhaseMotor(data);
 const b=calculateThreePhaseMotor({...data,lineVoltageV:460});
 close(a.electrical.lineCurrentA,2*b.electrical.lineCurrentA);
 const efficient=calculateThreePhaseMotor({...data,efficiencyPct:95});
 assert.ok(efficient.electrical.lossesKw<a.electrical.lossesKw);
});
