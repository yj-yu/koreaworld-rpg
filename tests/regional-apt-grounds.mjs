// 지방 판상 아파트 단지 마당(public/props/apt-grounds.js) 검사, 김해 도심 지방 청크(워커 빌드, 가운데 3×3을 이웃 길,건물과 함께)
//  1. 단지: apt-blocks 규칙 동만(k=1, 판상, 폭 8~25m, 12~45m), 중심 90m 안 묶음
//  2. 주차 칸: 다섯 점이 건물 밖, 차도(등급 ≤ 6) 밖, 칸끼리 안 겹침(중심 2.49m+), 동 벽에서 1.5~7.4m, 계단실 쪽은 계단실 자리 ±3.75m 밖, 칸 선 = 줄마다 칸 + 1, 아스팔트 판 윗면 = 최고 지반 + 0.03
//  3. 놀이터: 동 2개+ 단지에만, 단지마다 많아야 하나, 판 격자가 건물,길 밖, 주차 칸 중심과 8m+, 박공 끝 바깥, 그네 의자 2, 미끄럼판 기울기
//  4. 경비실: 단지마다 많아야 하나, 진입로(등급 4~5) 옆, 큰길(≤ 3)에서 40m 안, 유리 띠가 진입로 쪽, 차단기 팔은 위로(기둥 꼭대기에서 시작), 건물,길 밖
//  5. 결정적, 런타임: manifest에 없는 청크 = 그림(수 = 배치), 서울 청크 = 0, dispose, 번들 URL 적재: aptNumbers.life.life, 메시 이름 apt-grounds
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
const [wx, wz] = toXZ(35.239, 128.868), TX = Math.floor(wx / CHUNK_SIZE), TZ = Math.floor(wz / CHUNK_SIZE);
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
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
    built.push({ ...r, coll: last.coll, roads: last.roadSegs });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const { make } = await import('../public/props/apt-grounds.js');
