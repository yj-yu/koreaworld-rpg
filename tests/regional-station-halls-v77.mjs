// [BLDG-A] V77 station halls under viaducts, forecourt stops, station points snapped to OSM, landmark stations left to their landmarks,
// block-yards kept off the forecourts, and the shot's viaduct and facing-wall rules (gpu-a shots-1214-s: Cheonan-Asan 36.7940,127.1040
// has no station building under its elevated tracks and piers over the spawn; Pyeongtaek station forecourt 36.9910,127.0850 reads as a
// parking lot and the spawn ends 1 m from the station wall). Harness of tests/regional-block-yards.mjs (copied) for the real chunks.
//  1. station-halls.json: 천안아산 under a viaduct (elev 5+, fallback hall); 평택 (EXTRA) with its north-east forecourt;
//     평택지제 snapped to the real Jije station; a hall whose footprint a regional hero landmark reaches carries its id (r[14]): 부산역, 대전역
//  2. buildHalls 천안아산: a solid collider (no walk-under) topped at ground + elev - UNDER_GAP, nothing drawn above the pier caps (rails - 3 m)
//  3. forecourt stops at 평택: taxi pole and bus shelter bench outside the footprint, inside the forecourt band; none at 강릉
//  4. block-yards at Pyeongtaek: no stalls on the real 평택 forecourt, plus a paved control with and without station-halls circles
//  5. shot rules from public/app-ext/shot.js: shotView (a wall within SHOT_VIEW m ahead counts, facing away does not) and the V77 move-out
//     to a spot with a clear view; shotDeck on the drawn viaduct at Cheonan-Asan (railways.js at the real rw tiles), move-out off the deck
// Run: node tests/regional-station-halls-v77.mjs
import { createShotChecks, createShotSearch, SHOT_DECK as DECK, SHOT_VIEW as VIEW } from '../public/app-ext/shot.js';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SPOTS = [['pyeongtaek', 36.9910, 127.0850]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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

// 1)
const J = JSON.parse(fs.readFileSync('public/props-ext/station-halls.json', 'utf8')), row = n => J.s.find(r => r[0] === n);
const SH = await import('../public/props-ext/station-halls.js');
const pipA = (x, z, P) => { let c = false; for (let i = 0, j = P.length / 2 - 1; i < P.length / 2; j = i++) { const xi = P[2 * i], zi = P[2 * i + 1], xj = P[2 * j], zj = P[2 * j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const front = r => { const F = r[3], n = F.length / 2, i = r[4], ax = F[2 * i], az = F[2 * i + 1], bx = F[2 * ((i + 1) % n)], bz = F[2 * ((i + 1) % n) + 1], L = Math.hypot(bx - ax, bz - az); let nx = (bz - az) / L, nz = -(bx - ax) / L; if (((ax + bx) / 2 - r[1]) * nx + ((az + bz) / 2 - r[2]) * nz < 0) { nx = -nx; nz = -nz; } return { ax, az, bx, bz, L, nx, nz }; };
const band = (r, pad = 0) => { const f = front(r), D = Math.min(30, Math.max(...r[9])) + pad; return [f.ax, f.az, f.bx, f.bz, f.bx + f.nx * D, f.bz + f.nz * D, f.ax + f.nx * D, f.az + f.nz * D]; };
{
  const ca = row('천안아산'), pt = row('평택'), jj = row('평택지제');
  assert.ok(ca && ca[13] >= 5 && ca[7] === 0 && ca[8] < SH.COV_MK, '천안아산 under a viaduct, drawn by the module');
  const [cx, cz] = toXZ(36.7940, 127.1040), F = ca[3]; let ed = Infinity;
  for (let i = 0, n = F.length / 2; i < n; i++) { const j = (i + 1) % n, ax = F[2 * i], az = F[2 * i + 1], dx = F[2 * j] - ax, dz = F[2 * j + 1] - az, t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / (dx * dx + dz * dz))); ed = Math.min(ed, Math.hypot(cx - ax - dx * t, cz - az - dz * t)); }
  console.log(`[info] the Cheonan-Asan spot is ${pipA(cx, cz, F) ? 'inside' : ed.toFixed(1) + ' m outside'} the hall`); assert.ok(pipA(cx, cz, F) || ed < 30, 'the hall at the Cheonan-Asan spot');
  assert.ok(pt && Math.max(...pt[9]) >= 20, '평택 hall with a forecourt');
  const f = front(pt), [nx2, nz2] = toXZ(36.9918, 127.0860); assert.ok(((nx2 - (f.ax + f.bx) / 2) * f.nx + (nz2 - (f.az + f.bz) / 2) * f.nz) > 0, '평택 forecourt faces the north-east plaza');
  const [jx, jz] = toXZ(37.0188, 127.0705); assert.ok(jj && Math.hypot(jj[1] - jx, jj[2] - jz) < 150, '평택지제 at the real Jije station');
  const LM = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')).heroLandmarks.filter(l => l.kr);
  for (const r of J.s) for (const l of LM) { const [lx, lz] = toXZ(l.lat, l.lon); if (pipA(lx, lz, r[3])) assert.equal(r[14], l.id, `${r[0]} marked with landmark ${l.id}`); }
  assert.ok(LM.some(l => l.id === row('부산역')?.[14]) && LM.some(l => l.id === row('대전역')?.[14]), 'Busan and Daejeon halls marked with their landmarks');
  assert.equal(ca[14], 'station-ktx-cheonan-asan');
  assert.equal(row('김천구미')[14], 'station-ktx-gimcheon-gumi');
  assert.equal(pt[14], 0, 'Pyeongtaek uses its regular hall');
  execFileSync(process.execPath, ['scripts/bake-station-halls.mjs', '--landmarks-only', '--check'], { stdio: 'inherit' });
  console.log(`[info] 천안아산 elev ${ca[13]} m, cov ${ca[8]}; 평택 forecourt up to ${Math.max(...pt[9])} m; 평택지제 ${Math.hypot(jj[1] - jx, jj[2] - jz).toFixed(0)} m from the OSM station; ${J.s.length} halls`);
  console.log('[PASS] 1. station-halls.json: viaduct hall, Pyeongtaek, Jije snapped, landmark stations skipped');
}
// 2)
{
  const r = row('천안아산'), g = 40, b = SH.buildHalls(THREE, [r], r[1], r[2], () => g);
  assert.equal(b.colls.length, 1); const c = b.colls[0];
  assert.ok(c.bx === undefined && Math.abs(c.top - (g + r[13] - SH.UNDER_GAP)) < .01, 'solid collider under the deck');
  let maxY = -Infinity; for (let i = 1; i < b.P.length; i += 3) maxY = Math.max(maxY, b.P[i]);
  console.log(`[info] 천안아산: block top ${c.top}, highest vertex ${maxY.toFixed(2)}, rails at ${g + r[13]} or higher, pier caps from ${g + r[13] - 3}`);
  assert.ok(maxY <= g + r[13] - 3 + .01, 'nothing above the pier caps');
  assert.ok(b.P.every(Number.isFinite) && b.C.every(v => v >= 0 && v <= 1), 'finite geometry');
  console.log('[PASS] 2. Cheonan-Asan: concourse under the viaduct');
}
// 3)
{
  const colorAt = (b, col) => { const out = []; for (let i = 0; i < b.C.length; i += 3) if (Math.abs(b.C[i] - col[0]) < 1e-6 && Math.abs(b.C[i + 1] - col[1]) < 1e-6 && Math.abs(b.C[i + 2] - col[2]) < 1e-6) out.push([b.P[i], b.P[i + 1], b.P[i + 2]]); return out; };
  const r = row('평택'), b = SH.buildHalls(THREE, [r], r[1], r[2], () => 40), B = band(r, 1);
  const pole = colorAt(b, [.85, .7, .1]), bench = colorAt(b, [.45, .3, .18]);
  console.log(`[info] 평택: taxi pole vertices ${pole.length}, bench vertices ${bench.length}`);
  assert.ok(pole.length >= 8 && bench.length >= 8, 'taxi rank and bus shelter');
  for (const [x, , z] of [...pole, ...bench]) assert.ok(!pipA(x, z, r[3]) && pipA(x, z, B), 'stops on the forecourt, outside the hall');
  const g = row('강릉'), bg = SH.buildHalls(THREE, [g], g[1], g[2], () => 40);
  assert.equal(colorAt(bg, [.85, .7, .1]).length + colorAt(bg, [.45, .3, .18]).length, 0, 'no stops at 강릉 (bldg-d station-fronts)');
  console.log('[PASS] 3. taxi rank and bus shelter on the Pyeongtaek forecourt, none at Gangneung');
}
// 4)
{
  const [, , , TX, TZ] = SPOTS[0], r = row('평택'), B = band(r);
  const EX2 = [...EX, ...BY.exOf([null, null, null, J])];
  assert.equal(EX2.length, EX.length + J.s.length, 'one circle per hall');
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const PARKS = BY.parksOf((await import('../public/props/small-parks-data.js')).SMALL_PARKS);
  const inBand = (ex, surface) => {
    let n = 0, all = 0;
    for (const { tx, tz, coll } of nb) {
      BY.place({ tx, tz, coll, bAt, rd, H: () => 0, cover: surface, ex, roads, parks: PARKS });
      for (const s of BY.placeSteps.last.stalls) {
        all++;
        if (pipA(s.x, s.z, B)) n++;
      }
    }
    return [n, all];
  };
  const [actual, elsewhere] = inBand(EX2, cover);
  assert.equal(actual, 0, 'the real station forecourt stays clear');
  assert.ok(elsewhere > 0, 'block-yards elsewhere stays on the real map');

  // The ground raster can rule out parking before the station exclusion runs.
  // Keep the real buildings, roads and parks, and pave just the forecourt for the control.
  const paved = (x, z) => pipA(x, z, B) ? 0 : cover(x, z);
  const [n0, a0] = inBand(EX, paved), [n1, a1] = inBand(EX2, paved);
  console.log(`[info] Pyeongtaek block-yards: stalls on the paved 평택 forecourt ${n0} (of ${a0} in 9 chunks) without the hall circles, ${n1} (of ${a1}) with them`);
  assert.ok(n0 > 0 && n1 === 0, 'block-yards keeps off the station forecourt');
  assert.ok(a1 > 0, 'block-yards elsewhere stays');
  console.log('[PASS] 4. block-yards off the Pyeongtaek forecourt');
}
// 5)
{
  assert.ok(VIEW >= 4 && DECK >= 6, 'viaduct and wall clearances');
  // a 20 x 20 m box building west of x = 0 (x -20..0, z -10..10), roof 30 m
  const coll = { roofAt: (x, z) => x > -20 && x < 0 && z > -10 && z < 10 ? 30 : -Infinity };
  const { shotView } = createShotChecks({ coll, heightAt: () => 0 });
  const W = Math.PI * 1.5, E = Math.PI / 2;
  assert.ok(shotView(1, 0, 1.7, W) && shotView(5, 0, 1.7, W) && !shotView(1, 0, 1.7, E) && !shotView(8, 0, 1.7, W), 'a wall within SHOT_VIEW m ahead');
  const no = () => false;
  const mv = (x, z, h, deck) => createShotSearch({
    shotDeck: deck, shotView, shotRail: no, shotStruct: no, shotTrunk: no, shotLot: no,
    shotBlocked: (px, pz) => coll.roofAt(px, pz) > 0, shotClear: () => true,
  }, 1.7, { h, p: 0 }, 75).deck(x, z, []);
  const f = mv(1, 0, W, () => false);
  console.log(`[info] 1 m from a wall facing it: moved to ${f.x.toFixed(1)},${f.z.toFixed(1)} (view clear ${!shotView(f.x, f.z, 1.7, W)})`);
  assert.ok(f && !shotView(f.x, f.z, 1.7, W) && coll.roofAt(f.x, f.z) < 0, 'moved to a spot with a clear view');
  // the drawn viaduct at Cheonan-Asan
  globalThis.window = globalThis; globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
  globalThis.fetch = async url => { const s = String(url).replace(document.baseURI, '').replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s); if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } return { ok: false, status: 404 }; };
  globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 0); globalThis.cancelAnimationFrame = id => clearTimeout(id); globalThis.__game = { env: { tod: 'noon' } };
  const { createRailways } = await import('../public/props-ext/railways.js'), sc = new THREE.Scene(), rw = createRailways({ THREE }, sc, () => 40);
  const [X, Z] = toXZ(36.7940, 127.1040);
  for (let k = 0, same = 0, lastS = ''; k < 1500 && same < 30; k++) { rw.update(X, Z); await new Promise(r => setTimeout(r, 5)); const s = (sc.getObjectByName('railways')?.geometry.attributes.position.count || 0) + ',' + rw.piersNear(X, Z, 2000).length; same = s !== '0,0' && s === lastS ? same + 1 : 0; lastS = s; }
  const scene2 = { userData: { railNear: { deck: (x, z, r) => rw.deckNear(x, z, r) } } };
  const { shotDeck } = createShotChecks({ scene: scene2 });
  let dk = null; for (let r = 0; r <= 60 && !dk; r += 2) for (let a = 0; a < 24 && !dk; a++) { const x = X + Math.cos(a / 24 * Math.PI * 2) * r, z = Z + Math.sin(a / 24 * Math.PI * 2) * r; if (rw.deckNear(x, z, 1)) dk = [x, z]; }
  const piers = rw.piersNear(X, Z, 300).length;
  console.log(`[info] Cheonan-Asan: viaduct point ${dk ? Math.hypot(dk[0] - X, dk[1] - Z).toFixed(0) + ' m from the spot' : 'none'}, ${piers} piers within 300 m, the spot ${shotDeck(X, Z) ? 'under' : 'clear of'} the deck`);
  assert.ok(dk && shotDeck(...dk), 'a spot on the viaduct line counts');
  const fd = mv(dk[0], dk[1], 0, shotDeck); const yes = fd && !shotDeck(fd.x, fd.z) && !rw.deckNear(fd.x, fd.z, DECK);
  console.log(`[info] off the deck: moved ${fd ? Math.hypot(fd.x - dk[0], fd.z - dk[1]).toFixed(1) : '-'} m`);
  assert.ok(yes, 'moved off the deck');
  rw.dispose(); globalThis.fetch = origFetch;
  console.log('[PASS] 5. shot: facing-wall and viaduct rules move the eye');
}
// 6) runtime: halls marked with a landmark the game has are left out; without landmark data all are drawn
{
  const WS = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')), cnt = async (ws, name, supply = false) => {
    const ex = []; globalThis.window = globalThis; const r = row(name), pos = { x: r[1], z: r[2] };
    globalThis.__game = { st: { pos }, streamer: { collider: { extra: ex, addExtra(l) { ex.push(...l); } } } };
    const f0 = globalThis.fetch;
    let reads = 0;
    globalThis.fetch = async u => {
      const world = String(u).includes('world-static');
      if (world) reads++;
      return { ok: true, json: async () => world ? ws : J };
    };
    const sc = new THREE.Scene(), sh = SH.createStationHalls({ THREE, heroLandmarks: supply ? ws.heroLandmarks : undefined }, sc, () => 40);
    await new Promise(res => setImmediate(res));
    sh.update(pos.x, pos.z);
    const mesh = sc.getObjectByName('station-halls');
    const triangles = (mesh?.geometry.index.count || 0) / 3;
    const colliders = ex.length;
    sh.dispose(); globalThis.fetch = f0;
    assert.equal(reads, supply ? 0 : 1, 'reuse the game landmark list when supplied');
    assert.equal(sc.getObjectByName('station-halls'),undefined);
    return {triangles,colliders};
  };
  for (const name of ['천안아산','익산']) {
    const live = await cnt(WS,name);
    assert.ok(live.triangles && live.colliders, name + ' retains the mapped hall under the compact model');
    assert.deepEqual(live,await cnt({},name));
    assert.deepEqual(live,await cnt(WS, name, true));
  }
  for (const name of ['대전역', '울산', '광명']) {
    assert.deepEqual(await cnt(WS, name), {triangles:0,colliders:0}, name + ' left to its landmark');
    assert.deepEqual(await cnt(WS, name, true), {triangles:0,colliders:0});
    assert.ok((await cnt({}, name)).triangles > 0, name + ' drawn without landmark data');
  }
  console.log('[PASS] 6. runtime leaves landmark stations to their landmarks');
}
console.log('=== REGIONAL STATION HALLS V77 TESTS PASSED ===');
process.exit(0);
