// 지방 바닷가 산책로 난간,가로등(public/props/seafronts.json + promenades.js) 검사: 해운대 동백섬,마린시티,미포, 광안리 민락,남천, 여수 종포,돌산
//  1. bake --check(raw 없으면 건너뜀), 추정 표시, 선마다 40 m 이상, 해변 선 45 m 밖, 다른 선과 5 m 안 겹침 없음, 물 쪽 30 ~ 150 m에 물 칸(WorldCover 13)이 땅 쪽보다 많음(선 80 % 이상)
//     영역 길이: sea-haeundae 2.5 km+(마린시티 1.5 km+), sea-gwangalli 1.2 km+, sea-yeosu 3 km+
//  2. 해변,강 선(linesOf(prom, bike))은 그대로, 바닷가 선은 셋째 자료일 때만 더해짐
//  3. 워커 빌드(마린시티, 민락, 여수 종포 3 × 3) 가운데 청크: 바닷가 선 기둥,가로대,가로등이 있고 모든 상자가 건물 밖, 차도(등급 ≤ 5) 0.3 m 밖, 기둥은 물 쪽, 가로등은 땅 쪽
//  4. 런타임: 마린시티에서 자료 셋(prom, bike, sea) = 그림 > 자료 둘, 서울 청크 0
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';

