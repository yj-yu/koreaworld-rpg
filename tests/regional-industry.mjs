// 지방 산업 지역 탱크 덮개, 톱날 지붕, 굴뚝(public/props/industry.js) 검사 (node tests/regional-industry.mjs)
//  1. Onsan tank farm (35.4552,129.3438): at least 20 round outlines come out of the worker as marked storage tanks, without windows
//  2. 온산,구미 3×3 워커 짓기, 가운데 청크: 탱크 덮개(원통)가 둥근 발자국 꼭짓점을 모두 감쌈(반지름 ≥ 최대 + 0.2), 밑 ≤ 꼭짓점 땅 − 0.25,
//     위 ≥ 워커 top + 0.05, 창문 벽 = 원통 안. 단지 규칙(k 6 아니면 같은 청크 둥근 발자국 3개 이상 150m 안)
//     톱날: k 6 평지붕 직사각형 1200㎡ 이상만, 판,유리 상자 모서리가 모두 발자국 안(0.3m 여유), 판 밑 = 지붕, 높이 ≤ top + 2.4
//     굴뚝: 둘레 8점이 건물,차도 밖, 높이 38 ~ 62m, 청크마다 2개까지. 결정적
//  3. 창원,포항,울산 가운데 청크: 톱날 지붕 또는 탱크가 있음. 시내(부산 서면, 대구 동성로) 청크: 탱크,굴뚝,톱날 0
//  4. 런타임: 지방 = 그림(상자,원통 수 = 배치), 서울 청크 = 0, dispose. 번들 URL 적재 civicProps.life.life.life.life.life, 메시 이름,
//     시장 아케이드는 그대로 civicProps.life.life.life.life 항목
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
const site = (id, lat, lon, full) => { const [x, z] = toXZ(lat, lon); return { id, x, z, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), full, raws: [] }; };
const sites = [site('onsan', 35.4552, 129.3438, 1), site('gumi', 36.0906, 128.3748, 1), site('changwon', 35.2434, 128.6241), site('pohang', 35.987, 129.3721), site('ulsan', 35.4642, 129.3608), site('seomyeon', 35.1577, 129.0596), site('daegu', 35.869, 128.595)];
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
  for (const st of sites) {
    const d = st.full ? 1 : 0;
    for (let dx = -d; dx <= d; dx++) for (let dz = -d; dz <= d; dz++) { assert.ok(!manifest.chunks[`${st.TX + dx},${st.TZ + dz}`]); st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: (await kr.buildChunk(st.TX + dx, st.TZ + dz)).raw }); }
  }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE,
    structs: new Uint8Array(fs.readFileSync('public/data/road-structures.bin')).buffer, sm: new URL('../public/structs/road-structs.js', import.meta.url).href } });
  await ready;
  for (const st of sites) st.built = st.raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }

