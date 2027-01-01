// 지방 도심 보행 거리 밤(public/props/ped-streets.js) 검사 (node tests/regional-ped-streets-night.mjs), gpu-a shots-1213-d 1: 밤에 가로등 빛 웅덩이 없고 볼라드가 잘 안 보임
//  1. 가로등마다 빛 웅덩이 하나: 등 머리 밑(기둥에서 가운데 쪽 0.95m), 바닥 윗면 + 0.05, 거리 방향, 낮 메시엔 크기 0
//  2. 볼라드마다 흰색(1.0) 반사 띠 둘(0.62, 0.8m), 몸통(0.18)보다 굵게(0.2)
//  3. 런타임: 낮(uGlow 0) 웅덩이 안 보임, 밤(uGlow 1) 보임, 수 = 가로등 수(400 이하), 재질 = 길 가로등 웅덩이(streetlight-pools) 재질, dispose
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES, ROAD_Y } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { railOf, segD } from '../scripts/lib/korea-cells.mjs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { PED_STREETS } from '../public/props/ped-streets-data.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const IDS = ['dongseong', 'gwangbok', 'chungjang', 'eunhaeng'];
assert.deepEqual(ROAD_Y.slice(0, 8), [0.115, 0.110, 0.105, 0.100, 0.095, 0.090, 0.075, 0.065], 'ROAD_Y copy in ped-streets.js');
// 2. 워커 빌드
const siteKeys = new Set([...PED_STREETS.p, ...PED_STREETS.e].map(([x, z]) => `${Math.floor(x / 500)},${Math.floor(z / 500)}`));
const keys = [...new Set([...siteKeys].flatMap(k => { const [tx, tz] = k.split(',').map(Number), o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(`${tx + a},${tz + b}`); return o; }))].sort();
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const raws = [];
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const k of keys) { const [tx, tz] = k.split(',').map(Number); raws.push({ tx, tz, buf: (await kr.buildChunk(tx, tz)).raw }); }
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
  for (const r of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const { make } = await import('../public/props/ped-streets.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const PS = make(L);
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const rail = new Map();
const onRail = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const tx = Math.floor(x / 500) + a, tz = Math.floor(z / 500) + b, k = `${tx},${tz}`; if (!rail.has(k)) rail.set(k, railOf(tx, tz)); for (const [ax, az, bx, bz, s] of rail.get(k)) if (s !== 1 && segD(x, z, ax, az, bx, bz) < r) return true; } return false; };
let nL = 0, nP = 0, nB = 0;
for (const c of built) {
  if (!siteKeys.has(`${c.tx},${c.tz}`)) continue;
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const ox = c.tx * 500, oz = c.tz * 500, H = (x, z) => 0.003 * (x - ox) - 0.002 * (z - oz);
  const out = PS.placeSteps({ tx: c.tx, tz: c.tz, bAt, rd, H }), st = PS.placeSteps.last;
  const pools = out.filter(it => it.pool);
  // 1
  const lamps = st.props.filter(p => p.k === 'lamp');
  assert.equal(pools.length, lamps.length, 'one pool per lamp');
  for (const l of lamps) {
    const pl = pools.filter(q => Math.abs(Math.hypot(q.x - l.x, q.z - l.z) - 0.95) < 1e-6);
    assert.equal(pl.length, 1, 'pool under the lamp head');
    const q = pl[0];
    assert.ok(q.n && q.s.every(v => v === 0), 'pool item not drawn by day');
    assert.ok(Math.abs(q.pool[1] - (q.y + 0.05)) < 1e-9 && q.y >= H(q.x, q.z) && q.y <= H(q.x, q.z) + 0.6, 'pool on the floor');
  }
  nL += lamps.length; nP += pools.length;
  // 2
  for (const b of st.props.filter(p => p.k === 'bollard')) {
    const body = out.find(it => it.x === b.x && it.z === b.z && it.s[0] === 0.18);
    const bands = out.filter(it => it.x === b.x && it.z === b.z && it.s[0] === 0.2 && it.s[1] === 0.07);
    assert.ok(body && bands.length === 2 && bands.every(it => it.col.every(v => v === 1)), 'two white bands');
    const g = body.y - 0.45 + 0.075;
    assert.deepEqual(bands.map(it => +(it.y - g).toFixed(6)).sort(), [0.62, 0.8], 'band heights');
    nB++;
  }
}
assert.ok(nL >= 100 && nB >= 100, `lamps ${nL}, bollards ${nB}`);
// 3
globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = byKey.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`); if (c) yield* c.roadSegs; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
const q0 = PED_STREETS.p.find(q => q[6] === 0), p0 = { x: q0[0], y: 0, z: q0[1] };
const scene = new THREE.Scene(), uGlow = { value: 0 }, src = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { uGlow } }));
src.name = 'streetlight-pools'; scene.add(src);
const layer = PS.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: O, chunks: {} } });
for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
const nLamp = layer.items.filter(it => it.pool).length;
assert.ok(nLamp > 20 && layer.pools && !layer.pools.visible, `day: pools hidden (${nLamp} lamps)`);
uGlow.value = 1; layer.update(1 / 60, p0);
assert.ok(layer.pools.visible && layer.pools.count === Math.min(nLamp, 400) && layer.pools.material === src.material && layer.pools.name === 'ped-street-light-pools', `night pools ${layer.pools.count}/${nLamp}`);
const nNight = layer.pools.count;
layer.dispose(); scene.remove(src);
assert.equal(scene.children.length, 0, 'dispose');
delete globalThis.document;
console.log(`[PASS] regional-ped-streets-night ${nL} lamps -> ${nP} pools, ${nB} bollards with two white bands | runtime Dongseong: ${nNight} pools at night (street-lamp pool material), none by day`);
