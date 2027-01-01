// 지방 교회 십자가(public/props/church-lights.js) 검사
//  1. civic 첨탑 십자가 사본 = src/civic-props.js placeCivic의 십자가 상자(서울 c_1_0, c_4_-6: 종교 건물 많은 청크) 위치,크기,방향 같음
//  2. 이름 교회(화순 읍내 지방 청크 + 합성 POI 이름): 상가 건물 안 교회 → 옥상 철골 탑 + 십자가, 낮은 건물 → 흰 종탑 + 십자가,
//     건물 밖 3m 점 → 가장 가까운 건물, 같은 건물 두 이름 → 하나, 정류장,입구 이름,교회 아닌 이름 → 없음, civic 첨탑 건물 → 없음.
//     탑 자리는 그 건물 변에서 1.0/1.2m 안, 밑면 = 처마, 십자가마다 네온 상자(+0.08m) 하나
//  3. 런타임(manifest에 없는 청크, streamer.korea.buildChunk 모의): 낮엔 네온 0, 밤(발광 1.15)엔 네온 = civic 십자가 + 이름 교회 십자가, 노을(0.52)도 켜짐,
//     네온 밝기 = 0.4 + 발광, manifest에 있는 청크(서울)는 이름 교회 없이 civic 십자가 네온만. 번들 URL 적재: civicProps.life
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const raws = [];
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  const [wx, wz] = toXZ(35.0645, 126.9866), tx = Math.floor(wx / CHUNK_SIZE), tz = Math.floor(wz / CHUNK_SIZE);
  assert.ok(!manifest.chunks[`${tx},${tz}`]);
  raws.push({ label: 'hwasun', tx, tz, kr: true, buf: (await kr.buildChunk(tx, tz)).raw });
} finally { globalThis.fetch = origFetch; }
for (const [tx, tz] of [[1, 0], [4, -6]]) raws.push({ label: `seoul-c_${tx}_${tz}`, tx, tz, kr: false, buf: ab(fs.readFileSync(`public/chunks/c_${tx}_${tz}.bin`)) });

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
  for (const r of raws) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } });
    assert.equal(last?.type, 'built', `${r.label} build`);
    built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const rp = await import('../src/rooftop-props.js');
const cv = await import('../src/civic-props.js');
const { make } = await import('../public/props/church-lights.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd: rp.rnd, insideWithMargin: rp.insideWithMargin, lin: rp.lin };
const CL = make(L);
const H = () => 0;
const ctxOf = c => {
  const coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const blds = c.coll.filter(b => sp.isBldg(b)).flatMap(b => coll.quads(b));
  return { coll: c.coll, own: c.roadSegs, H, rd: sp.run(sp.roadIndex(c.roadSegs, 9, undefined, 0.3)), bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]) };
};
const near = (a, b) => Math.abs(a - b) < 1e-6;

// 1. civic 사본
let civN = 0;
for (const c of built.filter(c => !c.kr)) {
  const ctx = ctxOf(c);
  // 십자가 = 세로 0.3 × 3.4 상자 바로 다음에 가로 1.7 × 0.3 상자(2.1m 위, 같은 x,z). 같은 크기의 다른 civic 항목(지면 말뚝 등)은 짝이 없음
  const all = cv.placeCivic(ctx), ref = [];
  all.forEach((it, i) => { const a = all[i + 1]; if (near(it.s[0], 0.3) && near(it.s[1], 3.4) && a && near(a.s[0], 1.7) && near(a.s[1], 0.3) && near(a.y, it.y + 2.1) && near(a.x, it.x) && near(a.z, it.z)) ref.push(it, a); });
  const mine = CL.civicCrosses(ctx);
  assert.equal(mine.length, ref.length, `${c.label}: same number of cross boxes`);
  mine.forEach((m, i) => { const r = ref[i]; assert.ok(near(m.x, r.x) && near(m.y, r.y) && near(m.z, r.z) && near(m.yaw, r.yaw) && m.s.every((v, j) => near(v, r.s[j])), `${c.label}: cross ${i} matches civic`); });
  civN += mine.length;
}
assert.ok(civN >= 4, `civic crosses checked ${civN}`);

