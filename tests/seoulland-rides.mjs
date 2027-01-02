// The park worker, the actual landmark meshes, the common seat controller and streamed surroundings.
import assert from 'node:assert/strict';
import { readFileSync as read, existsSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { updateParkRide } from '../src/landmarks/park-motion.js';
import { build, seoulFare, createSeoulLand } from '../public/rides/regional/seoulland.js';
import { topSpin } from '../public/rides/regional/top-spin.js';
import { spin, add } from '../public/rides/everland/turns.js';

const manifest = JSON.parse(read('public/chunks/manifest.json')), o = manifest.origin;
const world = JSON.parse(read('public/data/world-static.json')), { meta } = JSON.parse(read('public/data/landmarks-meta.json'));
const xz = ([lat, lon]) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz];
const [X, Z] = xz(topSpin.at);
// Chunk 7,29. At full swing the footrest passes beyond the deck. Only the
// five crowns touching the ride belong inside this gap in the southern grove.
const treeGap = JSON.parse(read('public/data/landmark-tree-clear.json')).circles
  .find(c => c[3] === '서울랜드 도깨비바람 남쪽 회전 구간');
assert.ok(treeGap);
const [cx, cz] = xz(treeGap);
const cut = ([x, z]) => Math.hypot(x - cx, z - cz) < treeGap[2];
assert.ok([[3565.766,14661.219], [3566.973,14661.325], [3560.901,14664.396],
  [3557.431,14663.876], [3572.304,14663.889]].every(cut));
assert.ok(![[3553.742,14656.899], [3551.551,14663.665], [3575.164,14666.848],
  [3573.576,14672.606], [3577.119,14675.395]].some(cut));
const result = build(), packed = structuredClone(result.value, { transfer: result.move });
assert.ok(result.move.every(a => a.byteLength === 0));
assert.ok(packed.index.length / 3 < 10000 && packed.index.every(i => i < packed.head.n));
assert.equal(packed.lamps.uv.length, packed.head.n * 2);
assert.ok(packed.lamps.glow.some(v => v === 170));
assert.equal(topSpin.seats.length, 40);
assert.deepEqual([2, 8, 15, 30, 65].map(age => seoulFare(age, 10)), [0,43000,46000,52000,43000]);
assert.equal(seoulFare(30, 16), 45000);
const en = JSON.parse(read('public/i18n/en.json'));
assert.equal(en[topSpin.name], 'Seoul Land Top Spin');

// Two separate axles. Even an outside rider stays above the platform in a complete inversion.
let inverted = false, low = Infinity, high = 0;
for (const i of [0, 19, 20, 39]) {
  const at = t => {
    const { p, q } = topSpin.pose({ on: true, t }).bench;
    assert.ok(Math.abs(Math.hypot(...q) - 1) < 1e-7);
    const seat = add(p, spin(q, topSpin.seats[i].p)), up = spin(q, [0, 1, 0]);
    inverted ||= up[1] < -.95;
    high = Math.max(high, seat[1]); low = Math.min(low, seat[1], seat[1] + up[1]);
    return seat;
  };
  const H = .05;
  let last = at(0), v = [0,0,0];
  for (let k = 1; k <= topSpin.T / H; k++) {
    const p = at(k * H), speed = p.map((a, j) => (a - last[j]) / H);
    assert.ok(Math.hypot(...speed.map((a, j) => a - v[j])) < H * 3.5 * 9.81);
    v = speed; last = p;
  }
  assert.ok(Math.hypot(...last.map((a, j) => a - at(0)[j])) < 1e-6);
}
assert.ok(inverted && low > .48 && high > 16);

