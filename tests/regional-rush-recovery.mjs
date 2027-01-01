// Rush hour in Seomyeon. A slow startup and a fast device afterwards bring extra cars
// into already full queues. Keep the same place, simulated times and budget as perf-guard-regional.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, createTrafficManager } from '../src/traffic/index.js';
import { extraShare } from '../public/traffic-ext/regional.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const json = file => JSON.parse(fs.readFileSync(path.join('public', file), 'utf8'));
const manifest = json('chunks/manifest.json'), O = manifest.origin, cell = n => Math.floor(n / CHUNK_SIZE);
const x = (129.0590 - O.lon) * O.kx, z = (O.lat - 35.1565) * O.kz;
globalThis.fetch = async url => {
  const s = String(url).replace(/^file:\/\/.*?\/public\//, '').replace(/^\.?\//, ''), file = path.join('public', s);
  if (s.includes('://') || !fs.existsSync(file)) return { ok: false, status: 404 };
  const b = fs.readFileSync(file);
  return { ok: true, status: 200, json: async () => JSON.parse(b), text: async () => b.toString(),
    arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
};
const korea = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await korea.readyP;
const roads = new Map();
for (let j = cell(z) - 1; j <= cell(z) + 1; j++) for (let i = cell(x) - 1; i <= cell(x) + 1; i++) {
  const chunk = decodeChunk((await korea.buildChunk(i, j)).raw);
  roads.set(i + ',' + j, chunk.roads.map(q => {
    const pts = [];
    for (let k = 0; k < q.pts.length; k += 2) pts.push([q.pts[k], q.pts[k + 1]]);
    return { c: q.c, w: q.w, f: q.flags, o: q.flags >> 1 & 1, bridge: !!(q.flags & 1), pts };
  }));
}
const streamer = {
  korea, committedCount: 2, roadSegsAround: () => [],
  *roadWaysAround(px, pz, r) {
    for (let j = cell(pz - r); j <= cell(pz + r); j++) for (let i = cell(px - r); i <= cell(px + r); i++) yield* roads.get(i + ',' + j) || [];
  },
};
globalThis.__game = { hour: 8.2, weekday: 5, env: { tod: 'day' } };
const st = { pos: new THREE.Vector3(x, 0, z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0 };
setTrafficMeta(json('data/traffic-meta.json'));
await loadTrafficPack('models/traffic-pack.fmb');
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0,
  coll, st, streamer, busLines: json('data/world-static.json').busLines });
await T.readySignals;
T.onTeleport(st.pos);

// Sample the real controller before the drive. Supply frame time deterministically,
// without inheriting the speed of this machine or altering the guard's own sampling.
const share = extraShare(), schedule = [];
globalThis.document = {};
for (let i = 0; i < 1500; i++) schedule.push(share(1 / 30, i < 31 ? 4 : 1, 1, false, () => 16));
delete globalThis.document;
assert.ok(schedule[599] > 0 && schedule[599] < 1 && schedule[1499] === 1);
const prior = new Map(), drove = new Set(), crossed = new Set();
let base, first, churn = 0;
for (let i = 0; i < 1500; i++) {
  globalThis.__koopTrafficX = schedule[i];
  T.update(1 / 30, st.pos, null, null);
  if (i === 599) {
    base = T.stats().perf.spawns;
    first = T.agents.filter(a => a.xtra && a.active).length;
  }
  if (i >= 599) for (const a of T.agents) if (a.xtra) {
    const p = prior.get(a), same = p && a.active && a.spawnN === p.n;
    if (p?.fresh && !same) churn++;
    if (!a.active) { prior.delete(a); continue; }
    if (!same) { prior.set(a, { fresh: i > 599, n: a.spawnN, edge: a.edge, x: a.motion[4], z: a.motion[6] }); continue; }
    p.fresh = false;
    if (Math.hypot(a.motion[4] - p.x, a.motion[6] - p.z) > 20) drove.add(a);
    if (a.edge !== p.edge && p.edge.v === a.edge.u) crossed.add(a);
    p.edge = a.edge;
  }
  if (i % 30 === 29) {
    await new Promise(r => setTimeout(r, 1));
    if (i < 600) await new Promise(r => setTimeout(r, 20));
  }
}
const spawns = T.stats().perf.spawns - base, last = T.agents.filter(a => a.xtra && a.active).length;
delete globalThis.__koopTrafficX;
T.dispose();
console.log('[regional-rush-recovery]', { first, last, churn, spawns, moving: drove.size, crossed: crossed.size });
assert.ok(last > first && drove.size && crossed.size, 'extra cars join traffic, travel and reach the next road');
assert.equal(churn, 0, 'a just-placed extra must not be recycled on its very next turn');
assert.ok(spawns <= 6 * 30, `car (re)spawns ${spawns} in 30 s`);
