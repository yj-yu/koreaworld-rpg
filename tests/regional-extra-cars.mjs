// More cars in the cities outside Seoul and on phones (src/traffic/index.js TR_X, LOW_X, exK; public/traffic-ext/regional.js extraK, extraShare).
// Until 2026-12-28 the extra slots ran in Seoul on a computer only: at a weekday noon 83 vehicles drove round Seomyeon Station in Busan
// (49 on a phone) where 312 did round Gangnam Station.
// The real roads of Seomyeon and of the small town of Boseong, built offline from public/korea.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { EXTRA_MAX, extraK, extraShare } from '../public/traffic-ext/regional.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

// 1) Where: most in a dense city, few in a county town, none in the countryside, fewer while the rush hour queues stand.
assert.equal(extraK(1, 1), EXTRA_MAX);
assert.ok(extraK(1, .4) > .6 * EXTRA_MAX && extraK(1, .4) < .8 * EXTRA_MAX, 'a middling city');
assert.ok(extraK(1, .007) < .1 * EXTRA_MAX, 'a county town');
assert.equal(extraK(.3, 1), 0, 'few roads');
assert.equal(extraK(1, 0), 0, 'population not read yet');
assert.ok(extraK(1, 1, 1) < .35 * EXTRA_MAX && extraK(1, 1, 1) > .25 * EXTRA_MAX, 'rush hour');

// 2) When, on a phone: only with a steady 60 frames a second and a cheap traffic step.
{
  const had = 'document' in globalThis; globalThis.document ??= {};
  const run = (f, ms, frame, secs) => { let k; for (let i = 0; i < secs * 10; i++) k = f(.1, ms, 1, true, () => frame); return k; };
  const f = extraShare();
  assert.equal(run(f, 1, 16.7, 12), 1, 'a phone at 60 frames a second gets them');
  assert.ok(run(f, 2.7, 16.7, 2) < .7, 'they go when the traffic step costs over 2.5 ms');
  assert.equal(run(extraShare(), 1, 33.3, 12), 0, 'a phone at 30 frames a second keeps its base fleet');
  if (!had) delete globalThis.document;
}

