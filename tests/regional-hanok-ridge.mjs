// 전주 한옥마을 지붕 위 흰 판,흰 상자(gpu-a shots-1211-m 2) 수정 검사, 지방 청크 3×3(워커 빌드, cfg.hanok 원)
//  1. 워커 기와 우진각(gw) 용마루의 회백 상자,어두운 띠: 워커 벽 지오메트리에서 용마루 둘레(가로 0.3m, 길이 반 + 0.4m, ±0.4m) 꼭짓점이 집마다 16개+이고
//     모두 public/props/giwa-ridges.js 덮개 상자 안(여유 0.005m+). 덮개 색 = 먹기와 × 0.78(어두움)
//  2. public/props/hanok-roofs.js: 용마루 단 = 먹색(회백 아님), 워커 물탱크가 있는 집엔 곡선 지붕 없음(탱크 집이 있는 청크에서)
//  3. src/rooftop-props.js: 한옥 지붕이 얹힌 집엔 화분,대야,평상 없음(hk 없을 때는 있었음 = 바뀐 것), 그 밖의 집 배치는 그대로
//  4. 번들 전체(런타임): 곡선 지붕 얹힌 집 풋프린트 안 인스턴스 중 hanok-roofs 밖의 것이 그 자리 곡선 지붕면(buildRoofGeometry 식)을 0.05m 넘게 가로지르지 않음
//     (옥상 위 화분처럼 지붕면 밑에서 뚫고 나오는 것. 이웃 높은 집 벽 실외기처럼 지붕면보다 다 높은 것은 괜찮음)
//  5. giwa-ridges 런타임: 지방 = 그림(수 = 배치), 서울 청크 = 0, dispose, 번들 URL 적재 rooftopProps.life.life.life.life, 메시 이름 giwa-ridges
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
  // The road structures bring the rooftop tanks along, as in the game.
  await self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE,
    structs: new Uint8Array(fs.readFileSync('public/data/road-structures.bin')).buffer, sm: new URL('../public/structs/road-structs.js', import.meta.url).href } });
  await ready;
  for (const r of raws) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } });
    assert.equal(last?.type, 'built');
    built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs, wallPos: last.wall.pos });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const rp = await import('../src/rooftop-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd: rp.rnd, insideWithMargin: rp.insideWithMargin, lin: rp.lin };
const HR = (await import('../public/props/hanok-roofs.js')).make(L), GR = (await import('../public/props/giwa-ridges.js')).make(L);
const H0 = () => 0;
const hk = HR.circlesOf({ streamer: { korea: kr }, manifest });
assert.ok(hk.length >= 3);
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// 1. 워커 회백 용마루 상자 → 덮개 안
let gwN = 0, vtx = 0;
for (const c of built) {
  const covers = GR.place({ coll: c.coll }), G = c.coll.filter(b => b.gw && b.ridge);
  assert.equal(covers.length, G.length, 'one cover per worker giwa hip roof');
  const P = c.wallPos;
  G.forEach((b, gi) => {
    const cv = covers[gi], [x0, z0, x1, z1] = b.ridge, l = Math.hypot(x1 - x0, z1 - z0);
    if (l < 0.5) return;
    const ex = (x1 - x0) / l, ez = (z1 - z0) / l, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    assert.ok(Math.abs(cv.x - mx) < 1e-6 && Math.abs(cv.z - mz) < 1e-6 && Math.abs(Math.cos(cv.yaw) - ex) < 1e-6 && Math.abs(-Math.sin(cv.yaw) - ez) < 1e-6, 'cover on the ridge');
    let n = 0;
    for (let i = 0; i < P.length; i += 3) {
      const dx = P[i] - mx, dz = P[i + 2] - mz, a = dx * ex + dz * ez, w = -dx * ez + dz * ex, dy = P[i + 1] - b.top;
      if (Math.abs(w) > 0.3 || Math.abs(a) > l / 2 + 0.4 || Math.abs(dy) > 0.4) continue;
      // 용마루 선 위 지붕면 꼭짓점(w = 0, dy = 0)은 덮개가 덮음, 회백,띠 상자 모서리는 |w| 0.11~0.15
      n++;
      assert.ok(Math.abs(a) <= cv.s[0] / 2 - 0.005 && Math.abs(w) <= cv.s[2] / 2 - 0.005 && P[i + 1] >= cv.y - cv.s[1] / 2 + 0.005 && P[i + 1] <= cv.y + cv.s[1] / 2 - 0.005,
        `worker ridge vertex (a ${a.toFixed(2)}, w ${w.toFixed(2)}, dy ${dy.toFixed(2)}) inside the cover`);
    }
    // 회백 상자 + 띠 = 상자 2개 × 8 꼭짓점 이상(면마다 꼭짓점을 따로 쓰면 더)
    assert.ok(n >= 16, `ridge boxes found (${n} vertices)`);
    gwN++; vtx += n;
  });
}
assert.ok(gwN >= 500, `worker giwa hip roofs checked ${gwN}`);
assert.ok(lum(GR.RIDGE) < 0.05, 'cover is dark giwa');

// 2. hanok-roofs 용마루 색, 물탱크 집
let tankHouses = 0, capN = 0;
for (const c of built) {
  const items = HR.place({ coll: c.coll, H: H0, hk });
  for (const it of items.filter(i => i.t === 1)) { capN++; assert.ok(lum(it.col) < 0.05 && it.s[1] >= 0.3 - 1e-9 && it.s[2] >= 0.34 - 1e-9, 'ridge cap is a dark giwa stack'); }
  const tanks = new Set(c.coll.filter(o => o.tank).map(o => o.bx + ',' + o.bz));
  for (const b of c.coll.filter(b => HR.isHanokHouse(b, hk, H0) && tanks.has(b.x0 + ',' + b.z0))) {
    tankHouses++;
    assert.ok(!items.some(i => sp.pip(i.x, i.z, b.pts)), 'no curved roof over a worker water tank');
  }
}
assert.ok(tankHouses >= 3 && capN >= 300, `hanok houses with a worker tank ${tankHouses}, ridge caps ${capN}`);

// 3. rooftop-props
let before = 0, after = 0, kept = 0;
const roofed = c => { const items = HR.place({ coll: c.coll, H: H0, hk }).filter(i => i.t === 0); return c.coll.filter(b => sp.isBldg(b) && b.pts && items.some(i => sp.pip(i.x, i.z, b.pts))); };
for (const c of built) {
  const isB = b => sp.isBldg(b) && b.pts, bAt = sp.gridIndex(c.coll.filter(isB), b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const R = roofed(c), onR = it => R.some(b => sp.pip(it.x, it.z, b.pts));
  const a = rp.placeRooftop({ coll: c.coll, bAt, H: H0 }), b = rp.placeRooftop({ coll: c.coll, bAt, H: H0, hk });
  before += a.filter(onR).length; after += b.filter(onR).length;
  const key = it => [it.x, it.y, it.z].map(v => v.toFixed(4)).join();
  const A = new Set(a.map(key)), Bk = new Set(b.map(key));
  for (const it of b) assert.ok(A.has(key(it)), 'skip only removes items');
  for (const it of a) if (!Bk.has(key(it))) assert.ok(c.coll.some(o => o.k === 2 && sp.pip(it.x, it.z, o.pts) && HR.isHanokHouse(o, hk, H0)), 'removed items were on hanok houses'); else kept++;
}
assert.ok(before >= 10, `before: rooftop pots on curved-roof houses ${before}`);
assert.equal(after, 0, 'no rooftop pots on curved-roof houses');
assert.ok(kept >= 50, `other rooftop props kept ${kept}`);

// 4, 5. 런타임
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roadSegs; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { atlas: kr.atlas, buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunks) {
  const scene = new THREE.Scene(), layer = GR.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H0, manifest: { origin: O, chunks } });
  const pp = { x: wx, y: 0, z: wz };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const res = { n: layer.mesh.count, items: layer.items.length };
  assert.equal(layer.mesh.name, 'giwa-ridges');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.n > 300 && rk.n === rk.items, `runtime covers ${rk.n}`);