const sp = await import('../src/street-props.js');
const IN = (await import('../public/props/industry.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
// 워커는 지형 없이(땅 0) 지었으므로 top도 땅 0 기준
const H = () => 0;
const ctxOf = st => {
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const c = st.built.find(c => c.tx === st.TX && c.tz === st.TZ);
  return { c, ctx: { tx: c.tx, tz: c.tz, coll: c.coll, bAt, rd, H } };
};
const area = P => { let s = 0; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length; s += P[i] * P[j + 1] - P[j] * P[i + 1]; } return Math.abs(s / 2); };
const edgeD = (x, z, P) => { let d = Infinity; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length, ax = P[i], az = P[i + 1], dx = P[j] - ax, dz = P[j + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
const res = {};
for (const st of sites) {
  const { c, ctx } = ctxOf(st), items = IN.place(ctx), stt = { ...IN.placeSteps.last };
  assert.deepEqual(IN.place(ctx), items, 'deterministic');
  res[st.id] = stt;
  const B = c.coll.filter(b => sp.isBldg(b) && b.pts?.length >= 8), rounds = B.map(b => [b, IN.roundOf(b)]).filter(([, r]) => r);
  const cyl = items.filter(i => i.t === 1), box = items.filter(i => i.t === 0);
  if (st.id === 'onsan') {
    // 1. The tanks the map knows are marked (tests/korea-tanks.mjs): no windows, and this layer leaves them to tanks.js
    const marked = c.coll.filter(b => b.vat);
    assert.ok(marked.length >= 20 && !marked.some(b => b.win || IN.roundOf(b)), `Onsan tank farm: ${marked.length} marked tanks`);
  }
  // 2. 탱크
  let tanks = 0;
  for (const [b, r] of rounds) {
    const near = rounds.filter(([q, s]) => q !== b && Math.hypot(s.cx - r.cx, s.cz - r.cz) < 150).length;
    const want = b.top <= 35 && (b.k === 6 || near >= 2);
    const shell = cyl.find(i => Math.hypot(i.x - r.cx, i.z - r.cz) < 1e-6 && i.s[0] >= 2 * r.r && i.y - i.s[1] / 2 < 0);
    assert.equal(!!shell, want, `tank cover where the tank-farm rule says (k ${b.k}, near ${near})`);
    if (!shell) continue;
    tanks++;
    const R = shell.s[0] / 2;
    for (let i = 0; i < b.pts.length; i += 2) assert.ok(Math.hypot(b.pts[i] - r.cx, b.pts[i + 1] - r.cz) <= R - 0.2 + 1e-9, 'shell encloses every footprint vertex');
    assert.ok(shell.y - shell.s[1] / 2 <= -0.25 && shell.y + shell.s[1] / 2 >= b.top + 0.05, 'shell from below ground to above the worker roof');
  }
  assert.equal(stt.tanks, tanks, `${st.id}: tank count`);
  // 톱날
  const k6rect = B.filter(b => b.k === 6 && !b.ridge && area(b.pts) >= 1200 && b.top >= 5 && b.top <= 20 && IN.rectOf(b.pts));
  assert.equal(stt.sheds, k6rect.length, 'sawtooth on every flat rectangular k 6 shed of 1200 m2+');
  for (const it of box) {
    const host = k6rect.find(b => sp.pip(it.x, it.z, b.pts));
    assert.ok(host, 'tooth over a shed');
    const c0 = Math.cos(it.yaw), s0 = Math.sin(it.yaw), hx = (it.pz ? Math.cos(it.pz) : 1) * it.s[0] / 2, hz = it.s[2] / 2;
    for (const [a, w] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const lx = a * hx, lz = w * hz, x = it.x + lx * c0 + lz * s0, z = it.z - lx * s0 + lz * c0;
      assert.ok(sp.pip(x, z, host.pts), 'tooth corner inside the footprint');
      assert.ok(edgeD(x, z, host.pts) >= 0.3 - 1e-6, 'tooth corner 0.3 m inside the walls');
    }
    assert.ok(it.y - it.s[1] / 2 >= host.top - 0.2 && it.y + it.s[1] / 2 <= host.top + 2.4 + 0.2, 'tooth sits on the roof');
  }
  // 굴뚝
  const chims = cyl.filter(i => i.s[1] >= 38 && i.s[0] < 3.3);
  assert.equal(chims.length, stt.chimneys, `${st.id}: chimney count`);
  assert.ok(stt.chimneys <= 2);
  for (const ch of chims) {
    assert.ok(ch.s[1] >= 38 && ch.s[1] <= 62, 'chimney height');
    for (let k = 0; k < 8; k++) { const x = ch.x + Math.cos(k * Math.PI / 4) * (ch.s[0] / 2 + 0.3), z = ch.z + Math.sin(k * Math.PI / 4) * (ch.s[0] / 2 + 0.3); assert.ok(!ctx.rd(x, z, 0.5, 5) && !ctx.bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts)), 'chimney ring off roads and buildings'); }
  }
}
assert.ok(res.onsan.tanks <= 3, `Onsan: ${res.onsan.tanks} covers left for tanks the map does not know`);
assert.ok(res.gumi.sheds >= 3 && res.gumi.teeth >= 20, `Gumi sawtooth sheds ${res.gumi.sheds}`);
for (const id of ['changwon', 'pohang']) assert.ok(res[id].sheds + res[id].tanks > 0, `${id}: industrial props`);
for (const id of ['seomyeon', 'daegu']) assert.equal(res[id].tanks + res[id].sheds + res[id].chimneys, 0, `${id} downtown: none`);
const chimN = Object.values(res).reduce((a, r) => a + r.chimneys, 0);

// 4. 런타임
const st = sites[0], cc = new ChunkCollider();
for (const c of st.built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = st.built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunks) {
  const scene = new THREE.Scene(), layer = IN.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks } });
  const pp = { x: st.x, y: 0, z: st.z };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const n = layer.meshes.map(m => m.count), items = layer.items;
  assert.equal(layer.mesh.name, 'industry');
  assert.equal(layer.meshes[1].name, 'industry-round');
  assert.deepEqual(n, [items.filter(i => i.t === 0).length, items.filter(i => i.t === 1).length], 'drawn = placed');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return n;
}
const rk = await runtime({});
assert.ok(rk[1] < 60, `runtime round ${rk[1]}: marked tanks are not covered twice`);
const rs = await runtime(Object.fromEntries(st.built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])));
assert.deepEqual(rs, [0, 0], 'Seoul-listed chunks: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest }, game);
    const p = { x: st.x, y: 0, z: st.z };
    let m;
    for (let f = 0; f < 5000 && !(m = game.civicProps?.life?.life?.life?.life?.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'industry.js loaded from public/props through the bundle (civicProps.life.life.life.life.life)');
    assert.ok(scene.getObjectByName('industry') && scene.getObjectByName('industry-round'), 'mesh names');
    assert.ok(game.civicProps.life.life.life.life.items !== undefined, 'market arcades still at civicProps.life.life.life.life');
    for (const a of layers) a.dispose();
  } finally { delete globalThis.document; }
}
console.log(`[PASS] regional-industry Onsan tanks ${res.onsan.tanks} (the marked ones left to tanks.js), Gumi sawtooth sheds ${res.gumi.sheds} (${res.gumi.teeth} teeth), Changwon ${res.changwon.sheds}/${res.changwon.tanks}, Pohang ${res.pohang.sheds}/${res.pohang.tanks}, Ulsan ${res.ulsan.sheds}/${res.ulsan.tanks}, chimneys ${chimN} | downtown 0 | runtime boxes ${rk[0]}, round ${rk[1]} | Seoul 0`);
