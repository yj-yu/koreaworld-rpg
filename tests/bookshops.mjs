// Render batches and walkable approaches in the three illustrative shop plans.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { shopEntry } from '../public/interact/city-interact.js';

const ctx = new Proxy({ measureText: () => ({ width: 100 }) }, { get: (o,k) => o[k] ?? (() => {}) });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };

function checkPaths(room) {
  const [x,z] = shopEntry(room);
  const clear = (a,b) => Math.abs(a) <= room.W/2-.35 && Math.abs(b) <= room.D/2-.35 &&
    room.solid.every(([l,f,r,t]) => a <= l-.3 || a >= r+.3 || b <= f-.3 || b >= t+.3);
  for (let i=0; i<=6; i++) assert.ok(clear(x,z-i/10), 'blocked entry');
  const queue = [[Math.round(x*10),Math.round(z*10)]], seen = new Set();
  for (const [a,b] of queue) {
    const k = a*200+b;
    if (seen.has(k) || !clear(a/10,b/10)) continue;
    seen.add(k);
    queue.push([a+1,b],[a-1,b],[a,b+1],[a,b-1]);
  }
  const reachable = ([a,b]) => {
    assert.ok(clear(a,b) && seen.has(Math.round(a*10)*200+Math.round(b*10)), 'unreachable '+[a,b]);
  };
  reachable(room.door);
  reachable(room.counter);
  assert.deepEqual(room.spots.map(s => [s[2],s[4]]), [['shelf',0],['shelf',1],['shelf',2]]);
  room.spots.forEach(reachable);
  assert.equal(room.seats.length,6);
  room.seats.forEach(([a,b]) => reachable([a,b+.8]));
}

function verify(name, x, low) {
  const room = buildInterior(THREE,'book',name,[],'book',{real:true,low,shop:{x,z:-300}});
  checkPaths(room);
  let calls=0, triangles=0;
  room.group.traverse(o => {
    if (!o.isMesh) return;
    assert.ok(o.layers.isEnabled(LAYER));
    calls++;
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count)/3 * (o.count ?? 1);
  });
  assert.ok(calls<=12 && triangles<(low ? 100000 : 150000), name+' room budget '+[calls,triangles]);
  const plan = JSON.stringify([room.solid,room.spots,room.counter,room.seats]);
  room.dispose();
  return { plan, triangles };
}

const plans = new Set();
for (const name of ['헌책방','독립서점','그림책방']) {
  const high = verify(name,408,false), low = verify(name,408,true);
  assert.equal(low.plan, high.plan);
  assert.ok(low.triangles < high.triangles);
  plans.add(high.plan);
  console.log(name, high.triangles, low.triangles);
}
assert.equal(plans.size,3);
const sites = new Set();
for (let x=0; x<12; x++) sites.add(verify('동네책방',x*100,true).plan);
assert.ok(sites.size>=3, 'shop coordinates vary the plan');
