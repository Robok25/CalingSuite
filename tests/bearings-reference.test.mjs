import test from 'node:test';
import assert from 'node:assert/strict';

const close=(actual,expected,tolerance=1e-6)=>assert.ok(Math.abs(actual-expected)<=tolerance,actual+' != '+expected);

test('SKF 6205 radial reference case reproduces nominal life and static safety',()=>{
  const Fr=2500,Fa=0,n=1450,C=14800,C0=7800,p=3,s0Required=1.5;
  const X=1,Y=0;
  const P=X*Fr+Y*Fa;
  const P0=Math.max(Fr,0.6*Fr+0.5*Fa);
  const L10=(C/P)**p;
  const L10h=L10*1e6/(60*n);
  const Creq=P*(60*n*2000/1e6)**(1/p);
  const s0=C0/P0;
  close(P,2500);
  close(P0,2500);
  close(L10,207.474688,1e-9);
  close(L10h,2384.766528735632,1e-8);
  close(Creq,13956.925429146058,1e-7);
  close(s0,3.12);
  assert.ok(L10h>=2000);
  assert.ok(s0>=s0Required);
  assert.ok(n<=18000);
});
test('static equivalent load for a single deep-groove ball bearing cannot fall below Fr',()=>{
  const Fr=2500,Fa=1000;
  const P0=Math.max(Fr,0.6*Fr+0.5*Fa);
  assert.equal(P0,2500);
});
