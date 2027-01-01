// [BLDG-D] gpu-a shots-1214-k 여수 2: 오동도 뭍 들머리(34.7440,127.7518) 맨 판 + 바다 판 사선 모서리, 20시 가로등 0 검사 (node tests/regional-sea-walls.mjs)
//   public/props/sea-walls.js(promenades.js create가 같이 만듦): 포장 땅(≥ 1.2 m)과 바다가 지형 한 칸 비탈로 만나는 곳에 돌 앞치마 + 수직 면 + 난간 + 가로등(밤 발광 + 웅덩이)
//  1. 들머리 3 × 3(워커 빌드 + 런타임 지형 타일): 결정적, 쏜 자리 80 m 안 호안 15+, 가로등 4+
//     선분마다: 면이 높이 LEVEL 등고선을 가름(앞뒤 0.3 m), 바다 쪽 2 m가 물 칸이고 높이 ≤ 0.3, 앞치마 위 = top + 0.06이 면 ~ 뒤 사이 지형 이상(비탈을 덮음), 뒤 끝 지형 ≥ top − 0.08
//     상자: 길이 = 선분 + 0.3, 밑 −1.5, 가운데,뒤 모서리 건물 밖,길(≤ 9) 0.5 m 밖. 난간 기둥은 위 + 0.525, 가로등 머리(lh)는 위 + 4.85, 기록 수 = 항목 수
//     위 높이는 HMAX 이하(비탈, 절벽에는 호안 없음)
//  2. coverAt 없으면 빈 배열, 피할 점(산책로 선)을 선분 가운데마다 주면 0, 안벽(ports) 120 m 안은 0
//  3. 런타임: promenades create(자료 셋 + coverAt)가 sea-walls 층을 같이 만듦, 낮엔 밤 메시 없음, 밤엔 머리 = 가로등 수(발광 9), 웅덩이 = 길 가로등 재질, dispose 뒤 장면 = 길 웅덩이만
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
const SPOTS = [['odongdo', 34.7440, 127.7518]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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

const f2 = globalThis.fetch, [, X, Z, TX, TZ] = SPOTS[0];
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return { ok: false, status: 404 }; };
for (let a = Math.floor((TX * 500 - 560) / 1000); a <= Math.floor((TX * 500 + 1060) / 1000); a++) for (let b = Math.floor((TZ * 500 - 560) / 1000); b <= Math.floor((TZ * 500 + 1060) / 1000); b++) if (!TT.has(a + ',' + b)) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false)));
globalThis.fetch = f2;
const H = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); if (!t) return NaN; const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
const SWm = await import('../public/props/sea-walls.js'), SW = SWm.make(L);
const QU = JSON.parse(fs.readFileSync('public/props/ports.json', 'utf8')).quays.map(q => q.p);
const blds = [...built.values()].flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = [...built.values()].flatMap(n => n.roads);
const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0, b.z0, b.x1, b.z1]);
const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && o.pts && sp.pip(x, z, o.pts));
// 1
const tot = { walls: 0, posts: 0, lamps: 0 }, all = [], segs = [];
for (const c of built.values()) {
  const ctx = { tx: c.tx, tz: c.tz, bAt, rd, H, cover, quays: QU }, items = SW.place(ctx), rec = SW.placeSteps.last;
  assert.deepEqual(SW.place(ctx), items, 'deterministic');
  for (const k in tot) tot[k] += rec[k];
  assert.equal(items.filter(i => i.lh).length, rec.lamps, 'lamp heads = lamps');
  assert.equal(items.filter(i => i.s[1] > 1.6 && i.s[2] > 0.5).length, rec.walls, 'apron blocks = walls');
  for (const s of rec.segs) {
    const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2, l = Math.hypot(s.bx - s.ax, s.bz - s.az);
    // 면이 LEVEL 등고선을 가름(바다 쪽 0.3 m ≤ LEVEL + 0.05, 땅 쪽 0.3 m ≥ LEVEL − 0.05; 지형 타일 이음매 계단도 됨)
    assert.ok(H(mx - s.nx * 0.3, mz - s.nz * 0.3) <= SWm.LEVEL + 0.05 && H(mx + s.nx * 0.3, mz + s.nz * 0.3) >= SWm.LEVEL - 0.05, 'face on the LEVEL contour');
    const sx = mx - s.nx * 2, sz = mz - s.nz * 2;
    assert.ok(H(sx, sz) <= 0.3 + 1e-6 && cover(sx, sz) === 3, 'sea in front');
    for (let d = 0; d <= s.D; d += 0.5) assert.ok(H(mx + s.nx * d, mz + s.nz * d) <= s.top + 0.06 + 1e-6, 'apron covers the slope');
    assert.ok(H(mx + s.nx * s.D, mz + s.nz * s.D) >= s.top - 0.08 - 1e-6, 'apron reaches the land top');
    const ux = (s.bx - s.ax) / l, uz = (s.bz - s.az) / l, px = mx + s.nx * s.D / 2, pz = mz + s.nz * s.D / 2;
    for (const [x, z] of [[px, pz], [mx + s.nx * s.D + ux * l / 2, mz + s.nz * s.D + uz * l / 2], [mx + s.nx * s.D - ux * l / 2, mz + s.nz * s.D - uz * l / 2]]) assert.ok(!inB(x, z) && !rd(x, z, 0.5, 9), 'apron off buildings and roads');
    const blk = items.find(i => Math.hypot(i.x - px, i.z - pz) < 1e-6 && i.s[2] > 0.5);
    assert.ok(blk && Math.abs(blk.s[0] - (l + 0.3)) < 1e-6 && Math.abs(blk.y - blk.s[1] / 2 + 1.5) < 1e-6 && Math.abs(blk.y + blk.s[1] / 2 - (s.top + 0.06)) < 1e-6, 'apron block size');
    assert.ok(s.top <= SWm.HMAX, 'a high slope or cliff gets no wall');
    segs.push(s);
  }
  for (const it of items.filter(i => i.lh)) { const s = segs.find(q => Math.abs(it.y - (q.top + 0.06 + 4.85)) < 1e-6); assert.ok(s, 'lamp head over the apron top'); }
  all.push(...items);
}
const nW = all.filter(i => i.s[1] > 1.6 && i.s[2] > 0.5 && Math.hypot(i.x - X, i.z - Z) < 80).length, nL = all.filter(i => i.lh && Math.hypot(i.x - X, i.z - Z) < 80).length;
assert.ok(nW >= 15 && nL >= 4, `shot spot: ${nW} apron blocks, ${nL} lamps within 80 m`);
// 2
const c0 = built.get(Math.floor(X / 500) + ',' + Math.floor(Z / 500));
assert.deepEqual(SW.place({ tx: c0.tx, tz: c0.tz, bAt, rd, H, quays: QU }), [], 'no coverAt: nothing');
const s0 = SW.place({ tx: c0.tx, tz: c0.tz, bAt, rd, H, cover, quays: QU }), segs0 = SW.placeSteps.last.segs;
assert.ok(segs0.length > 0);
assert.equal(SW.place({ tx: c0.tx, tz: c0.tz, bAt, rd, H, cover, quays: QU, avoid: segs0.map(s => [(s.ax + s.bx) / 2, (s.az + s.bz) / 2]) }).length, 0, 'promenade lines nearby: none');
{
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
  SW.place({ tx: c0.tx, tz: c0.tz, bAt, rd, H, cover, quays: [[X - 50, Z, X + 50, Z]] });
  const q = SW.placeSteps.last.segs;
  assert.ok(q.length < segs0.length && q.every(s => segD((s.ax + s.bx) / 2, (s.az + s.bz) / 2, X - 50, Z, X + 50, Z) >= 120), 'port quay: none within 120 m');
}
{ // 같은 땅을 12배 높인 바닷가(비탈, 절벽): 낮은 곳만 남고 tall로 셈
  SW.place({ tx: c0.tx, tz: c0.tz, bAt, rd, H: (x, z) => Math.max(H(x, z), H(x, z) * 12), cover, quays: QU });
  const q = SW.placeSteps.last;
  assert.ok(q.skip.tall > 0 && q.segs.every(s => s.top <= SWm.HMAX), 'cliff shore: no walls');
}
// 3
const PR = (await import('../public/props/promenades.js')).make(L);
const data = { prom: JSON.parse(fs.readFileSync('public/props/promenades.json', 'utf8')), bike: JSON.parse(fs.readFileSync('public/traffic-ext/bike-paths.json', 'utf8')), sea: JSON.parse(fs.readFileSync('public/props/seafronts.json', 'utf8')), quays: QU };
const cc2 = new ChunkCollider(); for (const [k, c] of built) cc2.setChunk(k, c.coll);
const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() { yield* roads; }, korea: { buildChunk: async () => ({ signs: [] }) } };
const scene = new THREE.Scene(), glow = { value: 0 }, sl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uGlow: glow } }));
sl.name = 'streetlight-pools'; sl.renderOrder = 2; scene.add(sl);
const layer = PR.create({ scene, streamer, coll: cc2, isLowSpec: () => false, heightAt: H, coverAt: cover, manifest: { origin: O, chunks: {} } }, data);
const p = { x: X, y: 0, z: Z };
for (let f = 0; f < 6000 && (f < 10 || layer.busy || layer.walls?.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
const W = layer.walls, wm = scene.getObjectByName('sea-walls');
assert.ok(W && wm === W.mesh && wm.count === W.items.length && W.items.filter(i => i.s[2] > 0.5 && i.s[1] > 1.6).length >= 15, `runtime walls ${wm?.count}`);
assert.ok(!W.heads && !scene.getObjectByName('sea-wall-lamp-heads'), 'day: no lamp mesh');
glow.value = 1; layer.update(1 / 60, p);
const lit = W.items.filter(i => i.lh).length;
assert.ok(W.heads && W.heads.visible && W.heads.count === lit && lit >= 4 && Math.abs(W.heads.material.emissiveIntensity - 9) < 1e-9, `night lamps ${W.heads?.count}`);
assert.ok(W.pools && W.pools.material === sl.material && W.pools.renderOrder === 2 && W.pools.visible && W.pools.count > 0, 'night pools');
const rt = { walls: wm.count, lamps: W.heads.count, pools: W.pools.count };
layer.dispose();
assert.deepEqual(scene.children, [sl], 'dispose');
console.log('[PASS] regional-sea-walls', JSON.stringify({ ...tot, near80: { walls: nW, lamps: nL }, runtime: rt }));
process.exit(0);
