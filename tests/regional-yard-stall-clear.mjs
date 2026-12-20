// [BLDG-A] V68 gpu-a shots-1214-c Changwon Sangnam 35.2245,128.6822 (0 and 90 deg) / 35.2240,128.6795 (90 deg): a wooden bench stood
// on the parking stall lines between cars. public/props/block-yards.js laid stalls of two neighbouring yards over each other (a later
// yard took core cells that an earlier yard's widening had already filled with stall rows), and a row-end bench went into a stall of
// another yard or of the next stall run of its row. At the Changwon shot and the two Ulsan block-yards spots (harness of
// tests/regional-block-yards.mjs, copied):
//  1. no two stalls within 2.3 m of each other (neighbours in a row are 2.5 m apart, back-to-back rows 5 m)
//  2. no bench (seat board 1.6 m) and no tree trunk inside a stall (2.5 x 5 m, 0.3 m slack for the bench)
//  3. yards still at the shots: stalls in 150 m, benches and trees placed
//  4. spawn among the stalls (src/traffic/index.js, real traffic manager on the real roads, the Changwon yard stalls handed over as
//     scene.userData.aptStalls like the runtime layer, 21:00 when 85 % are filled): teleported onto the stall nearest the shot, no parked
//     car within 9 m of the eye while the lot around stays full (cars 9 to 40 m away)
//  5. gpu-a shots-1214-e Pohang 36.0575,129.3765 (the shot snapped into a parked car, camera in its interior), shots-1214-g Ulsan Samsan
//     lot 35.5390,129.3380 and Gangneung Gyo-dong lot 37.7550,128.8990 (car roofs over half the view): the traffic manager's own
//     parked spots there with the yard and apartment stalls of the chunk handed over as at runtime; teleported onto the parked car nearest the spot (within 20 m), no parked car within 9 m afterwards, cars still
//     parked around (9 to 80 m)
// Run: node tests/regional-yard-stall-clear.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { decodeChunk } from '../src/chunk-format.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SPOTS = [['ulsan-1a', 35.5385, 129.3400], ['ulsan-1b', 35.5405, 129.3350], ['changwon-1', 35.2245, 128.6825], ['pohang-3', 36.0575, 129.3765], ['ulsan-us0', 35.5390, 129.3380], ['gangneung-gn0', 37.7550, 128.8990]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
const SITES = SPOTS.map(([id, , , tx, tz]) => [id, tx, tz]);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (const [, TX, TZ] of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr; const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = new Map();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } }); await ready;
  for (const [k, r] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.set(k, { ...r, coll: last.coll, roads: last.roadSegs, shop: last.shop }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash };
const cc = new ChunkCollider(); for (const [k, c] of built) cc.setChunk(k, c.coll);




// 지형 덮개(런타임 buildTerrain, 오프라인 자료): 1 km 타일을 미리 지어 동기 조회
const ROOT = process.cwd(), f1 = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return new Response(null, { status: 404 }); };
const krT = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await krT.readyP;
const TT = new Map();
for (const [, , , TX, TZ] of SPOTS) for (let a = Math.floor((TX * 500 - 60) / 1000); a <= Math.floor((TX * 500 + 560) / 1000); a++) for (let b = Math.floor((TZ * 500 - 60) / 1000); b <= Math.floor((TZ * 500 + 560) / 1000); b++) if (!TT.has(a + ',' + b)) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false), 1));
globalThis.fetch = f1;
const cover = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; };
const BY = (await import('../public/props/block-yards.js')).make(L);
const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8')))), ...BY.lotCircles({ manifest })];

