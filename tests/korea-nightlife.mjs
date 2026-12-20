// Regional night life (public/traffic-ext/nightlife.js): on Friday and Saturday nights, until 01:00, the regional downtowns (Seomyeon,
// Dongseong-ro, Chungjang-ro, Eunhaeng-dong) keep their walking crowd near its early-evening level and run every taxi; taxi ranks there
// take fares faster. The day is the real KST weekday (__game.weekday overrides it, as here).
//  1. the night window by hour and weekday;
//  2. the walking crowd factor (public/npc/regional-crowd.js createRegionalCrowd) at Seomyeon and away from it, Friday against Wednesday;
//  3. real traffic manager on real Busan tiles at Seomyeon, 23:00: taxis running, Friday against Wednesday, other cars unchanged;
//  4. a taxi rank in the district takes more fares on a Friday night;
//  5. wiring.
// Run: node tests/korea-nightlife.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { nightTime, kstDay, createNightlife, NIGHT_SPOTS, NIGHT_PED } from '../public/traffic-ext/nightlife.js';
import { createRegionalCrowd, pedDensity } from '../public/npc/regional-crowd.js';
import { createTaxiRanks, nightTaxi } from '../public/traffic-ext/regional.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

// 1) night window
{
  const F = 5, S = 6, U = 0, W = 3, T4 = 4;
  const cases = [[F, 19, 0], [F, 20, 0.5], [F, 22, 1], [F, 23.9, 1], [S, 0.5, 1], [S, 1.25, 0.5], [S, 1.6, 0], [S, 23, 1], [U, 0.5, 1], [U, 22, 0], [W, 23, 0], [T4, 0.5, 0], [T4, 23, 0], [F, 0.5, 0]];
  for (const [d, h, w] of cases) assert.ok(Math.abs(nightTime(h, d) - w) < 1e-9, `day ${d} ${h}:00 -> ${w} (${nightTime(h, d)})`);
  assert.equal(kstDay(Date.UTC(2026, 11, 11, 14, 0)), 5, '23:00 KST on Friday 11 Dec 2026 is Friday');
  assert.equal(kstDay(Date.UTC(2026, 11, 11, 15, 30)), 6, 'and 00:30 KST is Saturday');
  console.log('[PASS] 1. Friday and Saturday 19:30 (full 20:30) to 01:00, gone by 01:30; other nights none');
}

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, '').replace(/^file:\/\/.*?\/public\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
// Seomyeon (Busan), in the night life district
const LAT = +(process.argv[2] || 35.1565), LON = +(process.argv[3] || 129.0590), X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const loaded = new Map();
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) { const a = loaded.get(tx + ',' + tz); if (a) yield* a; } },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
setTrafficMeta(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')));
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'night' }, hour: 23, weekday: 3 };
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0 };
const scene = new THREE.Scene();
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
const tick = async (n, dt = 1 / 30) => { for (let k = 0; k < n; k++) { T.update(dt, st.pos, null, null); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };
T.onTeleport(st.pos);
for (const k of full.keys()) loaded.set(k, full.get(k)); cc++;
await tick(30);

// 2) walking crowd
{
  const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz], C = createRegionalCrowd({ markets: [] }, toXZ), NL = createNightlife(toXZ);
  const out = [];
  for (const [name, la, lo] of NIGHT_SPOTS) {
    const [x, z] = toXZ(la, lo), fri = C.at(x, z, 23, 11, 5), wed = C.at(x, z, 23, 11, 3), sat1 = C.at(x, z, 0.5, 12, 6), far = C.at(x + 2000, z, 23, 11, 5);
    assert.equal(fri.night, name); assert.ok(Math.abs(fri.f - NIGHT_PED) < 1e-9 && Math.abs(sat1.f - NIGHT_PED) < 1e-9, `${name}: Friday 23:00 and Saturday 00:30 crowd at ${NIGHT_PED} of the peak`);
    assert.ok(Math.abs(wed.f - pedDensity(23)) < 1e-9 && wed.night === null && far.night === null && Math.abs(far.f - pedDensity(23)) < 1e-9, 'Wednesday and 2 km away unchanged');
    assert.ok(fri.cap(40) > wed.cap(40), 'more people allowed in view');
    out.push(`${name} ${fri.f.toFixed(2)}/${wed.f.toFixed(2)} (cap ${fri.cap(40)}/${wed.cap(40)})`);
    assert.equal(NL.at(x + 600, z, 23, 5).w > 0 && NL.at(x + 600, z, 23, 5).w < 1, true, 'fades past the district');
  }
  console.log('[PASS] 2. walking crowd at 23:00, Friday/Wednesday: ' + out.join(', '));
}

