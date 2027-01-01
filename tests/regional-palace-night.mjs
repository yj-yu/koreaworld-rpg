// [BLDG-D] gpu-a shots-1214-r 수원: 행궁 건물이 20시에도 어두움(처마 등,창 불빛 없음) 검사 (node tests/regional-palace-night.mjs)
//   scripts/bake-palace-lanterns.mjs PALACE_WALLS(전각 벽 + GLB로 잰 기단,처마 높이) → public/props/palace-night.js 창호 판,처마 등(heritage-sites.js create가 행궁 둘레에서 만듦)
//  1. 굽기 --check 통과(등 자료 그대로), 벽 60+, 벽마다 landmarks-meta 다각형 변 위, 바깥 법선(가운데 + 0.5 n이 그 다각형 밖), 기단 0.3 ~ 2.2, 처마 = 기단 + 2.6 ~ 6.5
//  2. 3×3 청크: 결정적, 창호 칸 100+, 처마 등 100+, 발광 항목(창호지,등)과 상자 항목이 모두 전각 다각형 밖(가장 가까운 변에서 0.02 ~ 1.0 m),
//     벽마다 그 벽 바깥 0.1 m 창호지 판 밑 = 지반 + 기단 + 0.3, 바깥 0.9 m 등 = 처마 − 0.7
//  3. 런타임: 행궁에서 heritage-sites create가 palace-night 층을 만들고, 낮엔 발광 0(창호지는 크림색으로 보임), 밤(uGlow 1)엔 발광 > 1, 3 km 밖이면 해제, dispose 뒤 장면 = 웅덩이 원본만
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { ChunkCollider } from '../src/streamer.js';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const { FOOD_DATA } = await import('../public/journey/food-data.js');
const KR = 'public/korea', stops = [];
for (const f of fs.readdirSync(KR).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) for (const s of JSON.parse(fs.readFileSync(path.join(KR, f), 'utf8'))) stops.push([s[0] / 10, s[1] / 10, String(s[4] || '').replace(/\s+/g, '')]);
const foodM = [];
JSON.stringify(FOOD_DATA).replace(/\["([^"]*시장)","m",(3\d\.\d+),(12\d\.\d+)/g, (_, n, la, lo) => { foodM.push([n.replace(/\s+/g, ''), +la, +lo]); return ''; });
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const SITES = [['haenggung', 37.28185, 127.01415]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return { id, x, z, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), raws: [] }; });

const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const st = SITES[0];
for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const ch = await kr.buildChunk(st.TX + dx, st.TZ + dz); st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: ch.raw }); }
globalThis.fetch = origFetch;
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const st of SITES) st.built = st.raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, hash: sp.hash };
const HS = (await import('../public/props/heritage-sites.js')).make(L), { PALACE_LANTERNS } = await import('../public/props/palace-lanterns-data.js');

