// 길 등급 법정 속도 (public/traffic-ext/regional.js legalKmh, edgeLimits; src/traffic/index.js 도로망 만들 때, carjack/street-traffic.js flow): 지방 차는 모두
// 등급별 자유 속도(carjack/street-traffic.js FREE)로 달려 고속도로 80, 읍내 큰길 68 km/h 근처였다. 도로교통법 시행규칙 제19조:
// 고속도로 100, 시가지 밖 국도 60~80, 시가지 50 (e.vl, 운전 중 제한속도 표시도).
// Run: node tests/road-speed-limits.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager, setFleetSpecs } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
globalThis.fetch = async url => { const u = String(url), s = u.startsWith('file:') ? '' : u.replace(/^\.?\//, ''), fp = u.startsWith('file:') ? new URL(u) : path.join(ROOT, 'public', s); if (!s.includes('../') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } return { ok: false, status: 404 }; };
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p }); await kr.readyP;
const loaded = new Map(); let cc = 1;
const streamer = { get committedCount() { return cc; }, *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* (loaded.get(tx + ',' + tz) || []); }, roadSegsAround: () => [] };
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'))); await loadTrafficPack('models/traffic-pack.fmb');
const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
setFleetSpecs(ws.fleetSpecs);
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3 };
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals; T.update(1/30, st.pos, null, null);

const { topSpeed } = await import('../public/traffic-ext/rush.js');
const { legalKmh, edgeLimits, LEGAL_KMH, edgeRadius, curveKmh } = await import('../public/traffic-ext/regional.js');
{ const pts = []; for (let k = 0; k <= 30; k++) { const a = k * 5 / 50; pts.push(50 * Math.sin(a), 50 * (1 - Math.cos(a))); }
  assert.ok(Math.abs(edgeRadius(pts) - 50) < 2 && Math.abs(curveKmh(50) - 35.6) < 0.5, 'a 50 m ramp curve: 36 km/h (5.04 sqrt(R))');
  const e = [{ c: 1, w: 8, L: 150, mx: 0, mz: 0, pts }]; edgeLimits(e); assert.ok(Math.abs(e[0].vc * 3.6 - 35.5) < 1 && Math.round(e[0].vl * 3.6) === 60, 'the curve speed below the open-road 60 (the sign still says 60)'); }
