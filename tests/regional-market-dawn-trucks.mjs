// [BLDG-A] V66 dawn deliveries at the regional market lots (public/traffic-ext/lot-gates.js DAWN_KINDS, SHARE_DAWN; estimated hours,
// counts and dwell on the OSM market lots of public/data/lot-gates.json):
//  1. rules: the dawn curve is up from 04 to 07 h (peak 05, 06), off at 03 and from 10 h; dawn kinds are only the generic 1 t truck
//     (parked kind 6) and box van (kind 4)
//  2. simulation of every market lot (harness of tests/regional-lot-gates.mjs part 2, copied: stand-in camera 12 m inside the lot up the
//     aisle), 30 min: at 05:30 dawn trucks arrive, park (unload) and leave at every market lot, and dawn trucks are most of the moves; at
//     13:00 and 22:00 no dawn truck is shown; no arrival appears in view within START_FAR m, no departure vanishes in view within HIDE m,
//     movers overlap no other actor, parked trucks stand in their stalls
//  3. runtime (the real traffic manager on real tiles, harness of tests/regional-lot-gates.mjs part 3, copied) at the Daegu Seomun market
//     lot at 05:30 for 4 min: dawn trucks bound to the truck and box van parked meshes and drawn at their places
// Run: node tests/regional-market-dawn-trucks.mjs (part 3 in a child process: node tests/regional-market-dawn-trucks.mjs runtime)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as LG from '../public/traffic-ext/lot-gates.js';
import { poseAt, foot, sat } from '../public/traffic-ext/rest-stops.js';

if (process.argv[2] === 'runtime') { await runtime(); process.exit(0); }

// 1) rules
for (const [h, up] of [[3, false], [4.5, true], [5, true], [6, true], [6.9, true], [10, false], [13, false], [22, false]]) assert.equal(LG.dawnAt(h) >= LG.DAWN_OFF, up, `dawn deliveries ${up ? 'on' : 'off'} at ${h} h (${LG.dawnAt(h)})`);
assert.ok(LG.DAWN_KINDS.every(j => j === 4 || j === 6), 'dawn kinds are the 1 t truck and the box van');
console.log(`[PASS] 1. dawn curve: 04:30 ${LG.dawnAt(4.5).toFixed(2)}, 05:30 ${LG.dawnAt(5.5).toFixed(2)}, 07:00 ${LG.dawnAt(7).toFixed(2)}, 03:00 and 13:00 off; kinds ${LG.DAWN_KINDS.join(',')}`);

// 2) simulation of the market lots
const D = JSON.parse(fs.readFileSync('public/data/lot-gates.json', 'utf8')), markets = D.lots.filter(r => D.sites[r[1]][1] === 'market');
assert.ok(markets.length >= 1, 'market lots in the data');
function simLot(row, hour, mins) {
  const G = LG.createLotGates({ sites: D.sites, lots: [row] }), L = G.rows[0], cam = [L.g0[0] + L.w[0] * 12, L.g0[1] + L.w[1] * 12, L.w[0], L.w[1]];
  let now = 0; const out = { moves: 0, dawnMoves: 0, dawnShown: 0, badStart: 0, badEnd: 0, overlap: 0, parkOff: 0, dawnActors: 0 };
  const unseen = (x, z) => { const dx = x - cam[0], dz = z - cam[1], d = Math.hypot(dx, dz); return d > 300 || dx * cam[2] + dz * cam[3] < 0.35 * d; }, dist = (x, z) => Math.hypot(x - cam[0], z - cam[1]);
  const ctx = { unseen, dist, pose: () => {}, cars: () => [] };
  for (const a of G.want(cam[0], cam[1], now, hour)) a.im = {};
  const prev = new Map();
  for (let k = 0; k < mins * 60 * 10; k++) {
    now += 0.1; G.frame(0.1, now, hour, ctx);
    const A = G.lots.get(L.id).A, mv = A.filter(a => a.st === 'in' || a.st === 'out');
    out.dawnActors = A.filter(a => a.dawn).length;
    for (const a of A) {
      const was = prev.get(a);
      if (a.dawn && a.show && k % 10 === 0) out.dawnShown++;
      if (a.show && was && !was.show && !unseen(a.x, a.z) && dist(a.x, a.z) < LG.START_FAR) out.badStart++;
      if (!a.show && was?.show && was.st === 'out' && !was.end && !unseen(was.x, was.z) && dist(was.x, was.z) < LG.HIDE) out.badEnd++;
      if (was && was.st !== a.st && (a.st === 'in' || a.st === 'out')) { out.moves++; if (a.dawn) out.dawnMoves++; }
      if (a.st === 'parked' && a.stall && Math.hypot(a.x - a.stall.x, a.z - a.stall.z) > 0.05) out.parkOff++;
      prev.set(a, { show: a.show, st: a.st, x: a.x, z: a.z, end: a.way ? a.s >= a.L - 0.5 : false });
    }
    for (const a of mv) { const F = foot([a.x, a.z, a.yaw], a.j); for (const b of A) if (b !== a && b.show && sat(F, foot([b.x, b.z, b.yaw], b.j), 0.15)) out.overlap++; }
  }
  return { ...out, stats: { ...G.stats } };
}
const res = {};
for (const h of [5.5, 13, 22]) res[h] = markets.map(r => ({ site: D.sites[r[1]][0], ...simLot(r, h, 30) }));
for (const r of res[5.5]) console.log(`[info] ${r.site} 05:30: ${r.dawnActors} dawn trucks, ${r.moves} moves (${r.dawnMoves} by dawn trucks), ${r.stats.dawnPlaced} parked at the start, ${r.stats.dawnParks} parked after arriving, ${r.stats.gone} gone`);
for (const r of res[5.5]) {
  assert.ok(r.dawnActors >= 2, `${r.site}: dawn trucks (${r.dawnActors})`);
  assert.ok(r.stats.dawnParks >= 1 && r.dawnMoves >= 2, `${r.site}: dawn trucks arrive and leave at 05:30 (${r.stats.dawnParks} parked, ${r.dawnMoves} moves)`);
  assert.ok(r.dawnMoves > r.moves - r.dawnMoves, `${r.site}: dawn trucks are most of the moves (${r.dawnMoves} of ${r.moves})`);
}
for (const h of [13, 22]) for (const r of res[h]) assert.equal(r.dawnShown, 0, `${r.site}: no dawn truck at ${h}:00`);
const all = Object.values(res).flat();
assert.equal(all.reduce((t, r) => t + r.badStart + r.badEnd, 0), 0, 'no truck appears or vanishes in view nearby');
assert.equal(all.reduce((t, r) => t + r.overlap, 0), 0, 'movers overlap no other actor');
assert.equal(all.reduce((t, r) => t + r.parkOff, 0), 0, 'parked trucks stand in their stalls');
console.log(`[PASS] 2. ${markets.length} market lots, 30 min: 05:30 ${res[5.5].reduce((t, r) => t + r.dawnMoves, 0)} dawn truck moves, 13:00 and 22:00 none shown; 0 seen appearing or vanishing, 0 overlaps`);

