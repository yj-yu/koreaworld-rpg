// 지방 1990년대 판상 아파트 검사: 동 번호 12~30m 확장(src/apt-numbers.js kr), 계단실 띠,옥상 물탱크실(public/props/apt-blocks.js 층).
//   전국 스트리밍 청크(korea-stream, 저장소 public/korea 오프라인 자료)를 워커로 빌드: 전주 삼천동, 청주 분평동, 김해 내외동, 서울 c_7_12(대상 아님)
//  1. 동 번호: kr 없는 호출 = kr 거짓 호출(서울 결과 그대로), kr 참 결과 = 기존 항목 전부(같은 순서) + 12~30m 판상 동 항목(r 300). 지방 청크 전체에서 새 동이 생김(김해 내외동은 전부 30m+)
//  2. 계단실 띠: 지방 청크마다 놓임, 값 유한, 두 번 같음. 띠 몸통(폭 2.8m)은 k=1 판상 건물 바깥 뒷면(바깥 법선 z ≤ 0 쪽 반평면)에 붙고 옥상을 넘지 않음,
//     띠 앞면 가운데가 다른 건물 안이 아님, 창,문은 띠 앞면 위(띠 높이 안)
//  3. 물탱크실: 15m+ 판상 옥상 위(높이 = 옥상), 네 모서리가 그 건물 안, 같은 건물의 워커 옥상 코어(같은 축,자리 식) 6m 상자와 겹치지 않음,
//     rooftop-props,roof-life(kr) 옥상 소품이 물탱크실 자리에 없음
//  4. 런타임: manifest에 없는 청크면 메시 1개에 그려지고, manifest에 있으면 0
//  5. URL 적재: 번들의 aptNumbers.life가 public/props/apt-blocks.js를 받아 그림
import { decodeCell, tileOf } from '../public/props-ext/building-names/codec.js';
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
  for (const [label, lat, lon] of [['jeonju-samcheon', 35.796, 127.129], ['cheongju-bunpyeong', 36.61, 127.482], ['gimhae-naeoe', 35.237, 128.868]]) {
    const [wx, wz] = toXZ(lat, lon), tx = Math.floor(wx / CHUNK_SIZE), tz = Math.floor(wz / CHUNK_SIZE);
    assert.ok(!manifest.chunks[`${tx},${tz}`], `${label} is not a Seoul chunk`);
    raws.push({ label, tx, tz, kr: true, buf: (await kr.buildChunk(tx, tz)).raw });
  }
} finally { globalThis.fetch = origFetch; }
{ const b = fs.readFileSync('public/chunks/c_7_12.bin'); raws.push({ label: 'seoul-c_7_12', tx: 7, tz: 12, kr: false, buf: ab(b) }); }

{ const b = fs.readFileSync('public/chunks/c_20_11.bin'); raws.push({ label: 'seoul-jamsil', slabs: true, tx: 20, tz: 11, kr: false, buf: ab(b) }); }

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

const ctx2 = new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) });
globalThis.document = { createElement: () => ({ getContext: () => ctx2, width: 0, height: 0, style: {} }) };
const sp = await import('../src/street-props.js');
const an = await import('../src/apt-numbers.js');
const rp = await import('../src/rooftop-props.js');
const rl = await import('../src/roof-life.js');
const { make } = await import('../public/props/apt-blocks.js');
const AB = make({ THREE: rl.THREE_L, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, rnd: rp.rnd, insideWithMargin: rp.insideWithMargin, lin: rp.lin });
delete globalThis.document;

