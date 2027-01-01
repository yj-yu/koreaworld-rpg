// Luminaires are on the pole arm, except for a shared pool between paired
// arms. Exercise lane position, night transitions and deck separation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BufferGeometry, InstancedMesh, InstancedBufferAttribute, Matrix4 } from 'three';
import { paintLight } from '../public/traffic-ext/headlamps.js';
import { applyPaintLight, paintChunks } from '../scripts/patches/car-paint-light.mjs';
import { updateRoadLenses } from '../scripts/patches/road-lenses.mjs';

const raw = readFileSync(new URL('../public/data/traffic-meta.json', import.meta.url),'utf8');
const data = JSON.parse(raw);
assert.equal(JSON.stringify(applyPaintLight(updateRoadLenses(data))),raw);
for (const s of paintChunks) assert.doesNotMatch(s, /\b(texture\w*|sampler\w*|discard|uniform|for)\b/);
assert.match(paintChunks[3],/k<\.5\|\|abs\(k-6\.\)</, 'preserve signal bulbs and bus route pixels');
assert.match(paintChunks[1], /mat3\(viewMatrix\).*mat3\(instanceMatrix\)/);

const night = {value:1}, paint=paintLight(night);
const geometry=new BufferGeometry(), m=new InstancedMesh(geometry,undefined,4);
const attr = new InstancedBufferAttribute(new Int16Array(m.count*4),4);
geometry.setAttribute('aPool',attr);
const x=-2213,z=9467, lamp={x:x+4,y:10,z,hx:x,hz:z};
const street={glow:1,lamps:[lamp],version:0};
const row = i=>Array.from(attr.array.subarray(i*4,(i+1)*4));
const uploads=[];
const update=(n=4,s=street)=>paint(m,n,(a,count)=>{
  assert.equal(a,attr);
  uploads.push(count);
},s);
const set=(i,dx=0,dy=0,dz=0)=>m.setMatrixAt(i,new Matrix4().makeTranslation(x+dx,10+dy,z+dz));
set(0); set(1,0,-4.5); set(2,0,4.5); set(3,0,0,36);
const off=[0,0,0,0], under=[0,Math.round(9.91*512),0,512];
update();
assert.deepEqual(row(0),under);
for (const i of [1,2,3]) assert.deepEqual(row(i),off);
update(); assert.deepEqual(uploads,[4],'no repeat upload on a stopped car');
set(1,9); update(2);
assert.deepEqual(uploads,[4,2]);
assert.equal(row(1)[0],-9*512);
assert.ok(row(1)[3]>0 && row(1)[3]<512);
lamp.tee=true; street.version++;
update(1); assert.equal(row(0)[0],4*512);
street.glow=.5; update(1);
const half=row(0)[3]; street.glow=1; update(1);
assert.ok(Math.abs(half*2-row(0)[3])<=1,'follow the gradual turn-on of the pole');
night.value=.3; street.glow=0;
update(1); assert.equal(uploads.at(-1),4);
for (let i=0;i<4;i++) assert.deepEqual(row(i),off,'no stale light when the batch grows in daytime rain');
const total=uploads.length;
update(); assert.equal(uploads.length,total);
night.value=1; street.glow=1;
const pair = {glow:1,version:1,lamps:[-13,13].map(d=>({hx:x+d,hz:z,y:10}))};
let prev;
for (let k=-60;k<=60;k++) {
  set(0,k/10); update(1,pair);
  const a=row(0);
  if(prev){
    assert.ok(Math.abs(prev[0]-a[0])<.4*512,'direction jumped at pole boundary');
    assert.ok(Math.abs(prev[3]-a[3])<10,'intensity stepped between lights');
  }
  if(!k) assert.equal(a[0],0,'symmetric pool has no lateral bias');
  prev=a;
}
update(1,{glow:1,version:1,lamps:[]});
assert.deepEqual(row(0),off);
night.value=0;update();assert.deepEqual(row(0),off);
console.log('[PASS] Shared streetlights follow the car across pole, deck, rain and visibility changes');
