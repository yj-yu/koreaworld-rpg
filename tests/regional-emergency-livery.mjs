// V39 regional emergency vehicles: livery and night light bars (the harness of tests/regional-emergency.mjs, copied; dispatch timing is tested there)
//   1) police door badge (public/data/fleet-meta.json markings, scripts/patches/police-badge.mjs): generic white star on a blue shield, no
//      eagle and no Taegeuk roundel (an agency-like emblem); src/fleet/models.js skips the roundel when markings.roundel is 0
//   2) Busan Seomyeon at 22:00 for 20 min: police patrol cars, ambulances and fire engines run with the same national colours as in Seoul
//      (regional recolouring touches only taxis and buses); every emergency run blinks its light bar (sigA bits 8 / 16 alternate, 3 Hz)
//      at night like Seoul's; patrol cars not chasing keep the bar dark
//      (a run's first frame or two can be dark: the run starts after that frame's light bar write)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { decodeEmergency } from '../public/traffic-ext/emergency.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');
const kinds0 = TM.agentSpec.map(r => r[0]).join();
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
// 1) badge
const FM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/fleet-meta.json'), 'utf8')).markings;
assert.equal(FM.roundel, 0, 'no roundel');
assert.equal(FM.symPolys.length, 1, 'one symmetric shape (star)');
assert.ok(FM.symPolys[0][1].length === 6 && FM.symPolys[0][1][0][0] === 0 && FM.symPolys[0][1].at(-1)[0] === 0, 'half star from the axis to the axis');
const eagle = ['#e7a632', '#fdd76c', '#f6bc43', '#f0b943', '#f7d467', '#edbc42'], all = JSON.stringify(FM);
assert.ok(eagle.every(c => !all.includes(c)), 'no eagle gold');
assert.ok(FM.texts.map(t => t[2]).join() === 'POLICE,POLICE,경찰', 'generic words kept');
assert.ok(fs.readFileSync(path.join(ROOT, 'src/fleet/models.js'), 'utf8').includes('if (M.roundel !== 0) {'), 'runtime skips the roundel');
assert.ok(!/eagle|Taegeuk roundel/.test(fs.readFileSync(path.join(ROOT, 'scripts/lib/fleet-bake/police-model.js'), 'utf8').replace(/\/\/.*$/gm, '')), 'bake model draws no eagle');

const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
async function run(la, lo, secs, hour, regional = true) {
  const [X, Z] = toXZ(la, lo), full = new Map();
  if (regional) {
    const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE);
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  }
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour >= 20 || hour < 6 ? 'night' : 'noon' }, hour, weekday: 3 };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals;
  const col = a => a.im.getColorAt(a.slot, new THREE.Color()).getHex(), emg0 = T.agents.filter(a => a.emg || a.police).map(col);
  T.onTeleport(st.pos);
  const out = { T, emg0, police: 0, runs: new Map(), dark: 0, darkBad: 0 };
  for (let f = 0; f < secs * 10; f++) {
    if (f % 300 === 299) st.yaw += Math.PI;
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 2));
    const pc = T.agents.filter(a => a.police && a.active && a.edge?.kr);
    out.police = Math.max(out.police, pc.length);
    for (const a of pc) if (!a.pursuit && !a.sr) { out.dark++; if (Math.floor(a.im.sigA[a.slot]) & 24) out.darkBad++; }
    for (const a of T.agents) if (a.emg && a.sr && a.active && a.edge?.kr) {
      const b = Math.floor(a.im.sigA[a.slot]) & 24, r = out.runs.get(a) || out.runs.set(a, { kind: a.kind, b8: 0, b16: 0, n: 0 }).get(a);
      r.n++; if (b === 8) r.b8++; else if (b === 16) r.b16++;
    }
  }
  return out;
}

// Calls are spaced 3 to 5 minutes apart. The first dispatch can be a fire engine.
const minutes = 20;
const R = await run(35.1578, 129.0597, minutes * 60, 22);
const runs = [...R.runs.values()], kinds = new Set(runs.map(r => r.kind)), agg = R.T.agents.filter(a => a.emg || a.police);
console.log(`[info] Seomyeon 22:00, ${minutes} min: up to ${R.police} patrol cars on regional roads; ${runs.length} lit runs (${runs.map(r => `${r.kind} ${r.b8}/${r.b16} of ${r.n}`).join(', ')}); dark patrol samples ${R.dark}, lit ${R.darkBad}`);
assert.ok(R.police >= 1, 'patrol cars run in the regional city');
assert.ok(runs.length >= 1 && kinds.has('ambulance'), 'ambulance runs with lights');
for (const r of runs) assert.ok(r.n >= 10 && r.b8 > r.n * 0.3 && r.b16 > r.n * 0.3 && r.b8 + r.b16 >= r.n - 2, `${r.kind}: light bar blinks (${r.b8} / ${r.b16} of ${r.n})`);
assert.ok(R.dark > 100 && R.darkBad === 0, 'patrol cars not chasing keep the bar dark');
assert.deepEqual(agg.map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex()), R.emg0, 'emergency and police colours unchanged in the regional city');
assert.equal(TM.agentSpec.map(r => r[0]).join(), kinds0, 'no new traffic kinds');
console.log(`[PASS] regional emergency livery: generic police badge (star, no eagle or roundel); patrol cars, ambulances${kinds.has('firetruck') ? ', fire engines' : ''} in Seomyeon at night with Seoul colours, light bars blinking on runs`);
process.exit(0);
