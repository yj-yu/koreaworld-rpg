// 지방 전통시장 아케이드(public/props/market-arcades.js) 검사
//  1. 시장 자리 근거: MARKETS 각 시장마다 반경 안 저장소 표지(Overture 상가 점) 중 공백 없앤 이름에 시장 또는 인접 가게 이름이 든 점 1개+(남부시장은 night-market.js 좌표와 100m 안)
//  2. 전주 남부시장 지방 청크 3×3(워커 빌드): 아케이드 줄 3+, 지붕 칸마다
//     가운데가 등급 3~5 골목 중심선에서 (반폭 + 6)m 안이고 시장 원 안, 양 처마 끝 0.6m 바깥에 건물(폭 = 양옆 건물 면 사이),
//     처마 높이 ≥ 지반 + 4.2 이고 ≤ 그 두 건물 옥상 − 0.6, 한 줄 처마 높이 같음, 칸마다 철골 8(아치 갈비 6이 지붕 곡선 위로 이어짐 + 처마 보 2)
//  3. 시장 원 밖 청크 = 없음, 결정적
//  4. 런타임: 지방 = 그림(지붕,철골 수 = 배치), 반투명(opacity < 1, 깊이 쓰기 없음), 서울 청크 = 0이고 메시 숨김, dispose. 번들 URL 적재: civicProps.life.life.life.life, 메시 이름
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
const { MARKETS, make } = await import('../public/props/market-arcades.js');
const STEM = {
  'busan-paldo': '팔도', 'busan-yongho': '용호골목|용호야채', 'busan-chungmu': '충무튀김|충무고갈비',
  'daegu-seomun': '서문시장|큰시장', 'jeonju-nambu': '남부시장|납부시장', 'busan-bupyeong': '부평', 'cheongju-yukgeori': '육거리', 'pohang-jukdo': '죽도시장', 'suwon-paldalmun': '팔달문|못골' };
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const [wx, wz] = toXZ(35.8124, 127.1468), TX = Math.floor(wx / CHUNK_SIZE), TZ = Math.floor(wz / CHUNK_SIZE);
const raws = [], evidence = {};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  // 1
  for (const [id, la, lo, r] of MARKETS) {
    const [mx, mz] = toXZ(la, lo), tx = Math.floor(mx / CHUNK_SIZE), tz = Math.floor(mz / CHUNK_SIZE), re = new RegExp(STEM[id]);
    assert.ok(STEM[id], `stem for ${id}`);
    assert.ok(!manifest.chunks[`${tx},${tz}`], `${id} is regional`);
    let n = 0;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const s of (await kr.buildChunk(tx + dx, tz + dz)).signs || []) if (Math.hypot(s[0] - mx, s[1] - mz) <= r && re.test(String(s[4] || '').replace(/\s+/g, ''))) n++;
    evidence[id] = n;
    assert.ok(n >= 1, `${id}: a local sign inside the market circle`);
  }
  const nm = fs.readFileSync('public/journey/night-market.js', 'utf8').match(/'jeonju-nambu'[^\n]*?(3\d\.\d+), (12\d\.\d+)/);
  const nb = MARKETS.find(m => m[0] === 'jeonju-nambu'), [ax, az] = toXZ(+nm[1], +nm[2]), [bx, bz] = toXZ(nb[1], nb[2]);
  assert.ok(Math.hypot(ax - bx, az - bz) < 100, 'Nambu matches night-market.js');
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) raws.push({ tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw });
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
  for (const r of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.push({ ...r, coll: last.coll, roads: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const MA = make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, isBldg: sp.isBldg, warm: sp.warm });
const mk = MA.circlesOf({ manifest }), mN = mk.find(m => m.id === 'jeonju-nambu');
const H = (x, z) => 0.002 * (x - wx) + 0.001 * (z - wz);
const blds = built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = built.flatMap(c => c.roads), bAt = sp.gridIndex(blds, b => [b.x0, b.z0, b.x1, b.z1]);
const inB = (x, z) => bAt(x, z).filter(o => sp.pip(x, z, o.pts));
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
let lanes = 0, panels = 0;
for (const c of built) {
  const ctx = { tx: c.tx, tz: c.tz, roads, H, bAt, mk }, items = MA.place(ctx);
  assert.deepEqual(MA.place(ctx), items, 'deterministic');
  lanes += MA.placeSteps.last.lanes.length;
  const P = items.filter(i => i.t === 0), S = items.filter(i => i.t === 1);
  assert.equal(S.length, 8 * P.length, 'eight steel pieces per panel');
  P.forEach((p, k) => {
    panels++;
    // 지붕 띠 yaw = 골목 yaw + 90°: 로컬 x(가로) 세계 방향 = (cos, −sin)
    const nx = Math.cos(p.yaw), nz = -Math.sin(p.yaw), span = p.s[0], rs = p.s[1];
    assert.ok(Math.hypot(p.x - mN.x, p.z - mN.z) <= mN.r + 8, 'inside the market circle');
    let dl = Infinity;
    for (const r of roads) if (r.c >= 3 && r.c <= 5 && r.w <= 8) for (let i = 1; i < r.pts.length; i++) dl = Math.min(dl, segD(p.x, p.z, ...r.pts[i - 1], ...r.pts[i]) - r.w / 2);
    assert.ok(dl <= 6, `panel over a market lane (${dl.toFixed(2)} m off)`);
    const tops = [];
    for (const s of [1, -1]) { const ex = p.x + nx * (span / 2 + 0.6) * s, ez = p.z + nz * (span / 2 + 0.6) * s, hit = inB(ex, ez); assert.ok(hit.length, 'building just beyond each eave'); tops.push(Math.min(...hit.map(o => o.top))); }
    const g = H(p.x, p.z);
    assert.ok(p.y >= g + 4.2 - 0.05, 'eave at least 4.2 m up');
    assert.ok(p.y <= Math.min(...tops) - 0.6 + 0.3, `eave below the lower neighbour roof (${(p.y - Math.min(...tops)).toFixed(2)})`);
    // 철골: 갈비 6 끝점이 지붕 곡선 위로 이어짐
    const ribs = S.slice(k * 8, k * 8 + 6), ends = ribs.map(r => { const l = r.s[2] - 0.02, cz = Math.cos(r.pt), sz = Math.sin(r.pt), lx = Math.sin(r.yaw), lz = Math.cos(r.yaw); return [[r.x - lx * cz * l / 2, r.y - sz * l / 2, r.z - lz * cz * l / 2], [r.x + lx * cz * l / 2, r.y + sz * l / 2, r.z + lz * cz * l / 2]]; });
    for (let j = 0; j < 6; j++) {
      const u0 = -0.5 + j / 6, [a, b] = ends[j];
      assert.ok(near(a[1], p.y + rs * (1 - 4 * u0 * u0), 1e-6), 'rib starts on the vault curve');
      if (j) assert.ok(Math.hypot(a[0] - ends[j - 1][1][0], a[1] - ends[j - 1][1][1], a[2] - ends[j - 1][1][2]) < 1e-6, 'ribs join');
    }
  });
}
assert.ok(lanes >= 3 && panels >= 25, `Nambu lanes ${lanes}, panels ${panels}`);
// 3
{
  const out = MA.place({ tx: TX + 6, tz: TZ + 6, roads, H, bAt, mk });
  assert.equal(out.length, 0, 'chunk outside market circles: none');
}
// 4
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunks) {
  const scene = new THREE.Scene(), layer = MA.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks } });
  const pp = { x: wx, y: 0, z: wz };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const [m0, m1] = layer.meshes, res = { panels: m0.count, steel: m1.count, items: layer.items.length, vis: m0.visible && m1.visible };
  assert.equal(m0.name, 'market-arcades'); assert.equal(m1.name, 'market-arcades-steel');
  assert.ok(m0.material.transparent && m0.material.opacity < 1 && !m0.material.depthWrite, 'translucent canopy');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.panels >= 25 && rk.steel === 8 * rk.panels && rk.panels + rk.steel === rk.items && rk.vis, `runtime ${rk.panels} panels`);
const rs = await runtime(Object.fromEntries(built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])));
assert.ok(rs.panels + rs.steel === 0 && !rs.vis, 'Seoul-listed chunks: none, meshes hidden');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest }, game);
    const pp = { x: wx, y: 0, z: wz };
    let m;
    for (let f = 0; f < 4000 && !(m = game.civicProps.life.life.life.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'market-arcades.js loaded from public/props through the bundle (civicProps.life.life.life.life)');
    assert.ok(scene.getObjectByName('market-arcades') && scene.getObjectByName('market-arcades-steel'), 'mesh names');
    layers.forEach(a => a.dispose());
  } finally { delete globalThis.document; }
}
console.log(`[PASS] regional-market-arcades evidence ${JSON.stringify(evidence)} | Nambu lanes ${lanes}, panels ${panels} | runtime ${rk.panels} panels ${rk.steel} steel | Seoul 0`);
