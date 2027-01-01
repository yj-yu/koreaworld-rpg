// [BLDG-D] gpu-a shots-1213-s 울산 1,창원 1,울산 3: 지방 도심 큰 블록 안 맨 포장 마당(public/props/block-yards.js, 추정)
//   삼산동,상남동 세 자리 청크에서 마당이 잡히고 그 자리 둘레(150 m 안)에 칸,나무,가로등이 있음. 모든 칸,나무,의자,가로등이 건물 밖,길 밖(차선 판정 rd 0.3 m),
//   덮개 0(맨 포장) 위, apt-grounds 소품 3 m 밖, 작은 공원 면 밖(공원 소품과 안 겹침), 역,주차장,휴게소 둘레 밖. 같은 입력이면 같은 결과. 울산 3 외딴 관리실(35.54055,129.33487)엔 차단기와 울타리.
//   런타임 층: 칸 자리가 scene.userData.aptStalls '#yards'로, 나무가 addTrees로, 밤(uGlow)에 가로등 머리가 켜짐
import { regionalRoadQueries } from './lib/regional-road-queries.mjs';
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
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SPOTS = [['ulsan-1a', 35.5367, 129.3386], ['ulsan-1b', 35.5405, 129.3350], ['changwon-1', 35.2245, 128.6825]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
// A mapped landmark replaces part of a large forecourt. An exclusion
// at the start of a long row used to rotate every stall in the block.
{
  const coll = [];
  for (const x of [200, 280]) for (const z of [182, 302]) {
    coll.push({ x0: x, x1: x + 18, z0: z, z1: z + 16, top: 16,
      pts: [x, z, x + 18, z, x + 18, z + 16, x, z + 16] });
  }
  const run = (options = {}) => {
    const items = BY.place({ tx: 0, tz: 0, coll, bAt: () => coll, H: () => 0, rd: () => false,
      cover: (x, z) => x > 80 && x < 420 && z > 202 && z < 298 ? 0 : 3, ...options });
    return { stalls: BY.placeSteps.last.stalls, items };
  };
  const poly = [129, 213, 169, 213, 169, 266, 129, 266];
  const before = run();
  const after = run({ clipYards: [poly] });
  const inside = it => sp.pip(it.x, it.z, poly);
  assert.ok(before.stalls.filter(inside).length > 30);
  assert.ok(!after.stalls.some(inside) && !after.items.some(inside), 'reserve the plot and paths');
  const corner = ({ x, z, yaw }) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return [-1.25, 1.25].some(u => [-2.5, 2.5].some(v => inside({ x: x + u * c + v * s, z: z - u * s + v * c })));
  };
  assert.ok(before.stalls.some(it => !inside(it) && corner(it)), 'a row straddles the boundary');
  assert.ok(!after.stalls.some(corner), 'a parked car must fit, even at the corners');
  const { lamps, trees, lines } = BY.placeSteps.last;
  assert.ok(lamps > 0 && lamps < before.items.filter(it => it.lh).length);
  assert.equal(after.items.filter(it => it.lh).length, lamps);
  assert.equal(after.items.filter(it => it.s[0] === .16 && it.s[1] === 6.5).length, lamps);
  assert.equal(after.items.filter(it => it.tree).length, trees);
  assert.equal(after.items.filter(it => it.s[0] === 5 && it.s[2] === .1).length, lines);
  const east = a => a.filter(it => it.x > 200);
  assert.ok(east(before.stalls).length > 150 && east(before.items).some(it => it.tree));
  assert.deepEqual(east(after.stalls), east(before.stalls), 'the rest of the row keeps its stalls');
  assert.deepEqual(east(after.items), east(before.items), 'the rest keeps trees, lamps and painted lines');
  // Removing the old building also changes the distance field.
  // The row outside the new plot must retain the very same stalls.
  const old = { x0: 134, x1: 161, z0: 214, z1: 260, top: 18,
    pts: [134, 214, 161, 214, 161, 260, 134, 260] };
  const withBuilding = run({ bAt: () => [...coll, old], clipYards: [poly] });
  assert.notDeepEqual(withBuilding.stalls, after.stalls, 'the old footprint matters');
  const saved = run({ formerBuildings: [{ tx: 0, tz: 0, pts: old.pts }], clipYards: [poly] });
  assert.deepEqual(saved.stalls, withBuilding.stalls, 'retain the original axes without a collider');
  assert.deepEqual(saved.items, withBuilding.items, 'keep the same lamps, paint and planting');
  // A school can otherwise claim the lot when its neighbour gets a
  // landmark model. Its field also reserves space in the parking grid.
  const school = { k: 4, top: 12, x0: 197, x1: 257, z0: 168, z1: 182,
    pts: [197, 168, 257, 168, 257, 182, 197, 182] };
  const museum = { top: 17, x0: 206, x1: 249, z0: 212, z1: 240,
    pts: [206, 212, 249, 212, 249, 240, 206, 240] };
  const campus = [...coll.slice(1), school];
  const original = [...campus, museum];
  const withMuseum = run({ coll: original, bAt: () => original });
  const replaced = run({ coll: campus, bAt: () => campus, formerBuildings: [{ tx: 0, tz: 0, pts: museum.pts }] });
  assert.ok(withMuseum.stalls.length > 100);
  assert.equal(replaced.stalls.length, withMuseum.stalls.length, 'the school field must not shift the parking rows');
  assert.deepEqual(replaced, withMuseum);
  // With only three neighbours the grove and the rows disappear
  // together. A replacement on the adjacent tile must not be counted.
  const nearby = coll.slice(1);
  const fewer = { coll: nearby, bAt: () => nearby, clipYards: [poly] };
  const former = { tx: 0, tz: 0, pts: coll[0].pts };
  assert.equal(run(fewer).stalls.length, 0);
  assert.equal(run({ ...fewer, formerBuildings: [former] }).stalls.length, after.stalls.length, 'count the replaced building in its own tile');
  assert.deepEqual(run({ ...fewer, formerBuildings: [{ ...former, tx: 1 }] }), run(fewer));
  // A tall hall can also qualify an otherwise empty block. Its height
  // is measured from the local ground, even far above sea level.
  const hall = { x0: 190, x1: 310, z0: 84, z1: 184, top: 121,
    pts: [190, 84, 310, 84, 310, 184, 190, 184] };
  const plaza = { coll: [], H: () => 100, bAt: () => [] };
  const towerLot = run({ ...plaza, coll: [hall], bAt: () => [hall] });
  assert.ok(towerLot.stalls.length > 150);
  const mapped = { tx: 0, tz: 0, h: 21, pts: hall.pts };
  const retained = run({ ...plaza, formerBuildings: [mapped] });
  assert.equal(retained.stalls.length, towerLot.stalls.length, 'retain the density of the tall hall');
  assert.deepEqual(retained.stalls, towerLot.stalls);
  assert.equal(run({ ...plaza, formerBuildings: [{ ...mapped, h: 19 }] }).stalls.length, 0);
  // A sloping site can leave the same roof below the threshold.
  const slope = { ...plaza, H: x => x === 190 || x === 310 ? 98 : 100 };
  assert.equal(run({ ...slope, formerBuildings: [mapped] }).stalls.length, 0, 'measure the old roof above local grade');
  const O = { lon: 0, lat: 0, kx: 1, kz: 1 };
  const circles = [[-250, 155, 110, '지방 랜드마크 본관'], [-235, 153, 16, '본관 앞'], [-214, 164, 14, '별관']];
  assert.deepEqual(BY.siteEx({ circles }, O, ['본관']), [[164, 214, 14]], 'retain the clearance of another site');
  const unrelated = [[-214, 164, 14, '본관동 앞'], [-200, 160, 12, 0], [-201, 166, 12]];
  assert.deepEqual(BY.siteEx({ circles: unrelated }, O, ['본관']), BY.siteEx({ circles: unrelated }, O));
  assert.equal(BY.siteEx({ circles }, O)[0][2], 60, 'ordinary sites keep the cap');
  const away = poly.map((v, i) => i % 2 ? v : v + 500);
  assert.deepEqual(run({ clipYards: [away] }), before, 'adjacent tile');
  assert.deepEqual(run({ exP: [poly], clipYards: [away] }), run({ exP: [poly] }), 'ordinary exclusions');
}
const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8')))), ...BY.lotCircles({ manifest })];

