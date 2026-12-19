// [BLDG-A] V56 regional station and market lot traffic (public/traffic-ext/lot-gates.js, data public/data/lot-gates.json from
//   scripts/bake-lot-gates.mjs; estimated gates, stalls and visit rates on OpenStreetMap lot outlines, ODbL):
//  1. data: bake --check; all four KTX stations (Busan, Dongdaegu, Daejeon, Gwangju-Songjeong) have lots, and a market (Daegu Seomun);
//     every stall lies inside its OSM lot outline; along every way in and out (every 1 m, the car body corners) no building, and in the
//     lot part the centre inside the outline; no stall within 3 m of a car of the parked tiles
//  2. simulation with a stand-in camera (standing 12 m inside each lot, looking up the aisle away from the road) and stand-in traffic
//     (one car standing in the kerb lane 25 m short of the gate of every lot for the first 3 minutes): in 30 minutes at 08:00 cars
//     arrive, park in their stalls and leave; moves at 08:00 > 13:00 > 03:00; no arrival appears in view within START_FAR m, no
//     departure vanishes in view within HIDE m before its way ends; movers never overlap each other, a parked actor, or the standing car
//     (they wait behind it, held > 0)
//  3. runtime (real traffic manager on real Dongdaegu tiles at 08:00): the lot actors are bound to parked slots, cars come and go, and
//     no traffic car overlaps a mover on the road
// Run: node tests/regional-lot-gates.mjs (part 3 runs in a child process: node tests/regional-lot-gates.mjs runtime)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { cellOf, inPoly } from '../scripts/lib/korea-cells.mjs';
import * as LG from '../public/traffic-ext/lot-gates.js';
import { poseAt, foot, sat } from '../public/traffic-ext/rest-stops.js';

if (process.argv[2] === 'runtime') { await runtime(); process.exit(0); }

// 1) data
execFileSync(process.execPath, ['scripts/bake-lot-gates.mjs', '--check'], { stdio: 'pipe' });
const D = JSON.parse(fs.readFileSync('public/data/lot-gates.json', 'utf8')), rows = D.lots.map(r => LG.lotOf(r, D.sites));
const bySite = id => rows.filter(l => l.site === id).length;
for (const s of ['busan-station', 'dongdaegu-station', 'daejeon-station', 'gwangju-songjeong-station', 'seomun-market']) assert.ok(bySite(s) >= 1, `${s} has a lot with a gate`);
const OSM = new Map(); for (const f of ['data/osm-station-lots.json', 'data/osm-market-lots.json']) for (const l of JSON.parse(fs.readFileSync(f, 'utf8')).lots) OSM.set(l[0], l[4].flat());
const bldAt = (x, z) => cellOf(Math.floor(x / 500), Math.floor(z / 500)).b.some(P => inPoly(x, z, P));
// parked tile cars near a point
const PK = JSON.parse(fs.readFileSync('public/data/parked-tiles.json', 'utf8')), pkT = new Map();
const parkedNear = (x, z, r) => { let n = 0; for (const [Dn, list] of Object.entries(PK)) { const T = Dn === 'parking' ? 2000 : 6000, q = T / 4e4, X = Math.floor(x / T), Z = Math.floor(z / T); if (!(list || '').split(',').includes(X + '_' + Z)) continue; const k = Dn + X + '_' + Z; if (!pkT.has(k)) pkT.set(k, fs.readFileSync(`public/data/${Dn}/p_${X}_${Z}.bin`)); const b = pkT.get(k); for (let i = 0, m = b.readUInt32LE(4); i < m; i++) { const o = 8 + i * 6; if (Math.hypot(X * T + b.readUInt16LE(o) * q - x, Z * T + b.readUInt16LE(o + 2) * q - z) < r) n++; } } return n; };
let wayPts = 0;
for (const L of rows) {
  const F = OSM.get(L.id); assert.ok(F, `lot ${L.id} is an OSM lot`);
  for (const s of L.stalls) {
    for (const [x, z] of foot([s.x, s.z, s.yaw], 0)) assert.ok(inPoly(x, z, F), `lot ${L.id} stall ${s.k} inside the outline`);
    assert.equal(parkedNear(s.x, s.z, 3), 0, `lot ${L.id} stall ${s.k} off parked cars`);
  }
  for (const s of L.stalls) for (const w of [LG.wayIn(L, s), LG.wayOut(L, s)]) for (let t = 0, T = LG.wayLen(w); t <= T; t += 1) {
    const p = poseAt(w, t); wayPts++;
    for (const [x, z] of foot(p, 0)) assert.ok(!bldAt(x, z), `lot ${L.id} stall ${s.k}: way clear of buildings at ${p[0].toFixed(1)},${p[1].toFixed(1)}`);
    if (p[3] < 0.01 && Math.hypot(p[0] - L.g0[0], p[1] - L.g0[1]) > 2.5) assert.ok(inPoly(p[0], p[1], F), `lot ${L.id} stall ${s.k}: lot part inside the outline`);
  }
}
console.log(`[PASS] 1. data: ${D.sites.length} sites, ${rows.length} lots (${D.sites.map(s => s[0] + ' ' + bySite(s[0])).join(', ')}), ${rows.reduce((t, l) => t + l.stalls.length, 0)} stalls inside their OSM outlines, ${wayPts} way points clear of buildings`);

