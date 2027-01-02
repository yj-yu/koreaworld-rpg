// Gap between a used ferry offer, the city's next E scan and the F/touch HUD.
// Exercise the actual app, visit registration, moving deck, wallet and both handlers.
import assert from 'node:assert/strict';
import { nearbyDom } from './helpers/nearby-dom.mjs';
import * as THREE from 'three';
import { createCityInteract } from '../public/interact/city-interact.js';
import { createVisit } from '../public/visit/index.js';
import { PLACES, xz } from '../public/visit/places.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import { mountNearby } from '../public/ui/nearby.js';
import { BOOTH, START, DECK, FARE } from '../public/visit/east/gaetbae/plan.js';

const ids = nearbyDom();
// Isolate the ferry from the nearby lighthouse. Keep the app's actual map pin.
const p = PLACES.find(p => p.id === 'gaetbae'), { x, z } = p;
const sites = PLACES.splice(0, PLACES.length, p);
await Promise.all([p.load(),import('../public/visit/kit.js')]);
const pos = new THREE.Vector3(), st = { pos, mode:'walk', yaw:0, camYaw:0, camPitch:0, onGround:true };
const scene = new THREE.Scene(), nearObj = new THREE.Group(), hull = new THREE.Mesh(new THREE.BoxGeometry(8,.2,3));
nearObj.position.set(x,0,z); hull.position.set(START,DECK-.1,0); nearObj.add(hull);
const charges = [], coll = { extra:[], kindAt:()=>0, hits:()=>false, warmAt:()=>true, roofAt:()=>-Infinity };
const g = globalThis.__game = { st, THREE, scene, coll, camera:new THREE.PerspectiveCamera(), keys:new Set(), velVec:new THREE.Vector3(),
  map:{}, env:{}, clockH:()=>12, weather:{mode:'clear'}, streamer:{collider:coll,roadsOfChunk:()=>[], nearestRoad:()=>null},
  heightAt:()=>0, surfaceAt:()=>0, coverAt:()=>3, landmarks:{entries:[{id:'sokcho-abai-gaetbae',nearObj,x,y:0,z}]},
  ensureQuests:async()=>({stats:()=>({won:100000}), addWon:v=>charges.push(-v)}),
  ensureSearch:async()=>({visit:row=>{st.tpFrom=[];pos.set(row[3],1.4,row[4]);return true;}}) };
const ci = g.interact = await createCityInteract({...g, toXZ:xz, toLL:()=>[p.lat,p.lon], npc:()=>null, traffic:()=>null,
  subway:()=>null, getPerson:()=>null, quests:g.ensureQuests, toast(){}});
const api = createVisit({THREE},scene), hud = mountNearby(g);
const [name,,pins] = THINGS.flatMap(t=>t[1]).find(t=>t[2]?.some(a=>a[3]===p.id));
assert.ok(await goThing(g,name,pins.find(a=>a[3]===p.id)));
const tick = dt=>scene.userData.nearby.step(dt,pos);
const frame = dt=>{ tick(dt); ci.update(dt); hud.update(dt); };
const flush = ()=>new Promise(r=>setImmediate(r));
tick(.05); await flush();
const ferry = api.get(p.id); ferry.K.person = async()=>null;
for (let i=0;i<24;i++) tick(.1);
frame(.16);

assert.match(ci.current.label, /도착 후 500/);
assert.ok(ci.use() && ferry.aboard);
hud.update(.11);
assert.ok(hud.use(), 'F after boarding cannot call a car');

function cross(side) {
  frame(.16);
  assert.equal(ci.current.icon,'🪝');
  assert.ok(hud.use() && !ferry.raft.side);
  assert.ok(hud.use(), 'F between pulls stays on deck');
  for (let i=0; i<700 && !ferry.raft.side; i++) tick(.1);
  frame(.16);
  assert.equal(ferry.raft.side, side);
  assert.ok(ferry.aboard);
}

