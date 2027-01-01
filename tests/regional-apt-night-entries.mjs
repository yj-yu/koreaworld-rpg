// 지방 아파트 단지 어귀 등 검사(public/props/apt-night.js), gpu-a shots-1213-f 3: 김해 시험 단지(35.2385, 128.8686)에서 입구 등을 못 찾음 = 단지 18곳 중 문주(경비실 있는 단지)는 4곳뿐
//  1. 김해 3 × 3: 단지마다 문주 등이나 어귀 등 기둥 하나(문주 없는 단지의 90 % 이상, 전체 단지 90 % 이상), 시험 자리 120 m 안에 어귀 등
//  2. 어귀마다 벽돌 기둥 둘 + 등 둘(lh, 지반 + 2.7 m) + 빛 웅덩이 하나, 기둥 다섯 점이 건물,길(0.3 m),apt-grounds 상자 밖, 다른 등(주차 가로등, 어귀)과 8 m 이상
//  3. 런타임 밤: 어귀 등이 불빛 메시에 들어감(불빛 수 = lh 항목 수)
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
const RP = await import('../src/rooftop-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, rnd: RP.rnd, lin: RP.lin };
const AN = (await import('../public/props/apt-night.js')).make(L), AB = (await import('../public/props/apt-blocks.js')).make(L), AGm = (await import('../public/props/apt-grounds.js')).make(L);
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
const get = (tx, tz) => built.find(c => c.tx === tx && c.tz === tz);
const H = (x, z) => 0.003 * (x - wx) - 0.002 * (z - wz);
const [SX, SZ] = toXZ(35.2385, 128.8686);
let nCx = 0, nGate = 0, nEnt = 0, nearSpot = Infinity;
for (const c of built.filter(c => Math.abs(c.tx - TX) <= 1 && Math.abs(c.tz - TZ) <= 1)) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(get(c.tx + dx, c.tz + dz));
  const blds = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ctx = { coll: c.coll, H, roads, rd, bAt };
  const ag = AGm.place(ctx), agL = AGm.placeSteps.last;
  const items = AN.place(ctx), st = AN.placeSteps.last;
  assert.deepEqual(AN.place(ctx), items, 'deterministic');
  nCx += agL.complexes.length; nGate += agL.gates.length; nEnt += st.entries;
  assert.ok(st.entries <= agL.complexes.length - agL.gates.length, 'at most one entrance per gate-less complex');
  const agB = ag.map(it => ({ x: it.x, z: it.z, c: Math.cos(it.yaw), s: Math.sin(it.yaw), hx: it.s[0] / 2 + 0.3, hz: it.s[2] / 2 + 0.3 }));
  const inAG = (x, z) => agB.some(b => { const dx = x - b.x, dz = z - b.z; return Math.abs(dx * b.c - dz * b.s) <= b.hx && Math.abs(dx * b.s + dz * b.c) <= b.hz; });
  for (const [ex, ez] of st.entryAt) {
    nearSpot = Math.min(nearSpot, Math.hypot(ex - SX, ez - SZ));
    const pil = items.filter(it => it.s[0] === 0.6 && it.s[2] === 0.6 && Math.hypot(it.x - ex, it.z - ez) < 8);
    assert.equal(pil.length, 2, 'two pillars');
    for (const p of pil) {
      for (const [a, b] of [[0, 0], [0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) assert.ok(!inB(p.x + a, p.z + b) && !rd(p.x + a, p.z + b, 0.3, 6) && !inAG(p.x + a, p.z + b), 'pillar clear');
      const lamp = items.find(it => it.lh && it.x === p.x && it.z === p.z);
      assert.ok(lamp && Math.abs(lamp.y - (H(p.x, p.z) + 2.7)) < 1e-9, 'lantern on the pillar');
    }
    assert.equal(items.filter(it => it.pool && Math.hypot(it.pool[0] - ex, it.pool[1] - ez) < 1e-6).length, 1, 'entrance pool');
    for (const [lx, lz] of [...st.lampAt, ...st.entryAt]) if (lx !== ex || lz !== ez) assert.ok(Math.hypot(lx - ex, lz - ez) >= 8, 'entrance 8 m from other lamps');
  }
}
assert.ok(nEnt >= 0.9 * (nCx - nGate) && nGate + nEnt >= 0.9 * nCx, `complexes ${nCx}, gates ${nGate}, entrances ${nEnt}`);
assert.ok(nearSpot <= 120, `entrance near the shot spot ${nearSpot.toFixed(0)} m`);
// 3
function* ways(x, z) { const c = get(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
const scene = new THREE.Scene(), uGlow = { value: 0 }, src = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { uGlow } }));
src.name = 'streetlight-pools'; scene.add(src);
const layer = AN.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { chunks: {} } });
const pp = { x: SX, y: 0, z: SZ };
for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
uGlow.value = 1; layer.update(1 / 60, pp);
const lanterns = layer.items.filter(it => it.lh && !it.n && it.s[0] === 0.32).length;
assert.ok(lanterns >= 2 && layer.glow.count === layer.items.filter(it => it.lh).length, `night: ${lanterns} entrance lanterns in ${layer.glow.count} glow boxes`);
layer.dispose(); scene.remove(src);
assert.equal(scene.children.length, 0, 'dispose');
console.log(`[PASS] regional-apt-night-entries Gimhae 3x3: complexes ${nCx}, gate lights ${nGate}, entrance lights ${nEnt}, nearest to the shot spot ${nearSpot.toFixed(0)} m | runtime night: ${lanterns} entrance lanterns glowing`);
