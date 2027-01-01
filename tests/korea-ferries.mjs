// Regional car ferries (public/traffic-ext/ferries-data.js from scripts/bake-ferries.mjs, public/traffic-ext/ferries.js through han-water.js):
// 1) data: estimated, Mokpo, Yeosu and Tongyeong routes from their ferry berths (within 1 km of the port-boats ferry in Mokpo and Yeosu,
//    of the inner city harbour in Tongyeong), 1 to 14 km long,
//    smooth (points 30 m apart at most, the heading turns at most 30 degrees per 15 m between the straight runs out of the berths), car
//    queues of 4 or more slots 6.5 m apart on land near the quay
// 2) with the terrain cover cache (raw/terrain-cover, from the bake): every 5 m the hull at the runtime heading is on rendered water
// 3) timetable: the ferry lies at a, crosses with s rising and speed <= VMAX, lies at b, crosses back; every car of a sailing joins the
//    queue before it boards and boards in the window; the other quay's load has driven off before boarding starts; cars per trip by hour
// 4) runtime: loaded by han-water.js; near Mokpo at 08:00 one ferry and its cars over a full cycle (queue at the berth, the load on deck
//    during the crossing on deck height, cars driving off at the island), hidden when its cell is land, nothing off service, the cars drawn from the street car batches
import { sampled } from './helpers/coverage.mjs';
import { renderedTerrain } from './helpers/rendered-terrain.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { xz } from '../scripts/lib/korea-cells.mjs';
import * as F from '../public/traffic-ext/ferries.js';

const ROOT = process.cwd(), { FERRIES: D } = await import('../public/traffic-ext/ferries-data.js');
assert.equal(D.estimated, true, 'estimated flag');
const ids = D.routes.map(r => r.id);
assert.deepEqual(ids, ['mokpo', 'yeosu', 'tongyeong'], 'three ports');
// 1) data
const PB = fs.readFileSync('public/data/port-boats.bin'), ferriesPB = [];
for (let i = 0, n = PB.readUInt32LE(8); i < n; i++) { const o = 12 + i * 10; if (PB[o + 9]) ferriesPB.push([PB.readInt32LE(o) / 10, PB.readInt32LE(o + 4) / 10]); }
const PORT = { mokpo: [126.38534, 34.78191], yeosu: [127.73382, 34.73645], tongyeong: [128.41600, 34.83800] };
const info = {};
for (const r of D.routes) {
  const p = r.path, n = p.length / 2, T = F.routeTable(p);
  assert.deepEqual([p[0], p[1]], r.a.c, `${r.id}: path starts at a`); assert.deepEqual([p[p.length - 2], p[p.length - 1]], r.b.c, `${r.id}: path ends at b`);
  assert.ok(T.L > 1000 && T.L < 14000, `${r.id}: length ${T.L.toFixed(0)} m`);
  const [px, pz] = xz(...PORT[r.id]);
  assert.ok(Math.hypot(r.a.c[0] - px, r.a.c[1] - pz) < 1000, `${r.id}: a within 1 km of the port berth`);
  assert.ok(ferriesPB.every(([x, z]) => Math.hypot(x - r.a.c[0], z - r.a.c[1]) > 25), `${r.id}: berth clear of the moored ferries`);
  for (let i = 1; i < n; i++) assert.ok(Math.hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]) <= 30, `${r.id}: point ${i} spacing`);
  // heading turn per 15 m between the straight runs (160 m from either end at most)
  let maxTurn = 0;
  for (let s = 170; s + 15 < T.L - 170; s += 15) { let d = F.headingAt(T, s + 15) - F.headingAt(T, s); d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 180 / Math.PI; maxTurn = Math.max(maxTurn, d); }
  assert.ok(maxTurn <= 30, `${r.id}: heading turns ${maxTurn.toFixed(1)} degrees in 15 m`);
  for (const e of ['a', 'b']) {
    const E = r[e];
    assert.ok(E.q.length >= 4 && E.q.length <= F.SLOTS, `${r.id} ${e}: ${E.q.length} queue slots`);
    for (let k = 1; k < E.q.length; k++) { const d = Math.hypot(E.q[k][0] - E.q[k - 1][0], E.q[k][1] - E.q[k - 1][1]); assert.ok(d > 5.5 && d < 7, `${r.id} ${e}: slot gap ${d.toFixed(2)}`); }
    assert.ok(Math.hypot(E.q[0][0] - E.land[0], E.q[0][1] - E.land[1]) < 160, `${r.id} ${e}: queue head near the quay`);
    const dc = Math.hypot(E.c[0] - E.land[0], E.c[1] - E.land[1]); assert.ok(dc > F.HULL[0] && dc < F.HULL[0] + 12, `${r.id} ${e}: berth ${dc.toFixed(1)} m off the quay`);
  }
  info[r.id] = `${(T.L / 1000).toFixed(1)} km, crossing ${(T.T / 60).toFixed(0)} min, queues ${r.a.q.length}/${r.b.q.length}`;
}
console.log('[PASS] 1. data:', JSON.stringify(info));

