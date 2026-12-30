// Exercise the actual vertex and UV buffers. A 65-bay wall used to
// produce a NaN column offset and larger walls exceeded the window map.
import assert from 'node:assert/strict';
import {civicGlass} from '../scripts/lib/civic-glass.mjs';
import {BUCKET} from '../scripts/lib/heritage-park-kit.mjs';
import {rect} from '../scripts/lib/modern-kit.mjs';

const {b,uv,wrap,glass,day,night,paint,setPixel}=civicGlass({seed:889568763});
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
// A painted panel uses the same four vertices, winding and sampler.
for(const [x,y] of [[512,32],[1,31],[-1,60],[.7,50],[0,512],[1,NaN]])
  assert.throws(()=>setPixel(x,y,[1,2,3],[4,5,6]),/outside atlas/);
for(const [x,y] of [[0,32],[511,511]]){
  const at=4*(y*512+x);
  setPixel(x,y,[11,59.9,111],[77,311,-1]);
  assert.deepEqual([...day.data.slice(at,at+4)],[11,60,111,255]);
  assert.deepEqual([...night.data.slice(at,at+4)],[77,255,0,255]);
}
for(const bounds of [[-1,5,32,50],[4,4,50,60],[2,40,31,55],[0,512,32,54],
  [81,95,80,78],[0,7,450,512],[0,1,NaN,51],['3',7,35,49]])
  assert.throws(()=>paint(Q,...bounds),/outside atlas/);
assert.equal(uv.length,before);
paint(Q,0,511,32,511);
assert.deepEqual(uv.slice(before).map(t=>t*512),[.5,511.5,511.5,511.5,511.5,32.5,.5,32.5]);
assert.equal(pos.length/3,uv.length/2);

// The front of a raised name lights up. The sides remain matte even
// when the wall is oblique or faces west.
for(const dir of [[1,0],[0,1],[.6,.8],[-.8,.6]]){
  const facade=civicGlass({seed:445887140});
  const {b,uv}=facade;
  const x=-32.4,z=17.1,depth=.067;
  facade.channelLetters('강',{x,y:4,z,h:.62,depth,dir},'warm');
  const [dx,dz]=dir;
  for(const bucket of [BUCKET.MATTE,BUCKET.WATER]){
    const {pos}=b.buckets[bucket];
    assert.ok(pos.length>0);
    for(let i=0;i<pos.length;i+=12){
      const offsets=[0,3,6,9].map(j=>dx*(pos[i+j+2]-z)-dz*(pos[i+j]-x));
      close(Math.max(...offsets),depth);
      close(Math.min(...offsets),bucket===BUCKET.WATER?depth:0);
    }
  }
  assert.equal(uv.length/2,b.buckets[BUCKET.WATER].pos.length/3);
  assert.ok(uv.every((v,i)=>v===uv[i%2]));
  const {data,width,height}=facade.night;
  const lamp=4*(Math.floor(uv[0]*width)+Math.floor(uv[1]*height)*width);
  assert.deepEqual([...data.subarray(lamp,lamp+3)],[255,212,134]);
}
console.log('[PASS] One, two and three glazing spans, painted panels, channel letters and atlas bounds');
