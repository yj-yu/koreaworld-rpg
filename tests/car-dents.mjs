// The player's car crumples where it was hit: depth from the impact speed, no gaps between panels, wheels left alone, whole again after a repair.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { addDent, crushDepth, press, seat, V0, MOST } from '../public/app-ext/car-dents.js';
import { findWheels } from '../public/app-ext/fleet-wheels.js';
const dir = new URL('../public/', import.meta.url), read = p => fs.readFileSync(new URL(p, dir));
globalThis.fetch = async url => new Response(read(url.replace('fleet-core', 'fleet-pack')));
globalThis.document = { baseURI: dir.href, getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] || (() => {}) }) }) };
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
const specs = setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');
const { setPlateFinish } = await import('../src/fleet/exterior.js');
setPlateFinish(JSON.parse(read('data/streamer-shaders.json')).plate);

// 1) Depth: nothing below the bumper limit, then 1/22 m per m/s (arXiv physics/0511127, table 2, compact class); a pole goes deeper than a wall
assert.equal(crushDepth(V0), 0);
assert.ok(Math.abs(crushDepth(12) - .402) < .005 && crushDepth(12, .2) > crushDepth(9, 1) && crushDepth(40) === .5 && crushDepth(40, 1, false, true) === .13);

const createModel = id => game(id).fleet.model(id);
function game(id) {
  const st = { mode: 'drive', pos: new T.Vector3(), yaw: 0, car: { pos: new T.Vector3(), yaw: 0 } }, scene = new T.Scene(), vel = new T.Vector3();
  const fleet = createFleetManager({ scene, st, coll: { push: () => null }, heightAt: () => 0, clampWorld() {}, onModeChange() {} });
  fleet.selectVehicle(id, true);
  const run = (n = 1) => { for (let i = 0; i < n; i++) fleet.update(1 / 60, new Set(), vel); }; run(3);
  const mesh = name => fleet.root.getObjectByName(name);
  return { st, c: st.car, fleet, run, mesh, body: () => mesh('body') };
}
const box = g => { g.computeBoundingBox(); return g.boundingBox; };
const tris = root => { let n = 0; root.traverse(o => { if (o.isMesh) n += o.geometry.index ? o.geometry.index.count / 3 : 0; }); return n; };

for (const id of ['sedan_c', 'suv_ev', 'truck_1t', 'shuttle', 'police_ev']) {
  const { c, fleet, run, body, mesh } = game(id), was = body().geometry, z0 = box(was).max.z, n0 = tris(fleet.root), spec = specs[id];
  // car faces -z in the world, +z in the model; the wall is straight ahead
  c.hitAt = { x: 0, z: -spec.length / 2 }; const t0 = performance.now(); c.onHit(11, 0, -1); const ms = performance.now() - t0; run();
  const g = body().geometry, z1 = box(g).max.z, more = tris(fleet.root) - n0;
  assert.ok(g !== was && z0 - z1 > .1 && z0 - z1 < .5, `${id} nose moved ${(z0 - z1).toFixed(2)} m`);
  assert.ok(more < 9000, `${id} adds ${more} triangles`);
  assert.ok(g.attributes.position.array.every(Number.isFinite) && g.attributes.normal.array.every(Number.isFinite));
  assert.ok(Math.abs(box(was).max.z - z0) < 1e-6, 'the original shape is kept');
  // Wheels: every wheel vertex is where the untouched shape would have it
  const w = findWheels(fleet.model(id)), p = g.attributes.position;
  for (const k of w.wheels) for (let i = k.i / 3; i < k.end / 3; i += 7) assert.ok(Math.hypot(p.getY(i) - k.r, p.getZ(i) - k.z) < k.r + .13, id + ' wheel stays round');
  // no gaps: vertices that shared a place still do
  const at = new Map(), q = was.attributes.position; let split = 0;
  for (let i = 0; i < q.count; i++) { if (w.wheels.some(k => i >= k.i / 3 && i < k.end / 3)) continue; const key = [q.getX(i), q.getY(i), q.getZ(i)].join(), j = at.get(key); if (j === undefined) at.set(key, i); else if (Math.hypot(p.getX(i) - p.getX(j), p.getY(i) - p.getY(j), p.getZ(i) - p.getZ(j)) > 1e-5) split++; }
  assert.equal(split, 0, id + ' panels stay joined');
  // The wheels still turn on the new shape
  const v = body().geometry.attributes.position, i = w.wheels[0].i / 3 + 3, y = v.getY(i); c.speed = 5; run(6); assert.ok(Math.abs(v.getY(i) - y) > .005, id + ' wheels turn');
  // Repair
  c.hp = 100; run(); assert.ok(body().geometry === was && c.dents == null && tris(fleet.root) === n0, id + ' whole again');
  console.log(id, 'nose', (z0 - z1).toFixed(2), 'm, +' + more, 'triangles,', ms.toFixed(1), 'ms');
}

