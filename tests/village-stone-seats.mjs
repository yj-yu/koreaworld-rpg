import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { villages } from '../scripts/regional-services/hamlets.mjs';
import { customsOf } from '../public/countryside/village/customs.js';
import { createCityInteract } from '../public/interact/city-interact.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import { testEnv } from './lib/countryside.mjs';
import { buildRing } from './lib/village-stone-fixture.mjs';

// Use the game's actual outdoor seat controller. No renderer or camera
// overrides: the player should remain in the normal street view.
const element = () => ({
  style:{}, classList:{ add(){},toggle(){},contains:()=>false }, children:[],
  querySelector:element,appendChild(){},remove(){},addEventListener(){},
});
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.document = { baseURI:new URL('../public/',import.meta.url).href,
  getElementById:element, body:element(),head:element(),createElement:element,addEventListener(){} };
globalThis.fetch = async p => new Response(readFileSync(new URL(p,document.baseURI)));
const pos = new THREE.Vector3(), person = new THREE.Group(), keys = new Set();
const camera = new THREE.PerspectiveCamera();
const st = { mode:'walk', pos, onGround:true, vy:0, yaw:0, walkPhase:0, camYaw:.2, camPitch:.45, camDist:5 };
const npc = { life:{ n:{ uuid:'visitor' } } };
const city = await createCityInteract({ st, keys, camera, getPerson:()=>person,
  velVec:new THREE.Vector3(),toXZ:()=>[1e6,1e6],avatar:()=>null,npc:()=>npc,traffic:()=>null,toast(){} });
const built = new Map(), registered = [];
const game = globalThis.__game = {
  st, camera, scene:{ userData:{nature:{built}} }, npc:()=>npc,
  interact:{ register(p) { registered.push(p); city.register(p); } },
};
const scan = () => {
  const offered = [];
  for (const p of registered) p.near(pos.x,pos.z,offered);
  assert(offered.length <= 1);
  return offered[0];
};
const fixtures = new Map();
for (const v of villages()) {
  const [sido,county,town] = v.area.split('|');
  if (!['제주','강원','전남'].includes(sido) || fixtures.has(sido)) continue;
  if (customsOf(v,{sido,county,town}).tree?.seat === 'ring') fixtures.set(sido,v);
  if (fixtures.size === 3) break;
}
assert.equal(fixtures.size,3);
for (const v of fixtures.values()) {
  const collider = new ChunkCollider(), visit = new AbortController();
  let blocked = false, slope = false, checks = 0;
  const env = await testEnv({ day:230, hour:12, year:2026, signal:visit.signal,
    H:()=>slope ? 20.4 : 20,
    free(x,z,r) { checks++; return !blocked && !collider.hits({x,z},r+.1); },
  });
  const { ring,look,away,key } = await buildRing(v,env,game,collider);
  const {x,z} = ring;
  assert.equal(registered.length,1);
  for (const side of [-1,1]) {
    pos.set(x,20,z+side*2.4);
    const seat = scan();
    assert.equal(seat.kind,'seat');
    assert.equal(seat.seatHeight,.46);
    assert.equal(Math.cos(seat.yaw),side);
    assert.equal(seat.label,'앉아서 쉬기');
    assert.equal(seat.y,20);
    assert(seat.seatReady(false));
    pos.z = z-side*2.4;
    assert(!seat.seatReady(false));
    pos.z = z+side*2.4;
    npc.nearest = { x,z:z+side*1.95 };
    assert(!scan());
    assert(!seat.seatReady(false));
    npc.nearest = null;
    blocked = true;
    assert(!scan());
    blocked = false;
    slope = true;
    assert(!scan());
    slope = false;
    for (const prop of ['bike','stay','metro','seat']) {
      st[prop] = true;
      assert(!scan());
      st[prop] = null;
    }
    const old = scan();
    interruptVisitors(st);
    city.run(old);
    assert(!st.seat);
    city.run(scan());
    assert(st.seat);
    const before = checks;
    for (let frame=0; frame<180; frame++) {
      assert(st.seat(1/60));
      assert(Math.abs(pos.z-z) > 1.5, 'does not walk through the trunk');
    }
    assert.equal(checks,before,'no terrain scans while sitting');
    look();
    assert(st.seat(1/60));
    assert.equal(checks,before+1,'one dismount check on the next country update');
    assert(Math.abs(pos.z-seat.z)<.001);
    assert(Math.abs(pos.x-seat.x)<.001);
    assert(Math.abs(Math.cos(st.yaw)-side)<.001);
    assert.deepEqual([st.camYaw,st.camPitch,st.camDist,camera.layers.mask],[.2,.45,5,1]);
    assert.equal(scan(),undefined);
    keys.add('KeyW');
    let rising = 0;
    while (st.seat?.(1/60) && rising < 100) rising++;
    keys.clear();
    assert(rising > 10 && rising < 60);
    assert(!st.seat);
    assert(Math.abs(pos.z-seat.z-side*.34) < .001);
    assert(!collider.hits(pos,.42),'feet clear the actual stone collision boxes');
  }
  pos.set(x,20,z);
  assert(!scan());
  pos.set(x+.6,20,z+2.4);
  assert(!scan());
  pos.set(x,22,z+2.4);
  assert(!scan());
  pos.set(x,20,z+2.4);
  const original = scan();
  look(x+40,z);
  assert(!original.seatReady(false));
  look();
  const current = scan();
  blocked = true;
  look();
  assert(!current.seatReady(true));
  blocked = false;
  look();
  assert(current.seatReady(true));
  const old = built.get(key);
  built.set(key,{ ...old, coll:[...old.coll] });
  assert(!current.seatReady(true));
  built.set(key,old);
  const last = scan();
  visit.abort();
  assert(!last.seatReady(true));
  away();
  assert.equal(registered[0].env,null);
  assert.equal(registered[0].data,null);
  built.clear();
}
console.log('Stone seats: two clear sides, 3 provinces, motion, camera, stale visits and cleanup OK');
