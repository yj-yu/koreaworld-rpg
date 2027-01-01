// 지방 한옥 마을 곡선 기와 지붕(public/props/hanok-roofs.js) + roof-life,강판 지붕 제외 검사
//  1. 날개 나눔(합성): 직사각형 → 1, ㄱ자 → 2(겹친 모서리 포함, 두 날개 합이 다각형을 덮음), ㄷ자 → 3, 비스듬한 오각형(넓이 < bbox 0.8) → 0
//  2. 지오메트리: 모프 영향 m에서 용마루 반길이 = 1 − m, 처마 모서리 들림 0.14, 처마 가운데 0, 꼭대기 y = 1
//  3. 전주 한옥마을 지방 청크 3×3(워커 빌드, cfg.hanok 원): 대상 = k=2, gw,ridge 아님, 원 안, 2.5~8.5m. 날개마다 지붕 + 용마루, 밑면 = 옥상 + 0.02,
//     지붕 가운데,용마루 양끝 안쪽이 풋프린트 안, m = B/A ∈ (0, 1], 용마루 길이 = 2(A − B) + 0.5, ㄱ자 건물 하나 이상 날개 2+. gw,ridge,원 밖,k≠2 건물엔 없음
//  4. roof-life(옥상 살림),metal-roofs(강판 박공): 대상 건물엔 없음(hk 없을 때는 대상에 강판 지붕이 있었음 = 바뀐 것)
//  5. 런타임: manifest에 없는 청크 = 그림(지붕 수 = 배치), 서울 청크 = 0, dispose. 번들 URL 적재: rooftopProps.life.life.life, 메시 이름 hanok-roofs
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
const [wx, wz] = toXZ(35.815, 127.153), TX = Math.floor(wx / CHUNK_SIZE), TZ = Math.floor(wz / CHUNK_SIZE);
let kr;
try {
  kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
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
const { make } = await import('../public/props/hanok-roofs.js');
const { make: makeRL } = await import('../public/props/roof-life.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd: rp.rnd, insideWithMargin: rp.insideWithMargin, lin: rp.lin };
const HR = make(L), RL = makeRL(L);
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;

// 1. 날개
const W = (pts, area) => HR.wings(pts, pts.length >> 1, 1, 0, area ?? Math.abs(sp.ring(pts, () => 0)[2]) / 2);
assert.equal(W([0, 0, 12, 0, 12, 7, 0, 7]).length, 1, 'rectangle: one wing');
const Lp = [0, 0, 14, 0, 14, 6, 6, 6, 6, 14, 0, 14], lw = W(Lp);
assert.equal(lw.length, 2, 'L shape: two wings');
for (let x = 0.5; x < 14; x += 1) for (let z = 0.5; z < 14; z += 1) if (sp.pip(x, z, Lp)) assert.ok(lw.some(r => x >= r.a0 && x <= r.a1 && z >= r.w0 && z <= r.w1), 'L wings cover the footprint');
for (const r of lw) for (const [x, z] of [[r.a0 + 0.1, r.w0 + 0.1], [r.a1 - 0.1, r.w1 - 0.1]]) assert.ok(sp.pip(x, z, Lp), 'wing inside the footprint');
assert.equal(W([0, 0, 18, 0, 18, 12, 12, 12, 12, 5, 6, 5, 6, 12, 0, 12]).length, 3, 'U shape: three wings');
assert.equal(W([0, 0, 10, 0, 14, 6, 6, 12, 0, 7]).length, 0, 'skewed pentagon: none');
// 2. 지오메트리
const g = HR.buildRoofGeometry(), p = g.attributes.position, mp = g.morphAttributes.position[0];
for (const m of [0, 0.4, 1]) {
  let rx = 0, top = 0;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i) + mp.getX(i) * m; top = Math.max(top, y); if (near(y, 1, 1e-6)) rx = Math.max(rx, Math.abs(x)); }
  assert.ok(near(rx, 1 - m, 1e-6) && near(top, 1, 1e-6), `ridge half-length 1 - m at m = ${m}`);
}
let corner = 0, mid = 1;
for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); if (near(Math.abs(x), 1) && near(Math.abs(z), 1)) corner = Math.max(corner, y); if (near(x, 0) && near(Math.abs(z), 1)) mid = Math.min(mid, y); }
assert.ok(near(corner, 0.14) && near(mid, 0), `eave corners lifted (${corner.toFixed(3)}), middle at the eave`);
{ // 용마루 단: 용마루 선 위에 접힌 다섯 면, 바깥을 보는 법선. 초가 지붕엔 없음
  const uv = g.attributes.uv, N = g.attributes.normal; let caps = 0;
  for (let i = 0; i < p.count; i++) if (uv.getY(i) > 3.5) { caps++; assert.ok(near(p.getY(i), 1) && near(p.getZ(i), 0) && near(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)), 1)); }
  assert.equal(caps, 20); const s = HR.buildRoofGeometry(3, 3, false).attributes.uv; for (let i = 0; i < s.count; i++) assert.ok(s.getY(i) < 3.5);
}