// A short nose stops at the wheels, however hard the hit
{ const { c, body } = game('kcar_box'), z = box(body().geometry).max.z; c.onHit(20, 0, -1); const w = findWheels(createModel('kcar_box')).wheels, tip = Math.max(...w.map(k => k.z + k.r)); assert.ok(box(body().geometry).max.z > tip - .06, 'wheels stay under the nose'); assert.ok(z - box(body().geometry).max.z > .05); }

// 2) Side: the hit door goes in, the other side does not move, and the roof keeps its width
{ const { c, run, mesh, body } = game('sedan_c'), L = box(mesh('door-1').geometry).clone(), R = box(mesh('door-0').geometry).clone(), s0 = mesh('door-1').geometry, r0 = mesh('door-0').geometry;
  c.hitAt = { x: 1, z: -.4, half: .6 }; c.onHit(9, 1, 0); run(); // world +x is the right side: model -x, door-1
  assert.ok(mesh('door-1').geometry !== s0 && mesh('door-0').geometry === r0, 'only the hit side');
  assert.ok(box(mesh('door-1').geometry).min.x - L.min.x > .05); assert.equal(box(mesh('door-0').geometry).max.x, R.max.x); }

// 3) A tap leaves nothing, a second hit deepens the first, and the list stays short
{ const { c } = game('sedan_c'); c.onHit(2.5, 0, -1); assert.ok(!c.dents?.length);
  c.onHit(8, 0, -1); const d = c.dents[0].d; c.onHit(8, 0, -1); assert.equal(c.dents.length, 1); assert.ok(c.dents[0].d > d * 1.3); }
{ const list = []; for (let i = 0; i < 12; i++) { const a = i * .52; addDent(list, specs.sedan_c, 6 + i * .3, { x: Math.sin(a), z: 2 * Math.cos(a), ox: Math.sin(a), oz: Math.cos(a), half: .3 }); } assert.ok(list.length <= MOST); }
// 4) Panels never fold through themselves: along the hit, order is kept
{ const list = []; addDent(list, specs.sedan_c, 20, { x: 0, z: 2.3, ox: 0, oz: 1 }); list[0].s = 2.35; let last = -9;
  for (let z = 1; z <= 2.35; z += .02) { const q = press(list, .2, .6, z)[2]; assert.ok(q > last - .012, 'order at ' + z); last = Math.max(last, q); } }
// 5) A taxi ride does not mend or move the dents of the parked car
{ const { c, fleet, st, run, body } = game('suv_ev'); c.onHit(10, 0, -1); const n = c.dents.length, g = box(body().geometry).max.z; fleet.boardTaxi(); assert.ok(!c.dents); fleet.returnTaxi(); assert.equal(c.dents.length, n); assert.ok(Math.abs(box(body().geometry).max.z - g) < 1e-4); }
// 5b) A car taken from the street wears its own outside (carjack.js): that one crumples, and is whole again after a repair
{ const { parkedGeometry, loadTrafficPack } = await import('../src/fleet/models.js'); await loadTrafficPack('models/traffic-pack.fmb');
  const { c, fleet, run, body } = game('sedan_c'), geo = parkedGeometry('sedan_c', undefined, true) || body().geometry.clone(), skin = new T.InstancedMesh(geo, new T.MeshBasicMaterial(), 1), inner = body().geometry;
  const sig = new T.InstancedBufferAttribute(new Float32Array(1), 1); geo.setAttribute('aSig', sig);
  skin.name = 'carjack-traffic-sedan'; fleet.root.add(skin); const z = box(geo).max.z; c.onHit(11, 0, -1); run();
  assert.ok(skin.geometry !== geo && z - box(skin.geometry).max.z > .15); assert.equal(skin.geometry.attributes.aSig, sig, 'lamps and wheels go on working'); assert.equal(body().geometry, inner, 'the hidden model is left alone');
  skin.removeFromParent(); run(); assert.ok(body().geometry !== inner, 'without the outside the model shows the same dent');
  c.hp = 100; run(); assert.ok(!c.dents && body().geometry === inner); }