assert.equal(legalKmh(0, 20, 0, true), 100, 'expressway');
assert.equal(legalKmh(1, 16, 0, false), 80, 'four-lane national road in the open');
assert.equal(legalKmh(1, 8, 0, false), 60, 'two-lane national road in the open');
assert.equal(legalKmh(2, 8, 1, false), 80, 'one-way carriageway of two lanes');
assert.equal(legalKmh(1, 16, 0, true), 50, 'in town: safe speed 5030');
assert.equal(legalKmh(4, 6, 0, false), 0, 'back roads keep the free speed');
const fake = [{ c: 1, w: 8, L: 500, mx: 0, mz: 0 }, { c: 0, w: 20, L: 500, mx: 100, mz: 0 }, { c: 4, w: 5, L: 100, mx: 0, mz: 50 }];
edgeLimits(fake); assert.ok(Math.round(fake[0].vl * 3.6) === 60 && Math.round(fake[1].vl * 3.6) === 100 && fake[2].vl === undefined && fake[0].vo === false, 'open road 60, expressway 100');
const town = [{ c: 1, w: 8, L: 500, mx: 0, mz: 0 }]; for (let i = 0; i < 40; i++) town.push({ c: 4, w: 5, L: 300, mx: (i % 5) * 60, mz: (i / 5 | 0) * 60 });
edgeLimits(town); assert.equal(Math.round(town[0].vl * 3.6), 50, 'a road in town: 50');
console.log('[PASS] 1. legal limits by road class and place');
// 게임처럼 거리 교통(carjack/street-traffic.js flow)이 차 속도를 길 제한속도에 맞춘다
// Slow test machines can trigger the runtime traffic-load notice during
// this drive. Allow that path to run and update its normal status element.
const notice = { hidden: true, textContent: '' };
globalThis.window = globalThis;
globalThis.document = {
  baseURI: new URL('../public/', import.meta.url).href,
  getElementById: id => id === 'pref-traffic' ? notice : null
};
const { createStreetTraffic } = await import('../public/carjack/street-traffic.js');
const ST = createStreetTraffic(); globalThis.__game.traffic = T; globalThis.__game.st = st;
const [la, lo] = [36.80, 127.17], X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE);
loaded.clear();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); loaded.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
cc++; st.pos.set(X, 0, Z); T.onTeleport(st.pos);
globalThis.__koopTrafficX = 1; // with all extra slots: they once slowed the expressway to 38 km/h
const S = {}, HV = new Set(['truck', 'container', 'mixer', 'dump', 'tow']); let hv = 0, hw = 0, tw = 0, siren = 0; const KC = {}, LN = { n: 0, z: 0 }; const TW = new Set(['delivery', 'meal', 'moto']);
// 200 s: over 90 s the lorry share moved by 2 points with the order in which cars happened to come (17 to 19 %, against 19 to 21 % here)
for (let k = 0; k < 30 * 200; k++) { T.update(1 / 30, st.pos, null, null); ST.update(1 / 30); if (k % 60 === 0) await new Promise(r => setTimeout(r, 5));
  if (k > 30 * 30 && k % 15 === 0) for (const a of T.agents) if (a.active && !a.off && a.edge?.kr) { if (!a.edge.c && HV.has(a.kind)) hv = Math.max(hv, a.motion[1]); if (!a.edge.c && a.hw) hw = Math.max(hw, a.motion[1]); if (!a.edge.c && TW.has(a.kind)) tw++; if (!a.edge.c && !a.isBus && !a.hw && !a.fz && !a.police && !a.emg) { LN.n++; if (a.lane === 0) LN.z++; } if (!a.edge.c) KC[a.kind] = (KC[a.kind] || 0) + 1; const c = a.edge.c, s = (S[c] ||= { n: 0, v: 0, mx: 0 }); if (a.sr) siren = Math.max(siren, a.motion[1]); else { s.n++; s.v += a.motion[1]; }
    // Road Traffic Act Article 30 applies to emergency response. Check every
    // active response against its own cap, including the long fire engine.
    if (!c && a.emg && a.sr && a.ru && !a.pursuit && !a.wild) {
      assert.ok(a.kind === 'ambulance' || a.kind === 'firetruck');
      assert.ok(a.motion[1] <= 36 * (a.len > 6.5 ? .82 : 1) + 1e-7, 'emergency speed cap from traffic-ext/rush.js');
    } else if (!a.sr) s.mx = Math.max(s.mx, a.motion[1]);
  }
}
const km = {}; for (const e of T.graph.edges) if (e && e.kr && !e.dead) km[e.c] = (km[e.c] || 0) + e.L / 1000;
{ const L = {}, K = {}; for (const e of T.graph.edges) if (e && e.kr && !e.dead) L[e.c] = (L[e.c] || 0) + e.L / 1000; for (const a of T.agents) if (a.active && !a.off && a.edge?.kr) K[a.edge.c] = (K[a.edge.c] || 0) + 1;
  const d = c => (K[c] || 0) / L[c], all = Object.values(KC).reduce((a, b) => a + b, 0), co = (KC.coach || 0) / all;
  console.log(`[info] cars per km: expressway ${d(0).toFixed(2)}, c3 ${d(3).toFixed(2)}, c4 ${d(4).toFixed(2)} (was 0.87, 0.16, 0.37); coaches ${(co * 100).toFixed(0)} % of expressway traffic (was 34)`);
  assert.ok(d(0) > 1.5 && d(0) > 5 * d(4) && co < 0.18, 'the expressway carries the most cars per km, coaches a smaller share (Gyeongbu 2015: buses 4.7 %)');
  const lorry = ['container', 'truck', 'kcar_box', 'mixer', 'dump'].reduce((a, k) => a + (KC[k] || 0), 0) / all; const pol = ((KC.police || 0) + (KC.ambulance || 0) + (KC.firetruck || 0)) / all; console.log(`[info] police and emergency ${(pol * 100).toFixed(0)} % of expressway traffic (was 16)`); assert.ok(pol < 0.1, 'few police cars and ambulances among expressway traffic');
  console.log(`[info] lorries ${(lorry * 100).toFixed(0)} % of expressway traffic, container rigs ${KC.container || 0} samples (was 13 %, none)`);
  assert.ok(lorry > 0.16 && KC.container > 0, 'long-haul lorries on the expressway (all roads: 25 % lorries)'); }