const rs = await runtime(Object.fromEntries(built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])));
assert.equal(rs.n, 0, 'Seoul-listed chunks: none');
// 곡선 지붕면 높이: hanok-roofs.js buildRoofGeometry와 같은 식(Y = v^1.45 + 0.14|2u − 1|³(1 − v)²), ρ = 1 − m
const roofY = (r, x, z) => {
  const ca = Math.cos(r.yaw), sa = -Math.sin(r.yaw), dx = x - r.x, dz = z - r.z, X = (dx * ca + dz * sa) / r.s[0], Z = (-dx * sa + dz * ca) / r.s[2], rho = 1 - r.m;
  if (Math.abs(X) > 1 || Math.abs(Z) > 1) return -Infinity;
  const Y = (t, v) => v ** 1.45 + 0.14 * Math.abs(t) ** 3 * (1 - v) ** 2;
  let v = 1 - Math.abs(Z), t = X / Math.max(1e-9, 1 - v * (1 - rho)), h = -Infinity;
  if (Math.abs(t) <= 1 + 1e-9) h = Math.max(h, Y(t, v));
  if (rho < 1 - 1e-9) { v = (1 - Math.abs(X)) / (1 - rho); if (v <= 1 + 1e-9) { t = Z / Math.max(1e-9, 1 - v); if (Math.abs(t) <= 1 + 1e-9) h = Math.max(h, Y(t, Math.min(1, v))); } }
  return r.y + r.s[1] * h;
};
let poke = 0, scanned = 0;
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H0, manifest }, game);
    const pp = { x: wx, y: 0, z: wz };
    let m;
    for (let f = 0; f < 4000 && !(m = game.rooftopProps.life.life.life.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'giwa-ridges.js loaded from public/props through the bundle (rooftopProps.life.life.life.life)');
    assert.ok(scene.getObjectByName('giwa-ridges'), 'mesh name');
    for (let f = 0; f < 3000; f++) { for (const a of layers) a.update(1 / 60, pp); await new Promise(r => setImmediate(r)); if (f > 300 && !layers.some(a => a.busy)) break; }
    const c0 = built.find(c => c.tx === TX && c.tz === TZ), R = roofed(c0), RF = HR.place({ coll: c0.coll, H: H0, hk }).filter(i => i.t === 0);
    const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
    scene.traverse(o => {
      if (!o.isInstancedMesh || o.name === 'hanok-roofs') return;
      o.geometry.computeBoundingBox();
      const top = o.geometry.boundingBox.max.y, bot = o.geometry.boundingBox.min.y;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, M); M.decompose(V, Q, S);
        const b = R.find(b => V.x >= b.x0 && V.x <= b.x1 && V.z >= b.z0 && V.z <= b.z1 && sp.pip(V.x, V.z, b.pts));
        if (!b) continue;
        scanned++;
        const ry = Math.max(...RF.map(r => roofY(r, V.x, V.z)));
        if (V.y + bot * S.y < ry - 0.05 && V.y + top * S.y > ry + 0.05) { poke++; console.log('poke', o.name || '(unnamed)', S.toArray().map(v => v.toFixed(2)).join('x'), (V.y + top * S.y - ry).toFixed(2)); }
      }
    });
    layers.forEach(a => a.dispose());
  } finally { delete globalThis.document; }
}
assert.equal(poke, 0, 'nothing pokes through a curved hanok roof');
// 식 확인: 지붕 가운데 꼭대기 = y + Hr, 처마 가운데 = y
{ const r = { x: 0, z: 0, y: 1, yaw: 0.3, s: [8, 2, 5], m: 5 / 8 }; assert.ok(Math.abs(roofY(r, 0, 0) - 3) < 1e-9 && Math.abs(roofY(r, Math.sin(0.3) * 5, Math.cos(0.3) * 5) - 1) < 1e-6, 'roof surface formula'); }
console.log(`[PASS] regional-hanok-ridge Jeonju: worker giwa ridges covered ${gwN} (${vtx} ridge-box vertices inside), dark caps ${capN}, tank houses left flat ${tankHouses} | rooftop pots on hanok ${before} -> 0, kept ${kept} | runtime ${rk.n} covers, Seoul 0 | bundle scan ${scanned} instances over hanok roofs, 0 poke`);
