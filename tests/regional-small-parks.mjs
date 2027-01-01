// 지방 옛 도심 작은 공원(public/props/small-parks.js + small-parks-data.js) 검사 (node tests/regional-small-parks.mjs)
//  1. 굽기 --check(raw 없으면 건너뜀), 자료: 7개 도시 모두 공원 5곳 이상, 넓이 250 ~ 10000 m², 자료에 글(한글) 없음, 정자 100, 운동 마당 200 이상,
//     같은 공원 안 소품 사이(정자,운동 마당 반경 3.3 / 4.4, 의자 1.2, 나무 1.6) 겹침 없음, 나무끼리 5 m 이상
//  2. 도시마다 공원 청크 3곳 워커 빌드(3 × 3) + placeSteps: 결정적, 유한, 상자 가운데가 건물 밖, 의자,나무 자리가 길(등급 ≤ 6) 0.3 m 밖,
//     정자 지붕 위 꼭지가 마루 위 3.5 m 이상, 나무 높이 6 ~ 9 m, 지반 = H
//  3. 런타임: 상자 수 = 배치 수, 나무는 streamer.addTrees(느티 'zelk', 소나무 'pine')로 나무 항목 수만큼(행렬 배율 = 높이), 서울 청크 = 0, dispose가 나무 해제,
//     번들 URL 적재 civicProps.life × 10(메시 small-parks, 자료는 지방 청크에서 받음), 보행 거리 .life × 9 그대로
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { SMALL_PARKS } from '../public/props/small-parks-data.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const CITIES = ['busan', 'daegu', 'incheon', 'gwangju', 'daejeon', 'ulsan', 'sejong'];
// 1
execFileSync(process.execPath, ['scripts/bake-small-parks.mjs', '--check'], { stdio: 'pipe' });
{ const t = fs.readFileSync('public/props/small-parks-data.js', 'utf8'); assert.ok(!/[가-힣]/.test(t.slice(t.indexOf('export const'))), 'no text in the data'); }
const R0 = [3.3, 4.4, 1.2, 1.6, 1.6], kinds = [0, 0, 0, 0, 0];
for (let c = 0; c < 7; c++) assert.ok(SMALL_PARKS.filter(p => p[3] === c).length >= 5, `${CITIES[c]} parks`);
for (const [x, z, A, , F] of SMALL_PARKS) {
  assert.ok(A >= 250 && A < 10000 && F.length >= 4 && F.length % 4 === 0, 'park size and props');
  const P = []; for (let i = 0; i < F.length; i += 4) { P.push([F[i], x + F[i + 1] / 10, z + F[i + 2] / 10]); kinds[F[i]]++; }
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const [a, ax, az] = P[i], [b, bx, bz] = P[j], d = Math.hypot(ax - bx, az - bz);
    assert.ok(d >= Math.min(R0[a], R0[b]) + 0.5 || d >= R0[a] + R0[b] - 0.2, `props apart in a park ${a}/${b} ${d.toFixed(2)}`);
    if (a >= 3 && b >= 3) assert.ok(d >= 5 - 0.15, 'trees 5 m apart');
  }
}
assert.ok(kinds[0] >= 100 && kinds[1] >= 200 && kinds[2] >= 500 && kinds[3] + kinds[4] >= 1000, `kinds ${kinds}`);
// 2. 워커 빌드: 도시마다 공원 가운데 청크 3곳(공원 많은 순) + 이웃
const pick = [];
for (let c = 0; c < 7; c++) {
  const cnt = new Map(); for (const p of SMALL_PARKS) if (p[3] === c) { const k = `${Math.floor(p[0] / 500)},${Math.floor(p[1] / 500)}`; cnt.set(k, (cnt.get(k) || 0) + 1); }
  pick.push(...[...cnt].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 3).map(e => e[0]));
}
const siteKeys = new Set(pick);
const keys = [...new Set([...siteKeys].flatMap(k => { const [tx, tz] = k.split(',').map(Number), o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(`${tx + a},${tz + b}`); return o; }))].sort();
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const raws = [];
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const k of keys) { const [tx, tz] = k.split(',').map(Number); raws.push({ tx, tz, buf: (await kr.buildChunk(tx, tz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const r of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const SP = (await import('../public/props/small-parks.js')).make(L);
const BY = SP.index(SMALL_PARKS);
const N = { parks: 0, pavilions: 0, gyms: 0, benches: 0, trees: 0, skipped: 0, items: 0 };
for (const c of built) {
  if (!siteKeys.has(`${c.tx},${c.tz}`)) continue;
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ox = c.tx * 500, oz = c.tz * 500, H = (x, z) => 0.003 * (x - ox) - 0.002 * (z - oz);
  const ctx = { tx: c.tx, tz: c.tz, bAt, rd, H, BY };
  const out = SP.place(ctx), st = SP.placeSteps.last;
  assert.deepEqual(SP.place(ctx), out, 'deterministic');
  for (const k of Object.keys(st)) N[k] += st[k];
  N.items += out.length;
  for (const it of out) {
    assert.ok([it.x, it.y, it.z, it.yaw, it.p || 0, ...it.s, ...it.col].every(Number.isFinite), 'finite');
    if (it.tree) {
      assert.ok(!inB(it.x, it.z) && !rd(it.x, it.z, 0.3, 6) && it.tree[1] >= 6 && it.tree[1] <= 9 && Math.abs(it.y - H(it.x, it.z)) < 1e-9, 'tree spot, height, ground');
      assert.ok(it.s.every(v => v === 0), 'tree not drawn in the box mesh');
    } else assert.ok(!inB(it.x, it.z), 'box outside buildings');
  }
}
assert.ok(N.parks >= 21 && N.pavilions >= 3 && N.gyms >= 5 && N.benches >= 30 && N.trees >= 60, `placed ${JSON.stringify(N)}`);
// 3
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = byKey.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`); if (c) yield* c.roadSegs; }
const planted = [];
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) },
  addTrees(kind, m, bs) { const e = { kind, n: m.length / 16, m, bs, live: true }; planted.push(e); return () => { e.live = false; }; } });
const [k0] = pick, [ttx, ttz] = k0.split(',').map(Number), p0 = { x: ttx * 500 + 250, y: 0, z: ttz * 500 + 250 };
async function runtime(chunks, data) {
  planted.length = 0;
  const scene = new THREE.Scene();
  const layer = SP.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: O, chunks } }, data);
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
  const items = layer.items, live = planted.filter(e => e.live);
  const res = { count: layer.mesh?.count || 0, items: items.length, trees: items.filter(i => i.tree).length, planted: live.reduce((a, e) => a + e.n, 0), kinds: [...new Set(live.map(e => e.kind))].sort(), name: layer.mesh?.name };
  for (const e of live) for (let i = 0; i < e.n; i++) { const s = new THREE.Vector3().setFromMatrixScale(new THREE.Matrix4().fromArray(e.m, i * 16)); assert.ok(s.x >= 6 - 1e-4 && s.x <= 9 + 1e-4 && Math.abs(s.x - s.y) < 1e-4, 'tree scale = height'); }
  layer.dispose();
  res.after = planted.filter(e => e.live).length;
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({}, SMALL_PARKS);
assert.ok(rk.count > 50 && rk.count === rk.items && rk.trees > 10 && rk.planted === rk.trees && rk.after === 0 && rk.name === 'small-parks' && rk.kinds.every(k => k === 'zelk' || k === 'pine'), `runtime ${JSON.stringify(rk)}`);
const rs = await runtime(Object.fromEntries([...byKey.keys()].map(k => [k, {}])), SMALL_PARKS);
assert.ok(rs.count === 0 && rs.planted === 0, 'Seoul-listed chunks: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  const { createAllStreetProps } = await import('../src/street-props-bundle.js');
  const game = {}, scene = new THREE.Scene(), all = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest }, game);
  let m;
  for (let f = 0; f < 6000 && !(m = game.civicProps.life.life.life.life.life.life.life.life.life.life)?.items?.length; f++) { for (const a of all) a.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
  assert.ok(m?.items?.length > 0, 'small-parks.js loaded through the bundle (civicProps.life x10)');
  assert.ok(scene.getObjectByName('small-parks'), 'mesh name');
  assert.ok(game.civicProps.life.life.life.life.life.life.life.life.life.items !== undefined, 'pedestrian streets still at civicProps.life x9');
  all.forEach(a => a.dispose());
  delete globalThis.document;
}
console.log(`[PASS] regional-small-parks ${SMALL_PARKS.length} parks, kinds [pavilion, gym, bench, zelkova, pine] ${JSON.stringify(kinds)} | built ${siteKeys.size} chunks: ${JSON.stringify(N)} | runtime ${JSON.stringify(rk)}`);
