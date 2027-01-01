// 지방 큰 전통시장 입구 간판 문(public/props/market-gates.js + market-gates-data.js) 검사 (node tests/regional-market-gates.mjs)
//  1. 굽기 --check, 자료: 네 시장(서문, 국제, 양동, 중앙) 3곳 이상씩, 자료에 글(한글) 없음, 이름은 시장 이름 일곱(공공 장소 이름)
//  2. 문 자리 청크마다 워커 빌드(길 3 × 3) + placeGates: 기존 시장마다 3곳 이상, 추가 시장마다 1곳, 결정적, 유한, 기둥이 건물 밖,차도(등급 ≤ 5) 0.2 m 밖, 보 밑 지반 + 4.5 m 이상,
//     같은 청크 아케이드(public/props/market-arcades.js) 지붕이 문 앞뒤 2 m 안이면 그 꼭대기가 보 밑보다 낮음, 선로(고가 아님) 2 m 안 상자 없음,
//     이름 판 앞뒤 둘(그 시장 이름, 앞판은 바깥(−u)을 봄, 보 앞뒤 면 바로 앞)
//  3. 런타임: 지방 = 그림(상자,이름 판 수 = 배치), 서울 청크 = 0, 밤 uGlow 따라 이름 판 발광, dispose, 번들 URL 적재 civicProps.life × 8(메시 market-gates), 캠퍼스 .life × 7 그대로
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { railOf, segD } from '../scripts/lib/korea-cells.mjs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { GATES as MARKET_GATES, make, NAMES } from '../public/props/market-gates.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
// 2. 워커 빌드
// 자리 청크 + 이웃 1칸(런타임 길 색인은 3 × 3 청크 길)
const siteKeys = new Set(MARKET_GATES.map(([x, z]) => `${Math.floor(x / 500)},${Math.floor(z / 500)}`));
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
const AR = (await import('../public/props/market-arcades.js')).make;
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const CS = make(L);
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const roads3 = c => { const o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(...(byKey.get(`${c.tx + a},${c.tz + b}`)?.roadSegs || [])); return o; };
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
// 1
execFileSync(process.execPath, ['scripts/bake-market-gates.mjs', '--check'], { stdio: 'pipe' });
{ const t = fs.readFileSync('public/props/market-gates-data.js', 'utf8'); assert.ok(!/[가-힣]/.test(t.slice(t.indexOf('export const'))), 'no text in the data'); }
assert.deepEqual(NAMES, ['서문시장', '국제시장', '양동시장', '중앙시장', '수영팔도시장', '용호골목시장', '충무동해안시장']);
for (let m = 0; m < 4; m++) assert.ok(MARKET_GATES.filter(g => g[4] === m).length >= 3, `market ${NAMES[m]} gates`);
// 2
const mk = AR(L).circlesOf({ manifest: { origin: O } });
const rail = new Map();
const onRail = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const tx = Math.floor(x / 500) + a, tz = Math.floor(z / 500) + b, k = `${tx},${tz}`; if (!rail.has(k)) rail.set(k, railOf(tx, tz)); for (const [ax, az, bx, bz, s] of rail.get(k)) if (s !== 1 && segD(x, z, ax, az, bx, bz) < r) return true; } return false; };
const per = NAMES.map(() => 0);
assert.equal(CS.buildTextGeometry().morphAttributes.position.length, NAMES.length);
let nArcChecked = 0, nArc = 0;
for (const c of built) {
  if (!siteKeys.has(`${c.tx},${c.tz}`)) continue;
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = roads3(c);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ox = c.tx * 500, oz = c.tz * 500, H = (x, z) => 0.003 * (x - ox) - 0.002 * (z - oz);
  const ctx = { tx: c.tx, tz: c.tz, bAt, rd, H };
  const out = CS.placeGates(ctx), rec = CS.placeGates.last;
  assert.deepEqual(CS.placeGates(ctx), out, 'deterministic');
  for (const it of out) { assert.ok([it.x, it.y, it.z, it.yaw, it.rl || 0, ...it.s, ...it.col].every(Number.isFinite), 'finite'); assert.ok(!onRail(it.x, it.z, 2), 'off the track bed'); }
  const arc = AR(L).place({ tx: c.tx, tz: c.tz, roads, bAt, H, mk }).filter(it => it.t === 0);
  nArc += arc.length;
  for (const g of rec) {
    per[g.m]++;
    const src = MARKET_GATES.find(q => near(q[0], g.x) && near(q[1], g.z)), yaw = src[2], ux = Math.sin(yaw), uz = Math.cos(yaw), nx = uz, nz = -ux;
    for (const sd of [1, -1]) { const x = g.x + nx * g.e * sd, z = g.z + nz * g.e * sd; assert.ok(!inB(x, z) && !rd(x, z, 0.2, 5), 'post clear of buildings and the carriageway'); }
    assert.ok(g.b >= g.g0 + 4.5 - 1e-9 && g.b <= g.g0 + 9.5 + 1e-9, `beam clearance ${(g.b - g.g0).toFixed(2)}`);
    for (const a of arc) {
      const dx = a.x - g.x, dz = a.z - g.z, along = dx * ux + dz * uz, across = dx * nx + dz * nz;
      if (Math.abs(along) > 2 || Math.abs(across) > g.W / 2 + 1) continue;
      nArcChecked++;
      assert.ok(a.y + a.s[1] < g.b, `arcade roof below the gate beam (${(a.y + a.s[1]).toFixed(2)} < ${g.b.toFixed(2)})`);
    }
    const plates = out.filter(it => it.t === 1 && Math.hypot(it.x - g.x, it.z - g.z) < 0.5);
    assert.equal(plates.length, 2, 'name plate on both faces');
    for (const p of plates) {
      assert.equal(p.g, g.m, 'that market name');
      const along = (p.x - g.x) * ux + (p.z - g.z) * uz;
      assert.ok(Math.abs(Math.abs(along) - 0.237) < 1e-6, 'plate just in front of the board face');
      // 판은 로컬 +z를 봄: 앞판(바깥, along < 0)은 −u를 봄
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      assert.ok((fx * ux + fz * uz) * Math.sign(along) > 0.999, 'plate faces away from the board');
      assert.ok(p.s[0] >= 3 && near(p.s[1], p.s[0] / 4.2), 'plate size');
    }
  }
}
assert.deepEqual(per.slice(4), [1, 1, 1]);
per.slice(0, 4).forEach((n, m) => assert.ok(n >= 3, `${NAMES[m]}: ${n} gates placed`));
// 3
globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = byKey.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`); if (c) yield* c.roadSegs; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
const g0 = MARKET_GATES[0], p0 = { x: g0[0], y: 0, z: g0[1] };
async function runtime(chunks, position = p0) {
  const scene = new THREE.Scene(), uGlow = { value: 0 }, pools = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { uGlow } }));
  pools.name = 'streetlight-pools'; scene.add(pools);
  const layer = CS.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: O, chunks } });
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, position); await new Promise(r => setImmediate(r)); }
  const [box, txt] = layer.meshes, items = layer.items;
  const res = { box: box.count, txt: txt.count, items: items.length, b0: items.filter(i => i.t === 0).length, t1: items.filter(i => i.t === 1).length, name: box.name };
  res.day = txt.material.emissiveIntensity; uGlow.value = 1; layer.update(1 / 60, position); res.night = txt.material.emissiveIntensity;
  layer.dispose(); scene.remove(pools);
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.box > 0 && rk.box === rk.b0 && rk.txt === rk.t1 && rk.txt >= 2 && rk.name === 'market-gates', `runtime ${JSON.stringify(rk)}`);
assert.ok(rk.day === 0 && rk.night >= 0.5, `night glow ${rk.day} -> ${rk.night}`);
for (const [x, z, , , m] of MARKET_GATES.filter(g => g[4] >= 4)) {
  const result = await runtime({}, { x, y: 0, z });
  assert.equal(result.txt, 2, NAMES[m]);
  assert.ok(result.box > 0 && result.box === result.b0 && result.box <= 100, NAMES[m]);
  assert.ok(result.day === 0 && result.night >= 0.5, NAMES[m]);
}
const rs = await runtime(Object.fromEntries([...byKey.keys()].map(k => [k, {}])));
assert.equal(rs.box + rs.txt, 0, 'Seoul-listed chunks: none');
{
  const { createAllStreetProps } = await import('../src/street-props-bundle.js');
  const game = {}, scene = new THREE.Scene(), all = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest }, game);
  let m;
  for (let f = 0; f < 6000 && !(m = game.civicProps.life.life.life.life.life.life.life.life)?.items?.length; f++) { for (const a of all) a.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
  assert.ok(m?.items?.length > 0, 'market-gates.js loaded through the bundle (civicProps.life x8)');
  assert.ok(scene.getObjectByName('market-gates') && scene.getObjectByName('market-gates-text'), 'mesh names');
  assert.ok(game.civicProps.life.life.life.life.life.life.life.items !== undefined, 'campuses still at civicProps.life x7');
  all.forEach(a => a.dispose());
}
delete globalThis.document;
console.log(`[PASS] regional-market-gates ${MARKET_GATES.length} gates in data | placed ${JSON.stringify(Object.fromEntries(NAMES.map((n, i) => [n, per[i]])))}, arcade roof pieces checked against beams ${nArcChecked} (of ${nArc} near gates' chunks) | runtime ${JSON.stringify(rk)}`);