// 2. 이름 교회(화순)
const hw = built[0], hctx = ctxOf(hw);
const B = hw.coll.filter(b => sp.isBldg(b) && b.pts?.length >= 6 && !b.ridge);
const area = b => (b.x1 - b.x0) * (b.z1 - b.z0);
const ctr = b => sp.ring(b.pts, H);
const com = B.find(b => b.k === 3 && b.top >= 9 && b.top < 30 && area(b) > 250);
const low = B.find(b => b.k === 2 && b.top >= 3 && b.top < 6 && area(b) > 120 && b !== com);
const off = B.find(b => b.k === 2 && b.top >= 7 && b.top < 12 && area(b) > 150 && b !== com && b !== low);
assert.ok(com && low && off, 'test buildings found');
const [ccx, ccz] = ctr(com), [lcx, lcz] = ctr(low);
// off: 첫 변 가운데에서 바깥 3m(다른 건물 밖인지 확인)
const P = off.pts, n = P.length >> 1, [ocx, ocz, s2] = sp.ring(P, H), mx = (P[0] + P[2]) / 2, mz = (P[1] + P[3]) / 2, ex = P[2] - P[0], ez = P[3] - P[1], el = Math.hypot(ex, ez);
let onx = ez / el, onz = -ex / el; if (sp.pip(mx + onx * 0.5, mz + onz * 0.5, P)) { onx = -onx; onz = -onz; }
const ox = mx + onx * 3, oz = mz + onz * 3;
const outside = !B.some(b => sp.pip(ox, oz, b.pts));
const signs = [[ccx, ccz, 0, 0, '은혜교회'], [ccx + 0.5, ccz, 0, 0, '은혜교회 교육관'], [lcx, lcz, 0, 0, '대한예수교장로회 소망교회'], [ox, oz, 0, 0, '성당'],
  [ccx, ccz + 1, 0, 0, '은혜교회앞'], [lcx, lcz, 0, 0, '교회입구'], [ocx, ocz, 0, 0, '행복약국']];
const items = CL.placeChurches({ coll: hw.coll, signs, H });
assert.deepEqual(CL.placeChurches({ coll: hw.coll, signs, H }), items, 'deterministic');
const towers = items.filter(it => it.t === 0 && (near(it.s[0], 1.8) || near(it.s[0], 0.3)));
const owner = it => B.find(b => sp.pip(it.x, it.z, b.pts));
const expect = outside ? 3 : 2;
assert.equal(towers.length, expect, `one tower per church building (${towers.length})`);
const mast = towers.find(t => owner(t) === com), chapel = towers.find(t => owner(t) === low);
assert.ok(mast && near(mast.s[0], 0.3) && near(mast.y, com.top), 'steel mast on the commercial church roof');
assert.ok(chapel && near(chapel.s[0], 1.8) && near(chapel.y, low.top), 'white tower on the small chapel roof');
if (outside) assert.ok(towers.some(t => owner(t) === off), 'point 3m outside maps to the nearest building');
for (const t of towers) { const b = owner(t); assert.ok(rp.insideWithMargin(b.pts, b.pts.length >> 1, t.x, t.z, near(t.s[0], 1.8) ? 1.2 : 0.9 - 1e-9), 'tower inside the roof margin'); }
const crossDay = items.filter(it => it.t === 0 && !towers.includes(it)), neonB = items.filter(it => it.t === 1);
assert.equal(crossDay.length, 2 * expect);
assert.equal(neonB.length, crossDay.length, 'one neon box per cross box');
for (const [c, nb] of crossDay.map((c, i) => [c, neonB[i]])) assert.ok(near(nb.x, c.x) && near(nb.y, c.y - 0.04) && nb.s.every((v, j) => near(v, c.s[j] + 0.08)), 'neon encloses the cross');
// 십자가는 탑 꼭대기 위
for (const t of towers) assert.ok(crossDay.some(c => near(c.x, t.x) && near(c.z, t.z) && near(c.y, t.y + t.s[1])), 'cross on the tower top');
// civic 첨탑이 선 건물은 이름이 있어도 없음
const civicFake = [{ b: com }];
assert.equal(CL.placeChurches({ coll: hw.coll, signs: signs.slice(0, 1), H, civic: civicFake }).length, 0, 'civic spire building skipped');