// 3) taxis in the traffic, Seomyeon 23:00
const count = () => { const a = T.agents.filter(q => q.active && !q.off); return { taxi: a.filter(q => q.kind === 'taxi').length, cars: a.filter(q => !q.isBus && q.kind !== 'taxi' && !q.police && !q.emg).length }; };
const runs = {};
for (const wd of [3, 5, 3]) {
  globalThis.__game.weekday = wd; let tx = 0, cs = 0;
  for (let k = 0; k < 120; k++) { await tick(30); if (k >= 20) { const c = count(); tx += c.taxi; cs += c.cars; } }
  runs[wd] = { taxi: tx / 100, cars: cs / 100 };
}
console.log(`[info] Seomyeon 23:00, average active over 100 s: Wednesday ${JSON.stringify(runs[3])}, Friday ${JSON.stringify(runs[5])}`);
assert.ok(runs[5].taxi >= runs[3].taxi * 1.6, 'about twice the taxis on a Friday night');
assert.ok(Math.abs(runs[5].cars - runs[3].cars) <= Math.max(3, runs[3].cars * 0.25), 'other cars as on any night');
console.log(`[PASS] 3. taxis running at Seomyeon 23:00: ${runs[5].taxi.toFixed(1)} on Friday against ${runs[3].taxi.toFixed(1)} on Wednesday (other cars ${runs[5].cars.toFixed(1)} / ${runs[3].cars.toFixed(1)})`);
T.dispose?.();

// 4) a taxi rank at Seomyeon
{
  const fares = wd => {
    globalThis.__game.weekday = wd; nightTaxi(X, Z, 23, O);
    const R = createTaxiRanks(), slots = []; for (let i = 0; i < 6; i++) slots.push([0, X, Z - i * 5.6, 0]);
    const crowd = []; for (let i = 0; i < 40; i++) crowd.push({ isCrowd: true, x: X - 6 - (i % 5) * 3, z: Z - 10 + (i / 5 | 0) * 4, y: 0 });
    let t = 0;
    const ctx = { side: () => 1, unseen: () => true, launch: () => true, capture: null, setSlot() {}, park() {}, stopIfOn() {}, nearCitizen: (x, z, r) => crowd.find(a => !a.ab && !a.st && Math.hypot(a.x - x, a.z - z) < r) || null, ktx: () => [], pnow: () => t };
    R.set(slots, ctx);
    for (; t < 600; t += 0.1) { R.frame(0.1, t, ctx); for (const a of crowd) if (a.st && !a.ab) { const dx = a.st.x - a.x, dz = a.st.z - a.z, d = Math.hypot(dx, dz), s = Math.min(d, 0.13); if (d > 1e-6) { a.x += dx / d * s; a.z += dz / d * s; } } }
    return R.stats;
  };
  const w = fares(3), f = fares(5);
  assert.ok(f.departs >= w.departs + 3 && f.boosted > 0, `more fares on a Friday night (${f.departs} against ${w.departs})`);
  console.log(`[PASS] 4. taxi rank at Seomyeon, 10 min at 23:00: ${f.departs} fares on Friday, ${w.departs} on Wednesday`);
}

// 5) wiring
{
  const ix = fs.readFileSync(path.join(ROOT, 'src/traffic/index.js'), 'utf8'), npc = fs.readFileSync(path.join(ROOT, 'public/npc/npc.js'), 'utf8');
  assert.match(ix, /const dnT = (?:north \? dn \* \.3 : )?\(krN && RX\?\.nightTaxi \? Mmax\(dn, RX\.nightTaxi\(px, pz, rushH, manifest\.origin\)\) : dn\) \* \(RX\?\.taxiWx \? RX\.taxiWx\(wd\)\.s : 1\)( \* \(krN && RX\?\.taxiSido[^;]*\))?;/);
  assert.match(ix, /% 1(?: >|,) \(ag\.kind === 'taxi' \? dnT : dn\)( \* \([^;]*plK\))?[; ]/);
  assert.match(npc, /night: rc\.night, nightW: rc\.nightW/);
  assert.match(npc, /getUTCDate\(\), weekday\(\)[,)]/, 'citizens pass the real weekday');
  assert.match(npc, /sim\?\.gen \| 0\}:\$\{weekday\(\)\}[:`]/, 'a weekday change re-plans the crowd');
  console.log('[PASS] 5. traffic runs the night taxis, citizens report the night (countInView().regional.night)');
}
delete globalThis.__game.weekday;
console.log('=== KOREA NIGHTLIFE TESTS PASSED ===');
