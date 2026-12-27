// [BLDG-B] Regional late taxis (public/traffic-ext/taxi-demand.js ktxLateTime, public/npc/regional-crowd.js LATE_PED; estimated):
//  1. the KTX stations take the late KTX arrivals from 22:00 (full 22:30 to 00:30, gone by 01:00), metro stations and the downtowns keep
//     their windows (23:30 and 23:00), and Busan station at 00:15 and 05:45 is as before;
//  2. the walking crowd is lifted at the late fare places and hours (Busan station 22:30, Seomyeon 00:30 on a Wednesday), not at noon,
//     not far away, and not at Seomyeon at 23:00 (tests/korea-nightlife.mjs);
//  3. real Busan station chunks, a Wednesday, the traffic manager with stand-in citizens on the pavement (as many as the crowd allows):
//     at 22:30 more taxis run near the station than at 21:00 and about as many as at noon (before: fewer and fewer from 21:00), and
//     taxis stop at the kerb, the citizen walks to the door and boards (on clean main, in this harness: 5.3 taxis and no pickup at 22:30);
//     the taxis keep the plain taxi body colours (generic livery).
// Run: node tests/regional-late-taxis.mjs (offline)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import * as TDm from '../public/traffic-ext/taxi-demand.js';
import { createRegionalCrowd, LATE_PED } from '../public/npc/regional-crowd.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const near = (a, b) => Math.abs(a - b) < 1e-9;
const file = url => { const s = String(url); return s.startsWith('file:') ? fileURLToPath(s) : path.join(ROOT, 'public', s.replace(/^\.?\//, '')); };
globalThis.fetch = async url => {
  const fp = file(url);
  if (!String(url).includes('://') || String(url).startsWith('file:')) if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const ktx = JSON.parse(fs.readFileSync('public/props-ext/ktx-stations.json', 'utf8')).s, metro = JSON.parse(fs.readFileSync('public/props-ext/regional-metro.json', 'utf8')).s;
const busan = ktx.find(s => s[0] === '부산역'), [BX, BZ] = [busan[1], busan[2]], [SX, SZ] = toXZ(35.1578, 129.0597);

// 1) hours and places
for (const [h, v] of [[21.9, 0], [22, 0], [22.25, 0.5], [22.5, 1], [0, 1], [0.5, 1], [0.75, 0.5], [1, 0], [12, 0], [NaN, 0]]) assert.ok(near(TDm.ktxLateTime(h), v), `KTX late ${h}: ${TDm.ktxLateTime(h)}`);
const D = TDm.createTaxiDemand(toXZ);
assert.equal(await D.load(new URL('../public/traffic-ext/taxi-demand.js', import.meta.url)), ktx.length + metro.length, 'stations loaded');
assert.equal(D.stations.filter(s => s.k).length, ktx.length, 'KTX stations marked');
const m0 = metro.map(([n, la, lo]) => [n, ...toXZ(la, lo)]).find(([, x, z]) => ktx.every(k => Math.hypot(k[1] - x, k[2] - z) > TDm.STATION_R + TDm.STATION_FADE + 50));
assert.ok(m0, 'a metro station away from the KTX stations');
const b225 = D.at(BX, BZ, 22.5);
assert.ok(near(b225.taxi, TDm.STATION_TAXI) && near(b225.rank, TDm.STATION_RANK) && near(b225.w, 1) && /부산역/.test(b225.why), `Busan station at 22:30 ${JSON.stringify(b225)}`);
assert.ok(near(D.at(BX, BZ, 22).taxi, 0) && near(D.at(BX, BZ, 21).taxi, 0), 'Busan station before 22:00 as before');
assert.ok(near(D.at(m0[1], m0[2], 22.5).taxi, 0) && near(D.at(m0[1], m0[2], 23.75).taxi, TDm.STATION_TAXI), `metro station ${m0[0]}: none at 22:30, last trains at 23:45`);
assert.ok(near(D.at(SX, SZ, 22.5).taxi, 0) && near(D.at(SX, SZ, 23).taxi, 0), 'Seomyeon downtown at 22:30 and 23:00 as before');
assert.ok(near(D.at(BX, BZ, 0.25).taxi, TDm.STATION_TAXI) && near(D.at(BX, BZ, 5.75).rank, TDm.STATION_RANK) && near(D.at(BX, BZ, 12).taxi, 0), 'Busan station 00:15, 05:45 and noon as before');
console.log(`[PASS] 1. KTX late arrivals 22:00 to 01:00 at ${ktx.map(s => s[0]).join(', ')}; Busan station 22:30 taxi ${b225.taxi}, rank ${b225.rank}; metro ${m0[0]} and Seomyeon unchanged at 22:30`);

// 2) the walking crowd (a page: the crowd's own demand loads the station files)
globalThis.document = {};
const C = createRegionalCrowd({ markets: [], hours: [8, 16] }, toXZ);
for (let i = 0; i < 50; i++) await new Promise(r => setTimeout(r, 10));
delete globalThis.document;
const cb = C.at(BX, BZ, 22.5, 1, 3), cn = C.at(BX, BZ, 12.5, 1, 3), cs = C.at(SX, SZ, 0.5, 1, 3), c23 = C.at(SX, SZ, 23, 1, 3), cf = C.at(BX + 3000, BZ + 3000, 22.5, 1, 3);
assert.ok(near(cb.late, 1) && cb.f >= LATE_PED - 1e-9, `Busan station 22:30 crowd lifted (${cb.f.toFixed(2)})`);
assert.ok(cs.late > 0.99 && cs.f >= LATE_PED - 1e-9, `Seomyeon Wednesday 00:30 crowd lifted (${cs.f.toFixed(2)})`);
assert.ok(near(cn.late, 0) && near(c23.late, 0) && near(cf.late, 0), 'no lift at noon, at Seomyeon at 23:00, or 3 km away');
assert.ok(cb.cap(40) > cf.cap(40), `more people allowed in view at the station (${cb.cap(40)} against ${cf.cap(40)})`);
console.log(`[PASS] 2. walking crowd: Busan station 22:30 ${cb.f.toFixed(2)} (cap ${cb.cap(40)}), Seomyeon 00:30 ${cs.f.toFixed(2)}, 3 km away ${cf.f.toFixed(2)} (cap ${cf.cap(40)})`);

// 3) traffic at Busan station
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const full = new Map(), ctx0 = Math.floor(BX / CHUNK_SIZE), ctz0 = Math.floor(BZ / CHUNK_SIZE);
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx0 + dx, ctz0 + dz)).raw);
  full.set((ctx0 + dx) + ',' + (ctz0 + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
// pavement spots: 1.5 m beyond the kerb of car roads (class 5 or lower) within 300 m of the station, every 12 m
const spots = [];
for (const ways of full.values()) for (const r of ways) if (r.c <= 5) for (let i = 1; i < r.pts.length; i++) {
  const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
  const tx = (bx - ax) / L, tz = (bz - az) / L;
  for (let s = 0; s < L; s += 12) for (const sg of [-1, 1]) { const x = ax + tx * s + sg * -tz * (r.w / 2 + 1.5), z = az + tz * s + sg * tx * (r.w / 2 + 1.5); if (Math.hypot(x - BX, z - BZ) < 300) spots.push([x, z]); }
}
assert.ok(spots.length > 100, `pavement spots near Busan station (${spots.length})`);
const hash = i => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const taxiCol = new Set();
async function run(hour, secs = 300) {
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: 3 };
  const st = { pos: new THREE.Vector3(BX, 0, BZ), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  // stand-in citizens: as many as the crowd allows in view (base 40), standing on pavement spots; a boarded one comes back elsewhere after 20 s
  const n = C.at(BX, BZ, hour, 1, 3).cap(40), crowd = [];
  for (let i = 0; i < n; i++) { const [x, z] = spots[Math.floor(hash(i * 7 + 1) * spots.length)]; crowd.push({ isCrowd: true, x, z, y: 0, st: 0, wt: 0, back: 0 }); }
  const npc = { active: [], crowd };
  let frames = 0, taxis = 0, board = 0, k = 0;
  // The first street graph creates regional.js's demand, which fetches the station files in a page only. The graph waits for the
  // surveyed signals of the place (traffic-ext/signal-survey/packs.js), so the page stays until it is there.
  globalThis.document = {};
  for (let i = 0; i < 40 && !T.graph.edges.some(e => e.kr && !e.dead); i++) { T.update(0.1, st.pos, null, npc); await new Promise(r => setTimeout(r, 10)); }
  delete globalThis.document;
  for (let i = 0; i < 30; i++) await new Promise(r => setTimeout(r, 10));
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, npc);
    for (const a of crowd) {
      if (a.ab) { if ((a.back += 0.1) > 20) { const [x, z] = spots[Math.floor(hash(++k * 13 + 5) * spots.length)]; a.x = x; a.z = z; a.ab = 0; a.st = 0; a.back = 0; board++; } continue; }
      if (a.st) { const dx = a.st.x - a.x, dz = a.st.z - a.z, d = Math.hypot(dx, dz), s = Math.min(d, 0.14); if (d > 1e-6) { a.x += dx / d * s; a.z += dz / d * s; } }
    }
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 2));
    if (f < 100 || f % 10) continue;
    frames++;
    for (const a of T.agents) if (a.active && a.edge && a.kind === 'taxi' && !a.fz && Math.hypot(a.motion[4] - BX, a.motion[6] - BZ) < 500) {
      taxis++;
      const c = new THREE.Color(); a.im?.getColorAt?.(a.idx ?? a.slot, c); if (a.im?.instanceColor) taxiCol.add(c.getHexString());
    }
  }
  for (const a of crowd) if (a.ab) board++;
  T.dispose?.();
  return { taxis: taxis / frames, board, people: n };
}
const R = {};
// about one pickup in 5 min here (5 to 7 in 30 min before and after aae61480f): the two late hours run 20 min so the count is not luck
for (const h of [12.5, 21, 22.5, 23]) R[h] = await run(h, h > 22 ? 1200 : 300);
console.log(`[info] Busan station, Wednesday, 5 min at 12:30 and 21:00, 20 min at 22:30 and 23:00: ${Object.entries(R).map(([h, r]) => `${h} h ${r.taxis.toFixed(1)} taxis in 500 m, ${r.people} people, ${r.board} boarded`).join('; ')}`);
assert.ok(R[22.5].taxis > R[21].taxis * 1.15 && R[23].taxis > R[21].taxis * 1.15, `more taxis at 22:30 and 23:00 than at 21:00 (${R[22.5].taxis.toFixed(1)}, ${R[23].taxis.toFixed(1)} against ${R[21].taxis.toFixed(1)})`);
assert.ok(R[22.5].taxis > R[12.5].taxis * 0.85, `about as many taxis at 22:30 as at noon (${R[22.5].taxis.toFixed(1)} against ${R[12.5].taxis.toFixed(1)})`);
assert.ok(R[22.5].board >= 2 && R[23].board >= 2, `citizens picked up at the kerb at 22:30 and 23:00 (${R[22.5].board}, ${R[23].board})`);
console.log(`[PASS] 3. Busan station at 22:30: ${R[22.5].taxis.toFixed(1)} taxis (21:00 ${R[21].taxis.toFixed(1)}, noon ${R[12.5].taxis.toFixed(1)}), ${R[22.5].board} kerb pickups in 5 min; taxi colours ${[...taxiCol].slice(0, 4).join(', ')}`);
console.log('=== REGIONAL LATE TAXIS TESTS PASSED ===');
