// 지방 주택가 골목 편의점,24시간 가게 앞(public/props/corner-stores.js) 검사 (node tests/regional-corner-stores.mjs)
//  1. 팔레트: 글자 없음(fillText 0), 칸 8, 면 지오메트리 morph k = k번 사각형만, uv = 팔레트 k번 칸
//  2. 대구 수성 주택가, 부산 동래, 광주 운암, 전주 효자 지방 청크(워커 빌드): 가게 = 변 앞 골목(등급 4), 등급 ≤ 3 아님, town-fronts 가게 변 아님(실제 town-fronts 배치와 겹침 0), 상가 띠 면 아님, 125m 칸마다 하나 이하, 서로 60m 이상,
//     건물 k 2/3, 높이 3.6~20m, 틀,기둥은 벽 앞 0.15m 안, 간판 함 윗면 ≤ 옥상 − 0.1, 바닥 판,냉동고 바닥 점이 차도(≤ 6) 아니고 다른 건물 안 아님,
//     실내 빛 면은 틀 앞, 간판 면은 간판 함 앞, 편의점 간판 칸 1~4 / 작은 가게 5~6, 결정적. 네 곳 합 가게 8+, 편의점,작은 가게 둘 다
//  3. 런타임: 지방 = 메시 2개(상자, 면), 면 재질 emissive = 상가 발광(낮 0.04, 밤 1.15, 최대 1.4), morph 칸 = 배치, 서울 청크 = 0, dispose. 번들 URL 적재 boards.life.life.life, 읍내 가게 경로 그대로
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
const SITES = [['daegu-suseong', 35.8566, 128.6301], ['busan-dongnae', 35.205, 129.0786], ['gwangju-unam', 35.1707, 126.8803], ['jeonju-hyoja', 35.809, 127.1135]];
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
  for (const [label, lat, lon] of SITES) {
    const [wx, wz] = toXZ(lat, lon), tx = Math.floor(wx / CHUNK_SIZE), tz = Math.floor(wz / CHUNK_SIZE);
    assert.ok(!manifest.chunks[`${tx},${tz}`], `${label} is not a Seoul chunk`);
    raws.push({ label, tx, tz, buf: (await kr.buildChunk(tx, tz)).raw });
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
  for (const r of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built', `${r.label} build`); built.push({ ...r, ...last }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }

const drawn = [], calls = { fillRect: 0, arc: 0 };
const ctx2 = new Proxy({}, { get: (t, k) => k === 'fillText' || k === 'strokeText' ? (s => drawn.push(s)) : k in calls ? (() => calls[k]++) : k in t ? t[k] : () => ({ data: new Uint8ClampedArray(4), width: 1 }), set: (t, k, v) => { t[k] = v; return true; } });
const mockDoc = base => ({ ...(base && { baseURI: base }), createElement: () => ({ getContext: () => ctx2, width: 0, height: 0, style: {} }) });
const sp = await import('../src/street-props.js');
const { make } = await import('../public/props/corner-stores.js');
const rp = await import('../src/rooftop-props.js');
const TF = (await import('../public/props/town-fronts.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd: rp.rnd, lin: rp.lin });
const CS = make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1)); return g; };
// 1
CS.drawPalette(ctx2);
assert.equal(drawn.length, 0, 'palette draws no text');
assert.ok(calls.fillRect >= 8 && calls.arc >= 6, 'palette cells and dots');
{
  const G = CS.buildFaceGeometry(), M = G.morphAttributes.position, U = G.attributes.uv;
  assert.equal(M.length, CS.NC); assert.equal(G.attributes.position.count, CS.NC * 4);
  for (let k = 0; k < CS.NC; k++) for (let i = 0; i < M[k].count; i++) assert.equal(M[k].getX(i) !== 0 || M[k].getY(i) !== 0, (i >> 2) === k, `morph ${k} vertex ${i}`);
  for (let k = 0; k < CS.NC; k++) { const us = [0, 1, 2, 3].map(i => U.getX(k * 4 + i)); assert.ok(Math.min(...us) > k / CS.NC && Math.max(...us) < (k + 1) / CS.NC, `uv cell ${k}`); }
}
// 2
const stats = {}, ctxs = [];
let total = 0, nCvs = 0, nSmall = 0;
for (const c of built) {
  const coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const blds = c.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => coll.quads(b));
  const shop = c.shop ? makeGeo(c.shop) : null;
  const ctx = { tx: c.tx, tz: c.tz, coll: c.coll, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), rd: sp.run(sp.roadIndex(c.roadSegs, 9, undefined, 0.3)), H: () => 0, shop };
  ctxs.push({ c, coll, ctx });
  const out = CS.place(ctx), st = CS.placeSteps.last;
  assert.deepEqual(CS.place(ctx), out, 'deterministic');
  for (const it of out) assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite), 'finite');
  const bf = [];
  if (shop) { const P = shop.attributes.position.array, N = shop.attributes.normal.array; for (let v = 0; v + 3 < P.length / 3; v += 4) bf.push([(P[v * 3] + P[v * 3 + 3]) / 2, (P[v * 3 + 2] + P[v * 3 + 5]) / 2, N[v * 3], N[v * 3 + 2]]); }
  const cells = new Set(), tf = TF.place(ctx).filter(it => it.t === 0 && it.s[1] === 2.5 && it.s[2] === 0.05);
  for (const s of st.stores) {
    const ck = Math.floor(s.x / 125) + ',' + Math.floor(s.z / 125);
    assert.ok(!cells.has(ck), `${c.label}: one store per 125 m cell`); cells.add(ck);
    assert.ok(!st.stores.some(q => q !== s && Math.hypot(q.x - s.x, q.z - s.z) < 60), `${c.label}: stores 60 m apart`);
    assert.ok((s.b.k === 2 || s.b.k === 3) && !s.b.pil && s.b.top - s.g >= 3.6 && s.b.top - s.g <= 20, `${c.label}: target building`);
    assert.ok([1.5, 3, 4.5].some(d => ctx.rd(s.x + s.nx * d, s.z + s.nz * d, 0, 4, 4, 1)), `${c.label}: faces a residential lane (class 4)`);
    assert.ok(![1.5, 3, 4.5].some(d => ctx.rd(s.x + s.nx * d, s.z + s.nz * d, 0, 3, 0, 1)), `${c.label}: not on a class 3 or wider street`);
    assert.ok(!bf.some(([x, z, fx, fz]) => fx * s.nx + fz * s.nz > 0.9 && Math.abs((x - s.x) * s.nx + (z - s.z) * s.nz) < 0.6 && Math.hypot(x - s.x, z - s.z) < s.w / 2 + 2), `${c.label}: no shop band on that face`);
    if (s.sign >= 0) assert.ok(s.kind === 0 ? s.sign >= 1 && s.sign <= 4 : s.sign >= 5 && s.sign <= 6, 'sign cell by kind');
    assert.ok(!tf.some(f => Math.hypot(f.x - s.x, f.z - s.z) < s.w / 2 + 3 && Math.abs((f.x - s.x) * s.nx + (f.z - s.z) * s.nz) < 0.5), `${c.label}: no town-fronts shop on the same face`);
    s.kind ? nSmall++ : nCvs++;
  }
  // 항목: 상점 앞 거리 d = 그 가게 변 기준
  for (const it of out) {
    const s = st.stores.reduce((a, q) => (Math.hypot(q.x - it.x, q.z - it.z) < Math.hypot(a.x - it.x, a.z - it.z) ? q : a));
    const d = (it.x - s.x) * s.nx + (it.z - s.z) * s.nz;
    assert.ok(d > 0 && d < 1.3, `${c.label}: item in front of its wall (${d.toFixed(2)})`);
    if (it.t === 0 && it.s[1] === 2.7) assert.ok(d <= 0.15, 'frame on the wall');
    if (it.t === 0 && Math.abs(it.s[2] - 0.32) < 1e-9) assert.ok(it.y + it.s[1] / 2 <= s.b.top - 0.1 + 1e-6, 'sign box under the roof edge');
    if (it.t === 0 && (Math.abs(it.s[1] - 0.12) < 1e-9 || Math.abs(it.s[1] - 0.85) < 1e-9)) {
      const cy = Math.cos(it.yaw), sy = Math.sin(it.yaw);
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = it.x + cy * p * it.s[0] / 2 + sy * q * it.s[2] / 2, z = it.z - sy * p * it.s[0] / 2 + cy * q * it.s[2] / 2;
        assert.ok(!ctx.rd(x, z, -0.2, 6, 0, 1), `${c.label}: floor item off the carriageway`);
        assert.ok(!c.coll.some(o => o !== s.b && sp.isBldg(o) && sp.pip(x, z, o.pts)), `${c.label}: floor item not inside another building`);
      }
    }
    if (it.t === 1) {
      assert.ok(it.g >= 0 && it.g < CS.NC, 'face cell');
      const behind = out.find(q => q.t === 0 && Math.abs(q.yaw - it.yaw) < 1e-9 && Math.hypot(q.x - it.x, q.z - it.z) < 0.4 && (it.g ? Math.abs(q.s[2] - 0.32) < 1e-9 : q.s[1] === 2.7));
      assert.ok(behind, 'face has its box');
      const front = ((behind.x - s.x) * s.nx + (behind.z - s.z) * s.nz) + behind.s[2] / 2;
      assert.ok(d > front - 1e-6 && d < front + 0.02, `face just in front of its box (${(d - front).toFixed(3)})`);
    }
  }
  total += st.stores.length;
  stats[c.label] = { cand: st.cand, cells: st.cells, stores: st.stores.length, cvs: st.stores.filter(s => !s.kind).length, freezers: out.filter(it => it.t === 0 && Math.abs(it.s[1] - 0.85) < 1e-9).length };
}
assert.ok(total >= 8 && nCvs > 0 && nSmall > 0, `stores ${total} (convenience ${nCvs}, small 24h ${nSmall})`);
// 3
async function runtime(chunks, idx = 0) {
  const { c, coll, ctx } = ctxs[idx], cx = c.tx * 500, cz = c.tz * 500;
  const shopMat = new THREE.MeshBasicMaterial(), grp = new THREE.Group();
  if (ctx.shop) { grp.add(new THREE.Mesh(ctx.shop, shopMat)); ctx.shop.computeBoundingSphere(); }
  shopMat.emissiveIntensity = 0.04;
  const streamer = { root: { children: [grp] }, mats: { shop: shopMat }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < cx + 500 && x + r > cx && z - r < cz + 500 && z + r > cz) yield* c.roadSegs; } };
  globalThis.document = mockDoc();
  const scene = new THREE.Scene(), layer = CS.create({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0, manifest: { chunks } });
  delete globalThis.document;
  const p = { x: cx + 250, y: 0, z: cz + 250 };
  for (let f = 0; f < 3000 && (f < 5 || layer.busy || (!layer.items.length && f < 400)); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  assert.equal(scene.children.length, 2, 'two meshes');
  const counts = layer.meshes.map(m => m.count), day = layer.faceMat.emissiveIntensity;
  shopMat.emissiveIntensity = 1.15; layer.update(1 / 60, p); const night = layer.faceMat.emissiveIntensity;
  shopMat.emissiveIntensity = 3; layer.update(1 / 60, p); const cap = layer.faceMat.emissiveIntensity;
  const exp = CS.place(ctx), face = layer.meshes[1], mo = { morphTargetInfluences: Array(CS.NC).fill(0) };
  const faces = exp.filter(it => it.t === 1);
  if (counts[1]) { face.getMorphAt(0, mo); assert.equal(mo.morphTargetInfluences.indexOf(1), faces[0].g, 'morph cell = placement'); }
  assert.ok(layer.faceMat.map === layer.faceMat.emissiveMap && layer.faceMat.map, 'palette is map and emissiveMap');
  const names = scene.children.map(m => m.name).sort();
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return { counts, day, night, cap, names, expBoxes: exp.length - faces.length, expFaces: faces.length };
}
const ri = ctxs.findIndex(x => CS.place(x.ctx).length > 0);
const rk = await runtime({}, ri);
assert.ok(rk.counts[0] === rk.expBoxes && rk.counts[1] === rk.expFaces && rk.counts[1] > 0, `regional drawn ${rk.counts}`);
assert.deepEqual(rk.names, ['corner-stores', 'corner-stores-faces']);
assert.ok(Math.abs(rk.day - 0.04) < 1e-9 && Math.abs(rk.night - 1.15) < 1e-9 && rk.cap === 1.4, `glow ${rk.day} ${rk.night} ${rk.cap}`);
const rs = await runtime({ [`${built[ri].tx},${built[ri].tz}`]: { tx: built[ri].tx, tz: built[ri].tz } }, ri);
assert.equal(rs.counts[0] + rs.counts[1], 0, 'Seoul-listed chunk: none');
{
  globalThis.document = mockDoc(pathToFileURL(path.resolve('public') + '/').href);
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const { c, coll } = ctxs[ri], cx = c.tx * 500, cz = c.tz * 500;
    const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < cx + 500 && x + r > cx && z - r < cz + 500 && z + r > cz) yield* c.roadSegs; } };
    const game = {}, scene = new THREE.Scene(), all = createAllStreetProps({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0, manifest }, game);
    const m = game.boards.life.life.life, p = { x: cx + 250, y: 0, z: cz + 250 };
    for (let f = 0; f < 4000 && !m?.items?.length; f++) { for (const a of all) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m.items.length > 0, 'corner-stores.js loaded through the bundle (boards.life.life.life)');
    assert.ok(game.boards.life.life.items !== undefined, 'town-fronts still at boards.life.life');
    all.forEach(a => a.dispose());
  } finally { delete globalThis.document; }
}
console.log(`[PASS] regional-corner-stores ${JSON.stringify(stats)} | total ${total} (convenience ${nCvs}, small 24h ${nSmall}) | runtime ${rk.counts.join('/')} glow day ${rk.day} night ${rk.night}`);
