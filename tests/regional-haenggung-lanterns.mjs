// [BLDG-D] gpu-a shots-1214-h 수원 2: 화성행궁이 20시에 어두움 검사 (node tests/regional-haenggung-lanterns.mjs)
//   scripts/bake-palace-lanterns.mjs → public/props/palace-lanterns-data.js(전각 변 가운데 바깥 1.8 m 등 자리), public/props/heritage-sites.js lanternSteps가 등 기둥(돌 받침,기둥,등 머리 lh,갓)
//  1. 굽기 --check 통과, 화성행궁 등 30+, 등마다 landmarks-meta 다각형 밖이고 변에서 0.8 m+, 등끼리 4 m+, 행궁 가운데 150 m 안
//  2. 행궁 3×3 워커 청크: 결정적, 놓인 등 ≥ 자료 80 %, 등마다 건물 밖,길(등급 ≤ 6) 0.3 m 밖, 등 머리 = 지반 + 2.22, 받침 바닥 = 지반 − SINK, 항목 4개씩
//     누각 없는 청크에서 pavilionSteps 항목 없음(누각 그대로), lanterns 기록 = 놓인 등
//  3. 런타임(create): 낮엔 sea-pavilion-lamps 숨김, 밤(uGlow 1)엔 보이고 개수 = 놓인 등, 발광 > 1, dispose 뒤 장면 = 웅덩이 원본만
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
// 1
execFileSync(process.execPath, ['scripts/bake-palace-lanterns.mjs', '--check'], { stdio: 'pipe' });
const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')), LM = JSON.parse(fs.readFileSync('public/data/landmarks-meta.json', 'utf8'));
const l = ws.heroLandmarks.find(q => q.id === 'palace-kr-hwaseong-haenggung'), m = LM.meta.find(q => q.id === l.id), [ex, ez] = toXZ(l.lat, l.lon);
const data = PALACE_LANTERNS.find(([id]) => id === l.id)?.[1] || [];
assert.ok(data.length >= 30, `lanterns ${data.length}`);
const inP = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const polys = m.coll.map(q => q.pts.map(([x, z]) => [ex + x, ez + z]));
for (const [x, z] of data) {
  assert.ok(Math.hypot(x - ex, z - ez) < 150, 'near the palace');
  assert.ok(polys.every(P => !inP(x, z, P) && P.every((p, k) => segD(x, z, ...p, ...P[(k + 1) % P.length]) >= 0.75)), 'outside the halls');
  assert.ok(data.every(([x2, z2]) => (x2 === x && z2 === z) || Math.hypot(x2 - x, z2 - z) >= 3.9), 'spaced');
}
// 2
let placed = 0;
const all = [];
for (const c of st.built) {
  const ctx = { tx: c.tx, tz: c.tz, bAt, rd, H }, out = HS.lanterns(ctx), rec = HS.lanternSteps.last;
  assert.deepEqual(HS.lanterns(ctx), out, 'deterministic');
  assert.equal(HS.pavilion(ctx).length, 0, 'no pavilion here');
  assert.equal(out.length, rec.lanterns * 4);
  for (let i = 0; i < out.length; i += 4) {
    const [base, post, head, cap] = out.slice(i, i + 4), g = H(head.x, head.z);
    assert.ok([base, post, cap].every(q => q.x === head.x && q.z === head.z) && head.lh === 1 && !base.lh && !post.lh && !cap.lh, 'one post');
    assert.ok(Math.abs(head.y - (g + 2.22)) < 1e-9 && Math.abs(base.y - base.s[1] / 2 - (g - 0.3)) < 1e-9, 'heights over the ground');
    assert.ok(!inB(head.x, head.z) && !rd(head.x, head.z, 0.3, 6), 'off buildings and roads');
  }
  placed += rec.lanterns; all.push(...out);
}
assert.ok(placed >= 0.8 * data.length, `placed ${placed} of ${data.length}`);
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
const lit = layer.pavilions.items.filter(it => it.lh).length;
assert.ok(lit >= 0.8 * data.length && !layer.heads.visible, `runtime lanterns ${lit}, hidden by day`);
pm.uniforms.uGlow.value = 1; layer.update(1 / 60, pp);
assert.ok(layer.heads.visible && layer.heads.count === lit && layer.heads.material.emissiveIntensity > 1, 'lanterns glow at night');
layer.dispose();
assert.deepEqual(scene.children, [src], 'dispose');
console.log('[PASS] regional-haenggung-lanterns', JSON.stringify({ data: data.length, placed, runtime: lit }));
process.exit(0);