// 3. 런타임: 화순 청크, k5 건물 하나(civic 규칙 통과하는 것) 넣음
const k5 = B.find(b => b !== com && b !== low && b !== off && b.top >= 8 && b.top < 24 && area(b) > 400 && CL.civicCrosses({ coll: [{ ...b, k: 5 }], H }).length === 2);
assert.ok(k5, 'a building that passes the civic spire rule');
const rcoll = hw.coll.map(b => b === k5 ? { ...b, k: 5 } : b);
async function runtime(chunks, glowSeq) {
  const coll = new ChunkCollider();
  coll.setChunk(`${hw.tx},${hw.tz}`, rcoll);
  const shop = new THREE.MeshBasicMaterial(); shop.emissiveIntensity = glowSeq[0];
  let calls = 0;
  const streamer = { root: { children: [] }, mats: { shop }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {}, korea: { buildChunk: async (tx, tz) => { calls++; return { signs: tx === hw.tx && tz === hw.tz ? signs : [] }; } } };
  const scene = new THREE.Scene(), layer = CL.create({ scene, streamer, coll, isLowSpec: () => false, heightAt: H, manifest: { chunks } });
  const p = { x: (hw.tx + 0.5) * 500, y: 0, z: (hw.tz + 0.5) * 500 };
  for (let f = 0; f < 600 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const res = [];
  for (const g of glowSeq) {
    shop.emissiveIntensity = g; layer.update(1 / 60, p);
    res.push({ g, day: layer.meshes[0].count, neon: layer.meshes[1].count, vis: layer.meshes[1].visible, col: layer.meshes[1].material.emissive.r });
    for (const m of layer.meshes) if (m.count) {
      for (const a of [m.instanceMatrix, m.instanceColor]) if (a) {
        assert.deepEqual(a.updateRanges, m.count < a.count ? [{ start: 0, count: m.count * a.itemSize }] : [], m.name);
      }
    }
  }
  assert.equal(scene.children.length, 2, 'two meshes');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return { res, calls };
}
const { res: rk, calls } = await runtime({}, [0.04, 1.15, 0.52, 0.04]);
assert.ok(calls >= 1, 'POI names read through streamer.korea.buildChunk');
const [d0, n1, dusk, d1] = rk;
assert.equal(d0.neon, 0, 'no neon by day');
assert.equal(d0.day, towers.length + crossDay.length, 'day: towers and crosses');
assert.equal(n1.neon, 2 + neonB.length, `night neon = civic cross 2 + named church crosses (${n1.neon})`);
assert.ok(dusk.neon === n1.neon, 'neon on at dusk');
assert.ok(Math.abs(n1.col - CL.NEON[0] * 1.4) < 1e-6 && Math.abs(dusk.col - CL.NEON[0] * 0.92) < 1e-6, 'neon brightness follows the shop glow');
assert.equal(d1.neon, 0, 'off again by day');
const { res: rs } = await runtime({ [`${hw.tx},${hw.tz}`]: { tx: hw.tx, tz: hw.tz } }, [1.15]);
assert.deepEqual([rs[0].day, rs[0].neon], [0, 2], 'Seoul-listed chunk: only the neon of the civic cross');
// 번들 URL 적재
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const coll = new ChunkCollider();
    coll.setChunk(`${hw.tx},${hw.tz}`, rcoll);
    const shop = new THREE.MeshBasicMaterial(); shop.emissiveIntensity = 1.15;
    const streamer = { root: { children: [] }, mats: { shop, road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {}, korea: { buildChunk: async () => ({ signs }) } };
    const game = {}, scene = new THREE.Scene(), all = createAllStreetProps({ scene, streamer, coll, isLowSpec: () => false, heightAt: H, manifest }, game);
    const m = game.civicProps.life, p = { x: (hw.tx + 0.5) * 500, y: 0, z: (hw.tz + 0.5) * 500 };
    for (let f = 0; f < 4000 && !m.items.length; f++) { for (const a of all) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m.items.length > 0, 'church-lights.js loaded from public/props through the bundle');
    all.forEach(a => a.dispose());
  } finally { delete globalThis.document; }
}
console.log(`[PASS] regional-church-lights civic copy ${civN} boxes | named churches ${towers.length} (mast, chapel${outside ? ', nearest' : ''}) | runtime day ${d0.day}/${d0.neon} night ${n1.day}/${n1.neon} dusk ${dusk.neon}`);
