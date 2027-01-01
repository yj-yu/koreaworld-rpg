// Three illustrative PC bang plans must remain distinct, walkable and cheap to draw.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { shopEntry } from '../public/interact/city-interact.js';

const ctx = new Proxy({ measureText: () => ({ width: 100 }) }, { get: (o,k) => o[k] ?? (() => {}) });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };

function verify(name, x, low) {
  const room = buildInterior(THREE, 'pc', name, [], 'pc', { real: true, low, shop: { x, z: -300 } });
  const [sx,sz] = shopEntry(room);
  const clear = (a,b) => Math.abs(a) <= room.W / 2 - .34 && Math.abs(b) <= room.D / 2 - .34 &&
    room.solid.every(([l,f,r,t]) => a <= l - .3 || a >= r + .3 || b <= f - .3 || b >= t + .3);
  for (let i=0;i<=6;i++) assert.ok(clear(sx,sz-i/10), name + ' blocked entry');

  const queue = [[Math.round(sx*10),Math.round(sz*10)]], seen = new Set();
  for (const [a,b] of queue) {
    const key = a*200+b;
    if (seen.has(key) || !clear(a/10,b/10)) continue;
    seen.add(key);
    queue.push([a+1,b],[a-1,b],[a,b+1],[a,b-1]);
  }
  const reachable = ([a,b]) => assert.ok(clear(a,b) && seen.has(Math.round(a*10)*200+Math.round(b*10)), name + ' unreachable ' + [a,b]);
  reachable(room.door);
  reachable(room.counter);
  assert.ok(room.seats.length >= 12 && room.seats.length <= 20, name + ' seat count');
  for (const [a,b,yaw] of room.seats) {
    const sides = [0,Math.PI/2,Math.PI,Math.PI*1.5].map(turn => [a+Math.sin(yaw+turn)*.78,b+Math.cos(yaw+turn)*.78]);
    assert.ok(sides.some(([u,v]) => clear(u,v) && seen.has(Math.round(u*10)*200+Math.round(v*10))), name + ' unreachable seat ' + [a,b]);
  }

  let calls = 0, triangles = 0;
  room.group.traverse(o => {
    if (!o.isMesh) return;
    assert.ok(o.layers.isEnabled(LAYER));
    calls++;
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count)/3*(o.count ?? 1);
  });
  assert.ok(calls <= 12 && triangles < (low ? 100000 : 150000), name + ' geometry budget ' + [calls,triangles]);
  const plan = JSON.stringify([room.solid,room.counter,room.seats]);
  room.dispose();
  return { plan, triangles };
}

const plans = new Set();
for (let x=0;x<12;x++) plans.add(verify('서울PC방',x*100,true).plan);
plans.add(verify('서울e스포츠게임PC방',400,true).plan);
plans.add(verify('24시심야PC방',400,true).plan);
assert.equal(plans.size,3,'all PC bang plans are represented');

for (const [name,x] of [['서울PC방',0],['서울e스포츠게임PC방',400],['24시심야PC방',400]]) {
  const high = verify(name,x,false), low = verify(name,x,true);
  assert.equal(low.plan,high.plan);
  assert.ok(low.triangles <= high.triangles);
  console.log(name,x,high.triangles,low.triangles);
}
