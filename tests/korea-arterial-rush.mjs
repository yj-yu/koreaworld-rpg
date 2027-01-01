import { sampled } from './helpers/coverage.mjs';
// Evening rush on the big arterials of Ulsan, Changwon and Daejeon (public/traffic-ext/regional.js ARTS, jamArterial, artCity,
// ART_JW, ART_SPAWN and the new JAMS junctions; hooks in src/traffic/index.js: e.ja, krJA, jamA). Lead request: at 18 to 19 h the
// big arterials there should be denser and slower, with brake lights in the queues at the signals. Before, congestion existed only
// at Seomyeon, Banwoldang and Dunsan.
// Real public/korea tiles, offline (harness of tests/korea-rush-queues.mjs), a Wednesday. Each site in its own process, 7 x 7 near
// chunks, player at the site; arterial = a regional c1/c2 edge 14 m or wider. The sites are on arterials away from every junction
// zone, so only the arterial weight acts there:
//  0. constants, city areas, and the new junction points (zone weight 1 at each, inside its city);
//  1. at 18:00 against 13:00 on the arterials: slower (mean speed under 0.8x), more cars standing within 60 m of a stop line
//     (at least 1.5x and 4 or more), more cars with brake lights on (at least 1.3x);
//  2. denser: more cars per km of arterial at 18:00 than at 13:00.
// Run: node tests/korea-arterial-rush.mjs   (all sites; node tests/korea-arterial-rush.mjs <lat> <lon> <name> runs one)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const SITES = [['35.5450', '129.3250', 'Ulsan Taehwa-ro'], ['35.2400', '128.6600', 'Changwon Wonidaero'], ['36.3555', '127.3700', 'Daejeon Gyeryong-ro']];
const ROOT = process.cwd();
const RX = await import(new URL('../public/traffic-ext/regional.js', import.meta.url).href);
if (!process.argv[2]) {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
  const xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
  assert.ok(RX.ART_JW > 0 && RX.ART_JW < 1 && RX.ART_SPAWN > 0 && RX.ART_SPAWN <= RX.JAM_SPAWN, 'constants');
  for (const [nm, la, lo] of [['Gongeoptap', 35.53274, 129.30948], ['Samsan', 35.53929, 129.33938], ['Changwon', 35.22636, 128.68223], ['Seodaejeon', 36.32247, 127.41252]]) {
    const [x, z] = xz(la, lo);
    assert.ok(RX.JAMS.some(J => J[0] === nm), nm);
    assert.equal(RX.jamZone(x, z, O), 1, nm + ' zone');
    assert.ok(RX.artCity(x, z, O) > 0, nm + ' in its city area');
  }
  for (const [la, lo, nm] of SITES) { const [x, z] = xz(+la, +lo); assert.equal(RX.jamZone(x, z, O), 0, nm + ' away from the junction zones'); assert.ok(RX.artCity(x, z, O) > 0, nm + ' city'); }
  const [sx, sz] = xz(35.1578, 129.0597);
  assert.equal(RX.artCity(sx, sz, O), 0, 'Seomyeon is not an arterial city (its junction zone only)');
  assert.equal(RX.jamArterial(xz(35.545, 129.325)[0], xz(35.545, 129.325)[1], 3, 20, O), 0, 'c3 roads keep free flow');
  assert.equal(RX.jamArterial(xz(35.545, 129.325)[0], xz(35.545, 129.325)[1], 2, 10, O), 0, 'narrow c2 roads keep free flow');
  console.log(`[PASS] 0. ART_JW ${RX.ART_JW}, ART_SPAWN ${RX.ART_SPAWN}; 4 new junctions in their city areas; sites off the junction zones`);
  const { execFileSync } = await import('node:child_process');
  for (const s of sampled ? SITES.slice(0, 1) : SITES) {
    const o = execFileSync(process.execPath, [process.argv[1], ...s], { encoding: 'utf8', maxBuffer: 1 << 26 });
    process.stdout.write(o.split('\n').filter(l => /^\[(info|PASS)\]/.test(l)).join('\n') + '\n');
  }
  console.log('=== KOREA ARTERIAL RUSH TESTS PASSED ===');
  process.exit(0);
}