const lin = c => c.map(v => v ** 2.2), near3 = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
const YEL = lin([0.92, 0.72, 0.1]), MESH = lin([0.3, 0.45, 0.32]);
const AG = (await import('../public/props/apt-grounds.js')).make(L), SPK = (await import('../public/props/small-parks.js')).make(L), SPDATA = (await import('../public/props/small-parks-data.js')).SMALL_PARKS;
const PARKS = BY.parksOf(SPDATA), SPD = SPK.index(SPDATA);
const res = {}, HUT = toXZ(35.54055, 129.33487);
for (const [id, x, z, TX, TZ] of SPOTS) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const c = built.get(TX + ',' + TZ), blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const ctx = { tx: TX, tz: TZ, coll: c.coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS };
  const items = BY.place(ctx), R = BY.placeSteps.last, again = BY.place(ctx);
  assert.equal(JSON.stringify(again), JSON.stringify(items), `${id}: same input, same layout`);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const near = Math.min(...R.yards.map(y => Math.hypot(y.x - x, y.z - z)));
  const around = R.stalls.filter(s => Math.hypot(s.x - x, s.z - z) < 150).length;
  assert.ok(near < 150 && around >= 40, `${id}: yard at the shot (${near.toFixed(0)} m, ${around} stalls in 150 m)`);
  assert.ok(R.lamps >= 10 && R.trees >= 20 && R.benches >= 5, `${id}: trees, benches, lamps (${R.trees}, ${R.benches}, ${R.lamps})`);
  const ag = sp.run(AG.placeSteps({ coll: c.coll, bAt, rd, H: () => 0, roads })), pk = SPK.place({ tx: TX, tz: TZ, bAt, rd, H: () => 0, BY: SPD });
  for (const s of R.stalls) {
    assert.ok(!inB(s.x, s.z) && !rd(s.x, s.z, 0.3, 9, 0, 1) && cover(s.x, s.z) === 0, `${id}: stall on open paving`);
    assert.ok(!ag.some(a => Math.abs(a.x - s.x) < 3 && Math.abs(a.z - s.z) < 3), `${id}: stall clear of apartment grounds`);
    assert.ok(!PARKS.some(q => sp.pip(s.x, s.z, q[4])), `${id}: stall outside small parks`);
    assert.ok(!EX.some(([ex, ez, r]) => Math.hypot(s.x - ex, s.z - ez) < r - 2.5), `${id}: stall outside station, lot and rest area circles`);
  }
  const yard = items.filter(it => !near3(it.col, YEL) && !near3(it.col, MESH) && !(it.s[0] === 0.1 && it.s[2] === 0.5) && !(it.s[0] === 0.06 && it.s[1] === 1.24));
  for (const it of yard) assert.ok(!inB(it.x, it.z) && !rd(it.x, it.z, 0.3, 9, 0, 1), `${id}: yard part outside buildings and roads ${JSON.stringify(it.s)}`);
  const pkHit = items.filter(it => pk.some(a => { const r = Math.max(a.s?.[0] || 0, a.s?.[2] || 0) / 2 + 1; return Math.abs(a.x - it.x) < r && Math.abs(a.z - it.z) < r; })).length;
  assert.equal(pkHit, 0, `${id}: no part on a small park prop`);
  for (const it of items.filter(it => it.lh)) assert.ok(it.y > 6 && it.y < 7, `${id}: lamp head at 6 to 7 m`);
  res[id] = { smallParkProps: pk.length, yards: R.yards.length, nearest: +near.toFixed(0), stallsIn150m: around, stalls: R.stalls.length, lines: R.lines, trees: R.trees, benches: R.benches, lamps: R.lamps, huts: R.huts.length, items: items.length };
  if (id === 'ulsan-1b') {
    const h = R.huts.find(q => Math.hypot(q.x - HUT[0], q.z - HUT[1]) < 6);
    assert.ok(h, 'ulsan 3 guard hut found');
    const by = items.filter(it => Math.hypot(it.x - h.x, it.z - h.z) < 16);
    const post = by.filter(it => near3(it.col, YEL)).length, arm = by.filter(it => it.s[0] === 0.1 && it.s[2] === 0.5 && Math.abs(it.y - 0.95) < 1e-9).length, fence = by.filter(it => near3(it.col, MESH)).length;
    assert.ok(post === 1 && arm >= 5 && fence >= 3, `ulsan 3: barrier and fence (${post}, ${arm}, ${fence})`);
    for (const it of by.filter(it => near3(it.col, YEL) || near3(it.col, MESH))) assert.ok(!inB(it.x, it.z) && !rd(it.x, it.z, 0.3, 9, 0, 1), 'hut parts outside buildings and roads');
    res.hut = { post, arm, fence };
  }
}
// 런타임(울산 1 청크): 칸 넘김, 나무, 밤 가로등
{
  const [, x, z] = SPOTS[0];
  const coll = new ChunkCollider(); for (const [k, c] of built) coll.setChunk(k, c.coll);
  let trees = 0; const glow = { value: 0 };
  const streamer = { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, ...regionalRoadQueries(built), addTrees: (k, m) => { assert.equal(k, 'zelk'); trees += m.length / 16; return () => { trees -= m.length / 16; }; } };
  const scene = new THREE.Scene(), pools = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uGlow: glow } }));
  pools.name = 'streetlight-pools'; scene.add(pools);
  // No rail layer here. The fallback uses wall time, so a fast host
  // must not spend all 6000 simulated frames before four seconds pass.
  const waitUntil = performance.now() + 4000;
  const layer = BY.create({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0, coverAt: cover, manifest: { origin: O, chunks: {} }, blockYardsEx: EX, blockYardsParks: PARKS });
  const p = { x, y: 0, z };
  for (let f = 0; f < 6000 && (f < 10 || layer.busy); f++) {
    layer.update(1 / 60, p);
    if (performance.now() < waitUntil) {
      assert.equal(scene.userData.aptStalls?.size || 0, 0, 'wait for rails before publishing stalls');
      await new Promise(r => setTimeout(r, 1000 / 60));
    } else await new Promise(r => setImmediate(r));
  }
  assert.equal(layer.busy, false, 'yard placement finished without rail data');
  const st = [...(scene.userData.aptStalls || new Map())].filter(([k]) => k.endsWith('#yards'));
  assert.ok(st.length >= 1 && st.reduce((a, [, v]) => a + v.length, 0) >= 200 && scene.userData.aptStallsV >= 1, 'stalls handed to traffic under #yards');
  assert.ok(layer.mesh.count > 500 && trees >= 50, `runtime draws yards (${layer.mesh.count} boxes, ${trees} trees)`);
  assert.ok(!layer.heads.visible, 'lamp heads dark by day');
  glow.value = 1; layer.update(1 / 60, p);
  assert.ok(layer.heads.visible && layer.heads.count >= 20 && layer.pools?.visible && layer.pools.count >= 10, `night lamps (${layer.heads.count} heads, ${layer.pools?.count} pools)`);
  assert.equal(layer.pools.material, pools.material, 'pools share the street light pool material');
  res.runtime = { boxes: layer.mesh.count, trees, stalls: st.reduce((a, [, v]) => a + v.length, 0), heads: layer.heads.count, pools: layer.pools.count };
  layer.dispose();
  assert.equal(trees, 0, 'trees freed on dispose');
}
console.log('[PASS] regional-block-yards', JSON.stringify(res));
process.exit(0);