// 3) runtime
const rt = execFileSync(process.execPath, [new URL(import.meta.url).pathname, 'runtime'], { encoding: 'utf8', maxBuffer: 1 << 24 });
const line = rt.split('\n').find(l => l.startsWith('[PASS] 3.')); assert.ok(line, rt.slice(-2000)); console.log(line);
console.log('=== REGIONAL MARKET DAWN TRUCKS TESTS PASSED ===');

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
  const DD = JSON.parse(fs.readFileSync('public/data/lot-gates.json', 'utf8')), L = LG.lotOf(DD.lots.find(r => DD.sites[r[1]][0] === 'seomun-market'), DD.sites);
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
  globalThis.__game = { env: { tod: 'night' }, hour: 5.5, weekday: 3 };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: Math.atan2(L.w[0], L.w[1]) - Math.PI };
  const scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals;
  T.onTeleport(st.pos);
  for (const k of full.keys()) loaded.set(k, full.get(k)); cc++;
  const M = new THREE.Matrix4(), V = new THREE.Vector3();
  let slotOff = 0, dawnDrawn = 0, wrongMesh = 0;
  const meshes = new Set();
  for (let k = 0; k < 240 * 30; k++) {
    T.update(1 / 30, st.pos, null, null);
    if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
    const G = T.lotGates; if (!G || k % 3) continue;
    for (const Lr of G.lots.values()) for (const a of Lr.A) {
      if (!a.dawn || !a.show || !a.im) continue;
      a.im.getMatrixAt(a.i, M); V.setFromMatrixPosition(M); if (Math.hypot(V.x - a.x, V.z - a.z) > 0.05) slotOff++;
      dawnDrawn++; meshes.add(a.im.name);
      if (!/truck|kcar_box/.test(a.im.name)) wrongMesh++;
    }
  }
  const S = T.stats().lotGates;
  console.log(`[info] ${JSON.stringify(S)}; dawn truck samples drawn ${dawnDrawn} on ${[...meshes].join(', ')}, ${slotOff} off their actor`);
  assert.ok(dawnDrawn > 100, `dawn trucks drawn (${dawnDrawn} samples)`);
  assert.equal(wrongMesh, 0, 'dawn trucks drawn with the truck and box van meshes');
  assert.equal(slotOff, 0, 'every dawn truck is drawn at its place');
  console.log(`[PASS] 3. runtime at the Seomun market lot, 05:30, 4 min: ${dawnDrawn} dawn truck samples on ${[...meshes].join(', ')}, all at their places`);
}
