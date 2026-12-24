// Visit each fixture from the central aisle with the same clearance on both tiers.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { shopEntry } from '../public/interact/city-interact.js';

const ctx = new Proxy({ measureText: () => ({ width: 100 }) }, { get: (o,k) => o[k] ?? (() => {}) });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };

function verify(name, x, z, low, seats) {
  const room = buildInterior(THREE,'pharm',name,[],'pharm',{real:true,low,shop:{x,z}});
  const [u,v] = shopEntry(room);
  assert.equal(u,0);
  assert.equal(room.seats.length,seats,name);
  assert.deepEqual(room.spots.map(s => [s[2],s[4]]), [['shelf',0],['shelf',1]]);
  function clear(a,b) {
    assert.ok(room.solid.every(([l,f,r,t]) => a<=l-.3 || a>=r+.3 || b<=f-.3 || b>=t+.3),name+' blocked '+[a,b]);
    assert.ok(room.cast.every(p => Math.hypot(p.x-a,p.z-b)>.6),name+' occupied '+[a,b]);
  }
  for (let i=0;i<=100;i++) clear(0,room.door[1]+(room.counter[1]-room.door[1])*i/100);
  for (let i=0;i<=6;i++) clear(u,v-i/10);
  const ray = new THREE.Raycaster(undefined,new THREE.Vector3(0,-1,0));
  ray.layers.set(LAYER);
  room.group.updateMatrixWorld(true);
  for (const [x,z,yaw,h] of room.seats) {
    ray.ray.origin.set(x,.8,z);
    assert.ok(Math.abs(ray.intersectObject(room.group)[0]?.point.y-h)<.001);
    assert.equal(yaw,Math.PI);
  }
  for (const [a,b] of [room.counter,...room.spots,...room.seats.map(([x,z]) => [x,z-.8])])
    for (let i=0;i<=50;i++) clear(a*i/50,b);
  let calls=0, triangles=0;
  room.group.traverse(o => {
    if (!o.isMesh) return;
    assert.ok(o.layers.isEnabled(LAYER));
    calls++;
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count)/3 * (o.count ?? 1);
  });
  assert.ok(calls<=12 && triangles<(low ? 100000 : 150000),name+' room budget '+[calls,triangles]);
  // Built with the room kit: the till, the places in front of the shelves and somebody behind the counter
  assert.ok(room.till && room.shelves.length>=4 && room.cast.some(p => p.role==='staff' && p.z<room.counter[1]-.8));
  const plan = JSON.stringify([room.solid,room.spots,room.counter,room.seats,room.cast]);
  room.dispose();
  return { plan, triangles };
}

for (const [chunk,name,seats] of [['0_0','명동뷰티유약국',0],['-2_-1','삼성대학약국',4],['0_-1','청계약국',2]]) {
  const shops = JSON.parse(readFileSync(new URL('../public/chunks/s_'+chunk+'.json',import.meta.url)));
  const shop = shops.find(row => row[4]===name);
  assert.ok(shop, name+' missing in s_'+chunk+'.json');
  const [x,z] = shop;
  checkBoth(name,x,z,seats);
}
// Keep the previous two-seat layout as a geometry fixture after its building left the live chunk.
checkBoth('홍신약국',208.4,-71,2);
function checkBoth(name,x,z,seats) {
  const high = verify(name,x,z,false,seats), low = verify(name,x,z,true,seats);
  assert.equal(low.plan,high.plan);
  assert.ok(low.triangles<=high.triangles);
  console.log(name,high.triangles,low.triangles);
}
// Location matters even without a district in the name. A clinic cue takes priority.
verify('약국',480,338,true,0);
verify('대학약국',480,338,true,4);
const plans = new Set();
for (let x=0;x<12;x++) plans.add(verify('약국',x*100,-300,true,2).plan);
assert.ok(plans.size>1);
