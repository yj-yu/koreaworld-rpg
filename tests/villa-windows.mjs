// 다세대 위층 창 살림(public/props/villa-windows.js) 회귀 검사 + 번들 밖 소품 층 URL 적재(src/street-props-bundle.js ext) 검사
//  1. 실제 서울 청크 4개(c_2_-6, c_7_12, c_0_0, c_5_5)에서 종류 4개(창호 난간,방범창,화분대,새시로 막은 베란다)가 모두 놓임, 값 유한, 두 번 같음
//  2. 모든 항목: k=2 다세대 외벽 위(변 위 0.05m 안), 1층엔 방범창만, 베란다는 2층부터, 방범창은 아래 두 층이 셋째 층 위보다 많음, wall-units 실외기와 겹침 0(베란다는 실외기를 통째로 안에 넣음), projecting-signs 창 간판,차양과 겹침 0
//  3. 지오메트리 삼각형 수 상한, 런타임 층 메시 2개, 배치 수 = 인스턴스 합, dispose 뒤 장면 비움
//  4. document.baseURI = public/ 로 createAllStreetProps를 돌리면 roof-life,villa-windows 층이 URL로 적재돼 항목을 놓고, dispose 때 메시가 모두 빠짐
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';

let last, rr;
const ready = new Promise(r => { rr = r; });
const origFetch = globalThis.fetch;
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES } });
  await ready;
  for (const [tx, tz] of [[2, -6], [7, 12], [0, 0], [5, 5]]) {
    const bin = fs.readFileSync(`public/chunks/c_${tx}_${tz}.bin`);
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) } });
    assert.equal(last?.type, 'built');
    built.push({ tx, tz, ...last });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const vw = await import('../src/villa-windows.js');
const wu = await import('../src/wall-units.js');
const ps = await import('../src/projecting-signs.js');
const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); return g; };
// 항목 세로 범위(층고 비율): 난간 0.275~0.45, 방범창 0.24~0.78, 화분대 0.22~0.34, 베란다 0~1
const yr = it => (it.t ? (it.s[2] < 0 ? [0, 1] : [0.22, 0.34]) : (it.s[2] < 0 ? [0.24, 0.78] : [0.275, 0.45])).map(v => it.y + v * it.s[1]);
const total = [0, 0, 0, 0], stats = {};
let bad = 0, offWall = 0, low = 0, barsLow = 0, barsHigh = 0, poke = 0, acOv = 0, signOv = 0, ms = 0;
for (const c of built) {
  const coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const blds = c.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => coll.quads(b));
  const ctx = { coll: c.coll, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), rd: sp.run(sp.roadIndex(c.roadSegs, 9, undefined, 0.3)), H: () => 0, ter: () => true, shop: c.shop ? makeGeo(c.shop) : null };
  const t0 = performance.now();
  const out = vw.placeVillaWindows(ctx);
  ms += performance.now() - t0;
  assert.deepEqual(vw.placeVillaWindows(ctx), out, 'deterministic');
  const villas = c.coll.filter(b => sp.isBldg(b) && b.k === 2);
  const units = wu.placeUnits(ctx).filter(u => !u.s), signs = ctx.shop ? ps.placeSigns(ctx) : [];
  const n = [0, 0, 0, 0];
  for (const it of out) {
    n[it.t * 2 + (it.s[2] < 0 ? 1 : 0)]++;
    if (![it.x, it.y, it.z, it.yaw, ...it.s].every(Number.isFinite)) bad++;
    if (!villas.some(b => { const P = b.pts, m = P.length >> 1; for (let i = 0; i < m; i++) { const j = (i + 1) % m; if (sp.segD(it.x, it.z, P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1]) < 0.05) return true; } return false; })) offWall++;
    const f = Math.round(it.y / it.s[1]), bars = !it.t && it.s[2] < 0;
    if (f < (it.t && it.s[2] < 0 ? 1 : 2)) low++;
    if (bars) f < 3 ? barsLow++ : barsHigh++;
    const nx = Math.sin(it.yaw), nz = Math.cos(it.yaw), [a, b] = yr(it);
    for (const u of units) { const ex = u.x - it.x, ez = u.z - it.z; if (Math.abs(ex * nx + ez * nz) < 0.3 && Math.abs(ex * nz - ez * nx) < it.s[0] / 2 + 0.4 && u.y + 0.65 > a && u.y + 0.05 < b) { if (it.t && it.s[2] < 0) poke += Math.abs(ex * nz - ez * nx) > it.s[0] / 2 - 0.4 && Math.abs(ex * nz - ez * nx) < it.s[0] / 2 + 0.4; else acOv++; } }
    for (const g of signs) { const ex = g.x - it.x, ez = g.z - it.z; if (Math.abs(ex * nx + ez * nz) < 1.5 && Math.abs(ex * nz - ez * nx) < it.s[0] / 2 + (Math.abs(Math.cos(g.yaw - it.yaw)) < 0.3 ? 0.5 : Math.max(g.s[0] * 0.3, 1)) && /* seen edge on, a sign round the corner is thin */ g.y + g.s[1] > a && g.y < b) signOv++; }
  }
  n.forEach((v, i) => { total[i] += v; });
  stats[`c_${c.tx}_${c.tz}`] = n.join('/');
}
assert.equal(bad, 0, 'finite');
assert.ok(total.every(v => v > 0), `every window type placed: ${total.join('/')}`);
assert.equal(offWall, 0, 'items on a villa wall');
assert.equal(low, 0, 'verandas from the second floor, the rest from the third (bars further down belong to wall-units.js)');
assert.ok(barsLow > barsHigh, `bars belong to the lower floors: ${barsLow}/${barsHigh}`);
assert.equal(poke, 0, 'an AC unit is wholly inside a veranda or beside it');
assert.equal(acOv, 0, 'no overlap with wall AC units');
assert.equal(signOv, 0, 'no overlap with window signs and awnings');

