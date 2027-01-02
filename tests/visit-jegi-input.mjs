// The city checks every .15 s and the F/touch HUD every .1 s. A kick must not leave a gap between scans.
import assert from 'node:assert/strict';
import { nearbyDom } from './helpers/nearby-dom.mjs';
import * as THREE from 'three';
import { createCityInteract } from '../public/interact/city-interact.js';
import { createVisit } from '../public/visit/index.js';
import { PLACES, xz } from '../public/visit/places.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import { ARROWS, PERIOD_MS } from '../public/visit/namsangol-core.js';
import { mountNearby } from '../public/ui/nearby.js';

const ids = nearbyDom();
const place = PLACES.find(p => p.id === 'namsangol');
PLACES.splice(0, PLACES.length, place);
const [{ JEGI, LINE, NEOL }] = await Promise.all([import('../public/visit/namsangol.js'), import('../public/visit/kit.js')]);
const pos = new THREE.Vector3(JEGI.x, 0, JEGI.z), st = { pos, mode:'walk', yaw:0, camYaw:0, camPitch:0, onGround:true };
const scene = new THREE.Scene(), acts = [];
const coll = { extra:[], kindAt:()=>0, hits:()=>false, warmAt:()=>true, roofAt:()=>-Infinity, roadAt:()=>0, hasRoad:()=>true };
const g = globalThis.__game = { st, THREE, scene, coll, camera:new THREE.PerspectiveCamera(), keys:new Set(), velVec:new THREE.Vector3(),
  map:{}, env:{}, clockH:()=>12, weather:{mode:'clear'}, streamer:{collider:coll,roadsOfChunk:()=>[],nearestRoad:()=>null,isChunkLoaded:()=>true},
  heightAt:()=>0, surfaceAt:()=>0, coverAt:()=>3, life:{act:k=>acts.push(k)}, ensureQuests:async()=>({stats:()=>({won:100000})}) };
const ci = g.interact = await createCityInteract({...g, toXZ:xz, toLL:()=>[place.lat,place.lon], npc:()=>null, traffic:()=>null,
  subway:()=>null, getPerson:()=>null, quests:g.ensureQuests, toast(){}});
const api = createVisit({THREE},scene), hud = mountNearby(g);
const tick = dt=>scene.userData.nearby.step(dt,pos);
const frame = dt=>{ tick(dt); ci.update(dt); hud.update(dt); };
const flush = ()=>new Promise(r=>setImmediate(r));
tick(.05); await flush();
const yard = api.get(place.id), K = api.live.get(place.id).kit;
K.kst=()=>new Date('2026-03-03T12:00Z'); K.reward=()=>{};
let now=1000;
globalThis.performance={now:()=>now};
const button = ids['use-action'];
function tap() {
  button.onpointerdown({button:0});
  button.onpointerup();
  button.onclick({detail:1});
}

async function pickUp(cancel=false) {
  frame(.16);
  assert.match(button.title,/제기차기/);
  assert.ok(hud.use() && g.hands.busy);
  if (cancel) g.hands.stop();
  for (let n=0; n<100 && g.hands.busy; n++) st.seat(1/30);
  await flush();
  for (let i=0; i<6; i++) frame(.1);
  if (cancel) return assert.equal(yard.state.game, null);
  assert.match(button.title,/제기 차기/);
  assert.ok(yard.rules.round);
}

await pickUp(true);
await pickUp();
for (let i=1; i<=10; i++) {
  now += yard.rules.round.P * 960;
  if (i % 3 === 1) assert.ok(hud.use());
  else if (i % 3 === 2) tap();
  else assert.ok(ci.use());
  assert.equal(yard.rules.round.n, i);
  assert.equal(button.dataset.action, 'city', 'missing prompt after kick ' + i);
  assert.ok(ci.current);
  assert.deepEqual(acts, []);
  frame(1/60);
}
now += 2000; frame(.16); frame(.16);
assert.equal(K.kept.jegi, 10);
assert.deepEqual(acts, ['fun']);
assert.doesNotMatch(ci.current?.label || '', /제기 차기/);

// Walking away and immediately coming back cannot revive the previous round.
yard.stop(); await pickUp();
const stale = ci.current;
yard.stop();
await pickUp();
assert.equal(stale.run(),false);
assert.equal(yard.rules.round.n,0);
// Before the next scene tick, a step beyond the game area must invalidate the action.
pos.x += 2;
assert.ok(ci.use());
assert.equal(ci.current,null);
frame(.16);
assert.equal(yard.rules.round,null);
pos.x -= 2;
await pickUp();
const previous = ci.current;
interruptVisitors(st);
assert.ok(ci.use());
assert.equal(ci.current, null);
frame(.16);
assert.equal(yard.rules.round,null);
await pickUp();
assert.equal(previous.run(),false);
assert.equal(yard.rules.round.n,0);
tap(); // Too early. The old offer must disappear immediately.
assert.equal(yard.rules.round,null);
assert.equal(ci.current,null);
assert.notEqual(button.dataset.action,'city');
assert.deepEqual(acts,['fun']);
// The same prompt may stay for the next throw. A double input cannot spend two arrows.
yard.stop();
const { goThing, THINGS } = await import('../public/ui/things-to-do.js');
const tour = THINGS.flatMap(t => t[1]).find(row => row[0] === '골목 구경');
let moves = 0;
g.teleport = (x, z, _, opt) => {
  st.tpFrom = [pos.x, pos.z];
  pos.set(x,0,z); moves++; opt?.onMove?.(); return true;
};
g.ensureSearch = async () => ({visit: q => g.teleport(q[3], q[4])});
assert.ok(await goThing(g, tour[0], tour[2].find(p => p[1] === place.id)));
frame(.16);
assert.match(button.title,/투호 던지기 위치로 이동/);
assert.ok(hud.use()); await flush();
frame(.16);
assert.match(button.title,/투호 던지기/);
assert.ok(hud.use() && g.hands.busy);
for (let n=0; n<100 && g.hands.busy; n++) st.seat(1/30);
await flush();
frame(.16);
for (let i=1; i<=ARROWS; i++) {
  now = yard.state.game.t0 + (i - 1 + .29) * PERIOD_MS;
  assert.match(button.title,/화살 놓기/);
  assert.ok(hud.use());
  assert.equal(yard.state.game.i,i);
  if (i===ARROWS) break;
  tap();
  assert.equal(yard.state.game.i,i);
  for (let j=0; j<10; j++) { now += 100; frame(.1); }
}
assert.equal(ci.current,null);
assert.notEqual(button.dataset.action,'city');
// Keep the next challenge pinned. The arrow rack still accepts another try.
for (let j=0; j<15; j++) { now += 100; frame(.1); }
assert.ok(K.kept.done.tuho && K.kept.done.jegi);
assert.equal(yard.destination().label, '널뛰기');
assert.equal(st.activityTrip.waypoint.x, NEOL.x);
assert.match(button.title,/투호 던지기/);
tap();
assert.ok(g.hands.busy);
for (let n=0; n<100 && g.hands.busy; n++) st.seat(1/30);
await flush(); frame(.16);
assert.equal(yard.state.game.k,'tuho');
yard.stop(); pos.x -= 2.5; frame(.16);
assert.match(button.title,/널뛰기 위치로 이동/);
pos.x = LINE.x; frame(.16);
assert.ok(ci.use() && g.hands.busy);
assert.equal(moves,2);
g.hands.stop(); await flush();
api.dispose();
console.log('[PASS] Namsangol pickup, F, touch and E between scans, ten kicks, tuho cooldown, reward and release');