const { CHUNK_SIZE, decodeChunk } = await import('../src/chunk-format.js');
const { createKoreaStreamer } = await import('../src/korea-stream.js');
const { setTrafficMeta } = await import('../src/props/streetlights.js');
const { loadTrafficPack } = await import('../src/fleet/models.js');
const { createTrafficManager } = await import('../src/traffic/index.js');
await import('../scripts/lib/world-static.mjs');
await import('../scripts/lib/han-river.mjs');
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const LAT = +process.argv[2], LON = +process.argv[3], NAME = process.argv[4] || `${LAT}, ${LON}`, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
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
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
setTrafficMeta(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
globalThis.__game = { env: { tod: 'noon' }, weekday: 3 };
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const scene = new THREE.Scene();
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
const frame = () => T.update(1 / 30, st.pos, null, null);
st.pos.set(X, 0, Z); T.onTeleport(st.pos);
for (const k of full.keys()) loaded.set(k, full.get(k)); cc++;
globalThis.__game = { hour: 13, weekday: 3 };
for (let k = 0; k < 60; k++) { frame(); if (k % 10 === 0) await new Promise(r => setTimeout(r, 20)); }
const art = e => e?.kr && e.c >= 1 && e.c <= 2 && e.w >= 14;
const onArt = a => a.active && !a.isBus && !a.hw && !a.police && !a.emg && art(a.edge) && Math.hypot(a.motion[4] - X, a.motion[6] - Z) < 600;
const res = {};
for (const h of [13, 18]) {
  globalThis.__game = { hour: h, weekday: 3 };
  let samples = 0, v = 0, n = 0, line = 0, brk = 0, km = 0;
  for (let k = 0; k < 150 * 30; k++) {
    frame(); if (k % 30 === 0) await new Promise(r => setTimeout(r, 1));
    if (k < 60 * 30 || k % 15) continue;
    samples++;
    let L = 0;
    for (const e of T.graph.edges) if (art(e) && !e.dead && Math.hypot(e.mx - X, e.mz - Z) < 600) L += e.L;
    km += L / 1000;
    for (const a of T.agents) if (onArt(a)) { n++; v += a.motion[1]; if (a.brk) brk++; if (a.edge.el >= 0 && a.motion[1] < 0.5 && a.edge.L - a.motion[0] < 60) line++; }
  }
  res[h] = { v: n ? v / n : NaN, cars: n / samples, line: line / samples, brk: brk / samples, dens: km ? n / km : 0 };
  console.log(`[info] ${NAME} ${h}:00: ${res[h].cars.toFixed(1)} cars on the arterials within 600 m (${res[h].dens.toFixed(1)} per km), mean speed ${res[h].v.toFixed(1)} m/s, ${res[h].line.toFixed(1)} standing within 60 m of a stop line, ${res[h].brk.toFixed(1)} with brake lights on`);
}
const a = res[13], b = res[18];
assert.ok(a.cars > 3, `${NAME}: cars on the arterials at 13:00 (${a.cars.toFixed(1)})`);
assert.ok(b.v < a.v * 0.8, `${NAME}: slower at 18:00 (${b.v.toFixed(1)} against ${a.v.toFixed(1)} m/s)`);
assert.ok(b.line >= 4 && b.line > a.line * 1.5, `${NAME}: queues at the signals at 18:00 (${b.line.toFixed(1)} against ${a.line.toFixed(1)})`);
assert.ok(b.brk > a.brk * 1.3, `${NAME}: brake lights in the queues at 18:00 (${b.brk.toFixed(1)} against ${a.brk.toFixed(1)})`);
console.log(`[PASS] ${NAME} 1. slower, queued at the signals, brake lights on at 18:00`);
assert.ok(b.dens > a.dens * 1.15, `${NAME}: denser at 18:00 (${b.dens.toFixed(1)} against ${a.dens.toFixed(1)} cars per km)`);
console.log(`[PASS] ${NAME} 2. denser at 18:00`);
