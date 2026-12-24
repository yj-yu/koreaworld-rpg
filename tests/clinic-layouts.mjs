// Illustrative Seoul outpatient rooms remain distinct, walkable and within the indoor budget.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { shopEntry } from '../public/interact/city-interact.js';

const ctx = new Proxy({ measureText: () => ({ width: 100 }), createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (o,k) => o[k] ?? (() => {}) });
globalThis.document = { createElement: () => ({ width: 256, height: 256, getContext: () => ctx }) };

function verify(name,x,low) {
  const room = buildInterior(THREE,'hosp',name,[],'hosp',{ real:true,low,shop:{ x,z:-300 } });
  const [sx,sz] = shopEntry(room);
  const clear = (a,b) => Math.abs(a)<=room.W/2-.34 && Math.abs(b)<=room.D/2-.34 &&
    room.solid.every(([l,f,r,t]) => a<=l-.3 || a>=r+.3 || b<=f-.3 || b>=t+.3);
  for (let i=0;i<=12;i++) assert.ok(clear(sx,sz-i/10),name+' blocked entrance route');

  const queue=[[Math.round(sx*10),Math.round(sz*10)]],seen=new Set();
  for (const [a,b] of queue) {
    const key=a*300+b;
    if (seen.has(key) || !clear(a/10,b/10)) continue;
    seen.add(key);
    queue.push([a+1,b],[a-1,b],[a,b+1],[a,b-1]);
  }
  const reachable=([a,b]) => assert.ok(clear(a,b) && seen.has(Math.round(a*10)*300+Math.round(b*10)),name+' unreachable '+[a,b]);
  reachable(room.door); reachable(room.counter);
  assert.equal(room.spots.length,1,name+' has one ticket kiosk');
  for (const [a,b,k] of room.spots) { assert.equal(k,'ticket'); reachable([a,b]); }

  let calls=0,triangles=0;
  room.group.traverse(o=>{
    if (!o.isMesh) return;
    assert.ok(o.layers.isEnabled(LAYER)); calls++;
    triangles+=(o.geometry.index?.count ?? o.geometry.attributes.position.count)/3*(o.count ?? 1);
  });
  // Rooms of the kit: one draw per material, triangles far below the 150k a room may have.
  assert.ok(calls<=12 && triangles<(low?45000:60000),name+' geometry budget');
  for (const seat of room.seats) assert.ok([...seen].some(key=>{ const a=Math.round(key/300); return Math.hypot(a/10-seat[0],(key-a*300)/10-seat[1])<.75; }),name+' seat without floor in front '+seat);
  const plan=JSON.stringify([room.solid,room.counter,room.seats,room.spots]);
  room.dispose();
  return { plan,triangles,calls };
}

const rooms = [
  ['서울내과의원',0],
  ['서울치과',400],
  ['서울한의원',800],
  ['서울종합병원',1200],
];
const plans=new Set();
for (const [name,x] of rooms) {
  const high=verify(name,x,false),low=verify(name,x,true);
  assert.equal(low.plan,high.plan);
  assert.ok(low.triangles<=high.triangles);
  plans.add(high.plan);
  console.log(name,high.triangles,high.calls);
}
assert.equal(plans.size,4,'all four outpatient plans are represented');
console.log('[PASS] four walkable illustrative Seoul outpatient layouts');