const c0 = S[0];
assert.ok(c0 && c0.n > 300, 'cars on the expressway');
const mean = c0.v / c0.n * 3.6, mx = c0.mx * 3.6;
// 사이렌을 켠 긴급차는 속도 제한을 받지 않는다(도로교통법 제30조): 보통 차와 섞지 않고 rush.js의 상한으로 따로 본다
assert.ok(siren <= topSpeed(20, 0, 0) + .1, `a siren run stays under its own top speed (${(siren * 3.6).toFixed(1)} km/h)`);
console.log(`[info] Gyeongbu near Cheonan: expressway mean ${mean.toFixed(1)} km/h, max ${mx.toFixed(1)} `);
assert.ok(mean > 70 && mx > 95 && mx <= LEGAL_KMH.hw * 1.15, 'expressway traffic up to the legal 100 km/h (was mean 58.8, max 84.8; the Seoul noon and rush slowdowns no longer apply on regional roads)');
let town50 = 0, open = 0; for (const e of T.graph.edges) if (e && e.kr && !e.dead && e.vl) { const k = Math.round(e.vl * 3.6); if (k === 50) town50 += e.L; else if (k < 100) open += e.L; }
console.log(`[info] limits here: town 50 ${(town50 / 1000).toFixed(1)} km, open road 60/80 ${(open / 1000).toFixed(1)} km`);
assert.ok(town50 > 5000, 'Cheonan streets keep 50');
console.log('[PASS] 2. expressway cars drive at expressway speed, busier than the lanes around');
console.log(`[info] fastest lorry ${(hv * 3.6).toFixed(1)} km/h, fastest coach ${(hw * 3.6).toFixed(1)} km/h`);
assert.ok(hv * 3.6 <= 80.5 && hw * 3.6 <= 106, 'lorries 80 on the expressway, coaches not over 105');
console.log('[PASS] 3. lorries keep 80, coaches about 100');
console.log(`[info] two-wheeler samples on the expressway: ${tw} (was 279)`);
assert.equal(tw, 0, 'no scooters on the expressway (Road Traffic Act art. 63)');
console.log('[PASS] 4. scooters keep off the expressway');
console.log(`[info] cars in the expressway's first lane: ${(LN.z / LN.n * 100).toFixed(0)} % of ${LN.n} samples`);
// 0.15 -> 0.2: with the 1.45 s expressway gap (regional.js HW_GAP_K) cars pull out to overtake sooner (8 % -> 13 %)
assert.ok(LN.z / LN.n < 0.2, 'the first lane is for overtaking');
console.log('[PASS] 5. cars keep out of the overtaking lane');
const stSrc = fs.readFileSync('public/carjack/street-traffic.js', 'utf8');
assert.match(stSrc, /let v = min\(e\.vl \|\| FREE\[c\], e\.vc \|\| 1e9\)/, 'cars take curves at the curve speed');
assert.match(stSrc, /else if \(e\.kr\) \{[^}]*\}\s*else if \(rush && c <= 2\)/, 'regional roads skip the Seoul rush waves and noon slowdown (regional.js jam model does it by place)');
assert.ok(stSrc.includes('!(e.ri >= 0 && e.ri < j.n)') && parseInt(undefined, 36) > 1e12, 'a road outside the map list (ri -1) keeps no limit');
console.log('[PASS] 6. regional congestion comes from regional.js only');
process.exit(0);
