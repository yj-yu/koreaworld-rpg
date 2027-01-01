// [BLDG-D] gpu-a shots-1214-f 울산 4: 울산 공원(35.5372,129.3370) 13시 잔디에 줄 이음선이 smooth(색) 뒤에도 남음
//   public/props/small-parks.js flush(런타임 켬, 기본 끔): 1 m 줄 판 윗면을 네 모서리 지반 평면에 맞춤(줄 방향 기울기 p + 가로 기울기 rl), 계단 없음
//  0. it.r은 createStreetProps 항목별 반경: 가로 기울기는 rl(2번이 잡음, r이면 기운 판이 모두 사라짐)
//  1. 비탈+굽은 지반(기울기 6 %, 10 %, 물결 ± 0.4 m)에서 같은 공원 이웃 줄(z 1 m 차, x 겹침) 윗면 높이 차(경계선 위 x 0.5 m마다): 예전(flush 끔) 최대 > 0.05 m(재현),
//     flush 최대 < 0.04 m이고 예전의 1/4 이하. 판 수,자리(x, z),색,판 아닌 항목 그대로, 판 윗면이 네 모서리,가운데 지반 − 0.005 m 위
//  2. 런타임(비탈 heightAt): 판 인스턴스 윗면 법선 = 지반 평면 법선(1° 안)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
  const [ax, az] = toXZ(35.5410, 129.3330), [bx, bz] = toXZ(35.5335, 129.3410);
  for (let tx = Math.floor(ax / 500); tx <= Math.floor(bx / 500); tx++) for (let tz = Math.floor(az / 500); tz <= Math.floor(bz / 500); tz++) { const label = tx + ',' + tz, lat = 0, lon = 0;
    assert.ok(!manifest.chunks[`${tx},${tz}`], `${label} is not a Seoul chunk`);
    raws.push({ label, tx, tz, kr: true, buf: (await kr.buildChunk(tx, tz)).raw });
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
    assert.equal(last?.type, 'built', `${r.label} build`);
    built.push({ ...r, ...last });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}


const sp = await import('../src/street-props.js');
const { SMALL_PARKS } = await import('../public/props/small-parks-data.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const SP = (await import('../public/props/small-parks.js')).make(L), BY = SP.index(SMALL_PARKS);
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), RZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3();
// 판 윗면 평면: 세 모서리 → y(x, z)
const topOf = it => {
  Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p)); if (it.rl) Q.multiply(QP.setFromAxisAngle(RZ, it.rl));
  M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s));
  const c = [[-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, 0.5]].map(p => new THREE.Vector3(...p).applyMatrix4(M4));
  const n = new THREE.Vector3().subVectors(c[1], c[0]).cross(new THREE.Vector3().subVectors(c[2], c[0]));
  return (x, z) => c[0].y - (n.x * (x - c[0].x) + n.z * (z - c[0].z)) / n.y;
};
const R = { rowsCmp: 0, oldMax: 0, flushMax: 0, plates: 0, minClear: Infinity };
for (const c of built) {
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  if (nb.length < 9 || !BY.get(`${c.tx},${c.tz}`)) continue;
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const ox = c.tx * 500, oz = c.tz * 500, H = (x, z) => 0.06 * (x - ox) + 0.1 * (z - oz) + 0.4 * Math.sin(x * 0.07) * Math.cos(z * 0.05);
  const ctx = { tx: c.tx, tz: c.tz, bAt, rd, H, BY };
  const old = SP.place({ ...ctx, smooth: true }), fl = SP.place({ ...ctx, smooth: true, flush: true });
  assert.equal(fl.length, old.length, 'same items');
  fl.forEach((it, i) => { const o = old[i]; if (!it.g) assert.deepEqual(it, o, 'non-plate items unchanged'); else assert.ok(it.x === o.x && it.z === o.z && it.col === o.col || JSON.stringify(it.col) === JSON.stringify(o.col), 'plate place and colour'); });
  for (const [list, key] of [[old, 'oldMax'], [fl, 'flushMax']]) {
    const P = list.filter(it => it.g), byZ = new Map();
    for (const it of P) { it.T = topOf(it); it.x0 = it.x - it.s[2] / 2; it.x1 = it.x + it.s[2] / 2; const k = it.z.toFixed(2); (byZ.get(k) || byZ.set(k, []).get(k)).push(it); }
    for (const a of P) for (const b of byZ.get((a.z + 1).toFixed(2)) || []) {
      const x0 = Math.max(a.x0, b.x0) + 0.3, x1 = Math.min(a.x1, b.x1) - 0.3; if (x1 <= x0) continue;
      for (let x = x0; x <= x1; x += 0.5) { R[key] = Math.max(R[key], Math.abs(a.T(x, a.z + 0.5) - b.T(x, a.z + 0.5))); if (key === 'flushMax') R.rowsCmp++; }
    }
    if (key === 'flushMax') for (const it of P) {
      R.plates++;
      const L2 = it.s[2] / 2 - 0.01;
      for (const [dx, dz] of [[-L2, -0.5], [L2, -0.5], [-L2, 0.5], [L2, 0.5], [0, 0]]) R.minClear = Math.min(R.minClear, it.T(it.x + dx, it.z + dz) - H(it.x + dx, it.z + dz));
    }
  }
}
assert.ok(R.rowsCmp > 500 && R.oldMax > 0.05 && R.flushMax < 0.04 && R.flushMax <= 0.25 * R.oldMax && R.minClear > -0.005, `lawn seams ${JSON.stringify(R)}`);
// 2
const cc = new ChunkCollider(); for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = byKey.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`); if (c) yield* c.roadSegs; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) }, addTrees: () => () => {} });
const scene = new THREE.Scene();
const [sx, sz] = toXZ(35.5372, 129.3370), pk0 = SMALL_PARKS.reduce((m, p) => Math.hypot(p[0] - sx, p[1] - sz) < Math.hypot(m[0] - sx, m[1] - sz) ? p : m), p0 = { x: pk0[0], y: 0, z: pk0[1] }, hA = (x, z) => 0.05 * (x - p0.x) + 0.1 * (z - p0.z);
const layer = SP.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: hA, manifest: { origin: O, chunks: {} } }, SMALL_PARKS);
for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
const want = new THREE.Vector3(-0.05, 1, -0.1).normalize(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
let n = 0, worst = 0;
layer.items.forEach((it, i) => { if (!it.g) return; layer.mesh.getMatrixAt(i, m); m.decompose(pos, q, sc); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q); worst = Math.max(worst, up.angleTo(want)); n++; });
assert.ok(n > 100 && worst < Math.PI / 180, `runtime plate normals ${n} worst ${(worst * 180 / Math.PI).toFixed(3)} deg`);
layer.dispose();
R.runtimePlates = n; R.runtimeWorstDeg = +(worst * 180 / Math.PI).toFixed(4);
for (const k of ['oldMax', 'flushMax', 'minClear']) R[k] = +R[k].toFixed(4);
console.log('[PASS] regional-park-lawn-flush', JSON.stringify(R));
process.exit(0);