// 3) The streets themselves.
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
globalThis.fetch = async url => {
  const s = String(url).split('?')[0].replace(/^file:\/\/.*?\/public\//, '').replace(/^\.?\//, ''), f = path.join('public', s);
  if (s.includes('://') || !fs.existsSync(f)) return { ok: false, status: 404 };
  const b = fs.readFileSync(f);
  return { ok: true, status: 200, json: async () => JSON.parse(b), text: async () => b.toString(), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
};
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const wide = r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; };
async function town(lat, lon) {
  const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz, cell = v => Math.floor(v / CHUNK_SIZE), ways = new Map();
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const c = await kr.buildChunk(cell(x) + i, cell(z) + j); if (c?.raw) ways.set(`${cell(x) + i},${cell(z) + j}`, decodeChunk(c.raw).roads.map(wide)); }
  return { x, z, streamer: { committedCount: 1, roadSegsAround: () => [], *roadWaysAround(x, z, r) { for (let i = cell(x - r); i <= cell(x + r); i++) for (let j = cell(z - r); j <= cell(z + r); j++) yield* ways.get(`${i},${j}`) || []; } } };
}
async function traffic({ x, z, streamer }, share, low = false) {
  globalThis.__koopTrafficX = share; globalThis.innerHeight = 900;
  const cam = new THREE.PerspectiveCamera(60, low ? .46 : 1.6, .3, 3000); cam.position.set(x, 1.7, z); cam.rotation.y = Math.PI; cam.updateMatrixWorld();
  globalThis.__game = { hour: 12, weekday: 3, month: 11, env: { tod: 'noon' }, camera: cam };
  const st = { pos: new THREE.Vector3(x, 0, z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, isLowSpec: () => low });
  await T.readySignals; T.onTeleport(st.pos);
  return { T, st, cam };
}
async function drive(town, share, low) {
  const { T, st } = await traffic(town, share, low);
  const still = new Map(); let n = 0, v = 0, stood = 0, arriving = 0;
  for (let i = 0; i < 150 * 30; i++) {
    if (i % 30 === 0) await new Promise(r => setImmediate(r));
    T.update(1 / 30, st.pos, null, null);
    if (i % 30) continue;
    // A delayed regional graph can arrive after the teleport has finished.
    // Count the first ten seconds too, before an excess fleet has time to leave.
    if (i < 10 * 30) arriving = Math.max(arriving, T.agents.filter(a => a.active).length);
    for (const a of T.agents) { const t = a.active && a.edge && a.motion[1] < .3 && !(a.motion[2] > 0) ? (still.get(a) || 0) + 1 : 0; still.set(a, t); if (i >= 60 * 30 && t > 90) stood++; }
    if (i >= 60 * 30) for (const a of T.agents) if (a.active) { n++; v += a.motion[1]; }
  }
  T.dispose();
  return { arriving, cars: n / 90, kmh: v / n * 3.6, stood: stood / 90 };
}
const busan = await town(35.1578, 129.0597), boseong = await town(34.7714, 127.0800);
// Move before the first regional roads have finished filling their empty slots (six seconds).
// A valid departure may subsequently retire. Check only the tick in which a car is placed.
async function quickTransfer() {
  const streamer = { ...busan.streamer };
  const { T, st, cam } = await traffic({ ...busan, streamer }, 1);
  const extras = T.agents.filter(a => a.xtra);
  for (let i = 0; i < 109; i++) {
    if (i % 30 === 0) await new Promise(r => setImmediate(r));
    T.update(1 / 30, st.pos, null, null);
  }
  assert.ok(extras.some(a => a.active), 'the outgoing city has active extra traffic');
  streamer.roadWaysAround = boseong.streamer.roadWaysAround;
  streamer.committedCount++;
  st.pos.set(boseong.x, 0, boseong.z);
  cam.position.set(st.pos.x, 1.7, st.pos.z); cam.updateMatrixWorld();
  T.onTeleport(st.pos);
  const last = extras.map(a => a.spawnN || 0);
  let placed = 0, surplus = 0;
  for (let i = 0; i < 58; i++) {
    if (i % 30 === 0) await new Promise(r => setImmediate(r));
    T.update(1 / 30, st.pos, null, null);
    for (const [j, a] of extras.entries()) {
      if (a.active && a.spawnN > last[j]) {
        placed++;
        if (a.off) surplus++;
      }
      last[j] = a.spawnN || 0;
    }
  }
  T.dispose();
  assert.ok(placed > 0, 'Boseong still gets its own extra traffic');
  assert.equal(surplus, 0, 'a new arrival must fit the destination on its first tick');
}
await quickTransfer();
const base = await drive(busan, 0), full = await drive(busan, 1), phone0 = await drive(busan, 0, true), phone = await drive(busan, 1, true), rural0 = await drive(boseong, 0), rural = await drive(boseong, 1);
const say = r => `${r.cars.toFixed(0)} vehicles at ${r.kmh.toFixed(1)} km/h, ${r.stood.toFixed(2)} standing over 90 s`;
console.log(`[regional-extra-cars] Seomyeon ${say(base)} -> ${say(full)}; phone ${say(phone0)} -> ${say(phone)}; Boseong ${say(rural0)} -> ${say(rural)}`);
assert.ok(full.cars > base.cars * 1.9, 'Seomyeon carries far more cars');
assert.ok(phone.cars > phone0.cars * 1.6, 'on a phone too');
assert.ok(rural.arriving < rural0.cars * 1.5, `Boseong starts within its local limit, peak ${rural.arriving}`);
assert.ok(rural.cars < rural0.cars * 1.5, 'Boseong stays a quiet town');
assert.ok(full.kmh > 15 && phone.kmh > 15, 'and they still flow');
// A lorry just past a junction waited for the car behind it and closed the road for good (aheadLimit): 0.6 to 2.3 on average.
assert.ok(full.stood < .5, 'hardly anybody stands for long');
console.log('[PASS] more cars in the regional cities and on phones');
process.exit(0);