// The seat hook operates on the original Ride nodes and follows their actual scale.
const entries = [];
for (const h of world.heroLandmarks.filter(h => h.id.startsWith('seoulland-'))) {
  const m = meta.find(m => m.id === h.id), bytes = read('public/' + m.glb);
  const { scene: root } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
  const [x, z] = xz([h.lat, h.lon]); root.position.set(x, world.landmarkDemY[h.id], z); root.scale.setScalar(m.scale);
  entries.push({ id: h.id, nearGroup: root, carriage: root.getObjectByName('Ride'), ride: m.ride });
}
assert.equal(entries.length, 2);
const collider = new ChunkCollider(), scene = new THREE.Scene(), who = new THREE.Object3D();
const st = { mode: 'walk', pos: new THREE.Vector3(), camDist: 4.5, camYaw: 0, camPitch: 0, onGround: true };
const heightAt = (x, z) => 86 + (x - X) * .06 - (z - Z) * .04;
let won = 300000, fun = 0, seconds = 0;
const g = globalThis.__game = {
  st, manifest, keys: new Set(), clockH: 11, getPerson: () => who, landmarks: { entries }, streetlights: { glow: .75 },
  heightAt, streamer: { terrainHeightAt: heightAt, collider },
  ensureQuests: async () => ({ stats: () => ({ won }), addWon: n => (won += n) }),
};
globalThis.dispatchEvent = ev => { if (ev.detail?.fx === 'fun') fun++; };
const clock = Date.now;
Date.now = () => seconds * 1000;
const abort = new AbortController(), ctx = { THREE, scene, signal: abort.signal };
const p = await createSeoulLand(ctx);
function step(dt = .02) {
  for (const e of entries) if (e.carriage) updateParkRide(e.carriage, e.ride, seconds);
  p.update(dt, st.pos, null, true);
}
const nearby = () => { const list = []; p.near(st.pos.x, st.pos.z, list); return list; };
step(); step();
assert.equal(scene.children.length, 1); assert.ok(p.mesh.material.emissiveIntensity > 0);
assert.equal(collider.extra.length, 1); assert.ok(pointInPoly(X, Z, collider.extra[0].pts));
const [top, shot, horse] = p.gates;
assert.ok(!pointInPoly(top.x, top.z, collider.extra[0].pts));
const to = gate => st.pos.set(gate.x, gate.y, gate.z);
// Walking away before the wallet arrives cannot take money or pull the walker back.
const normal = g.ensureQuests, wait = Promise.withResolvers();
g.ensureQuests = () => wait.promise;
to(top); const paying = nearby()[0].run(); st.pos.x += 20;
wait.resolve(await normal()); await paying;
assert.equal(won, 300000); assert.ok(!st.seat); g.ensureQuests = normal;