// 1
const bk = spawnSync(process.execPath, ['scripts/bake-seafronts.mjs', '--check'], { encoding: 'utf8' });
assert.equal(bk.status, 0, 'seafronts.json is what the bake makes: ' + bk.stdout.slice(-200) + bk.stderr.slice(-200));
const prom = JSON.parse(fs.readFileSync('public/props/promenades.json', 'utf8')), bike = JSON.parse(fs.readFileSync('public/traffic-ext/bike-paths.json', 'utf8')), sea = JSON.parse(fs.readFileSync('public/props/seafronts.json', 'utf8'));
assert.ok(sea.estimated === true && /OSM/.test(sea.source), 'flagged estimated with its source');
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const tiles = new Map(), SPAN = 16000;
const cls = (x, z) => { const gx = Math.floor(x / SPAN), gz = Math.floor(z / SPAN), k = gx + '_' + gz; if (!tiles.has(k)) { const f = `public/korea/lc_${k}.bin`; tiles.set(k, fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null); } const t = tiles.get(k); if (!t) return 255; const n = t[4] | t[5] << 8, cell = t[6] | t[7] << 8; return t[8 + Math.floor((z - gz * SPAN) / cell) * n + Math.floor((x - gx * SPAN) / cell)]; };
const pairs = p => { const o = []; for (let i = 0; i + 1 < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
const len = P => P.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0), 0);
const sp = await import('../src/street-props.js');
const PR = (await import('../public/props/promenades.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
const beachP = prom.beaches.flatMap(b => b.paths.flatMap(pairs));
const all = sea.fronts.flatMap(f => f.paths.map((p, i) => ({ id: f.id, P: pairs(p), water: f.water[i] })));
let goodSide = 0;
all.forEach((l, li) => {
  assert.ok(len(l.P) >= 40 - 1e-6 && (l.water === 1 || l.water === -1), 'line length, water side');
  for (const [x, z] of l.P) assert.ok(beachP.every(([a, b]) => Math.hypot(a - x, b - z) >= 45), `${l.id} away from the beach lines`);
  let w = 0, land = 0;
  for (let i = 1; i < l.P.length; i++) {
    const [ax, az] = l.P[i - 1], [bx, bz] = l.P[i], d = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / d * l.water, nz = (bx - ax) / d * l.water;
    for (const e of [30, 60, 90, 120, 150]) { if (cls(ax + nx * e, az + nz * e) === 13) w++; if (cls(ax - nx * e, az - nz * e) === 13) land++; }
  }
  if (w > land) goodSide++;
  for (let lj = li + 1; lj < all.length; lj++) for (const [x, z] of l.P) assert.ok(all[lj].P.every(([a, b]) => Math.hypot(a - x, b - z) >= 5), 'no doubled lines');
});
assert.ok(goodSide >= 0.8 * all.length, `water side faces the sea on ${goodSide}/${all.length} lines`);
const km = id => all.filter(l => l.id === id).reduce((s, l) => s + len(l.P), 0);
const [mx0, mz0] = toXZ(35.1600, 129.1395), [mx1, mz1] = toXZ(35.1535, 129.1510);
const marine = all.filter(l => l.id === 'sea-haeundae' && l.P.every(([x, z]) => x >= mx0 - 5 && x <= mx1 + 5 && z >= mz0 - 5 && z <= mz1 + 5)).reduce((s, l) => s + len(l.P), 0);
assert.ok(km('sea-haeundae') >= 2500 && marine >= 1500 && km('sea-gwangalli') >= 1200 && km('sea-yeosu') >= 3000, `lengths haeundae ${km('sea-haeundae').toFixed(0)} (Marine City ${marine.toFixed(0)}), gwangalli ${km('sea-gwangalli').toFixed(0)}, yeosu ${km('sea-yeosu').toFixed(0)}`);
// 2
const base = PR.linesOf(prom, bike), withSea = PR.linesOf(prom, bike, sea);
assert.equal(withSea.length, base.length + all.length, 'sea lines added only with the third data');
assert.deepEqual(withSea.filter(l => l.kind !== 'sea').map(l => [l.id, l.P.length, l.water]), base.map(l => [l.id, l.P.length, l.water]), 'beach and river lines unchanged');
// 3
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const sites = [['marine-city', 35.1565, 129.1450], ['millak', 35.1596, 129.1323], ['jongpo', 34.7371, 127.7407]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return { id, x, z, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), raws: [] }; });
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
  for (const st of sites) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { assert.ok(!manifest.chunks[`${st.TX + dx},${st.TZ + dz}`]); st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: (await kr.buildChunk(st.TX + dx, st.TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const st of sites) st.built = st.raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const samples = PR.samplesOf(withSea), H = () => 0, res = {};
for (const st of sites) {
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const items = PR.place({ tx: st.TX, tz: st.TZ, bAt, rd, H, samples }), s0 = PR.placeSteps.last;
  for (const it of items) {
    assert.ok(!rd(it.x, it.z, 0.3, 5), 'off the carriageway');
    assert.ok(!bAt(it.x, it.z).some(o => sp.isBldg(o) && sp.pip(it.x, it.z, o.pts)), 'outside buildings');
  }
  let seaPosts = 0, seaLamps = 0;
  for (const p of samples.get(st.TX + ',' + st.TZ) || []) {
    const ln = withSea[p.line]; if (ln.kind !== 'sea') continue;
    const side = (p.x - p.lx) * p.nx + (p.z - p.lz) * p.nz;
    if (p.k === 'post') { seaPosts++; assert.ok(side > 2, 'post on the water side'); }
    if (p.k === 'lamp') { seaLamps++; assert.ok(side < -2, 'lamp on the land side'); }
  }
  res[st.id] = { posts: s0.posts, rails: s0.rails, benches: s0.benches, lamps: s0.lamps, seaPostSamples: seaPosts, seaLampSamples: seaLamps };
  assert.ok(s0.posts >= 30 && s0.lamps >= 3 && seaPosts >= 30, `${st.id} ${JSON.stringify(res[st.id])}`);
}
// 4
const st = sites[0], cc = new ChunkCollider();
for (const c of st.built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = st.built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunks, data) {
  const scene = new THREE.Scene(), layer = PR.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks } }, data);
  const pp = { x: st.x, y: 0, z: st.z };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const n = layer.mesh.count;
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return n;
}
const n2 = await runtime({}, { prom, bike }), n3 = await runtime({}, { prom, bike, sea });
assert.ok(n3 > n2 + 100, `Marine City runtime ${n2} -> ${n3}`);
assert.equal(await runtime(Object.fromEntries(st.built.map(c => [`${c.tx},${c.tz}`, {}])), { prom, bike, sea }), 0, 'Seoul-listed chunks: none');
console.log(`[PASS] regional-seafronts ${all.length} lines: haeundae ${km('sea-haeundae').toFixed(0)} m (Marine City ${marine.toFixed(0)}), gwangalli ${km('sea-gwangalli').toFixed(0)} m, yeosu ${km('sea-yeosu').toFixed(0)} m, sea side ${goodSide}/${all.length} | centre chunks ${JSON.stringify(res)} | runtime Marine City ${n2} -> ${n3}`);
