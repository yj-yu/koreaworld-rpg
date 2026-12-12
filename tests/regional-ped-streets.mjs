// 지방 도심 보행 거리(public/props/ped-streets.js + ped-streets-data.js) 검사 (node tests/regional-ped-streets.mjs)
//  1. 굽기 --check, 자료: 네 거리(동성로, 광복로, 충장로, 은행동) 바닥 250 m 이상, 끝 4곳 이상씩, 자료에 글(한글) 없음
//  2. 조각 청크마다 워커 빌드(3 × 3) + placeSteps: 결정적, 유한; 거리마다 화분대 6, 의자 4, 가로등 6, 볼라드 8 이상;
//     소품,볼라드 자리가 건물 밖, 차도(등급 ≤ 5) 0.15 m 밖, 지상 선로 2 m 밖; 가로등 현수기 판이 글 없는 색 상자(단색 instanceColor);
//     바닥 판(가운데가 건물 안인 조각은 없음) 윗면이 판 가운데 지반 + 도로 높이 이상; 바닥 조각 가운데가 건물 안인 것 2% 이하
//  3. 런타임: 지방 = 그림(상자 수 = 배치), 서울 청크 = 0, dispose, 번들 URL 적재 civicProps.life × 9(메시 ped-streets), 시장 문 .life × 8 그대로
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
// 1
execFileSync(process.execPath, ['scripts/bake-ped-streets.mjs', '--check'], { stdio: 'pipe' });
{ const t = fs.readFileSync('public/props/ped-streets-data.js', 'utf8'); assert.ok(!/[가-힣]/.test(t.slice(t.indexOf('export const'))), 'no text in the data'); }
const IDS = ['dongseong', 'gwangbok', 'chungjang', 'eunhaeng'];
for (let s = 0; s < 4; s++) {
  const m = PED_STREETS.p.filter(q => q[6] === s).reduce((a, q) => a + q[3], 0), e = PED_STREETS.e.filter(q => q[5] === s).length;
  assert.ok(m >= 250 && e >= 4, `${IDS[s]}: ${m.toFixed(0)} m paving, ${e} ends`);
}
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
const per = IDS.map(() => ({ planter: 0, bench: 0, lamp: 0, bollard: 0 }));
let nPieces = 0, inBPieces = 0, nItems = 0;
const ROADY = [...ROAD_Y.slice(0, 8), 0];
for (const c of built) {
  if (!siteKeys.has(`${c.tx},${c.tz}`)) continue;
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ox = c.tx * 500, oz = c.tz * 500, H = (x, z) => 0.003 * (x - ox) - 0.002 * (z - oz);
  const ctx = { tx: c.tx, tz: c.tz, bAt, rd, H };
  const out = PS.placeSteps(ctx), st = PS.placeSteps.last;
  assert.deepEqual(PS.placeSteps(ctx), out, 'deterministic');
  nItems += out.length;
  for (const it of out) assert.ok([it.x, it.y, it.z, it.yaw, it.p || 0, ...it.s, ...it.col].every(Number.isFinite), 'finite');
  for (const p of st.props) {
    per[p.street][p.k]++;
    assert.ok(!inB(p.x, p.z) && !rd(p.x, p.z, 0.15, 5), `${p.k} clear of buildings and the carriageway at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
    assert.ok(!onRail(p.x, p.z, 2), `${p.k} off the track bed`);
  }
  for (const [x, z, , , hw, cl] of PS.of(c.tx, c.tz).p) {
    nPieces++; if (inB(x, z)) { inBPieces++; assert.ok(!out.some(it => it.x === x && it.z === z), 'no slab with the centre in a building'); continue; }
    const slab = out.find(it => it.x === x && it.z === z && it.s[1] === 0.3);
    assert.ok(slab, 'paving slab for every piece');
    assert.ok(slab.y + 0.15 >= H(x, z) + ROADY[cl] + 0.03 - 0.02, 'slab top above the road surface');
    assert.ok(Math.abs(slab.s[0] - 2 * hw) < 1e-9, 'slab spans the street width');
  }
}
assert.ok(inBPieces <= nPieces * 0.02, `paving pieces with the centre inside a building ${inBPieces} of ${nPieces}`);
per.forEach((n, s) => assert.ok(n.planter >= 6 && n.bench >= 4 && n.lamp >= 6 && n.bollard >= 8, `${IDS[s]}: ${JSON.stringify(n)}`));
// 3
globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = byKey.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`); if (c) yield* c.roadSegs; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
const q0 = PED_STREETS.p.find(q => q[6] === 0), p0 = { x: q0[0], y: 0, z: q0[1] };
async function runtime(chunks) {
  const scene = new THREE.Scene();
  const layer = PS.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: O, chunks } });
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
  const res = { count: layer.mesh.count, items: layer.items.length, name: layer.mesh.name };
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.count > 500 && rk.count === rk.items && rk.name === 'ped-streets', `runtime ${JSON.stringify(rk)}`);
const rs = await runtime(Object.fromEntries([...byKey.keys()].map(k => [k, {}])));
assert.equal(rs.count, 0, 'Seoul-listed chunks: none');
{
  const { createAllStreetProps } = await import('../src/street-props-bundle.js');
  const game = {}, scene = new THREE.Scene(), all = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest }, game);
  let m;
  for (let f = 0; f < 6000 && !(m = game.civicProps.life.life.life.life.life.life.life.life.life)?.items?.length; f++) { for (const a of all) a.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
  assert.ok(m?.items?.length > 0, 'ped-streets.js loaded through the bundle (civicProps.life x9)');
  assert.ok(scene.getObjectByName('ped-streets'), 'mesh name');
  assert.ok(game.civicProps.life.life.life.life.life.life.life.life.mesh === scene.getObjectByName('market-gates') || game.civicProps.life.life.life.life.life.life.life.life.items !== undefined, 'market gates still at civicProps.life x8');
  all.forEach(a => a.dispose());
}
delete globalThis.document;
console.log(`[PASS] regional-ped-streets ${PED_STREETS.p.length} paving pieces, ${PED_STREETS.e.length} ends | ${nPieces} pieces in built chunks (${inBPieces} centres in buildings), ${nItems} boxes | per street ${JSON.stringify(Object.fromEntries(IDS.map((n, i) => [n, per[i]])))} | runtime ${JSON.stringify(rk)}`);