// 2) simulation with stand-in camera and traffic: one lot manager per lot (want() keeps the lots near its one player), summed
function simLot(row, hour, mins, standCar) {
  const G = LG.createLotGates({ sites: D.sites, lots: [row] }), L = G.rows[0], cam = [L.g0[0] + L.w[0] * 12, L.g0[1] + L.w[1] * 12, L.w[0], L.w[1]];
  // a stand-in traffic car standing in the kerb lane 25 m before the lane point opposite the gate (first 3 minutes)
  const w0 = LG.wayIn(L, L.stalls[0]), p0 = poseAt(w0, Math.max(0, w0.sLane - 25)), stand = { x: p0[0], z: p0[1], yaw: p0[2], len: 4.6, wid: 1.85 };
  let now = 0; const out = { moves: 0, badStart: 0, badEnd: 0, overlap: 0, standHit: 0, parkOff: 0 };
  const unseen = (x, z) => { const dx = x - cam[0], dz = z - cam[1], d = Math.hypot(dx, dz); return d > 300 || dx * cam[2] + dz * cam[3] < 0.35 * d; }, dist = (x, z) => Math.hypot(x - cam[0], z - cam[1]);
  const ctx = { unseen, dist, pose: () => {}, cars: (x, z, r) => (standCar && now < 180 && Math.hypot(stand.x - x, stand.z - z) < r ? [stand] : []) };
  for (const a of G.want(cam[0], cam[1], now, hour)) a.im = {};
  const prev = new Map();
  for (let k = 0; k < mins * 60 * 10; k++) {
    now += 0.1; G.frame(0.1, now, hour, ctx);
    const A = G.lots.get(L.id).A, mv = A.filter(a => a.st === 'in' || a.st === 'out');
    for (const a of A) {
      const was = prev.get(a);
      if (a.show && was && !was.show && !unseen(a.x, a.z) && dist(a.x, a.z) < LG.START_FAR) out.badStart++;
      if (!a.show && was?.show && was.st === 'out' && !was.end && !unseen(was.x, was.z) && dist(was.x, was.z) < LG.HIDE) out.badEnd++;
      if (was && was.st !== a.st && (a.st === 'in' || a.st === 'out')) out.moves++;
      if (a.st === 'parked' && a.stall && Math.hypot(a.x - a.stall.x, a.z - a.stall.z) > 0.05) out.parkOff++;
      prev.set(a, { show: a.show, st: a.st, x: a.x, z: a.z, end: a.way ? a.s >= a.L - 0.5 : false });
    }
    for (const a of mv) {
      const F = foot([a.x, a.z, a.yaw], a.j);
      for (const b of A) if (b !== a && b.show && sat(F, foot([b.x, b.z, b.yaw], b.j), 0.15)) out.overlap++;
      if (standCar && now < 180 && sat(F, foot([stand.x, stand.z, stand.yaw], 0), 0.15)) out.standHit++;
    }
  }
  return { ...out, stats: { ...G.stats } };
}
function sim(hour, mins, standCar) {
  const R = D.lots.map(r => simLot(r, hour, mins, standCar)), sum = { stats: {} };
  for (const r of R) { for (const [k, v] of Object.entries(r)) if (k !== 'stats') sum[k] = (sum[k] || 0) + v; for (const [k, v] of Object.entries(r.stats)) sum.stats[k] = (sum.stats[k] || 0) + v; }
  sum.lotsMoving = R.filter(r => r.moves > 0).length;
  return sum;
}
const r8 = sim(8, 30, true), r13 = sim(13, 30, false), r3 = sim(3, 30, false);
console.log(`[info] 08:00 ${JSON.stringify(r8)}`);
console.log(`[info] 13:00 moves ${r13.moves}, 03:00 moves ${r3.moves}`);
assert.ok(r8.lotsMoving === rows.length && r8.stats.parks >= rows.length && r8.stats.gone >= rows.length, `cars come and go at every lot at 08:00 (${r8.lotsMoving} of ${rows.length})`);
assert.ok(r8.moves > r13.moves && r13.moves > r3.moves, `more moves at the peak (${r8.moves} > ${r13.moves} > ${r3.moves})`);
assert.equal(r8.badStart + r13.badStart, 0, 'no arrival appears in view nearby');
assert.equal(r8.badEnd + r13.badEnd, 0, 'no departure vanishes in view nearby before its way ends');
assert.equal(r8.overlap + r13.overlap + r3.overlap, 0, 'movers overlap no other actor');
assert.equal(r8.standHit, 0, 'movers do not drive into a traffic car');
assert.ok(r8.stats.held > 0, 'movers wait behind a traffic car');
assert.equal(r8.parkOff + r13.parkOff, 0, 'parked cars stand in their stalls');
console.log(`[PASS] 2. 30 min: 08:00 ${r8.moves} moves (${r8.stats.arrivals} arrivals, ${r8.stats.parks} parked, ${r8.stats.gone} gone, held ${r8.stats.held}, gate waits ${r8.stats.gateWaits}), 13:00 ${r13.moves}, 03:00 ${r3.moves}; 0 seen appearing or vanishing, 0 overlaps`);

