// Urban expressway rush hour (public/traffic-ext/regional.js isOnRamp, rampHead, RAMP_*; hooks in src/traffic/index.js: ramp marking
// after the regional graph merge, pickSpawnEdge, spawnAgent queue starts, the merge hold in advanceAgentSpeed), on the real regional
// tiles (harness of tests/korea-rush-queues.mjs, offline; each place in a child run of this file) at Daegu Sincheon-daero and the Busan
// urban expressway:
//  0. the constants and the on-ramp test on made-up edges;
//  1, 2. per place: on-ramps found; at 08:00 (a Wednesday) more cars stand in queues on the on-ramps than at 13:00, the longest ramp
//     queue 3 cars or more, cars still leave the ramps onto the expressway (released), and the expressway edges at the merges are slower.
// Run: node tests/regional-expressway-ramps.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);


const RX = await import(new URL('../public/traffic-ext/regional.js', import.meta.url).href);
if (!process.argv[2]) {
  assert.ok(RX.RAMP_W < RX.RAMP_MAIN_W && RX.RAMP_HEAD > 0 && RX.RAMP_SPAWN > 0 && RX.RAMP_SPAWN <= 1 && RX.RAMP_JW > 0 && RX.RAMP_JW <= 1, 'constants');
  const ed = (u, v, c, w, dx, dz, L = 80) => ({ u, v, c, w, L, dx0: dx, dz0: dz, dx1: dx, dz1: dz });
  assert.ok(RX.isOnRamp(ed(1, 2, 1, 8, 0.8, 0.6), ed(2, 3, 1, 26, 1, 0)), 'a slip road merging the same way is an on-ramp');
  assert.ok(!RX.isOnRamp(ed(1, 2, 1, 8, 0, 1), ed(2, 3, 1, 26, 1, 0)), 'a side road meeting at a right angle is not');
  assert.ok(!RX.isOnRamp(ed(1, 2, 1, 20, 1, 0), ed(2, 3, 1, 26, 1, 0)) && !RX.isOnRamp(ed(1, 2, 3, 8, 1, 0), ed(2, 3, 1, 26, 1, 0)) && !RX.isOnRamp(ed(1, 2, 1, 8, 1, 0), ed(2, 3, 2, 26, 1, 0)), 'wide, minor, or onto a non-c1 road: not');
  assert.ok(!RX.isOnRamp(ed(1, 2, 1, 8, 1, 0, 10), ed(2, 3, 1, 26, 1, 0)), 'too short: not');
  assert.equal(RX.rampHead(0.2), 0); assert.equal(RX.rampHead(1), RX.RAMP_HEAD);
  console.log(`[PASS] 0. RAMP_W ${RX.RAMP_W}, RAMP_MAIN_W ${RX.RAMP_MAIN_W}, RAMP_HEAD ${RX.RAMP_HEAD} s, RAMP_SPAWN ${RX.RAMP_SPAWN}, RAMP_JW ${RX.RAMP_JW}`);
  const me = fileURLToPath(import.meta.url);
  let i = 0;
  // Daegu: beside the Sincheon-daero on-ramp the rebuilt regional roads carry (543 m slip road, 320 m away). At the earlier spot
  // (35.8630, 128.6110) the nearest slip roads are now 790 m and more away, outside the range cars run in, and no ramp car was ever seen
  // Busan: keep both merge ends inside the 420 m spawn radius. At 35.1915 the midpoints were near, but the merges were 704 and 743 m away.
  for (const [name, la, lo] of [['Daegu Sincheon-daero', 35.8546, 128.6033], ['Busan urban expressway', 35.1950, 129.1160]]) {
    i++;
    const r = spawnSync(process.execPath, [me, String(la), String(lo)], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const line = (r.stdout || '').split('\n').find(l => l.startsWith('{"ramps"'));
    assert.ok(line, `${name}: child run (${r.status}) ${(r.stderr || '').slice(-600)}`);
    const { ramps, out } = JSON.parse(line), a = out[13], b = out[8];
    console.log(`[info] ${name}: ${ramps} on-ramps; 13:00 ${a.stand.toFixed(1)} standing on on-ramps (longest ${a.longest}), ${a.rel} released, merge speed ${a.sp.toFixed(1)} m/s (${a.nM}); 08:00 ${b.stand.toFixed(1)} (longest ${b.longest}), ${b.rel} released, ${b.sp.toFixed(1)} m/s (${b.nM})`);
    assert.ok(ramps >= 2, `${name}: on-ramps found (${ramps})`);
    assert.ok(b.stand > a.stand + 1 && b.longest >= 3, `${name}: on-ramp queues at 08:00 (${b.stand.toFixed(1)} against ${a.stand.toFixed(1)}, longest ${b.longest})`);
    assert.ok(b.rel >= 2, `${name}: cars still merge at 08:00 (${b.rel})`);
    assert.ok(!(b.nM > 5 && a.nM > 5) || b.sp < a.sp, `${name}: slower at the merges at 08:00 (${b.sp.toFixed(1)} against ${a.sp.toFixed(1)})`);
    console.log(`[PASS] ${i}. ${name}`);
  }
  process.exit(0);
}
const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};

