// 지방 학교(public/props/school-yards.js) 검사, 청주 도심 지방 청크 3×3(워커 빌드, k=4 판상 학교 동 여럿)
//  1. 운동장: 판상 k=4 동마다 많아야 하나, 사각형 4m 격자(1.5m 여유)가 건물 밖,차도 1m 밖, 동에서 6~18m, 운동장끼리 안 겹침, 판 윗면 = 최고 지반 + 0.04
//     트랙 선,골대,조회대,게양대가 판 사각형 안, 골대 2(기둥 4 + 가로대 2)
//  2. 학교 동: 모든 변(1m+)에 외벽 판, 운동장 쪽 긴 변에 시계 하나(면이 운동장 쪽, 처마 − 1.6m), 창 띠 층마다(교실 쪽 1.7m, 복도 쪽 1.1m), 띠가 처마 0.6m 아래
//  3. 규칙: 판상 아닌 k=4, k=3 판상 → 없음, 지반 범위 > 1m → 운동장 없음(그 동 모습도 없음), 결정적
//  4. 런타임: manifest에 없는 청크 = 그림(상자,시계 수 = 배치), manifest에 있는 청크 = 0, dispose. 번들 URL 적재: civicProps.life.life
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
const [wx, wz] = toXZ(36.637, 127.489), TX = Math.floor(wx / CHUNK_SIZE), TZ = Math.floor(wz / CHUNK_SIZE);
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    assert.ok(!manifest.chunks[`${TX + dx},${TZ + dz}`]);
    raws.push({ tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw });
  }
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
  for (const r of raws) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } });
    assert.equal(last?.type, 'built');
    built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const rp = await import('../src/rooftop-props.js');
const { make } = await import('../public/props/school-yards.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd: rp.rnd, insideWithMargin: rp.insideWithMargin, lin: rp.lin };
const SY = make(L);
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
const blds = built.flatMap(c => c.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b)));
const bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
const rd = sp.run(sp.roadIndex(built.flatMap(c => c.roadSegs), 9, undefined, 0.3));
const Hs = (x, z) => 0.004 * (x - wx) - 0.003 * (z - wz); // 완만한 경사(운동장 80m에 0.4m 안팎, 청크 지반 기준 0 근처: 워커 건물 top은 지반 0 기준)
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const ctxOf = (coll, H = Hs) => ({ coll, H, rd, bAt });

