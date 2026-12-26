// Check the actual source geometry, pendulum paths, existing carousel and the game's real park tile.
import assert from 'node:assert/strict';
import { readFileSync as read, existsSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { updateParkRide } from '../src/landmarks/park-motion.js';
import { extractSeat } from '../scripts/extract-ride-seat.mjs';
import { chair, bars } from '../public/rides/regional/magic-seat.js';
import { build, createGyeongju, gyeongjuOpen, gyeongjuFare } from '../public/rides/regional/gyeongju.js';
import { klake, tornado } from '../public/rides/regional/pendulum.js';
import { spin, add } from '../public/rides/everland/turns.js';

assert.deepEqual(extractSeat(read('public/rides/magic-island.bin')), { chair, bars });
const result = build(), packed = structuredClone(result.value, { transfer: result.move });
assert.ok(result.move.every(b => !b.byteLength));
assert.ok(packed.index.length / 3 < 10000 && packed.index.every(i => i < packed.head.n));
const en = JSON.parse(read('public/i18n/en.json'));
for (const r of [tornado, klake]) {
  assert.ok(en[r.name]?.startsWith('Gyeongju World '));
  assert.equal(r.seats.length, r === tornado ? 24 : 30);
  // Follow each rider at 20 Hz. Feet, head and the outside seats must clear the concrete.
  const last = [], velocity = [], start = [];
  let low = Infinity, high = 0, upMin = 1, load = 0;
  for (let k = 0; k <= r.T * 20; k++) {
    const frame = r.pose({ on: true, t: k / 20 })[r.kind + '-disc'], up = spin(frame.q, [0,1,0])[1];
    upMin = Math.min(upMin, up);
    for (const [i, seat] of r.seats.entries()) {
      const p = add(frame.p, spin(frame.q, seat.p));
      if (!k) {
        const forward = spin(seat.q, [0,0,1]);
        assert.equal(p[0] * forward[0] + p[2] * forward[2] < 0, r === tornado);
        start[i] = p;
      }
      const v = k ? p.map((x, j) => (x - last[i][j]) * 20) : [0,0,0];
      if (k) load = Math.max(load, Math.hypot(...v.map((x, j) => (x - velocity[i][j]) * 20 / 9.81 + (j === 1 ? 1 : 0))));
      last[i] = p; velocity[i] = v;
      low = Math.min(low, p[1] - Math.abs(up));
      high = Math.max(high, p[1]);
    }
  }
  assert.ok(low > .8 && high > (r === tornado ? 20 : 30) && load < 3.6);
  assert.ok(Math.abs(upMin - (r === tornado ? Math.cos(115 * Math.PI / 180) : -1)) < .001);
  assert.ok(last.every((p, i) => p.every((x, j) => Math.abs(x - start[i][j]) < 1e-6)));
}

const manifest = JSON.parse(read('public/chunks/manifest.json')), o = manifest.origin;
// Trunk sections crossing the deck and two outside branches in the seat sweep.
// Worker instance centres in chunk 406,383. Preserve the trees between the gaps.
const clearings = JSON.parse(read('public/data/landmark-tree-clear.json')).circles
  .filter(c => c[3].startsWith('경주월드 토네이도 '));
const cut = ([x,z]) => clearings.some(([lat,lon,r]) =>
  Math.hypot(x - (lon - o.lon) * o.kx, z - (o.lat - lat) * o.kz) < r);
assert.ok([
  [203133.812, 191905.938], [203127.266, 191908.359], [203136.578, 191904.234],
  [203138.375, 191903.219], [203122.094, 191905.391], [203134.453, 191896.484],
  [203141.781, 191903.984], [203138.141, 191895.672], [203137.734, 191894.203],
  [203124.609, 191915.953], [203136.172, 191893.234], [203117.406, 191913.484],
].every(cut));
assert.ok(![
  [203136.703, 191909.250], [203133.422, 191914.328], [203136.469, 191913.953],
  [203129.609, 191893.469], [203128.938, 191916.094], [203128.797, 191892.484],
  [203134.688, 191893.062], [203120.266, 191897.641], [203141.094, 191911.875],
  [203121.141, 191915.922], [203117.406, 191897.609], [203145.281, 191901.031],
].some(cut));

const world = JSON.parse(read('public/data/world-static.json')), { meta } = JSON.parse(read('public/data/landmarks-meta.json'));
const h = world.heroLandmarks.find(h => h.id === 'gyeongju-carousel');
const bytes = read('public/' + meta.find(m => m.id === h.id).glb);
const { scene: root } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
root.position.set((h.lon - o.lon) * o.kx, world.landmarkDemY[h.id], (o.lat - h.lat) * o.kz);
const carriage = root.getObjectByName('Ride'), entry = { id: h.id, nearGroup: root, carriage };
const st = { mode: 'walk', pos: new THREE.Vector3(), camDist: 5, camYaw: 0, camPitch: 0, onGround: true };
const collider = new ChunkCollider(), scene = new THREE.Scene(), abort = new AbortController();
let won = 100000, seconds = 0;
const clk = Date.now;
Date.now = () => seconds * 1000;
const game = globalThis.__game = {
  manifest, st, keys: new Set(), month: 12, weekday: 6, clockH: 12, landmarks: { entries: [entry] },
  heightAt: () => root.position.y, streamer: { collider }, ensureQuests: async () => ({ stats: () => ({ won }), addWon: n => won += n }),
};
globalThis.dispatchEvent = () => {};
assert.deepEqual([1, 12, 15, 30, 60].map(a => gyeongjuFare(a, 12)), [0,39000,47000,54000,10000]);
assert.equal(gyeongjuFare(30, 15), 39000); assert.ok(!gyeongjuOpen(18));
game.month = 5;
assert.equal(gyeongjuFare(30, 15), 54000); assert.equal(gyeongjuFare(30, 16), 39000);
game.weekday = 4; assert.equal(gyeongjuFare(30, 15), 39000);
delete game.month; delete game.weekday;
seconds = Date.UTC(2026, 10, 30, 14, 59) / 1000;
assert.ok(gyeongjuOpen(19)); seconds += 60; assert.ok(!gyeongjuOpen(19));
seconds = 0; game.month = 1;
const park = await createGyeongju({ THREE, scene, signal: abort.signal });
const tick = () => { updateParkRide(carriage, 'carousel', seconds); park.update(.02, st.pos, null, true); };
const prompt = () => { const out = []; park.near(st.pos.x, st.pos.z, out); return out[0]; };
tick(); tick(); assert.ok(carriage.parkStep);
assert.equal(collider.extra.length, 2);
for (const [i, T] of [tornado.T, klake.T, 54].entries()) {
  seconds = (T + 24) * 10 - i * 37 + 23; tick();
  const gate = park.gates[i], back = st.pos.set(gate.x, gate.y, gate.z).clone();
  assert.ok(collider.extra.every(f => !pointInPoly(gate.x, gate.z, f.pts)));
  await prompt().run(); assert.equal(park.player.ride.kind, gate.kind);
  const start = st.pos.clone(); seconds += 14; assert.ok(st.seat()); tick();
  assert.ok(start.distanceTo(st.pos) > 2);
  if (i === 2) assert.ok(Math.abs(Math.hypot(st.pos.x-root.position.x,st.pos.z-root.position.z)-4.75) < .01);
  seconds += T - 12; assert.equal(st.seat(), false);
  assert.ok(st.pos.equals(back) && !st.airView && !st.seat);
}
assert.equal(won, 46000);
game.clockH = 19; tick(); assert.ok(park.now('peggy').shut);
await prompt().run(); seconds += 9; assert.ok(st.seat() && park.now('peggy').own);
abort.abort(); park.dispose();
assert.equal(carriage.parkStep, undefined);
assert.equal(scene.children.length + collider.extra.length, 0);
assert.ok(!st.seat && !st.airView);
Date.now = clk;

globalThis.fetch = async url => {
  const file = 'public' + new URL(url, 'https://local.invalid/').pathname;
  return existsSync(file) ? new Response(read(file)) : new Response(null, { status: 404 });
};
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const { buildings, roads } = decodeChunk((await kr.buildChunk(406, 383)).raw);
assert.ok(buildings.length);
for (const { at: [lat, lon], deck, arm, gate } of [tornado, klake]) {
  const X = (lon - o.lon) * o.kx, Z = (o.lat - lat) * o.kz;
  const radius = Math.max(Math.hypot(...deck) / 2, Math.hypot(arm + 1, 4.5), Math.hypot(...gate) + 2.1);
  for (const { pts, w } of [...buildings, ...roads]) {
    if (!w) assert.ok(!pointInPoly(X, Z, pts));
    for (let k = 2; k < pts.length; k += 2) {
      const x = pts[k-2] - X, z = pts[k-1] - Z, dx = pts[k] - X - x, dz = pts[k+1] - Z - z;
      const u = Math.max(0, Math.min(1, -(x*dx+z*dz) / (dx*dx+dz*dz || 1)));
      assert.ok(Math.hypot(x + u*dx, z + u*dz) > radius + (w || 0) / 2);
    }
  }
}
console.log('Gyeongju World: 54 pendulum seats and Peggy’s Carousel,', packed.index.length / 3, 'triangles.');