// 2) rendered water, offline by default
const RT = await renderedTerrain(200);
if (RT) {
  let checks = 0, off = 0;
  for (const r of D.routes) {
    const T = F.routeTable(r.path);
    // Keep both berths and the channel on every route at night.
    const distances = sampled ? [0, 5, T.L / 2, T.L - 5, T.L] :
      Array.from({ length: Math.floor(T.L / 5) + 1 }, (_, i) => i * 5);
    for (const s of distances) {
      const [x, z] = T.at(s), y = F.headingAt(T, s), fx = Math.sin(y), fz = Math.cos(y);
      for (const a of [0, F.HULL[0], -F.HULL[0]]) for (const w of [0, F.HULL[1], -F.HULL[1]]) { const v = await RT.coverAt(x + fx * a + fz * w, z + fz * a - fx * w); checks++; off += v !== 3; }
    }
  }
  assert.equal(off, 0, `${off} of ${checks} hull points off rendered water`);
  console.log(`[PASS] 2. rendered water: ${checks} hull points on water`);
} else console.log('[SKIP] 2. rendered water: no raw/terrain-cover cache (node scripts/bake-ferries.mjs makes it)');

// 3) timetable
{
  const r = D.routes[0], T = F.routeTable(r.path), P = 2 * (F.DWELL + T.T);
  let lastS = -1, maxV = 0, phase = [];
  for (let t = 0; t < P; t += 1) {
    const st = F.ferryState(T, t, 0);
    phase.push(st.at || '-');
    if (t > F.DWELL && t < F.DWELL + T.T) { assert.ok(st.s >= lastS - 1e-9, 'a to b: s rises'); if (lastS >= 0) maxV = Math.max(maxV, st.s - lastS); lastS = st.s; }
    if (st.at === 'a') assert.equal(st.s, 0); if (st.at === 'b') assert.equal(st.s, T.L);
  }
  assert.ok(maxV <= F.VMAX + 1e-6, `speed ${maxV.toFixed(2)} m/s`);
  const runs = phase.join('').replace(/(.)\1+/g, '$1');
  assert.equal(runs, 'a-b-', `cycle order ${runs}`);
  assert.ok(F.ferryState(T, 0, 0).tA > P - F.DWELL - 1, 'docked at a: seconds since it left a is in the last DWELL of the cycle');
  for (const h of [3, 7.5, 12, 18, 22]) for (const island of [false, true]) {
    const n = F.carsPerTrip(h, island), { arr, st } = F.boardPlan(P, n);
    assert.ok(n >= 1 && n <= F.DECK && st.length === n, `all ${n} cars board`);
    for (let k = 0; k < n; k++) {
      assert.ok(arr[k] <= st[k] + 1e-9, 'a car joins the queue before it boards');
      assert.ok(st[k] >= P - F.DWELL + F.UNLOAD - 1e-9 && st[k] + F.BOARD <= P - F.CLOSE + 1e-9, 'boards in the window');
      if (k) assert.ok(st[k] - st[k - 1] >= F.BOARD - 1e-9, 'one car at a time');
    }
  }
  assert.ok(10 + (F.DECK - 1) * F.OFF + 14 <= F.UNLOAD, 'a full load has driven off before boarding starts');
  assert.ok(F.carsPerTrip(8) > F.carsPerTrip(12) && F.carsPerTrip(12) > F.carsPerTrip(21.5) && F.carsPerTrip(8, true) < F.carsPerTrip(8), 'cars per trip by hour and end');
  console.log(`[PASS] 3. timetable: cycle ${(P / 60).toFixed(0)} min (${r.id}), cars per trip port/island 08:00 ${F.carsPerTrip(8)}/${F.carsPerTrip(8, true)}, 12:00 ${F.carsPerTrip(12)}/${F.carsPerTrip(12, true)}, 21:30 ${F.carsPerTrip(21.5)}/${F.carsPerTrip(21.5, true)}`);
}