// 판상 축(검사용 사본): 가장 긴 변 방향, 투영 상자
const frame = b => {
  const P = b.pts, n = P.length >> 1;
  let bl = 0, ux = 1, uz = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = Math.hypot(dx, dz); if (l > bl) { bl = l; ux = dx / l; uz = dz / l; } }
  const A = [], Wd = [];
  for (let i = 0; i < n; i++) { A.push(P[i * 2] * ux + P[i * 2 + 1] * uz); Wd.push(P[i * 2 + 1] * ux - P[i * 2] * uz); }
  return { ux, uz, a0: Math.min(...A), a1: Math.max(...A), w0: Math.min(...Wd), w1: Math.max(...Wd) };
};
const H = () => 0; // 워커도 DEM 없이 지반 0으로 빌드
const stats = {};
let strips = 0, tanks = 0, newNums = 0;
for (const c of built) {
  if (c.slabs) continue; // 3b에서만
  const coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const blds = c.coll.filter(b => sp.isBldg(b)).flatMap(b => coll.quads(b));
  const ctx = { coll: c.coll, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), H };
  // 1. 동 번호
  const plain = an.placeNumbers(ctx), off = an.placeNumbers({ ...ctx, kr: false }), on = an.placeNumbers({ ...ctx, kr: true });
  assert.deepEqual(off, plain, `${c.label}: kr false = old call`);
  assert.ok(plain.every(it => !('r' in it)), 'old numbers have no item radius');
  const tall = on.filter(it => !('r' in it));
  assert.deepEqual(tall, plain, `${c.label}: kr keeps every old number in order`);
  const extra = on.filter(it => 'r' in it);
  for (const it of extra) {
    assert.equal(it.r, 300);
    const b = c.coll.find(o => sp.isBldg(o) && o.k === 1 && Math.abs(o.top - 4.8 - it.y) < 1e-6 && sp.pip(it.x - Math.sin(it.yaw) * 0.3, it.z - Math.cos(it.yaw) * 0.3, o.pts));
    assert.ok(b && b.top >= 12 && b.top < 30, `${c.label}: new number on a 12-30m apartment`);
  }
  if (c.kr) newNums += extra.length; else assert.equal(extra.length, 0);
  // 2,3. 계단실 띠,물탱크실
  const items = AB.place(ctx);
  assert.deepEqual(AB.place(ctx), items, 'deterministic');
  const life = [...rp.placeRooftop(ctx), ...rl.placeRoofLife({ ...ctx, kr: c.kr })];
  let ns = 0, nt = 0;
  for (const it of items) assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite), 'finite');
  const owner = (x, z, d) => c.coll.find(o => sp.isBldg(o) && o.k === 1 && sp.pip(x, z, o.pts)) || null;
  for (const it of items) {
    const ux = Math.cos(it.yaw), uz = -Math.sin(it.yaw), nx = -uz, nz = ux; // 상자 x축 = 판상 긴 축, z축 = +w
    if (Math.abs(it.s[0] - 2.8) < 1e-9 && Math.abs(it.s[2] - 0.7) < 1e-9 && it.s[1] > 2) {
      // 띠 몸통: 안쪽 끝(벽 0.1m 안)은 건물 안, 바깥 0.6m는 건물 밖, 법선 z ≤ 0 쪽
      const sides = [1, -1].map(sg => [it.x + nx * sg * 0.3, it.z + nz * sg * 0.3]);
      const inside = sides.map(([x, z]) => owner(x, z));
      assert.ok(inside.filter(Boolean).length === 1, `${c.label}: strip straddles one wall`);
      const b = inside.find(Boolean), sg = inside[0] ? -1 : 1, onz = nz * sg;
      assert.ok(onz <= 1e-9, `${c.label}: strip on the north-facing side (${onz.toFixed(2)})`);
      assert.ok(it.y + it.s[1] <= b.top - 0.6 + 1e-6 && it.y < 0, `${c.label}: strip from ground to under the colour cap`);
      const f = frame(b);
      assert.ok(f.a1 - f.a0 >= 2 * (f.w1 - f.w0) && b.top >= 12 && b.top < 45, 'slab block 12-45m');
      const fx = it.x + nx * sg * 1.6, fz = it.z + nz * sg * 1.6;
      assert.ok(!c.coll.some(o => o !== b && sp.isBldg(o) && sp.pip(fx, fz, o.pts)), `${c.label}: strip front clear of other buildings`);
      // 창,문: 같은 a(띠 가운데 ±0.5m), 띠 앞면(벽 + 0.61), 띠 높이 안
      const win = items.filter(q => Math.abs(q.s[2] - 0.06) < 1e-9 && Math.hypot(q.x - (it.x + nx * sg * 0.36), q.z - (it.z + nz * sg * 0.36)) < 0.05);
      assert.ok(win.length >= 1 + Math.round(b.top / 2.8) - 2, `${c.label}: door and landing windows (${win.length})`);
      for (const q of win) assert.ok(q.y >= it.y && q.y + q.s[1] <= b.top + 1e-6, 'opening within the strip');
      ns++;
    } else if (Math.abs(it.s[0] - 5) < 1e-9) {
      const b = owner(it.x, it.z);
      assert.ok(b && Math.abs(it.y - b.top) < 1e-6 && b.top >= 15, `${c.label}: tank housing on a 15m+ roof`);
      const hw = it.s[2] / 2;
      for (const [p, q] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) assert.ok(sp.pip(it.x + ux * p * 2.5 + nx * q * hw, it.z + uz * p * 2.5 + nz * q * hw, b.pts), 'housing corners inside the roof');
      // 워커 옥상 코어 자리(src/chunk-worker.js: 수 = max(1, round(길이 / 24)), a0 + 길이 × (c + 0.5) / 수, 길이 방향 6m)
      const f = frame(b), len = f.a1 - f.a0, cores = Math.max(1, Math.round(len / 24)), at = it.x * f.ux + it.z * f.uz;
      for (let k = 0; k < cores; k++) assert.ok(Math.abs(f.a0 + len * (k + 0.5) / cores - at) >= 3 + 2.5 + 0.5 - 1e-6, `${c.label}: housing clear of worker roof core`);
      for (const q of life) {
        const dx = q.x - it.x, dz = q.z - it.z;
        assert.ok(!(Math.abs(dx * ux + dz * uz) < 2.5 && Math.abs(dx * nx + dz * nz) < hw && Math.abs((q.y ?? b.top) - b.top) < 3), `${c.label}: roof prop inside the tank housing`);
      }
      nt++;
    }
  }
  if (c.kr) assert.ok(ns >= 5 && nt >= 2, `${c.label}: strips ${ns}, tanks ${nt}`);
  strips += ns; tanks += nt;
  const slabs = c.coll.filter(b => sp.isBldg(b) && b.k === 1 && b.top >= 12 && b.top < 45).length;
  stats[c.label] = `strips ${ns} tanks ${nt} apt12-45 ${slabs} newNums ${extra.length}`;
}