// 3) runtime: the real traffic manager on real Dongdaegu tiles (harness of tests/korea-roadworks.mjs, copied), 08:00, the player 12 m
//   inside the Dongdaegu station lot by the gate, looking up its aisle
const rt = execFileSync(process.execPath, [new URL(import.meta.url).pathname, 'runtime'], { encoding: 'utf8', maxBuffer: 1 << 24 });
const line = rt.split('\n').find(l => l.startsWith('[PASS] 3.')); assert.ok(line, rt.slice(-2000)); console.log(line);
console.log('=== REGIONAL LOT GATES TESTS PASSED ===');

async function runtime() {
  const path = await import('node:path'), THREE = await import('three');
  const { CHUNK_SIZE, decodeChunk } = await import('../src/chunk-format.js'), { createKoreaStreamer } = await import('../src/korea-stream.js');
  const { setTrafficMeta } = await import('../src/props/streetlights.js'), { loadTrafficPack } = await import('../src/fleet/models.js'), { createTrafficManager } = await import('../src/traffic/index.js');
  await import('../scripts/lib/world-static.mjs'); await import('../scripts/lib/han-river.mjs');
  globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
  const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
  globalThis.fetch = async url => {
    const s = String(url).replace(/^\.?\//, '').replace(/^file:\/\/.*?\/public\//, ''), fp = path.join(ROOT, 'public', s);
    if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
    return { ok: false, status: 404 };
  };
  const D = JSON.parse(fs.readFileSync('public/data/lot-gates.json', 'utf8')), L = LG.lotOf(D.lots.find(r => D.sites[r[1]][0] === 'dongdaegu-station'), D.sites);
  const X = L.g0[0] + L.w[0] * 12, Z = L.g0[1] + L.w[1] * 12;
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
  await kr.readyP;
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
    full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
  }
  const loaded = new Map(); let cc = 1;
  const streamer = {
    get committedCount() { return cc; },
    *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) { const a = loaded.get(tx + ',' + tz); if (a) yield* a; } },
    roadSegsAround: () => [],
  };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
  setTrafficMeta(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')));
  const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
  await loadTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' }, hour: 8 };
  // the view direction is (sin(camYaw + PI), cos(camYaw + PI)): up the aisle
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: Math.atan2(L.w[0], L.w[1]) - Math.PI };
  const scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals;
  T.onTeleport(st.pos);
  for (const k of full.keys()) loaded.set(k, full.get(k)); cc++;
  const M = new THREE.Matrix4(), V = new THREE.Vector3();
  let hit = 0, onRoad = 0, slotOff = 0, frames = 0;
  for (let k = 0; k < 240 * 30; k++) {
    T.update(1 / 30, st.pos, null, null);
    if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
    const G = T.lotGates; if (!G || k % 3) continue;
    frames++;
    for (const Lr of G.lots.values()) for (const a of Lr.A) {
      if (!a.show || !a.im) continue;
      // the bound slot stands where the actor is
      a.im.getMatrixAt(a.i, M); V.setFromMatrixPosition(M); if (Math.hypot(V.x - a.x, V.z - a.z) > 0.05) slotOff++;
      if (!(a.st === 'in' || a.st === 'out') || a.n < 0.2) continue;
      onRoad++;
      const F = foot([a.x, a.z, a.yaw], a.j);
      for (const g of T.agents) if (g.active && g.edge && Math.hypot(g.motion[4] - a.x, g.motion[6] - a.z) < 12 && sat(F, foot([g.motion[4], g.motion[6], Math.atan2(g.motion[7], g.motion[8])], 0), 0.2)) hit++;
    }
  }
  const S = T.stats().lotGates;
  console.log(`[info] ${JSON.stringify(S)}; ${frames} frames checked, ${onRoad} mover samples on the road, ${hit} overlapping a traffic car, ${slotOff} slots off their actor`);
  assert.ok(S && S.lots >= 1 && S.bound >= 4, 'lot actors bound to parked slots');
  assert.ok(S.parks + S.gone >= 2, 'cars come and go');
  assert.equal(slotOff, 0, 'every shown actor is drawn at its place');
  assert.equal(hit, 0, 'no traffic car overlaps a lot mover on the road');
  console.log(`[PASS] 3. runtime at the Dongdaegu station lot, 08:00, 4 min: ${S.bound} actors bound, ${S.arrivals} arrivals, ${S.parks} parked, ${S.departures} departures, ${S.gone} gone, ${onRoad} mover samples on the road, 0 overlapping traffic`);
}