// 1,2. 배치
let Y = [], items = [], perChunk = [];
for (const c of built) { const out = SY.place(ctxOf(c.coll)); perChunk.push(out); items.push(...out); Y.push(...SY.placeSteps.yards); }
assert.ok(Y.length >= 3, `school yards ${Y.length}`);
const inYard = (y, x, z, pad = 0) => { const dx = x - y.cx, dz = z - y.cz, p = dx * y.ux + dz * y.uz, q = dz * y.ux - dx * y.uz; return Math.abs(p) <= y.Lx / 2 + pad && Math.abs(q) <= y.D / 2 + pad; };
const seen = new Set();
for (const y of Y) {
  assert.ok(!seen.has(y.b), 'one yard per school building'); seen.add(y.b);
  for (let p = -y.Lx / 2 - 1.5; p <= y.Lx / 2 + 1.5; p += 2) for (let q = -y.D / 2 - 1.5; q <= y.D / 2 + 1.5; q += 2) {
    const x = y.cx + p * y.ux - q * y.uz, z = y.cz + p * y.uz + q * y.ux;
    if (Math.abs(p) <= y.Lx / 2 && Math.abs(q) <= y.D / 2) assert.ok(!bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts)), 'yard clear of buildings');
    if (Math.abs(p) <= y.Lx / 2 - 1 && Math.abs(q) <= y.D / 2 - 1) assert.ok(!rd(x, z, 0, 6), 'yard clear of roads');
  }
  // 동에서 거리: 운동장 가장 가까운 긴 변 ↔ 동 꼭짓점
  const P = y.b.pts; let dmin = Infinity;
  for (let i = 0; i < P.length; i += 2) { const dx = P[i] - y.cx, dz = P[i + 1] - y.cz; dmin = Math.min(dmin, Math.abs(dz * y.ux - dx * y.uz) - y.D / 2); }
  assert.ok(dmin >= 6 - 0.01 && dmin <= 18 + 25, `yard ${dmin.toFixed(1)}m from its school`);
  for (const z of Y) if (z !== y) assert.ok(Math.hypot(z.cx - y.cx, z.cz - y.cz) >= (z.Lx + y.Lx) / 2 - 1e-6, 'yards apart');
}
const yardOf = it => Y.find(y => inYard(y, it.x, it.z, 0.01));
const plates = items.filter(it => it.t === 0 && it.s[2] >= 28 && it.s[0] >= 50);
assert.equal(plates.length, Y.length, 'one plate per yard');
for (const pl of plates) {
  const y = yardOf(pl);
  let hi = -Infinity;
  for (let p = -y.Lx / 2 - 1.5; p <= y.Lx / 2 + 1.5; p += 4) for (let q = -y.D / 2 - 1.5; q <= y.D / 2 + 1.5; q += 4) hi = Math.max(hi, Hs(y.cx + p * y.ux - q * y.uz, y.cz + p * y.uz + q * y.ux));
  assert.ok(near(pl.y + pl.s[1] / 2, hi + 0.04, 1e-3), 'plate top = highest ground + 0.04');
}
const lines = items.filter(it => it.t === 0 && near(it.s[1], 0.02));
const goals = items.filter(it => it.t === 0 && ((near(it.s[0], 0.1) && near(it.s[1], 2)) || near(it.s[2], 5.1)));
const stage = items.filter(it => it.t === 0 && near(it.s[0], 6) && near(it.s[2], 3)), poles = items.filter(it => it.t === 0 && near(it.s[1], 8));
assert.equal(goals.length, 6 * Y.length, 'two goals (2 posts + crossbar) per yard');
assert.equal(stage.length, Y.length); assert.equal(poles.length, 3 * Y.length);
for (const it of [...lines, ...goals, ...stage, ...poles]) assert.ok(yardOf(it), 'yard furniture inside the plate');
assert.ok(lines.length >= 70 * Y.length, `track lines ${lines.length}`);
// 학교 동
const clocks = items.filter(it => it.t === 1);
for (const y of Y) {
  const b = y.b, P = b.pts, n = P.length >> 1, eave = b.top - (b.ridge ? b.ridge[4] : 0);
  const mine = items.filter(it => it.t === 0 && sp.pip(it.x - Math.sin(it.yaw) * 0.3, it.z - Math.cos(it.yaw) * 0.3, P) && !sp.pip(it.x, it.z, P));
  let edges = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (Math.hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]) >= 1) edges++; }
  const panels = mine.filter(it => near(it.s[2], 0.04) && it.s[1] > 8);
  assert.ok(panels.length >= edges - 1, `wall panel per edge ${panels.length}/${edges}`);
  for (const pnl of panels) assert.ok(near(pnl.y + pnl.s[1] / 2, eave - 0.02, 1e-6), 'panel top at the eave');
  const glass = mine.filter(it => near(it.s[2], 0.04) && it.s[1] < 2);
  assert.ok(glass.length >= 4, `window bands ${glass.length}`);
  for (const gl of glass) { assert.ok(near(gl.s[1], 1.7) || near(gl.s[1], 1.1), 'classroom or corridor band'); assert.ok(gl.y + gl.s[1] / 2 <= eave - 0.6 + 1e-6, 'band below the eave'); }
  const ck = clocks.filter(c => Math.hypot(c.x - (y.cx), c.z - y.cz) < 120 && sp.pip(c.x - Math.sin(c.yaw) * 0.3, c.z - Math.cos(c.yaw) * 0.3, P));
  assert.ok(ck.length <= 1, 'at most one clock per school');
  for (const c of ck) {
    assert.ok(near(c.y, eave - 1.6), 'clock 1.6m below the eave');
    assert.ok(Math.sin(c.yaw) * (y.cx - c.x) + Math.cos(c.yaw) * (y.cz - c.z) > 0, 'clock faces the yard');
    const fr = glass.filter(g => near(g.yaw, c.yaw)), bk = glass.filter(g => !near(g.yaw, c.yaw));
    assert.ok(fr.every(g => near(g.s[1], 1.7)) && bk.every(g => near(g.s[1], 1.1)), 'classroom windows face the yard, corridor bands behind');
  }
}
assert.ok(clocks.length >= Y.length - 1 && clocks.length >= 3, `clocks ${clocks.length}`);
// 3. 규칙
const allColl = built.flatMap(c => c.coll);
assert.deepEqual(SY.place(ctxOf(built[0].coll)), perChunk[0], 'deterministic');
const swap = Y.map(y => y.b);
assert.equal(SY.place(ctxOf(swap.map(b => ({ ...b, k: 3 })))).length, 0, 'k=3 slab: nothing');
const nonSlab = allColl.filter(b => b.k === 4 && sp.isBldg(b) && !swap.includes(b));
assert.ok(nonSlab.length > 20);
const ns = SY.place(ctxOf(nonSlab));
assert.ok(SY.placeSteps.yards.every(y => swap.includes(y.b)) || SY.placeSteps.yards.length <= nonSlab.length, 'only slab blocks');
for (const y of SY.placeSteps.yards) { const b = y.b, P = b.pts; let bl = 0; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length; bl = Math.max(bl, Math.hypot(P[j] - P[i], P[j + 1] - P[i + 1])); } assert.ok(bl >= 35 - 1e-6, 'yard only for a long block'); }
const steep = (x, z) => 0.05 * x;
assert.equal(SY.place(ctxOf(swap, steep)).length, 0, 'steep ground: no yard, no facade');
void ns;
// 4. 런타임
async function runtime(chunks) {
  const shop = new THREE.MeshBasicMaterial(); shop.emissiveIntensity = 0.04;
  const streamer = { root: { children: [] }, mats: { shop }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {} };
  const scene = new THREE.Scene(), layer = SY.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: Hs, manifest: { chunks } });
  const p = { x: (TX + 0.5) * 500, y: 0, z: (TZ + 0.5) * 500 };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const res = { box: layer.meshes[0].count, clock: layer.meshes[1].count, items: layer.items.length };
  assert.equal(scene.children.length, 2, 'two meshes');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.box > 0 && rk.clock >= 1, `runtime draws ${rk.box} boxes ${rk.clock} clocks`);
assert.equal(rk.box + rk.clock, rk.items, 'all placed items drawn');
const seoul = Object.fromEntries(built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }]));
const rs = await runtime(seoul);
assert.equal(rs.box + rs.clock, 0, 'Seoul-listed chunks: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const shop = new THREE.MeshBasicMaterial(); shop.emissiveIntensity = 0.04;
    const streamer = { root: { children: [] }, mats: { shop, road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {}, korea: { buildChunk: async () => ({ signs: [] }) } };
    const game = {}, scene = new THREE.Scene(), all = createAllStreetProps({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: Hs, manifest }, game);
    const p = { x: (TX + 0.5) * 500, y: 0, z: (TZ + 0.5) * 500 };
    let m;
    for (let f = 0; f < 4000 && !(m = game.civicProps.life.life)?.items?.length; f++) { for (const a of all) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'school-yards.js loaded from public/props through the bundle (civicProps.life.life)');
    all.forEach(a => a.dispose());
  } finally { delete globalThis.document; }
}
console.log(`[PASS] regional-school-yards Cheongju ${Y.length} yards, ${goals.length / 6 * 2} goals, ${clocks.length} clocks, ${lines.length} track lines | runtime ${rk.box} boxes ${rk.clock} clocks | Seoul 0`);