// 4) runtime through han-water.js
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (fs.existsSync(fp)) { const bb = fs.readFileSync(fp); return { ok: true, json: async () => JSON.parse(bb), arrayBuffer: async () => bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength) }; }
  return { ok: false, status: 404 };
};
const R0 = D.routes[0], T0 = F.routeTable(R0.path);
let landAt = null;
globalThis.__game = { hour: 8, streamer: { hasTerrainAt: () => true }, heightAt: () => 2, coverAt: (x, z) => (landAt && Math.hypot(x - landAt[0], z - landAt[1]) < 3 ? 0 : 3) };
const scene = new THREE.Scene(), { kindOf } = await import('../public/traffic-ext/ferry-cars.js'), { createHanWater } = await import('../public/hanriver/han-water.js');
// stand-in for the traffic manager's street batches (src/traffic/index.js: traffic-<kind>-lo, with .std and .far shapes)
const street = Object.assign(new THREE.Group(), { name: 'seoul-ai-traffic' }), KINDS = [...new Set((await import('../public/traffic-ext/ferry-cars.js')).KINDS)];
const agentKinds = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'))).agentSpec.map(a => a[0]);
for (const k of KINDS) {
  assert.ok(agentKinds.includes(k), `${k} is a street car kind`);
  const m = tag => Object.assign(new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1.5, 4.6), new THREE.MeshStandardMaterial(), 1), { name: `traffic-${k}${tag}` });
  street.add(Object.assign(m('-lo'), { std: m('-std'), far: k === 'truck' ? undefined : m('-far') }));
}
const hw = createHanWater({ THREE, scene, assetUrl: p => p });
for (let k = 0; k < 40 && !globalThis.__game.ferries?.routes?.length; k++) await new Promise(r => setTimeout(r, 30));
const fe = globalThis.__game.ferries; assert.equal(fe?.routes?.length, 3, 'ferries loaded through han-water.js');
const [FM, , ramps, wires] = fe.meshes, CARS = fe.cars, P0 = new THREE.Vector3(R0.a.c[0] + 30, 0, R0.a.c[1] + 30);
const Pc = 2 * (F.DWELL + T0.T), off = fe.routes[0].off, M = new THREE.Matrix4(), pos = new THREE.Vector3();
// run the module clock to the start of a cycle (ferry just docked at a)
hw.update(((Pc - off) % Pc + Pc) % Pc, P0, 'noon');
function checkFerryUploads() {
  let near = 0;
  for (let i = 0; i < FM.count; i++) {
    FM.getMatrixAt(i, M); pos.setFromMatrixPosition(M);
    if (Math.hypot(pos.x - P0.x, pos.z - P0.z) < 500) near++;
  }
  assert.equal(ramps.count, FM.count * 2);
  assert.equal(wires.count, near * 4);
  for (const mesh of [FM, ramps, wires]) {
    assert.equal(mesh.visible, mesh.count > 0);
    const a = mesh.instanceMatrix;
    if (mesh.count) assert.deepEqual(a.updateRanges, mesh.count === a.count ? [] : [{ start: 0, count: mesh.count * 16 }]);
  }
}
let maxQ = 0, maxAboardCross = 0, sawB = false, deckOK = true, groundOK = true, drivingOff = 0;
for (let t = 0; t < Pc; t += 2) {
  hw.update(2, P0, 'noon');
  checkFerryUploads();
  if (t % 8 === 0) for (const m of [FM, ramps, wires]) m.instanceMatrix.clearUpdateRanges();
  const st = fe.stats; maxQ = Math.max(maxQ, st.queued[0]);
  const fs0 = F.ferryState(T0, (t + 2), 0);
  if (fs0.at === null && fs0.u < F.DWELL + T0.T) maxAboardCross = Math.max(maxAboardCross, st.aboard[0]);
  if (fs0.at === 'b') { sawB = true; if (fs0.u - F.DWELL - T0.T > 20 && fs0.u - F.DWELL - T0.T < 80) drivingOff = Math.max(drivingOff, st.cars - st.queued[0] - st.aboard[0]); }
  if (t === 20) { assert.equal(CARS.drawn, 0, 'no stand-in car before the street models are in'); scene.add(street); }
  else if (t > 20) assert.equal(CARS.drawn, st.cars, 'every car is drawn');
  // A crossing grows and shrinks the active prefix of each model. Skip
  // consuming the ranges for several ticks to exercise a missed render.
  for (const m of CARS.meshes) if (m.count) {
    for (const a of [m.instanceMatrix, m.instanceColor, m.geometry.attributes.aSig]) {
      assert.deepEqual(a.updateRanges, [{ start: 0, count: m.count * a.itemSize }]);
      if (t % 8 === 0) a.clearUpdateRanges();
    }
  }
  for (const m of CARS.meshes) for (let j = 0; j < m.count; j++) { m.getMatrixAt(j, M); pos.setFromMatrixPosition(M); const y = pos.y; if (!(Math.abs(y - 2) < 1e-6 || Math.abs(y - F.DECK_Y) < 0.1)) { deckOK = false; } if (!Number.isFinite(y)) groundOK = false; }
  assert.equal(FM.count, 1, 'one ferry near Mokpo (the other routes are far)');
}
assert.ok(deckOK && groundOK, 'cars stand on the ground (heightAt) or on the deck');
for (const m of CARS.meshes) {
  const [, k, l] = m.name.match(/^regional-ferry-(.+?)(-std|-far)?$/), lo = street.children.find(o => o.name === `traffic-${k}-lo`), src = l ? lo[l.slice(1)] : lo;
  assert.ok(m.geometry.attributes.position === src.geometry.attributes.position && m.material === src.material, `${m.name} is the street model`);
}
assert.ok(CARS.meshes.length >= 4, 'several car kinds');
assert.ok(maxQ >= 4, `cars queuing (${maxQ})`);
assert.equal(maxAboardCross, F.carsPerTrip(8), `the load rides across (${maxAboardCross})`);
assert.ok(sawB && drivingOff >= 1, `cars drive off at the island (${drivingOff})`);
// hidden when the ferry's cell is land
hw.update(1, P0, 'noon'); FM.getMatrixAt(0, M); pos.setFromMatrixPosition(M); landAt = [pos.x, pos.z]; hw.update(0.001, P0, 'noon');
checkFerryUploads();
assert.equal(FM.count, 0, 'ferry on a land cell is hidden'); landAt = null;
// off service: lies at a, no cars
globalThis.__game.hour = 23; hw.update(1, P0, 'night');
checkFerryUploads();
FM.getMatrixAt(0, M); pos.setFromMatrixPosition(M);
assert.ok(FM.count === 1 && Math.hypot(pos.x - R0.a.c[0], pos.z - R0.a.c[1]) < 0.5 && CARS.drawn === 0, 'off service: at a, no cars');
// far away: nothing
hw.update(1, new THREE.Vector3(0, 0, 0), 'noon'); assert.equal(FM.count + CARS.drawn, 0, 'nothing far from the routes');
{ // a car by the camera is the detailed model with shadows on and the standard one without, a distant one the far model (or the one there is)
  const near = [{ s: true, l: '' }, { s: false, l: '-std' }];
  for (const { s, l } of near) {
    const sun = new THREE.DirectionalLight(); sun.castShadow = s; scene.add(sun);
    const seed = [...Array(40).keys()], sedan = seed.find(k => kindOf(k) === 'sedan'), truck = seed.find(k => kindOf(k) === 'truck');
    CARS.begin(); CARS.put(5, 0, 0, 0, sedan); CARS.put(500, 0, 0, 0, sedan, 3); CARS.put(500, 0, 9, 0, truck); CARS.end({ x: 0, z: 0 });
    assert.deepEqual(CARS.meshes.filter(m => m.count).map(m => m.name).sort(), ['regional-ferry-sedan' + l, 'regional-ferry-sedan-far', 'regional-ferry-truck-std'].sort());
    scene.remove(sun);
  }
}
const drawn = [...CARS.meshes]; let freed = 0; for (const o of street.children) o.geometry.addEventListener('dispose', () => freed++);
hw.dispose(); assert.ok(!scene.children.includes(FM) && !drawn.some(m => scene.children.includes(m)) && !freed, 'disposed, the street models stay');
console.log(`[PASS] 4. runtime (Mokpo, 08:00, one cycle): up to ${maxQ} cars queuing at the two quays, ${maxAboardCross} cars across, ${drivingOff} driving off at once at the island; hidden on land, off service at a, cars are the street models (${drawn.length} batches)`);
console.log('=== KOREA FERRIES TESTS PASSED ===');
process.exit(0);