const LAT = +process.argv[2], LON = +process.argv[3], X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
assert.ok(nRoads > 500, `real near chunks carry city roads (${nRoads})`);
const order = [...full.keys()].sort((a, b) => { const d = k => { const [x, z] = k.split(',').map(Number); return (x - ctx) ** 2 + (z - ctz) ** 2; }; return d(a) - d(b); });

const loaded = new Map();
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const trafficMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(trafficMeta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, weekday: 3 }; // a Wednesday: the weekday rush curve (weekends, holidays: tests/korea-weekend-traffic.mjs)
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
// regional stops as public/props-ext/korea-stops.js hands them over (scene.userData.xs within 1.5 km, real public/korea/bs_*.json tiles)
const scene = new THREE.Scene(), xs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
  const [gx, gz] = f.slice(3, -5).split('_').map(Number);
  if (Math.abs(gx * 16000 + 8000 - X) > 10000 || Math.abs(gz * 16000 + 8000 - Z) > 10000) continue;
  for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
}
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);



const frame = () => T.update(1 / 30, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = 1;
for (const k of order) loaded.set(k, full.get(k)); cc++;
const out = {};
for (const h of [13, 8]) {
  globalThis.__game = { hour: h, weekday: 3 };
  for (const a of T.agents) if (a.active && a.edge?.kr) a.respawn = 1;
  for (let k = 0; k < 900; k++) { frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1)); }
  let stand = 0, n = 0, longest = 0, rel = 0, spM = 0, nM = 0;
  const was = new Map();
  // Five minutes: in one minute the Busan queue was 1.6 to 18.6 cars, by when the minute began (the same streets, warmed up 900 to 1,350 frames)
  for (let k = 0; k < 9000; k++) {
    frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1));
    for (const a of T.agents) {
      if (!a.active) continue;
      const e = a.edge, p = was.get(a);
      if (p && p.jr && e !== p && e?.c === 1 && e.w >= RX.RAMP_MAIN_W) rel++;
      was.set(a, e);
      if (k % 15 || !e?.kr) continue;
      if (e.jr && a.motion[1] < 0.5) stand++;
      if (e.c === 1 && e.w >= RX.RAMP_MAIN_W && e.jw >= RX.RAMP_JW - 1e-6) { spM += a.motion[1]; nM++; }
    }
    if (k % 15 === 0) { n++; const q = new Map(); for (const a of T.agents) if (a.active && a.edge?.jr && a.motion[1] < 0.5) q.set(a.edge, (q.get(a.edge) || 0) + 1); for (const v of q.values()) longest = Math.max(longest, v); }
  }
  out[h] = { stand: stand / n, longest, rel, sp: nM ? spM / nM : 0, nM };
}
console.log(JSON.stringify({ ramps: T.graph.edges.filter(e => e.jr && !e.dead).length, out }));
process.exit(0);