// A single tap is consent only for what the park actually offered.
// End of the countdown, an age change, afternoon pricing and a return
// to the same physical gate can all happen before the next city scan.
to(top);
seconds = 107.95; step();
const countdown = nearby()[0];
assert.match(countdown.label, /5초 뒤 탑승/);
seconds += .1; step();
assert.match(nearby()[0].label, /52,000/);
await countdown.run();
assert.ok(!st.seat && won === 300000);
g.clockH = 16;
const discount = nearby()[0];
assert.match(discount.label, /45,000/);
g.clockH = 11;
await discount.run();
assert.ok(!st.seat && won === 300000);
const old = nearby()[0];
st.tpFrom = {};
await old.run();
assert.ok(!st.seat && won === 300000);
const full = nearby()[0];
g.npc = { life: { n: { age: 8, uuid: 'child' } } };
await full.run();
assert.ok(!st.seat && won === 300000);
delete g.npc;
const gate = Promise.withResolvers();
g.ensureQuests = () => gate.promise;
g.clockH = 16;
const pending = nearby()[0].run();
g.clockH = 11;
gate.resolve(await normal()); await pending;
assert.ok(!st.seat && won === 300000);
g.ensureQuests = normal;
const shifts = [[top, 0, 84], [shot, 37, 36], [horse, 74, 51]];
for (const [gate, offset, duration] of shifts) {
  const stay = gate === shot ? 34 : 24;
  seconds = (duration + stay) * 10 - offset + stay - 3; step(); to(gate);
  const back = st.pos.clone(), offer = nearby()[0];
  assert.ok(offer?.label.includes(offer.name));
  st.pos.y += 8; assert.equal(nearby().length, 0); to(gate);
  st.pos.x += 20; await offer.run(); assert.ok(!st.seat); to(gate);
  await offer.run(); assert.equal(p.player.ride.kind, gate.kind); assert.ok(!who.visible);
  const start = st.pos.clone(), cam = new THREE.PerspectiveCamera(), target = new THREE.Vector3();
  st.airView.apply(cam, target); assert.ok(cam.position.distanceTo(st.pos) > 1);
  st.airView.next(); assert.ok(!st.airView.inside); st.airView.next();
  seconds += 7; assert.ok(st.seat()); step();
  assert.ok(start.distanceTo(st.pos) > 1);
  if (gate !== top) {
    const e = entries.find(e => e.ride === (gate === shot ? 'shot-drop' : 'carousel'));
    const seat = p.seat(gate.kind, p.player.ride.i).p;
    if (gate === shot) assert.ok(Math.abs(seat.y - e.nearGroup.position.y - 41.015) < .001);
    else assert.ok(Math.abs(Math.hypot(seat.x-e.nearGroup.position.x,seat.z-e.nearGroup.position.z)-4.87*1.17) < .02);
  }
  g.keys.add('KeyW'); assert.ok(st.seat()); g.keys.clear();
  seconds += duration - 3; assert.equal(st.seat(), false);
  assert.ok(st.pos.equals(back) && !st.airView && !st.seat && who.visible && st.camDist === 4.5);
}
assert.equal(won, 248000); assert.equal(fun, 3);
// With yesterday's pass the last offer at 23:59:59.950 had no price.
// At midnight a new fare must be shown before another charge is possible.
seconds = 15 * 3600 - .05; g.clockH = 23.99; step(); to(top);
const covered = nearby()[0];
assert.doesNotMatch(covered.label, /종합이용권/);
seconds += .1; g.clockH = 0; step();
assert.match(nearby()[0].label, /52,000/);
await covered.run();
assert.ok(!st.seat && won === 248000);
g.clockH = 11;
seconds = 0; step(); to(top); await nearby()[0].run(); g.keys.add('KeyW');
assert.equal(st.seat(), false); g.keys.clear(); assert.equal(fun, 3);
seconds = 41; step(); await nearby()[0].run(); assert.ok(!st.seat);
const gl = entries[0].carriage;
entries[0].carriage = null; step(1); assert.equal(gl.parkStep, undefined);
entries[0].carriage = gl; step(1); step(); assert.ok(gl.parkStep);
seconds = 0; step(); to(top); await nearby()[0].run(); seconds += 31; assert.ok(st.seat());
const far = st.pos.set(24000, 112, 310).clone();
abort.abort(); p.dispose(); p.dispose();
assert.ok(st.pos.equals(far) && !st.seat && !st.airView);
assert.equal(scene.children.length + collider.extra.length, 0);
for (const e of entries) assert.equal(e.carriage.parkStep, undefined);
updateParkRide(gl, entries[0].ride, 3);
assert.equal(gl.position.y, 40);
const gone = new AbortController();
const late = createSeoulLand({ THREE, scene, signal: gone.signal }); gone.abort();
await assert.rejects(late, { name: 'AbortError' }); assert.equal(scene.children.length, 0);
const back = await createSeoulLand({ THREE, scene });
back.update(.016, st.pos, null, true);
back.update(.016, st.pos, null, false);
assert.equal(collider.extra.length, 0); assert.ok(!back.mesh.visible);
back.update(.016, st.pos, null, true);
assert.equal(collider.extra.length, 1); back.dispose();
assert.equal(scene.children.length + collider.extra.length, 0);
Date.now = clock;

// Compare the entire operating envelope with the game's real 500 m tile, including the gate.
globalThis.fetch = async url => {
  const file = 'public' + new URL(url, 'https://local.invalid/').pathname;
  return existsSync(file) ? new Response(read(file)) : new Response(null, { status: 404 });
};
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const { buildings, roads } = decodeChunk((await kr.buildChunk(7, 29)).raw);
assert.ok(buildings.length > 0);
let gap = Infinity;
for (const { pts, w } of [...buildings, ...roads]) {
  if (!w) assert.ok(!pointInPoly(X, Z, pts));
  for (let k = 2; k < pts.length; k += 2) {
    const x = pts[k-2]-X, z = pts[k-1]-Z, dx = pts[k]-X-x, dz = pts[k+1]-Z-z;
    const t = Math.max(0, Math.min(1, -(x*dx + z*dz)/(dx*dx + dz*dz || 1)));
    gap = Math.min(gap, Math.hypot(x+t*dx, z+t*dz) - (w || 0)/2);
  }
}
assert.ok(gap > 12);
console.log('Seoul Land: 3 rides, 84 seats,', packed.index.length / 3, 'triangles. Nearest building or road at', gap.toFixed(2), 'm');
