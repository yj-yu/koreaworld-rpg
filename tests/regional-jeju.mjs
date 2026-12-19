// [BLDG-B] Jeju city streets and traffic (lead request 2026-12-13): city buses, the airport approach traffic and the rental-car flow, evening
// crowds in the old town and Nohyeong-dong
//   node tests/regional-jeju.mjs
//  1. public/traffic-ext/regional.js: AIRPORTS Jeju airport (terminal OSM way 75615560, rental-car house way 289858854), airRoutes
//     (the shortest-path trees into and out of the terminal nodes on class 3 or lower roads, a toy graph), airLevel
//     (none 01 to 05 h, full mid-morning), airportNear; rentalShare RENT_HUB by the rental-car house, RENT_CITY in Jeju city, 0 in Seoul,
//     Busan and on the island's far side
//  2. traffic on the real regional roads, Wednesday 10:00 and 18:00, 40 s at the airport approach (33.5040,126.4960) and in the old town
//     (33.5125,126.5250): approach edges in and out marked near the airport (no car on one in the old town); 25 % or more of the cars within
//     600 m on an approach edge at the airport; rental-coloured private cars 40 % or more near the airport and 15 % or more in the old
//     town, every one in RENT_COLS; city buses running and stopping at both at 13 and 20 h (tests/regional-city-buses.mjs child runs;
//     Jeju is no metro city of busLivery, so its buses take a generic band livery, no marks)
//  3. src/traffic/index.js hooks: krAP, the airport respawn share, the rental colour at respawn (restored as an own car)
//  4. public/traffic-ext/nightlife.js NIGHT_SPOTS: 'Jeju old town' and 'Nohyeong-dong' (the Friday night and weekday evening lift there,
//     1.5 km or more from every other spot)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import * as RX from '../public/traffic-ext/regional.js';
import { NIGHT_SPOTS, createNightlife } from '../public/traffic-ext/nightlife.js';

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
// 1
{
  assert.deepEqual(RX.AIRPORTS.find(a => a[0] === 'Jeju airport'), ['Jeju airport', 33.50657, 126.49233, 1800, 33.50468, 126.49197]);
  const [tx, tz] = toXZ(33.50657, 126.49233);
  // a toy graph: a two-way road from 1500 m east into the terminal (nodes 0..3), and a two-way side road north off node 2 (node 4)
  const N = [[tx + 1500, tz], [tx + 900, tz], [tx + 500, tz], [tx + 100, tz], [tx + 500, tz - 600]], G = [];
  const add = (u, v, c = 2) => { const p = [...N[u], ...N[v]]; G.push({ u, v, c, L: Math.hypot(p[2] - p[0], p[3] - p[1]), pts: p, mx: (p[0] + p[2]) / 2, mz: (p[1] + p[3]) / 2 }); };
  add(0, 1); add(1, 0); add(1, 2); add(2, 1); add(2, 3); add(3, 2); add(4, 2, 4); add(2, 4, 4);
  const M = RX.airRoutes(G, 0, O), ap = (u, v) => G.find(e => e.u === u && e.v === v).ap || 0;
  assert.deepEqual([ap(0, 1), ap(1, 2), ap(2, 3)], [1, 1, 1], 'into the terminal');
  assert.deepEqual([ap(3, 2), ap(2, 1), ap(1, 0)], [2, 2, 2], 'out of it');
  assert.deepEqual([ap(4, 2), ap(2, 4)], [0, 0], 'class 4 side road');
  assert.equal(M.length, 6);
  assert.equal(RX.airLevel(3), 0); assert.equal(RX.airLevel(10), 1); assert.ok(RX.airLevel(23) > 0 && RX.airLevel(23) < 0.5);
  assert.ok(RX.airportNear(tx + 2000, tz, O) && !RX.airportNear(tx + 3000, tz, O));
  const [hx, hz] = toXZ(33.50468, 126.49197);
  assert.equal(RX.rentalShare(hx, hz, O), RX.RENT_HUB); assert.equal(RX.rentalShare(...toXZ(33.5125, 126.5250), O), RX.RENT_CITY);
  for (const [la, lo] of [[37.5665, 126.9780], [35.1565, 129.0590], [33.2500, 126.5600]]) assert.equal(RX.rentalShare(...toXZ(la, lo), O), 0);
  assert.ok(RX.RENT_COLS.every(c => { const r = c >> 16, g = (c >> 8) & 255, b = c & 255; return Math.min(r, g, b) >= 0xb0 && Math.max(r, g, b) - Math.min(r, g, b) <= 0x10; }), 'white, pearl and silver only');
  console.log('[PASS] 1. airport approach rule, flight level, rental shares');
}
// 3
{
  const src = fs.readFileSync('src/traffic/index.js', 'utf8');
  assert.ok(src.includes('RX.airRoutes(edges, E1, manifest.origin)') && src.includes('hashSeed(salt, 43) < airL * RX.AIR_SPAWN') && src.includes('RX.rentalShare(e.mx, e.mz, manifest.origin)'), 'traffic hooks');
  console.log('[PASS] 3. src/traffic/index.js hooks');
}
// 4
{
  const NL = createNightlife(toXZ);
  for (const [name, la, lo] of [['Jeju old town', 33.5125, 126.5250], ['Nohyeong-dong', 33.4855, 126.4810]]) {
    assert.ok(NIGHT_SPOTS.some(q => q[0] === name), name);
    const [x, z] = toXZ(la, lo), a = NL.at(x, z, 21, 5), b = NL.at(x, z, 21, 2), c = NL.at(x, z, 14, 5);
    assert.equal(a.name, name); assert.equal(a.w, 1); assert.ok(b.w > 0 && b.w < 1, `${name}: weekday evening lift`); assert.equal(c.w, 0);
  }
  const P = NIGHT_SPOTS.map(q => [q[0], ...toXZ(q[1], q[2])]);
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) assert.ok(Math.hypot(P[i][1] - P[j][1], P[i][2] - P[j][2]) >= 1500, `${P[i][0]} and ${P[j][0]} 1.5 km apart`);
  console.log('[PASS] 4. Jeju old town and Nohyeong-dong night spots');
}
// 2) traffic on the real regional roads
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const chunksAt = async (X, Z, R = 3) => {
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), m = new Map();
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); m.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  return m;
};
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
async function run(la, lo, secs, hour, wd) {
  const [X, Z] = toXZ(la, lo), full = await chunksAt(X, Z);
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: wd };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { live: 0, ap: 0, apIn: 0, apOut: 0, near: 0, onAp: 0, priv: 0, rent: 0, buses: 0, frames: 0, cols: new Set() };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 20) continue;
    S.frames++;
    const live = T.graph.edges.filter(e => e.kr && !e.dead && e.pts?.length >= 4);
    S.live = Math.max(S.live, live.length);
    S.ap = Math.max(S.ap, live.filter(e => e.ap).length); S.apIn = Math.max(S.apIn, live.filter(e => e.ap === 1).length); S.apOut = Math.max(S.apOut, live.filter(e => e.ap === 2).length);
    for (const a of T.agents) {
      if (!a.active || !a.edge) continue;
      const d = Math.hypot(a.motion[4] - X, a.motion[6] - Z);
      if (d > 600) continue;
      if (a.isBus) { S.buses++; continue; }
      S.near++; if (a.edge.ap) S.onAp++;
      if (['sedan', 'sedan_l', 'suv', 'suv_mid', 'hatch'].includes(a.kind)) { S.priv++; if (a.rent) { S.rent++; S.cols.add(a.im.getColorAt(a.slot, new THREE.Color()).getHex()); } }
    }
  }
  S.T = T; S.X = X; S.Z = Z;
  return S;
}
const res = [];
for (const [id, la, lo] of [['airport', 33.5040, 126.4960], ['oldtown', 33.5125, 126.5250]]) for (const h of [10, 18]) {
  const S = await run(la, lo, 40, h, 3);
  console.log(`[info] ${id} Wed ${h}:00: ${S.live} live edges, approach edges ${S.ap} (in ${S.apIn}, out ${S.apOut}); within 600 m ${S.near} car samples, ${S.onAp} on approach edges, private ${S.priv}, rental ${S.rent} (${S.cols.size} colours), bus samples ${S.buses}`);
  res.push([id, h, S]);
}
for (const [id, h, S] of res) {
  if (id === 'airport') {
    assert.ok(S.apIn > 0 && S.apOut > 0, `${id} ${h}: approach edges both ways`);
    assert.ok(S.onAp >= 0.25 * S.near, `${id} ${h}: on approach edges ${S.onAp} of ${S.near}`);
    assert.ok(S.rent >= 0.4 * S.priv, `${id} ${h}: rental ${S.rent} of ${S.priv}`);
  } else {
    assert.equal(S.onAp, 0, `${id}: no car near on an approach edge`);
    assert.ok(S.rent >= 0.15 * S.priv, `${id} ${h}: rental ${S.rent} of ${S.priv}`);
  }
  assert.ok([...S.cols].every(c => RX.RENT_COLS.includes(c)), `${id}: rental colours`);
}
// city buses: the stop data harness of tests/regional-city-buses.mjs (child runs), the generic province livery (Jeju is no metro city)
const TMJ = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'));
assert.ok(!('제주' in TMJ.busLivery.metro) && TMJ.busLivery.generic.length >= 4, 'Jeju buses take the generic livery');
const { spawnSync } = await import('node:child_process'), bus = {};
for (const [id, la, lo] of [['airport', 33.5040, 126.4960], ['oldtown', 33.5125, 126.5250]]) {
  const r = spawnSync(process.execPath, ['tests/regional-city-buses.mjs', String(la), String(lo)], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const line = (r.stdout || '').split('\n').find(l => l.startsWith('{') && l.includes('"gapData"')); assert.ok(line, `${id}: bus child run`);
  const d = JSON.parse(line); bus[id] = [d[13].busAvg, d[20].busAvg, d.xs];
  for (const h of [13, 20]) assert.ok(d[h].busAvg >= 6 && d[h].dwellAvg > 0, `${id} ${h}:00: city buses running and stopping (${d[h].busAvg}, ${d[h].dwellAvg})`);
}
console.log(`[PASS] 2. traffic: ${res.map(([n, h, S]) => `${n} ${h}h ${S.onAp}/${S.near} on approach, rental ${S.rent}/${S.priv}`).join('; ')}; city buses (13 h, 20 h, data stops) ${JSON.stringify(bus)}`);
for (const [, , S] of res) S.T.dispose?.();
console.log('=== REGIONAL JEJU TESTS PASSED ===');
process.exit(0);