const lin = c => c.map(v => v ** 2.2), near3 = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
const YEL = lin([0.92, 0.72, 0.1]), MESH = lin([0.3, 0.45, 0.32]);
const AG = (await import('../public/props/apt-grounds.js')).make(L), SPK = (await import('../public/props/small-parks.js')).make(L), SPDATA = (await import('../public/props/small-parks-data.js')).SMALL_PARKS;
const PARKS = BY.parksOf(SPDATA), SPD = SPK.index(SPDATA);
const res = {}, HUT = toXZ(35.54055, 129.33487);
const sum = []; let CW = null; const SP5 = {}, LL = { 'pohang-3': [36.0575, 129.3765], 'ulsan-us0': [35.5390, 129.3380], 'gangneung-gn0': [37.7550, 128.8990] };
for (const [id, x, z, TX, TZ] of SPOTS) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const c = built.get(TX + ',' + TZ), blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  // the runtime layer's options (lots: farmland-cover ground as greens too, plazas, park lights)
  const ctx = { tx: TX, tz: TZ, coll: c.coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS, lots: true, plazas: true, parkLights: true };
  const items = BY.place(ctx), R = BY.placeSteps.last, S = R.stalls;
  const G = new Map(), gk = (a, b) => a * 65536 + b;
  for (const t of S) { const k = gk(Math.floor(t.x / 6), Math.floor(t.z / 6)); (G.get(k) || G.set(k, []).get(k)).push(t); }
  const near = (px, pz) => { const r = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) r.push(...(G.get(gk(Math.floor(px / 6) + a, Math.floor(pz / 6) + b)) || [])); return r; };
  const inStall = (px, pz, m) => near(px, pz).find(t => { const c = Math.cos(t.yaw), s = Math.sin(t.yaw), dx = px - t.x, dz = pz - t.z; return Math.abs(dx * s + dz * c) < 2.5 + m && Math.abs(dx * c - dz * s) < 1.25 + m; });
  let pairs = 0; const pe = [];
  for (const t of S) for (const u of near(t.x, t.z)) if (u !== t && Math.hypot(u.x - t.x, u.z - t.z) < 2.3) { pairs++; if (pe.length < 3) pe.push([Math.round(t.x), Math.round(t.z)]); }
  const seats = items.filter(it => it.s && Math.abs(it.s[1] - 0.06) < 1e-9 && it.s[0] === 0.4 && it.s[2] === 1.6);
  const badB = seats.filter(b => [-0.8, 0, 0.8].some(k => inStall(b.x + Math.sin(b.yaw) * k, b.z + Math.cos(b.yaw) * k, 0.3)));
  const trees = items.filter(it => it.tree), badT = trees.filter(t => inStall(t.x, t.z, 0));
  const around = S.filter(t => Math.hypot(t.x - x, t.z - z) < 150).length;
  console.log(`[info] ${id}: ${S.length} stalls (${around} in 150 m), stall pairs within 2.3 m ${pairs / 2} ${JSON.stringify(pe)}, ${seats.length} benches (${badB.length} in a stall ${JSON.stringify(badB.slice(0, 3).map(b => [Math.round(b.x), Math.round(b.z)]))}), ${trees.length} trees (${badT.length} in a stall), benches dropped beside stalls ${R.benchOff}`);
  sum.push([id, pairs / 2, badB.length, badT.length, around, R.benches, R.trees]);
  if (id === 'changwon-1') CW = { x, z, TX, TZ, S: S.map(t => ({ ...t })) };
  if (LL[id]) SP5[id] = { x, z, TX, TZ, S: S.map(t => ({ ...t })), ag: sp.run(AG.placeSteps({ coll: c.coll, bAt, rd, H: () => 0, roads })) && AG.placeSteps.last.stalls.map(t => ({ ...t })) };
}
for (const [id, pairs, bb, bt, around, benches, trees] of sum) {
  assert.equal(pairs, 0, `${id}: no two stalls within 2.3 m (${pairs})`);
  assert.equal(bb, 0, `${id}: no bench in a stall (${bb})`);
  assert.equal(bt, 0, `${id}: no tree in a stall (${bt})`);
  assert.ok(around >= 40 && benches >= 5 && trees >= 20, `${id}: yards still at the shot (${around} stalls in 150 m, ${benches} benches, ${trees} trees)`);
}
// 4) spawn among the stalls
{
  globalThis.fetch = async url => {
    const s = String(url).replace(/^\.?\//, ''), fp = path.join(process.cwd(), 'public', s);
    if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
    return { ok: false, status: 404 };
  };
  globalThis.postMessage ||= () => {};
  setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
  await loadTrafficPack('models/traffic-pack.fmb');
  const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
  const sp0 = CW.S.reduce((m, t) => Math.hypot(t.x - CW.x, t.z - CW.z) < Math.hypot(m.x - CW.x, m.z - CW.z) ? t : m), X = sp0.x, Z = sp0.z;
  const full = new Map(), cx = Math.floor(X / CHUNK_SIZE), cz = Math.floor(Z / CHUNK_SIZE);
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const d = decodeChunk((await krT.buildChunk(cx + dx, cz + dz)).raw); full.set((cx + dx) + ',' + (cz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: 'night' }, hour: 21, weekday: 5 };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  scene.userData.aptStalls = new Map([[CW.TX + ',' + CW.TZ + '#yards', CW.S]]); scene.userData.aptStallsV = 1;
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  let near = 0, ring = 0, inStalls = 0;
  for (let f = 0; f < 60; f++) {
    T.update(0.1, st.pos, null, null); if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 40 || f % 10) continue;
    scene.traverse(o => {
      if (!o.isInstancedMesh || !/^traffic-/.test(o.name) || /^traffic-(light|road-signs)/.test(o.name)) return;
      const M = o.instanceMatrix.array;
      for (let i = 0; i < o.count; i++) {
        const x = M[i * 16 + 12], y = M[i * 16 + 13], z = M[i * 16 + 14];
        if (y < -1000 || M[i * 16] === 0 && M[i * 16 + 2] === 0) continue;
        const d = Math.hypot(x - X, z - Z);
        if (d < 9) near++; else if (d < 40) { ring++; if (CW.S.some(t => Math.hypot(t.x - x, t.z - z) < 0.5)) inStalls++; }
      }
    });
  }
  const st6 = CW.S.filter(t => Math.hypot(t.x - X, t.z - Z) < 9).length;
  console.log(`[info] spawn on a Changwon stall (${Math.round(X)}, ${Math.round(Z)}): ${st6} stalls within 9 m, car samples within 9 m ${near}, 9 to 40 m ${ring} (${inStalls} in yard stalls)`);
  assert.ok(st6 >= 3, `the spawn is among stalls (${st6} within 9 m)`);
  assert.equal(near, 0, `no parked car within 9 m of the spawn (${near})`);
  assert.ok(inStalls >= 20, `the lot around stays filled (${inStalls} car samples in yard stalls 9 to 40 m away)`);
  console.log(`[PASS] 4. spawn among ${st6} stalls: no car within 9 m, ${inStalls} car samples in the yard stalls around`);
  // 5) Pohang, Ulsan Samsan lot, Gangneung Gyo-dong lot
  for (const [nm, PH] of Object.entries(SP5)) {
    const [PX, PZ] = toXZ(...LL[nm]), full2 = new Map(), qx = Math.floor(PX / CHUNK_SIZE), qz = Math.floor(PZ / CHUNK_SIZE);
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const d = decodeChunk((await krT.buildChunk(qx + dx, qz + dz)).raw); full2.set((qx + dx) + ',' + (qz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
    const streamer2 = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full2) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
    const st2 = { pos: new THREE.Vector3(PX, 0, PZ), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene2 = new THREE.Scene();
    scene2.userData.aptStalls = new Map([[PH.TX + ',' + PH.TZ + '#yards', PH.S], [PH.TX + ',' + PH.TZ, PH.ag]]); scene2.userData.aptStallsV = 1;
    const nst = [...PH.S, ...PH.ag].map(t => Math.hypot(t.x - PX, t.z - PZ)).sort((a, b) => a - b)[0];
    const T2 = createTrafficManager({ scene: scene2, manifest, heightAt: () => 0, coverAt: () => 0, coll, st: st2, streamer: streamer2, busLines: ws.busLines });
    await T2.readySignals; T2.onTeleport(st2.pos);
    const steps = async k => { for (let f = 0; f < k; f++) { T2.update(0.1, st2.pos, null, null); if (f % 10 === 0) await new Promise(r => setTimeout(r, 5)); } };
    const pk = () => T2.parked.map(p => [p.motion[4], p.motion[6]]);
    await steps(40);
    const first = pk().map(([x, z]) => [Math.hypot(x - PX, z - PZ), x, z]).sort((a, b) => a[0] - b[0])[0];
    assert.ok(first && first[0] < 20, `${nm}: a parked car near the spot (${first?.[0].toFixed(1)} m)`);
    st2.pos.set(first[1], 0, first[2]); T2.onTeleport(st2.pos); await steps(40);
    const ds = pk().map(([x, z]) => Math.hypot(x - first[1], z - first[2])), in6 = ds.filter(d => d < 9).length, ring = ds.filter(d => d >= 9 && d < 80).length;
    console.log(`[info] ${nm}: ${PH.S.length} yard and ${PH.ag.length} apartment stalls in the chunk, nearest ${nst.toFixed(1)} m; nearest parked car ${first[0].toFixed(1)} m from the spot; after a teleport onto it ${in6} parked within 9 m, ${ring} at 9 to 80 m`);
    assert.equal(in6, 0, `${nm}: no parked car within 9 m of the spawn (${in6})`);
    assert.ok(ring >= 3, `${nm}: cars still parked around (${ring})`);
    console.log(`[PASS] 5. ${nm}: spawn onto a parked car's spot leaves it empty, ${ring} parked cars around`);
  }
}
console.log(`[PASS] ${sum.map(([id, , , , a]) => `${id} ${a} stalls in 150 m`).join(', ')}: no overlapping stalls, no bench or tree in a stall`);
console.log('=== REGIONAL YARD STALL CLEAR TESTS PASSED ===');
process.exit(0);
