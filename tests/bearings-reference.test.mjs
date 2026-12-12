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


const skfCN=[[0.172,0.19,0.56,2.30],[0.345,0.22,0.56,1.99],[0.689,0.26,0.56,1.71],[1.03,0.28,0.56,1.55],[1.38,0.30,0.56,1.45],[2.07,0.34,0.56,1.31],[3.45,0.38,0.56,1.15],[5.17,0.42,0.56,1.04],[6.89,0.44,0.56,1.00]];
function skfCNFactors(ratio){
  if(ratio<=skfCN[0][0]) return skfCN[0].slice(1);
  for(let i=1;i<skfCN.length;i++) if(ratio<=skfCN[i][0]){
    const a=skfCN[i-1],b=skfCN[i],t=(ratio-a[0])/(b[0]-a[0]);
    return [1,2,3].map(k=>a[k]+(b[k]-a[k])*t);
  }
  return skfCN.at(-1).slice(1);
}
test('SKF 6205: f0Fa/C0 conserva unidades coherentes y calcula P con Fa=3000 N',()=>{
  const Fr=2500,Fa=3000,C0=7800,f0=14;
  const ratio=f0*Fa/C0;
  const [e,X,Y]=skfCNFactors(ratio);
  const P=Fa/Fr<=e?Fr:X*Fr+Y*Fa;
  close(ratio,5.384615384615385,1e-12);
  close(e,0.42249552772808585,1e-12);
  close(X,0.56,1e-12);
  close(Y,1.0350089445438282,1e-12);
  close(P,4505.026833631485,1e-9);
});
test('SKF 6205: con Fa=500 N la región Fa/Fr<=e mantiene P=Fr',()=>{
  const Fr=2500,Fa=500,C0=7800,f0=14;
  const ratio=f0*Fa/C0;
  const [e]=skfCNFactors(ratio);
  const P=Fa/Fr<=e?Fr:0.56*Fr+1.62*Fa;
  close(ratio,0.8974358974358975,1e-12);
  assert.ok(Fa/Fr<=e);
  close(P,2500);
});
