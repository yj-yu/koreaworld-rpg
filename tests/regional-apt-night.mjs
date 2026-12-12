// 지방 판상 아파트 단지 밤 모습(public/props/apt-night.js) 검사, 김해 도심 지방 청크(워커 빌드, 가운데 3×3을 이웃 길,건물과 함께; regional-apt-grounds.mjs와 같은 자리)
//  1. 계단실: 켜진 창 불빛 = apt-blocks 계단실 창 자리(같은 높이, 0.02m 바깥), 켜짐 비율 75~95 %, 차양 밑 등 계단실마다 하나, 밤에만 항목(낮 메시 크기 0)
//  2. 경비실 유리 불빛이 경비실마다, 문주 기둥 위 등 둘 + 가로보 밑 등 둘, 문주 빛 웅덩이
//  3. 주차 가로등: 6개 이상, 발밑 다섯 점이 건물 밖, 길(등급 ≤ 6) 0.5m 밖, apt-grounds 상자 바닥 밖, 서로 8m+, 줄 끝(마지막 칸에서 2.25m)
//  4. apt-blocks,apt-grounds 배치는 그대로(apt-night가 다시 불러도 단독 배치와 같음), 결정적, 유한
//  5. 런타임: 낮 상자 수 = 배치 수, 낮(uGlow 0) 불빛,웅덩이 안 보임,발광 0, 밤(uGlow 1) 불빛 수 = lh 항목, 발광 1.2, 웅덩이 > 0(길 가로등 웅덩이 재질을 같이 씀),
//     서울 청크 = 0, dispose, 번들 URL 적재 aptNumbers.life.life.life(메시 apt-night), apt-grounds는 .life.life 그대로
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
const N = { cores: 0, wins: 0, lit: 0, booths: 0, gates: 0, lamps: 0, items: 0 };
for (const c of built.filter(c => Math.abs(c.tx - TX) <= 1 && Math.abs(c.tz - TZ) <= 1)) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(get(c.tx + dx, c.tz + dz));
  const blds = nb.flatMap(n => n.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ctx = { coll: c.coll, H, roads, rd, bAt };
  // 4
  const ab = AB.place(ctx), ag = AGm.place(ctx), agL = AGm.placeSteps.last;
  const items = AN.place(ctx), st = AN.placeSteps.last;
  assert.deepEqual(AN.place(ctx), items, 'deterministic');
  assert.deepEqual(AB.place(ctx), ab, 'apt-blocks placement unchanged');
  assert.deepEqual(AGm.place(ctx), ag, 'apt-grounds placement unchanged');
  for (const it of items) assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite), 'finite');
  N.items += items.length; N.cores += st.cores; N.wins += st.wins; N.lit += st.lit; N.booths += st.booths; N.gates += st.gates; N.lamps += st.lamps;
  // 1: 창 상자(apt-blocks 출력: 0.9 × 1 × 0.06, 밑 원점)
  const wins = ab.filter(it => it.s[0] === 0.9 && it.s[1] === 1 && it.s[2] === 0.06);
  const glowWin = items.filter(it => it.n && it.s[0] === 0.92);
  assert.equal(wins.length, st.wins, 'every stairwell window seen');
  for (const g of glowWin) {
    const w = wins.find(q => Math.hypot(q.x - g.x, q.z - g.z) < 0.03 && Math.abs(q.y + 0.5 - g.y) < 1e-6);
    assert.ok(w, `lit window on a stairwell window ${g.x.toFixed(2)},${g.z.toFixed(2)}`);
    assert.ok(Math.abs(Math.hypot(g.x - w.x, g.z - w.z) - 0.02) < 1e-6 && g.lh, 'just in front, glows');
  }
  assert.equal(items.filter(it => it.n && it.s[0] === 0.4).length, st.cores, 'canopy light per core');
  // 2
  assert.equal(st.booths, agL.booths.length, 'glass glow per guard house');
  for (const q of agL.gates) {
    const heads = items.filter(it => it.lh && !it.n && Math.hypot(it.x - q.x, it.z - q.z) < q.span);
    assert.ok(heads.filter(h => Math.abs(h.y - (q.g + 6.33)) < 1e-6).length === 2 && heads.filter(h => Math.abs(h.y - (q.g + 5.27)) < 1e-6).length === 2, 'gate lamps');
    assert.ok(items.some(it => it.pool && Math.hypot(it.pool[0] - q.x, it.pool[1] - q.z) < 1e-6), 'gate pool');
  }
  // 3
  const agB = ag.map(it => ({ x: it.x, z: it.z, c: Math.cos(it.yaw), s: Math.sin(it.yaw), hx: it.s[0] / 2 + 0.3, hz: it.s[2] / 2 + 0.3 }));
  const inAG = (x, z) => agB.some(b => { const dx = x - b.x, dz = z - b.z; return Math.abs(dx * b.c - dz * b.s) <= b.hx && Math.abs(dx * b.s + dz * b.c) <= b.hz; });
  for (const [x, z] of st.lampAt) {
    for (const [a, b] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) assert.ok(!inB(x + a, z + b) && !rd(x + a, z + b, 0.5, 6) && !inAG(x + a, z + b), 'lamp foot clear');
    assert.ok(agL.stalls.some(s => Math.abs(Math.hypot(s.x - x, s.z - z) - 2.25) < 1e-6), 'lamp at a parking row end');
  }
  for (let i = 0; i < st.lampAt.length; i++) for (let j = i + 1; j < st.lampAt.length; j++) assert.ok(Math.hypot(st.lampAt[i][0] - st.lampAt[j][0], st.lampAt[i][1] - st.lampAt[j][1]) >= 8, 'lamps 8 m apart');
}
assert.ok(N.cores >= 10 && N.lit >= 50 && N.lit / N.wins >= 0.75 && N.lit / N.wins <= 0.95, `stairwells ${N.cores}, windows ${N.lit}/${N.wins}`);
assert.ok(N.booths >= 3 && N.lamps >= 6, `booths ${N.booths}, gates ${N.gates}, lamps ${N.lamps}`);
// 5
function* ways(x, z) { const c = get(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunks) {
  const scene = new THREE.Scene(), uGlow = { value: 0 }, src = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { uGlow } }));
  src.name = 'streetlight-pools'; scene.add(src);
  const layer = AN.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { chunks } });
  const pp = { x: wx, y: 0, z: wz };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const res = { n: layer.mesh.count, items: layer.items.length, lh: layer.items.filter(i => i.lh).length, pl: layer.items.filter(i => i.pool).length };
  res.day = [layer.glow.visible, layer.glow.material.emissiveIntensity, !!layer.pools?.visible];
  uGlow.value = 1; layer.update(1 / 60, pp);
  res.night = [layer.glow.visible, layer.glow.material.emissiveIntensity, layer.glow.count, layer.pools?.count || 0, layer.pools?.material === src.material];
  assert.equal(layer.mesh.name, 'apt-night');
  layer.dispose(); scene.remove(src);
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.n > 200 && rk.n === rk.items, `runtime draws ${rk.n}`);
assert.deepEqual(rk.day, [false, 0, false], 'day: no glow');
assert.ok(rk.night[0] && Math.abs(rk.night[1] - 1.2) < 1e-9 && rk.night[2] === rk.lh && rk.night[3] > 0 && rk.night[3] <= rk.pl && rk.night[4], `night ${JSON.stringify(rk.night)}`);
const rs = await runtime(Object.fromEntries(built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])));
assert.equal(rs.n, 0, 'Seoul-listed chunks: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest }, game);
    const pp = { x: wx, y: 0, z: wz };
    let m;
    for (let f = 0; f < 6000 && !((m = game.aptNumbers.life.life.life)?.items?.length && game.aptNumbers.life.life.items?.length); f++) { for (const a of layers) a.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'apt-night.js loaded through the bundle (aptNumbers.life.life.life)');
    assert.ok(scene.getObjectByName('apt-night') && scene.getObjectByName('apt-night-glow'), 'mesh names');
    assert.ok(game.aptNumbers.life.life.items?.length > 0 && game.aptNumbers.life.life.items.every(it => !it.lh && !it.n) && scene.getObjectByName('apt-grounds'), 'apt-grounds still at aptNumbers.life.life');
    layers.forEach(a => a.dispose());
  } finally { delete globalThis.document; }
}
console.log(`[PASS] regional-apt-night Gimhae 3x3: stairwells ${N.cores}, lit windows ${N.lit}/${N.wins}, guard houses ${N.booths}, gates ${N.gates}, parking lamps ${N.lamps}, boxes ${N.items} | runtime ${rk.n}, night glow ${rk.night[2]}, pools ${rk.night[3]} | Seoul 0`);
