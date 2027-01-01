// Illustrative karaoke plans stay distinct, walkable and within the indoor budget.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { shopEntry } from '../public/interact/city-interact.js';

const ctx = new Proxy({ measureText: () => ({ width: 100 }), createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (o,k) => o[k] ?? (() => {}) });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };

function verify(name,x,low) {
  const room = buildInterior(THREE,'kara',name,[],'kara',{ real:true,low,shop:{ x,z:-300 } });
  const [sx,sz] = shopEntry(room);
  const clear = (a,b) => Math.abs(a)<=room.W/2-.34 && Math.abs(b)<=room.D/2-.34 &&
    room.solid.every(([l,f,r,t]) => a<=l-.3 || a>=r+.3 || b<=f-.3 || b>=t+.3);
  for (let i=0;i<=6;i++) assert.ok(clear(sx,sz-i/10),name+' blocked entry');

  const queue=[[Math.round(sx*10),Math.round(sz*10)]],seen=new Set();
  for (const [a,b] of queue) {
    const key=a*200+b;
    if (seen.has(key) || !clear(a/10,b/10)) continue;
    seen.add(key);
    queue.push([a+1,b],[a-1,b],[a,b+1],[a,b-1]);
  }
  const reachable=([a,b]) => assert.ok(clear(a,b) && seen.has(Math.round(a*10)*200+Math.round(b*10)),name+' unreachable '+[a,b]);
  reachable(room.door); reachable(room.counter);
  assert.ok(room.seats.length>=3 && room.seats.length<=8,name+' seat count');
  for (const [a,b,yaw] of room.seats) {
    const sides=[0,Math.PI/2,Math.PI,Math.PI*1.5].map(turn=>[a+Math.sin(yaw+turn)*.72,b+Math.cos(yaw+turn)*.72]);
    assert.ok(sides.some(([u,v])=>clear(u,v)&&seen.has(Math.round(u*10)*200+Math.round(v*10))),name+' unreachable seat '+[a,b]);
  }

  // A walkable floor alone misses padding that floats at face height: it has to sit on the side walls and stay above the sofa.
  const ray=new THREE.Raycaster(); ray.layers.set(LAYER);
  room.group.updateMatrixWorld(true);
  for (const side of [-1,1]) for (const z of [-1.05,.2,1.45]) for (const y of [1.3,1.7]) {
    ray.set(new THREE.Vector3(side*(room.W/2-.9),y,z),new THREE.Vector3(side,0,0));
    const hit=ray.intersectObject(room.group)[0];
    assert.ok(hit && Math.abs(Math.abs(hit.point.x)-room.W/2)<.12,name+' detached acoustic panel');
  }
  // The song screen hangs on the back wall in sight of the singer, with nothing before it.
  ray.set(new THREE.Vector3(0,1.7,0),new THREE.Vector3(0,0,-1));
  const screen=ray.intersectObject(room.group).find(h=>h.object.name!=='lyric');
  const lyric=room.group.getObjectByName('lyric'); // the line being sung lies on the screen
  assert.ok(lyric?.material.map && Math.abs(lyric.position.z-screen.point.z)<.02 && lyric.position.z>screen.point.z,name+' lyric line');
  assert.ok(screen?.object.material.map && !screen.object.name && screen.point.z<-room.D/2+.2,name+' song screen');

  let calls=0,triangles=0;
  room.group.traverse(o=>{
    if (!o.isMesh) return;
    assert.ok(o.layers.isEnabled(LAYER)); calls++;
    triangles+=(o.geometry.index?.count ?? o.geometry.attributes.position.count)/3*(o.count ?? 1);
  });
  assert.ok(calls<=12 && triangles<(low?100000:150000),name+' geometry budget '+[calls,triangles]);
  const plan=JSON.stringify([room.solid,room.counter,room.seats]);
  room.dispose();
  return { plan,triangles };
}

const plans=new Set();
for (let x=0;x<12;x++) plans.add(verify('서울노래연습장',x*100,true).plan);
plans.add(verify('서울코인노래방',400,true).plan);
plans.add(verify('서울파티노래방',400,true).plan);
assert.equal(plans.size,3,'all karaoke plans are represented');

for (const [name,x] of [['서울노래연습장',0],['서울코인노래방',400],['서울파티노래방',400]]) {
  const high=verify(name,x,false),low=verify(name,x,true);
  assert.equal(low.plan,high.plan); assert.ok(low.triangles<=high.triangles);
  console.log(name,x,high.triangles,low.triangles);
}
