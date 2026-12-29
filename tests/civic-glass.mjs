// Exercise the actual vertex and UV buffers. A 65-bay wall used to
// produce a NaN column offset and larger walls exceeded the window map.
import assert from 'node:assert/strict';
import {civicGlass} from '../scripts/lib/civic-glass.mjs';
import {BUCKET} from '../scripts/lib/heritage-park-kit.mjs';
import {rect} from '../scripts/lib/modern-kit.mjs';

const {b,uv,wrap,glass}=civicGlass({seed:889568763});
const {pos}=b.buckets[BUCKET.WATER];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
const pitch=1.52;
for(const bays of [1,63,64,65,128,129]){
  const start=uv.length,end=pos.length,L=pitch*bays;
  wrap(rect(0,L,0,3*pitch),2,10,2,{pitch,floor:38});
  const n=Math.ceil(bays/64);
  assert.equal(uv.length-start,8*(n+1)*2);
  assert.equal(pos.length-end,12*(n+1)*2);
  for(let j=0;j<2;j++){
    // The opposite long side runs from right to left.
    let x=j?L:0;
    for(let k=0;k<n;k++){
      const span=k+j*(n+1),i=start+8*span,p=end+12*span;
      const width=((uv[i+2]-uv[i])*512+1)/8;
      assert.ok(width>=1&&width<=64);
      close(width,Math.round(width));
      close(pos[p+3],x);
      x+=(j?-1:1)*width*pitch;
      close(pos[p],x);
      close(uv[i+1],(512-38*12-.5)/512);
      close(uv[i+5],(512-40*12+.5)/512);
    }
    close(x,j?0:L);
  }
}
assert.ok(uv.every(n=>n>0&&n<1));
assert.ok(pos.every(Number.isFinite));
const before=uv.length,Q=rect(0,4,0,2).map(([x,y])=>[x,y,0]);
for(const pitch of [0,-1,NaN,Infinity,Number.MIN_VALUE])
  assert.throws(()=>wrap(rect(0,12,0,4),0,4,1,{pitch}),/Invalid window/);
for(const args of [[1,1,NaN],[0],[65],[2,1,63],[2,2,20,39],[1,0],[1,1,0,Infinity]])
  assert.throws(()=>glass(Q,...args),/outside atlas/);
assert.equal(uv.length,before);
assert.equal(pos.length/3,before/2);
console.log('[PASS] One, two and three glazing spans, both directions and atlas bounds');