// 3b. 서울 판상 동 계단실 탑: 모든 벽 쪽 상자는 북쪽 벽에 붙고 앞은 건물 밖, 탑마다 현관 문 둘과 창틀
{
  const c = built.find(q => q.slabs), coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const bl = c.coll.filter(b => sp.isBldg(b)).flatMap(b => coll.quads(b)), inB = (x, z) => bl.some(b => sp.pip(x, z, b.pts));
  const ctx = { coll: c.coll, bAt: sp.gridIndex(bl, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), H, rd: () => false };
  const all = sp.run(AB.placeSeoulSteps(ctx)), A = all.filter(t => !t.fins && !t.gable), walls = all.filter(t => t.fins), gables = all.filter(t => t.gable);
  // 세대 경계벽: 발코니 띠마다 하나씩, 띠 양끝 안쪽에서만, 간격은 창 칸(약 1.6m)의 5~7배
  assert.ok(walls.length && walls.every(t => t.fins >= 5 && t.fins <= 7), 'party walls on the balcony bands');
  for (const t of walls) {
    const u = t.seoul.map(q => (q.x - t.x) * t.nz - (q.z - t.z) * t.nx).sort((p, q) => p - q);
    assert.ok(t.seoul.every(q => q.s[1] > 8 && Math.abs((q.x - t.x) * t.nx + (q.z - t.z) * t.nz - 0.17) < 1e-6), 'fins stand on the wall');
    for (let i = 2; i < u.length - 1; i++) assert.ok(Math.abs((u[i] - u[i - 1]) / t.fins - 1.6) < 0.15, 'fins on the window grid');
    assert.ok(!bl.some(b => b.top > 6 && sp.pip(t.x + t.nx * 0.7, t.z + t.nz * 0.7, b.pts)), 'fins on the outside');
  }
  assert.deepEqual(sp.run(AB.placeSeoulSteps(ctx)), all, 'Seoul parts deterministic');
  assert.ok(A.length, 'Seoul stair towers placed');
  // 측벽 도장: 벽 밖 0.13m 안, 변의 폭 안, 1층 위 색면은 동 번호 자리(옥상 3.5~6.1m 아래, 폭 6.8m)를 비움
  assert.ok(gables.length, 'painted end walls placed');
  for (const t of gables) {
    const own = bl.find(b => b.k === 1 && b.top > 24 && sp.pip(t.x - t.nx * 0.3, t.z - t.nz * 0.3, b.pts));
    assert.ok(own && !inB(t.x + t.nx * 0.3, t.z + t.nz * 0.3), 'paint on the outside of an apartment block');
    for (const q of t.seoul) {
      const d = (q.x - t.x) * t.nx + (q.z - t.z) * t.nz + q.s[2] / 2, u = Math.abs((q.x - t.x) * t.nz - (q.z - t.z) * t.nx);
      assert.ok(q.s.every(v => v > 0) && d > 0.05 && d < 0.13, 'paint lies on the wall');
      assert.ok(u + q.s[0] / 2 <= t.gable / 2 + 1e-6 && q.y + q.s[1] < own.top, 'paint inside the wall');
      assert.ok(u - q.s[0] / 2 > 3.4 || q.y + q.s[1] < own.top - 6.2, 'number field stays free');
    }
  }
  if (process.env.DUMP) fs.writeFileSync(process.env.DUMP, JSON.stringify({ all, blds: bl.map(b => ({ pts: [...b.pts], top: b.top, lb: b.lb, k: b.k, ledge: b.ledge })) }));
  let ramps = 0;
  for (const t of A) {
    assert.ok(Math.cos(t.yaw) < -0.5, 'stair tower on the north side');
    assert.ok(!inB(t.x + t.nx * 2.5, t.z + t.nz * 2.5) && inB(t.x - t.nx * 0.5, t.z - t.nz * 0.5), 'tower stands on the outside of a wall');
    assert.equal(t.seoul.filter(q => q.glow === 0.36).length, 2, 'two lit door leaves');
    assert.equal(t.seoul.filter(q => Math.abs(q.s[2] - 0.1873) < 1e-6).length, 1, 'one glass door, by the depth box-surface.js looks for');
    ramps += t.seoul.some(q => q.tilt);
    for (const q of t.seoul) {
      const d = (q.x - t.x) * t.nx + (q.z - t.z) * t.nz;
      assert.ok(q.s.every(v => v > 0), 'no inverted box');
      assert.ok(d + q.s[2] / 2 < 3.51, 'nothing reaches into the parking bays (3.5 m)');
    }
  }
  assert.ok(ramps > A.length / 3, 'ramps beside the steps');
}