// 6) Two-wheelers and a new car carry none
{ const { c, fleet } = game('scooter_125'); c.onHit(5, 0, -1); assert.ok(!c.dents); fleet.selectVehicle('sedan_c', true); c.onHit(9, 0, -1); assert.ok(c.dents.length); fleet.selectVehicle('sedan_c', true); assert.ok(!c.dents); }
// Glass: a door hit crazes that side only, a hard frontal hit cracks the windscreen, a light one does not, a repair makes it whole
for (const id of ['sedan_c', 'suv_c', 'suv_ev', 'hatch', 'police_ev'].filter(k => specs[k])) {
  const L = specs[id].length / 2, W = specs[id].width / 2, dull = o => { const K = o.geometry.attributes.aCoat, C = o.geometry.attributes.color; let n = 0; for (let i = 0; i < K.count; i++) if (!K.getX(i) && C.getY(i) > .129 && C.getY(i) < .62 && Math.abs(C.getX(i) / C.getY(i) - .93) < .002) n++; return n; };
  const crash = (v, nx, nz) => { const G = game(id), n0 = tris(G.fleet.root); G.c.hitAt = { x: nx * W, z: nz * L, half: .8 }; const t = performance.now(); G.c.onHit(v, nx, nz); const ms = performance.now() - t; G.run(); return { ...G, ms, more: tris(G.fleet.root) - n0 }; };
  const side = crash(9, -1, 0), doors = ['door-0', 'door-1'].map(n => dull(side.mesh(n)));
  assert.ok(doors.filter(n => n > 150).length === 1, `${id}: only the glass that was hit is crazed, ${doors}`);
  const front = crash(16, 0, -1), soft = crash(9, 0, -1), rear = crash(10, 0, 1);
  assert.ok(dull(front.mesh('windscreen')) > 120, `${id}: windscreen cracks`); assert.equal(dull(soft.mesh('windscreen')), 0);
  for (const k of [side, front, rear]) { assert.ok(k.more < 13000, `${id} adds ${k.more} triangles`); k.fleet.root.traverse(o => { if (o.isMesh && o.geometry.userData.cracked) for (const n of ['position', 'normal']) assert.ok(o.geometry.attributes[n].array.every(Number.isFinite)); }); }
  console.log(id, 'side, front, rear: triangles', [side, front, rear].map(k => k.more).join(' '), 'ms', [side, front, rear].map(k => k.ms.toFixed(0)).join(' '));
  front.c.hp = 100; front.run(); assert.equal(dull(front.mesh('windscreen')), 0, 'whole again after a repair');
}
// The windscreens of a truck, whose glass carries no mark, and of a bus crack as well
for (const id of ['truck_1t', 'shuttle']) { const { c } = game(id); c.hitAt = { x: 0, z: -specs[id].length / 2, half: .8 }; c.onHit(9, 0, -1); assert.equal(c.dents.glass[1], 0); c.onHit(17, 0, -1); assert.equal(c.dents.glass[1], 1, id); }
// The side glass of high vehicles sits above the crushed panel: a light touch leaves it whole, a hard one twists the frame, the higher the glass the harder
for (const [id, soft, hard] of [['truck_1t', 4.5, 9], ['pickup_ev', 5.5, 9], ['shuttle', 6, 9], ['ambulance', 3.6, 10]]) {
  const hit = (v, nx) => { const { c, fleet } = game(id), n0 = tris(fleet.root); c.hitAt = { x: nx * specs[id].width / 2, z: -specs[id].length * .3, half: .8 }; c.onHit(v, nx, 0); return [c.dents?.glass?.[0] || 0, tris(fleet.root) - n0]; };
  if (id === 'shuttle') { const { c } = game(id); c.hitAt = { x: 1.2, z: 0, half: .8 }; c.onHit(16, 1, 0); const p = press(c.dents, -1.2, 1.9, 0); assert.ok(p[0] === -1.2, 'the wall behind the window band stays put'); }
  for (const nx of [-1, 1]) { const [n, more] = hit(hard, nx); assert.equal(hit(soft, nx)[0], 0, id + ' light'); assert.ok(n > 0 && more < 15000, `${id} side ${nx}: ${n} panes, ${more} triangles`); }
}
{ const { c } = game('swat'); c.hitAt = { x: -specs.swat.width / 2, z: -1.8, half: .8 }; c.onHit(16, -1, 0); assert.equal(c.dents.glass?.[0] || 0, 0, 'armoured glass holds'); }
// Its sound: once per newly broken pane, none for a light hit, for a second hit on glass already broken, or for getting into a car that is broken already
{ const rung = []; globalThis.__koopSfx = { cue: (name, gain, x, z, o) => { assert.ok(gain > 0 && gain <= .7 && o.own); rung.push(name); return true; } };
  const { c, fleet, run } = game('sedan_c'), W = specs.sedan_c.width / 2, L = specs.sedan_c.length / 2;
  c.hitAt = { x: 0, z: -L, half: .8 }; c.onHit(9, 0, -1); run(); assert.deepEqual(rung, []);
  c.hitAt = { x: 0, z: -L, half: .8 }; c.onHit(16, 0, -1); assert.ok(rung.includes('glass_screen')); const n = rung.filter(k => k === 'glass_screen').length; assert.equal(n, 1);
  c.hitAt = { x: 0, z: -L, half: .8 }; c.onHit(16, 0, -1); assert.equal(rung.filter(k => k === 'glass_screen').length, 1, 'already cracked');
  c.hitAt = { x: -W, z: 0, half: .8 }; rung.length = 0; c.onHit(9, -1, 0); assert.deepEqual(rung, ['glass_side']);
  rung.length = 0; c.dents = c.dents.map(k => ({ ...k, s: null })); c.redent(); assert.deepEqual(rung, [], 'taken over broken'); assert.ok(c.dents.glass[0] > 0);
  c.hp = 100; run(); c.hitAt = { x: -W, z: 0, half: .8 }; c.onHit(9, -1, 0); assert.deepEqual(rung, ['glass_side'], 'new glass after a repair can break again');
  delete globalThis.__koopSfx; }
console.log('[PASS] car dents');