const AG = make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring });
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
const get = (tx, tz) => built.find(c => c.tx === tx && c.tz === tz);
const H = (x, z) => 0.003 * (x - wx) - 0.002 * (z - wz);
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const roadD = (roads, x, z, lo, hi) => { let d = Infinity, w = 0; for (const r of roads) if (r.c >= lo && r.c <= hi) for (let i = 1; i < r.pts.length; i++) { const v = segD(x, z, ...r.pts[i - 1], ...r.pts[i]); if (v < d) { d = v; w = r.w; } } return [d, w]; };
let N = { cx: 0, st: 0, pg: 0, bo: 0, it: 0 }, runtimeChunks = [];
for (const c of built.filter(c => Math.abs(c.tx - TX) <= 1 && Math.abs(c.tz - TZ) <= 1)) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(get(c.tx + dx, c.tz + dz));
  const blds = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const ctx = { coll: c.coll, H, roads, rd, bAt }, items = AG.place(ctx), Lr = AG.placeSteps.last;
  assert.deepEqual(AG.place(ctx), items, 'deterministic');
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  N.cx += Lr.complexes.length; N.st += Lr.stalls.length; N.pg += Lr.playgrounds.length; N.bo += Lr.booths.length; N.it += items.length;
  // 1
  for (const cx of Lr.complexes) for (const { b } of cx) assert.ok(AG.isApt(b, H), 'complex blocks follow the apt-blocks rule');
  // 2
  for (let i = 0; i < Lr.stalls.length; i++) {
    const s = Lr.stalls[i];
    assert.ok(!inB(s.x, s.z) && !rd(s.x, s.z, 0, 6), 'stall clear of buildings and roads');
    for (let j = i + 1; j < Lr.stalls.length; j++) assert.ok(Math.hypot(Lr.stalls[j].x - s.x, Lr.stalls[j].z - s.z) > 2.49, 'stalls do not overlap');
    const f = AG.isApt(s.b, H), w = s.z * f.ux - s.x * f.uz, a = s.x * f.ux + s.z * f.uz, d = s.side > 0 ? w - f.w1 : f.w0 - w;
    assert.ok(d >= 1.5 + 2.5 - 1e-6 && d <= 7.4 - 2.5 + 2.5 + 1e-6, `stall centre ${d.toFixed(2)} m from the wall`);
    const sd = f.ux > 0 ? -1 : 1;
    if (s.side === sd) { const cores = Math.max(1, Math.round(f.len / 24)); for (let k = 0; k < cores; k++) assert.ok(Math.abs(f.a0 + f.len * (k + 0.5) / cores - a) >= 3.75 - 1e-6, 'stall clear of the stair door'); }
  }
  const plates = items.filter(it => near(it.s[2], 5.2)), lines = items.filter(it => near(it.s[2], 5) && near(it.s[0], 0.08));
  assert.equal(lines.length, plates.reduce((n, p) => n + Math.round(p.s[0] / 2.5) + 1, 0), 'lines = stalls + 1 per row');
  assert.equal(plates.reduce((n, p) => n + Math.round(p.s[0] / 2.5), 0), Lr.stalls.length, 'stalls = plate widths / 2.5');
  for (const l of lines) assert.ok(plates.some(p => near(l.y, p.y + p.s[1] / 2 + 0.01, 1e-6)), 'lines on a plate top');
  // 3
  const cxOf = b => Lr.complexes.find(cx => cx.some(a => a.b === b));
  for (const pg of Lr.playgrounds) {
    assert.ok(cxOf(pg.b).length >= 2, 'playground only in complexes of 2+ blocks');
    assert.equal(Lr.playgrounds.filter(q => cxOf(q.b) === cxOf(pg.b)).length, 1, 'one playground per complex');
    assert.ok(!inB(pg.x, pg.z) && !rd(pg.x, pg.z, 1, 6), 'playground clear');
    for (const s of Lr.stalls) assert.ok(Math.hypot(s.x - pg.x, s.z - pg.z) >= 8 - 1e-6, 'stalls keep off the playground');
    const f = AG.isApt(pg.b, H), a = pg.x * f.ux + pg.z * f.uz;
    assert.ok(a > f.a1 + 9.9 || a < f.a0 - 9.9, 'playground beyond the gable end');
  }
  const seats = items.filter(it => near(it.s[0], 0.2) && near(it.s[2], 0.45)), slides = items.filter(it => near(it.s[0], 3.2) && near(it.r * it.r, 0.49 * 0.49));
  assert.equal(seats.length, 2 * Lr.playgrounds.length, 'two swing seats per playground');
  assert.equal(slides.length, Lr.playgrounds.length, 'one tilted slide per playground');
  // 4
  for (const bo of Lr.booths) {
    const [da, wa] = roadD(roads, bo.x, bo.z, 4, 5), [dm, wm] = roadD(roads, bo.x, bo.z, 0, 3);
    assert.ok(da <= wa / 2 + 2 + 1e-6, `booth beside an access road (${da.toFixed(2)} m)`);
    assert.ok(dm <= 40 + wa / 2 + 2 + 1e-6, `booth near a main road (${dm.toFixed(1)} m)`);
    assert.ok(!inB(bo.x, bo.z) && !rd(bo.x, bo.z, 0, 9), 'booth clear');
    const [dn] = roadD(roads, bo.x + bo.nx * 2, bo.z + bo.nz * 2, 4, 5);
    assert.ok(dn < da, 'booth window faces the access road');
    const arm = items.find(it => near(it.p, -1.2) && Math.hypot(it.x - bo.x, it.z - bo.z) < 3);
    assert.ok(arm && arm.y > H(bo.x, bo.z) + 2, 'barrier arm raised');
  }
  assert.ok(Lr.booths.length <= Lr.complexes.length, 'at most one booth per complex');
  if (items.length) runtimeChunks.push(c);
}
assert.ok(N.cx >= 8 && N.st >= 300 && N.pg >= 2 && N.bo >= 3, `complexes ${N.cx}, stalls ${N.st}, playgrounds ${N.pg}, booths ${N.bo}`);
// 5. 런타임
function* ways(x, z) { const c = get(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunks) {
  const scene = new THREE.Scene(), layer = AG.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { chunks } });
  const pp = { x: wx, y: 0, z: wz };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const res = { n: layer.mesh.count, items: layer.items.length };
  assert.equal(layer.mesh.name, 'apt-grounds');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.n > 200 && rk.n === rk.items, `runtime draws ${rk.n}`);
const rs = await runtime(Object.fromEntries(built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])));
assert.equal(rs.n, 0, 'Seoul-listed chunks: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest }, game);
    const pp = { x: wx, y: 0, z: wz };
    let m;
    for (let f = 0; f < 4000 && !(m = game.aptNumbers.life.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'apt-grounds.js loaded from public/props through the bundle (aptNumbers.life.life)');
    assert.ok(scene.getObjectByName('apt-grounds'), 'mesh name');
    layers.forEach(a => a.dispose());
  } finally { delete globalThis.document; }
}
console.log(`[PASS] regional-apt-grounds Gimhae 3x3: complexes ${N.cx}, stalls ${N.st}, playgrounds ${N.pg}, booths ${N.bo}, boxes ${N.it} | runtime ${rk.n} | Seoul 0`);
