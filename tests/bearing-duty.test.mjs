import test from "node:test";
import assert from "node:assert/strict";
import {calculateBearingDutyCycle} from "../assets/js/bearing-duty.mjs";
const near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} ≠ ${b}`);
test("constant equivalent load over multiple duty segments reproduces rated ISO 281 life",()=>{
 const a=calculateBearingDutyCycle({segments:[{dynamicEquivalentLoadN:2500,rpm:1450,timeFraction:60},{dynamicEquivalentLoadN:2500,rpm:1450,timeFraction:40}],capacityN:14000,exponent:3});
 near(a.equivalentLoadN,2500);near(a.meanRPM,1450);
 near(a.lifeMillionRevs,(14000/2500)**3);near(a.lifeHours,(14000/2500)**3*1e6/(60*1450));
});
test("variable loads at constant RPM are weighted by cycle duration in power p",()=>{
 const a=calculateBearingDutyCycle({segments:[{dynamicEquivalentLoadN:2000,rpm:1000,timeFraction:50},{dynamicEquivalentLoadN:4000,rpm:1000,timeFraction:50}],exponent:3});
 near(a.equivalentLoadN,Math.cbrt((2000**3+4000**3)/2));
 near(a.meanRPM,1000);
});
test("different RPM intervals are weighted by revolutions, not merely hours",()=>{
 const a=calculateBearingDutyCycle({segments:[{dynamicEquivalentLoadN:2000,rpm:1000,timeFraction:50},{dynamicEquivalentLoadN:4000,rpm:2000,timeFraction:50}],exponent:3});
 near(a.meanRPM,1500);
 near(a.equivalentLoadN,Math.cbrt((2000**3*1000+4000**3*2000)/3000));
 near(a.maxRPM,2000);
});
test("stopped interval contributes time but no fatigue revolutions",()=>{
 const a=calculateBearingDutyCycle({segments:[{dynamicEquivalentLoadN:10000,rpm:0,timeFraction:50},{dynamicEquivalentLoadN:2000,rpm:1000,timeFraction:50}],exponent:3});
 near(a.meanRPM,500);near(a.equivalentLoadN,2000);
 near(a.maxEquivalentLoadN,10000);
});
test("roller exponent 10/3 remains valid for a variable spectrum",()=>{
 const a=calculateBearingDutyCycle({segments:[{dynamicEquivalentLoadN:2000,rpm:1000,timeFraction:1},{dynamicEquivalentLoadN:4000,rpm:1000,timeFraction:3}],exponent:10/3});
 near(a.equivalentLoadN,((2000**(10/3)+3*4000**(10/3))/4)**(3/10));
});
test("invalid spectrum and missing data must not silently result in CUMPLE",()=>{
 assert.throws(()=>calculateBearingDutyCycle({segments:[]}),/1 y 30/);
 assert.throws(()=>calculateBearingDutyCycle({segments:[{dynamicEquivalentLoadN:1500,rpm:0,timeFraction:1}]}),/rotación positiva/);
 assert.throws(()=>calculateBearingDutyCycle({segments:[{dynamicEquivalentLoadN:1500,rpm:-20,timeFraction:1}]}),/rpm ≥ 0/);
 assert.throws(()=>calculateBearingDutyCycle({segments:[{dynamicEquivalentLoadN:"",rpm:1000,timeFraction:1}]}),/valor válido/);
 assert.throws(()=>calculateBearingDutyCycle({segments:[{dynamicEquivalentLoadN:1500,rpm:1000,timeFraction:0}]}),/duración positiva/);
 assert.throws(()=>calculateBearingDutyCycle({segments:[{dynamicEquivalentLoadN:1500,rpm:1000,timeFraction:1}],exponent:4}),/exponente/);
});