// A second app trip can start before settling the first landing.
cross(1);
assert.match(ci.current.label,/뱃삯/);
assert.ok(await goThing(g,name,pins.find(a=>a[3]===p.id)));
frame(.16);
assert.match(ids['use-action'].title,/이전 뱃삯 500원/);
assert.deepEqual(charges,[]);
assert.ok(hud.use() && api.settling && ci.use());
await flush();
frame(.16);
assert.ok(hud.use());
assert.deepEqual(charges,[FARE]);
assert.ok(!ferry.aboard);
// A newcomer can wait in real time. Only a separate press at the
// actual dock skips the empty return, and only in the local world.
assert.equal(ferry.raft.side,1);
for (let i=0;i<8;i++) frame(.16);
assert.match(ci.current.label,/대기 건너뛰기/);
const skip = ci.current, bank = pos.clone();
g.online = { hour: 0 };
skip.run();
frame(.16);
assert.equal(ferry.raft.side, 1);
assert.doesNotMatch(ci.current.label,/건너뛰기/);
delete g.online;
pos.z += 6;
skip.run();
assert.equal(ferry.raft.side, 1, 'outside the ramp even though the app trip is still active');
pos.copy(bank);
frame(.16);
// A parked car and then the vehicle shortcut are both available
// before the city is ready to offer the next action.
const car = { motion: [0,0,0,0,pos.x,0,pos.z] };
g.cj = { nearCar:car, nearest:()=>car };
ids['cj-prompt'] = { style:{ display:'block' }, childNodes:[{ textContent:'F Car' }], click:assert.fail };
hud.update(.16);
assert.ok(hud.use());
assert.equal(ferry.raft.side,0, 'see the last part of the approach');
assert.equal(ferry.raft.way,-1);
assert.deepEqual(charges, [FARE]);
assert.ok(!ferry.aboard && bank.equals(pos), 'a wait never boards or moves the visitor');
const approach = ferry.raft.x;
skip.run();
assert.equal(ferry.raft.x, approach, 'a repeated shortcut never advances the next sailing');
for (let i=0; i<6; i++) frame(1/60);
hud.update(.01);
assert.ok(!ci.current && !ids['use-action'].dataset.action);
assert.ok(ci.use() && hud.use(), 'no car takeover before the next offer');
delete g.cj; delete ids['cj-prompt'];
assert.ok(hud.use(), 'no vehicle shortcut either');
let ticks = 1;
while (ticks < 41 && !ferry.raft.side) { tick(.1); ticks++; }
assert.ok(ticks >= 25 && ticks <= 35, 'the last three seconds run in real time');
assert.equal(ferry.raft.side,-1);
frame(.16);
assert.match(ci.current.label,/도착 후 500/);
assert.deepEqual(charges,[FARE]);
assert.ok(!ferry.aboard);
assert.ok(ci.use() && ferry.aboard);

for (const booth of [false,true]) {
  cross(1);
  if (booth) { pos.set(x + BOOTH.x - 1, 1.4, z + BOOTH.z); frame(.16); }
  assert.equal(ferry.aboard,!booth);
  assert.match(ci.current.label,/뱃삯/);
  assert.ok(ci.use() && api.settling);
  assert.ok(ci.use() && hud.use(), 'the wallet is still loading');
  await flush();
  // F refreshes every .1 s, the city every .15 s. Neither key may fall
  // through between the end of the .75 s pause and the next visible offer.
  for (let i=1; i<=65; i++) {
    frame(1/60);
    if (i<45) assert.ok(api.settling);
    if (!ci.current) assert.ok(ci.use(), 'E gap at frame ' + i);
    if (!ids['use-action'].dataset.action) assert.ok(hud.use(), 'F gap at frame ' + i);
  }
  assert.deepEqual(charges, booth ? [FARE,FARE,FARE,FARE] : [FARE,FARE]);
  assert.equal(api.reservesKey, !booth, 'only the deck keeps F after the booth pause');
  assert.match(ids['use-action'].title,/표 사기/);
  if (!booth) {
    assert.ok(hud.use()); await flush();
    assert.deepEqual(charges,[FARE,FARE,FARE]);
    cross(-1);
  }
}
pos.set(x+35,1.4,z); frame(.16);
assert.ok(!api.settling && !ci.use() && !hud.use(), 'ordinary controls on land');
api.dispose();
PLACES.splice(0, PLACES.length, ...sites);
console.log('[PASS] Ferry boarding, pulls, deck and booth settlement, return and release');