// 4. 런타임
async function runtime(chunks) {
  const c = built[0], cx = c.tx * 500, cz = c.tz * 500, coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const streamer = { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {} };
  const scene = new THREE.Scene(), layer = AB.create({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0, manifest: { chunks } });
  const p = { x: cx + 250, y: 0, z: cz + 250 };
  for (let f = 0; f < 3000 && (f < 5 || layer.busy || (!layer.items.length && f < 400)); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  assert.equal(scene.children.length, 1, 'one mesh');
  const n = layer.mesh.count;
  layer.dispose();
  return n;
}
assert.ok(newNums > 0, 'regional 12-30m blocks numbered');
const nKr = await runtime({}), nSeoul = await runtime({ [`${built[0].tx},${built[0].tz}`]: { tx: built[0].tx, tz: built[0].tz } });
assert.ok(nKr > 0, `runtime drawn ${nKr}`);
assert.equal(nSeoul, 0, 'Seoul manifest chunk: none');
// 5. 번들 URL 적재
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => ctx2, width: 0, height: 0, style: {} }) };
  // the bundle draws the mapped numbers outside Seoul (public/props-ext/building-names/), read here from the same files
  const file = f => new URL('../public/data/building-names/' + f, import.meta.url), was = globalThis.fetch;
  globalThis.fetch = async (u, ...a) => { const f = String(u).split('data/building-names/')[1]; return f ? { ok: true, json: async () => JSON.parse(fs.readFileSync(file(f), 'utf8')) } : was(u, ...a); };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const c = built[0], cx = c.tx * 500, cz = c.tz * 500, coll = new ChunkCollider();
    coll.setChunk(`${c.tx},${c.tz}`, c.coll);
    const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < cx + 500 && x + r > cx && z - r < cz + 500 && z + r > cz) yield* c.roadSegs; } };
    const game = {}, scene = new THREE.Scene(), all = createAllStreetProps({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0, manifest }, game);
    const m = game.aptNumbers.life, p = { x: cx + 250, y: 0, z: cz + 250 };
    for (let f = 0; f < 4000 && !(m.items.length && game.aptNumbers.items.length); f++) { for (const a of all) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m.items.length > 0, 'apt-blocks.js loaded from public/props through the bundle');
    const mapped = new Set(decodeCell(JSON.parse(fs.readFileSync(file(`t_${tileOf(c.tx, c.tz)}.json`), 'utf8')), c.tx, c.tz).map(r => r[2])), drawn = new Set();
    let word = '';
    for (const it of game.aptNumbers.items) if (it.g < 10) word += it.g; else { drawn.add(+word); word = ''; }
    assert.ok(drawn.size > 5 && [...drawn].every(n => mapped.has(n)), `regional chunk shows mapped numbers only (${[...drawn].slice(0, 5)})`);
    all.forEach(a => a.dispose());
  } finally { delete globalThis.document; globalThis.fetch = was; }
}
console.log(`[PASS] regional-apt-blocks ${JSON.stringify(stats)} | strips ${strips} tanks ${tanks} new numbers ${newNums} | runtime ${nKr}`);