const H = (x, z) => 0.002 * (x - st.x) + 0.001 * (z - st.z);
const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0, b.z0, b.x1, b.z1]);
const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
const { PALACE_WALLS } = await import('../public/props/palace-lanterns-data.js'), PNM = await import('../public/props/palace-night.js'), PN = PNM.make(L);
// 1
execFileSync(process.execPath, ['scripts/bake-palace-lanterns.mjs', '--check'], { stdio: 'pipe' });
const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')), LM = JSON.parse(fs.readFileSync('public/data/landmarks-meta.json', 'utf8'));
const l = ws.heroLandmarks.find(q => q.id === 'palace-kr-hwaseong-haenggung'), m = LM.meta.find(q => q.id === l.id), [ex, ez] = toXZ(l.lat, l.lon);
const inP = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const polys = m.coll.map(q => q.pts.map(([x, z]) => [ex + x, ez + z]));
const W = PALACE_WALLS.find(([id]) => id === l.id)?.[1] || [];
assert.ok(W.length >= 60, `walls ${W.length}`);
for (const [ax, az, bx, bz, nx, nz, base, eave] of W) {
  const mx = (ax + bx) / 2, mz = (az + bz) / 2;
  const own = polys.find(P => P.some((p, k) => segD(mx, mz, ...p, ...P[(k + 1) % P.length]) < 0.15));
  assert.ok(own, 'wall on a hall outline');
  assert.ok(Math.abs(Math.hypot(nx, nz) - 1) < 0.01 && !inP(mx + nx * 0.5, mz + nz * 0.5, own) && inP(mx - nx * 0.5, mz - nz * 0.5, own), 'outward normal');
  assert.ok(base >= 0.3 && base <= 2.2 && eave >= base + 2.6 - 1e-9 && eave <= base + 6.5 + 1e-9, `base ${base} eave ${eave}`);
}
// 2
const tot = { bays: 0, lamps: 0, walls: 0 };
const items = [];
for (const c of st.built) {
  const ctx = { tx: c.tx, tz: c.tz, H }, out = PN.place(ctx), rec = PN.placeSteps.last;
  assert.deepEqual(PN.place(ctx), out, 'deterministic');
  for (const k of Object.keys(tot)) tot[k] += rec[k];
  items.push(...out);
}
assert.ok(tot.bays >= 100 && tot.lamps >= 100 && tot.walls === W.length, `palace night ${JSON.stringify(tot)}`);
for (const it of items) {
  assert.ok(polys.every(P => !inP(it.x, it.z, P)), 'outside every hall');
  const d = Math.min(...polys.flatMap(P => P.map((p, k) => segD(it.x, it.z, ...p, ...P[(k + 1) % P.length]))));
  assert.ok(d >= 0.02 && d <= 1.0, `in front of its wall ${d.toFixed(3)}`);
}
// 창호지 판 밑 = 지반 + 기단 + 0.3, 등 = 처마 − 0.7(변마다)
for (const [ax, az, bx, bz, nx, nz, base, eave] of W) {
  const mx = (ax + bx) / 2, mz = (az + bz) / 2, g = H(mx + nx * 0.3, mz + nz * 0.3), ux = (bx - ax), uz = (bz - az), L2 = Math.hypot(ux, uz);
  const at = (it, d) => Math.abs((it.x - mx) * nx + (it.z - mz) * nz - d) < 0.005 && Math.abs((it.x - mx) * ux / L2 + (it.z - mz) * uz / L2) <= L2 / 2 && Math.abs(Math.atan2(nx, nz) - it.yaw) < 1e-6;
  for (const it of items.filter(i => i.t === 1 && i.s[2] === 0.02 && at(i, 0.1))) assert.ok(Math.abs(it.y - it.s[1] / 2 - (g + base + 0.3)) < 1e-6, 'paper panel sits on the platform');
  for (const it of items.filter(i => i.t === 1 && i.s[1] === 0.42 && at(i, 0.9))) assert.ok(Math.abs(it.y - (g + eave - 0.7)) < 1e-6, 'lamp under the eave');
}
// 3
const cc = new ChunkCollider();
for (const c of st.built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = st.built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
const scene = new THREE.Scene(), pm = new THREE.ShaderMaterial({ uniforms: { uGlow: { value: 0 } } }), src = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pm);
src.name = 'streetlight-pools'; scene.add(src);
const layer = HS.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks: {} } });
const pp = { x: st.x, y: 0, z: st.z };
for (let f = 0; f < 4000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
const pn = layer.palaceNight, gl = scene.getObjectByName('palace-night-glow'), bx = scene.getObjectByName('palace-night');
assert.ok(pn && gl && bx && gl.count >= 200 && bx.count >= 500 && gl.material.emissiveIntensity === 0, `runtime palace night glow ${gl?.count} boxes ${bx?.count}`);
pm.uniforms.uGlow.value = 1; layer.update(1 / 60, pp);
assert.ok(gl.visible && gl.material.emissiveIntensity > 1, 'glows at night');
layer.update(1 / 60, { x: st.x + 3500, y: 0, z: st.z });
assert.ok(!layer.palaceNight && !scene.getObjectByName('palace-night-glow'), 'released 3 km away');
layer.update(1 / 60, pp);
assert.ok(layer.palaceNight, 'made again near the palace');
layer.dispose();
assert.deepEqual(scene.children, [src], 'dispose');
console.log('[PASS] regional-palace-night', JSON.stringify({ walls: W.length, ...tot, glow: gl.count, boxes: bx.count }));