const G = vw.buildVillaWindowGeometries();
const tris = G.map(g => (g.index ? g.index.count : g.attributes.position.count) / 3);
// 메시마다 앞 부품 + 벽 뒤로 접은 부품: 작은 것 둘(500씩), 작은 것 + 보통 것
assert.ok(tris.every(t => t > 0 && t <= 1000), `triangles ${tris.join('/')}`);
const lv = [2, 0].map(l => vw.buildVillaWindowGeometries(l).map(g => { g.computeBoundingBox(); return [g.index.count / 3, g.boundingBox]; }));
G.forEach((g, i) => {
  g.computeBoundingBox(); assert.ok(lv[0][i][0] > tris[i] && lv[0][i][0] <= 2000 && lv[1][i][0] < tris[i] && lv[1][i][0] <= 300, `versions ${lv[0][i][0]}/${tris[i]}/${lv[1][i][0]}`);
  for (const [, b] of [lv[0][i], lv[1][i]]) assert.ok(b.min.distanceTo(g.boundingBox.min) < .05 && b.max.distanceTo(g.boundingBox.max) < .05, 'three versions share one outline');
});
G.forEach(g => g.dispose());

// 런타임 층
const c0 = built[0], cx = c0.tx * 500, cz = c0.tz * 500, coll = new ChunkCollider();
coll.setChunk(`${c0.tx},${c0.tz}`, c0.coll);
const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < cx + 500 && x + r > cx && z - r < cz + 500 && z + r > cz) yield* c0.roadSegs; } };
const p = { x: cx + 250, y: 0, z: cz + 250 };
const scene = new THREE.Scene(), layer = vw.createVillaWindows({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0 });
for (let f = 0; f < 3000 && !layer.items.length; f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
assert.equal(scene.children.length, 2, 'two InstancedMeshes');
const counts = layer.meshes.map(m => m.count);
assert.ok(layer.items.length > 0 && counts[0] + counts[1] === layer.items.length, 'every item drawn once');
for (const m of layer.meshes) if (m.count) {
  for (const a of [m.instanceMatrix, m.instanceColor]) if (a)
    assert.deepEqual(a.updateRanges, m.count < a.count ? [{ start: 0, count: m.count * a.itemSize }] : [], m.name);
}
layer.dispose();
assert.equal(scene.children.length, 0, 'dispose');

// 번들 밖 층 URL 적재(ext): document.baseURI = public/
const ctx2d = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}, set: (t, k, v) => (t[k] = v, true) });
globalThis.document = { baseURI: pathToFileURL('public/').href, createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx2d }) }; // 캔버스 최소 모의(apt-numbers 아틀라스)
const { createAllStreetProps } = await import('../src/street-props-bundle.js');
const s2 = new THREE.Scene(), game = {};
const layers = createAllStreetProps({ scene: s2, streamer, coll, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: { lat: 0, lon: 0, kx: 111320, kz: 110950 }, zones: [], playgrounds: {} } }, game);
assert.equal(layers.length, 8, 'same 8 layers');
for (let f = 0; f < 3000 && !(game.wallUnits.life.items.length && game.rooftopProps.life.items.length); f++) { for (const l of layers) l.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
const ext = { villaWindows: game.wallUnits.life.items.length, roofLife: game.rooftopProps.life.items.length };
assert.ok(ext.villaWindows > 0 && ext.roofLife > 0, `out-of-bundle layers load by URL and place items ${JSON.stringify(ext)}`);
assert.ok(!game.wallUnits.life.busy && !game.rooftopProps.life.busy, 'loaded layers settle (busy false)');
for (const l of layers) l.dispose();
assert.equal(s2.children.length, 0, 'dispose removes out-of-bundle meshes too');
delete globalThis.document;
console.log(`[PASS] villa-windows ${JSON.stringify(stats)} total rail/bars/rack/balcony ${total.join('/')} place ${ms.toFixed(0)}ms | tris ${tris.join('/')} | runtime c_2_-6 r150 ${counts.join('/')} | ext ${JSON.stringify(ext)}`);