// 3. 전주 한옥마을
const hk = HR.circlesOf({ streamer: { korea: kr }, manifest });
const areas = kr.atlas.cfg.hanok;
assert.equal(areas.filter(c => !c[3]).length, 3, 'three hanok villages in korea-atlas.json cfg.hanok');
assert.equal(hk.length, areas.length, 'temple precincts (fourth value 1) take the same curved roofs');
assert.ok(HR.inHanok(hk, wx, wz), 'Jeonju Hanok Village centre inside');
const H0 = () => 0;
let tg = 0, roofs = 0, multi = 0, gwN = 0;
for (const c of built) {
  const items = HR.place({ coll: c.coll, H: H0, hk });
  assert.deepEqual(HR.place({ coll: c.coll, H: H0, hk }), items, 'deterministic');
  const T = c.coll.filter(b => HR.isHanokHouse(b, hk, H0));
  tg += T.length;
  const R = items.filter(i => i.t === 0), C = items.filter(i => i.t === 1);
  assert.equal(R.length, C.length, 'one ridge cap per wing roof');
  roofs += R.length;
  R.forEach((r, i) => {
    const owner = T.find(b => sp.pip(r.x, r.z, b.pts));
    assert.ok(owner, 'roof centre over a hanok house');
    assert.ok(near(r.y, owner.top + 0.02), 'roof base = roof top + 0.02');
    const [A, Hr, B] = r.s;
    assert.ok(r.m > 0 && r.m <= 1 + 1e-9 && near(r.m, B / A), 'morph = B / A');
    assert.ok(Hr >= 1.2 - 1e-9 && Hr <= 3.2 + 1e-9, 'roof height 1.2 to 3.2 m');
    const cap = C[i], ux = Math.cos(r.yaw), uz = -Math.sin(r.yaw), half = (cap.s[0] - 0.5) / 2;
    assert.ok(near(cap.s[0], 2 * (A - B) + 0.5) && near(cap.y, r.y + Hr + 0.05) && near(cap.yaw, r.yaw), 'ridge cap on the ridge');
    for (const e of [-1, 1]) assert.ok(sp.pip(r.x + ux * half * e, r.z + uz * half * e, owner.pts), 'ridge ends inside the footprint');
  });
  for (const b of T) if (items.filter(i => i.t === 0 && sp.pip(i.x, i.z, b.pts)).length >= 2) multi++;
  for (const b of c.coll) if (sp.isBldg(b) && !HR.isHanokHouse(b, hk, H0) && b.pts) { const hit = R.some(r => sp.pip(r.x, r.z, b.pts) && !T.some(t => sp.pip(r.x, r.z, t.pts))); assert.ok(!hit, 'no roof on non-target buildings'); if (b.gw) gwN++; }
}
assert.ok(tg >= 200 && roofs >= tg * 0.7 && multi >= 10 && gwN >= 50, `targets ${tg}, wing roofs ${roofs}, multi-wing houses ${multi}, worker giwa roofs kept ${gwN}`);
assert.equal(HR.isHanokHouse({ k: 2, top: 5, pts: [0, 0, 10, 0, 10, 8, 0, 8], x0: 0, z0: 0, x1: 10, z1: 8 }, [[1e6, 1e6, 100]], H0), null, 'outside the hanok circles: none');
// 4. roof-life,강판 지붕 제외
let metal0 = 0, metal1 = 0, life1 = 0;
for (const c of built) {
  const isB = b => sp.isBldg(b) && b.pts;
  const bAt = sp.gridIndex(c.coll.filter(isB), b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const T = c.coll.filter(b => HR.isHanokHouse(b, hk, H0)), onT = it => T.some(b => sp.pip(it.x, it.z, b.pts));
  metal0 += RL.placeMetalRoofs({ coll: c.coll, bAt, H: H0 }).filter(onT).length;
  metal1 += RL.placeMetalRoofs({ coll: c.coll, bAt, H: H0, hk }).filter(onT).length;
  life1 += RL.placeRoofLife({ coll: c.coll, bAt, H: H0, kr: true, hk }).filter(it => T.some(b => sp.pip(it.x, it.z, b.pts) && (it.t !== 8 && it.t !== 12 || Math.abs(it.y - b.top) < 2))).length; // 두겁(t 8)과 그 위 난간(t 12)은 맞벽 높은 이웃의 것이 겹쳐 보일 수 있어 높이도 봄
}
assert.ok(metal0 >= 20, `before: coloured metal roofs on hanok houses ${metal0}`);
assert.equal(metal1, 0, 'no coloured metal roof on hanok houses');
assert.equal(life1, 0, 'no rooftop clutter on hanok houses');
// 5. 런타임
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roadSegs; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { atlas: kr.atlas, buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunks) {
  const scene = new THREE.Scene(), layer = HR.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H0, manifest: { origin: O, chunks } });
  const pp = { x: wx, y: 0, z: wz };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const res = { roof: layer.meshes[0].count, items: layer.items.length };
  assert.ok(layer.meshes[0].morphTexture, 'morph texture allocated');
  assert.equal(scene.children.length, 1, 'one mesh: the ridge cap is part of the roof geometry');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.roof > 100 && rk.roof * 2 === rk.items, `runtime ${rk.roof} roofs`);
const rs = await runtime(Object.fromEntries(built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])));
assert.equal(rs.roof, 0, 'Seoul-listed chunks: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H0, manifest }, game);
    const pp = { x: wx, y: 0, z: wz };
    let m;
    for (let f = 0; f < 4000 && !(m = game.rooftopProps.life.life.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'hanok-roofs.js loaded from public/props through the bundle (rooftopProps.life.life.life)');
    assert.ok(scene.getObjectByName('hanok-roofs'), 'mesh name');
    layers.forEach(a => a.dispose());
  } finally { delete globalThis.document; }
}
console.log(`[PASS] regional-hanok-roofs Jeonju targets ${tg}, wing roofs ${roofs}, multi-wing ${multi}, worker gw kept ${gwN} | metal roofs on hanok ${metal0} -> 0, clutter 0 | runtime ${rk.roof} roofs | Seoul 0`);
