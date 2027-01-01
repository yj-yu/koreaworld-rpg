// Illustrative Seoul exercise rooms stay distinct, walkable and within the indoor budget.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { shopEntry } from '../public/interact/city-interact.js';

const ctx = new Proxy({ measureText: () => ({ width: 100 }), createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (o,k) => o[k] ?? (() => {}) });
globalThis.document = { createElement: () => ({ width: 256, height: 256, getContext: () => ctx }) };

function verify(name,x,low) {
  const room = buildInterior(THREE,'gym',name,[],'gym',{ real:true,low,shop:{ x,z:-300 } });
  const [sx,sz] = shopEntry(room);
  const clear = (a,b) => Math.abs(a)<=room.W/2-.34 && Math.abs(b)<=room.D/2-.34 &&
    room.solid.every(([l,f,r,t]) => a<=l-.3 || a>=r+.3 || b<=f-.3 || b>=t+.3);
  for (let i=0;i<=9;i++) assert.ok(clear(sx,sz-i/10),name+' blocked entry');

  const queue=[[Math.round(sx*10),Math.round(sz*10)]],seen=new Set();
  for (const [a,b] of queue) {
    const key=a*300+b;
    if (seen.has(key) || !clear(a/10,b/10)) continue;
    seen.add(key);
    queue.push([a+1,b],[a-1,b],[a,b+1],[a,b-1]);
  }
  const reachable=([a,b]) => assert.ok(clear(a,b) && seen.has(Math.round(a*10)*300+Math.round(b*10)),name+' unreachable '+[a,b]);
  reachable(room.door); reachable(room.counter);
  assert.ok(room.spots.length>=3,name+' needs several usable stations');
  for (const [a,b] of room.spots) reachable([a,b]);

  let calls=0,triangles=0;
  room.group.traverse(o=>{
    if (!o.isMesh) return;
    assert.ok(o.layers.isEnabled(LAYER)); calls++;
    triangles+=(o.geometry.index?.count ?? o.geometry.attributes.position.count)/3*(o.count ?? 1);
  });
  assert.ok(calls<=12 && triangles<(low?100000:150000),name+' geometry budget '+[calls,triangles]);
  const plan=JSON.stringify([room.solid,room.counter,room.spots]);
  room.dispose();
  return { plan,triangles,calls };
}

const rooms = [
  ['서울생활체육관',0],
  ['서울필라테스',400],
  ['서울파워웨이트',400],
];
const plans=new Set();
for (const [name,x] of rooms) {
  const high=verify(name,x,false),low=verify(name,x,true);
  assert.equal(low.plan,high.plan);
  assert.ok(low.triangles<=high.triangles);
  plans.add(high.plan);
  console.log(name,high.triangles,high.calls);
}
assert.equal(plans.size,3,'all exercise room plans are represented');
console.log('[PASS] three walkable illustrative Seoul exercise room layouts');
