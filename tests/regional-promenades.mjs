// 지방 강변,해변 산책로 소품(public/props/promenades.js + promenades.json) 검사
//  1. bake --check: promenades.json = scripts/bake-regional-promenades.mjs 결과(결정적)
//  2. 선: 해운대 1.2~1.7km, 광안리 0.6km+; 해변 점의 물 쪽 60~120m에 물 칸, 물 쪽 50m 안 모래 칸(80%+), 점 자체는 물 아님.
//     강 선 = bike-paths.json 경로 그대로(같은 수), 물 쪽 판정이 다수결로 맞음
//  3. 배치(워커 빌드, 해운대, 태화강, 속초, 송정 3×3): 기둥,가로대,의자,가로등이 있고 모든 상자 가운데가 건물 밖, 차도(등급 ≤ 5) 0.3m 밖.
//     기둥은 물 쪽, 가로등은 땅 쪽, 의자 등판은 땅 쪽, 60m마다 4m 틈엔 기둥 없음, 가로대 양끝 = 기둥 자리, 청크 경계를 넘는 가로대도 있음, 결정적
//  4. 런타임: 지방 = 그림(수 = 배치), 서울 청크 = 0, dispose. 번들 URL 적재(자료 둘은 모듈 URL 기준 fetch): streetPoles.life.life, 메시 이름 promenades
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';

// 1
const bk = spawnSync(process.execPath, ['scripts/bake-regional-promenades.mjs', '--check'], { encoding: 'utf8' });
assert.equal(bk.status, 0, 'promenades.json is what the bake makes: ' + bk.stdout.slice(-200));
const prom = JSON.parse(fs.readFileSync('public/props/promenades.json', 'utf8')), bike = JSON.parse(fs.readFileSync('public/traffic-ext/bike-paths.json', 'utf8'));
assert.ok(prom.estimated === true && /WorldCover/.test(prom.source), 'flagged estimated with its source');
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
// 2
const tiles = new Map(), SPAN = 16000;
const cls = (x, z) => { const gx = Math.floor(x / SPAN), gz = Math.floor(z / SPAN), k = gx + '_' + gz; if (!tiles.has(k)) { const f = `public/korea/lc_${k}.bin`; tiles.set(k, fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null); } const u8 = tiles.get(k); if (!u8) return 255; const n = u8[4] | u8[5] << 8, cell = u8[6] | u8[7] << 8; return u8[8 + Math.floor((z - gz * SPAN) / cell) * n + Math.floor((x - gx * SPAN) / cell)]; };
const pairs = p => { const o = []; for (let i = 0; i + 1 < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
const len = P => P.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0), 0);
const sp = await import('../src/street-props.js');
const PR = (await import('../public/props/promenades.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
const lines = PR.linesOf(prom, bike);
const bl = id => lines.filter(l => l.id === id).reduce((s, l) => s + len(l.P), 0);
assert.ok(bl('haeundae') >= 1200 && bl('haeundae') <= 1700, `Haeundae front ${bl('haeundae').toFixed(0)} m`);
assert.ok(bl('gwangalli') >= 600, `Gwangalli front ${bl('gwangalli').toFixed(0)} m`);
const decks = [['sokcho', 38.188365, 128.605302, 500], ['songjeong', 35.179400, 129.200195, 850]];
for (const [id, lat, lon, min] of decks) {
  const l = lines.find(l => l.id === id), [x, z] = toXZ(lat, lon);
  assert.ok(l?.deckWidth && l.kind === 'beach' && len(l.P) >= min, id + ': continuous beach walk');
  assert.ok(l.P.some(([a, b]) => Math.hypot(a - x, b - z) < 15), id + ': follows the beachfront');
  const dx = l.P.at(-1)[0] - l.P[0][0], dz = l.P.at(-1)[1] - l.P[0][1];
  for (let i = 1; i < l.P.length; i++) {
    const [a, b] = l.P[i - 1], [c, d] = l.P[i];
    assert.ok((c - a) * dx + (d - b) * dz > 0, id + ': no backtracking along the shore');
  }
}
for (const l of lines.filter(l => l.kind === 'beach')) {
  let sea = 0, sand = 0, n = 0;
  for (let i = 1; i < l.P.length; i++) {
    const [ax, az] = l.P[i - 1], [bx, bz] = l.P[i], d = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / d * l.water, nz = (bx - ax) / d * l.water, x = (ax + bx) / 2, z = (az + bz) / 2;
    n++;
    assert.notEqual(cls(x, z), 13, 'promenade point is not water');
    if ([60, 80, 100, 120].some(e => cls(x + nx * e, z + nz * e) === 13)) sea++;
    if ([4, 12, 20, 30, 40, 50].some(e => cls(x + nx * e, z + nz * e) === 12)) sand++;
  }
  assert.ok(sea / n >= 0.9 && sand / n >= 0.8, `${l.id}: sea on the water side ${sea}/${n}, sand between ${sand}/${n}`);
}
for (const r of bike.rivers) {
  const L = lines.filter(l => l.id === r.id);
  assert.equal(L.length, r.paths.length, `${r.id}: every bike path used`);
  L.forEach((l, i) => { assert.deepEqual(l.P.flat(), r.paths[i], 'same line as bike-paths.json'); let w = 0; for (let k = 1; k < l.P.length; k++) { const [ax, az] = l.P[k - 1], [bx, bz] = l.P[k], d = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / d * l.water, nz = (bx - ax) / d * l.water; for (const e of [40, 80, 120]) w += (cls(ax + nx * e, az + nz * e) === 13) - (cls(ax - nx * e, az - nz * e) === 13); } assert.ok(w > 0, `${r.id} path ${i}: river on the water side`); });
}
// 3
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
// 태화강은 강 가운데가 아니라 둑길(bike-paths 첫 경로) 가운데 점
const tP = bike.rivers.find(r => r.id === 'taehwa').paths[0], tm = (tP.length >> 2) << 1;
const sites = [['haeundae', ...toXZ(35.1587, 129.1604)], ['taehwa', tP[tm], tP[tm + 1]],
  ...decks.map(([id, lat, lon]) => [id, ...toXZ(lat, lon)])].map(([id, x, z]) => ({ id, x, z, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), raws: [] }));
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
const samples = PR.samplesOf(lines), H = () => 0;
const posts = [...samples.posts.values()];
// The long axis of each arm must reach the pole and the light, even on a diagonal path.
for (const water of [-1, 1]) {
  const samples = PR.samplesOf([{ P: [[20, 20], [60, 50]], water, kind: 'beach' }]);
  const items = PR.place({ tx: 0, tz: 0, samples, H, bAt: () => [], rd: () => false });
  assert.ok(items.some(it => it.fh) && items.some(it => it.lh));
  items.forEach((head, i) => {
    if (!head.lh && !head.fh) return;
    const pole = items[i - 2], arm = items[i - 1];
    for (const part of [pole, head]) {
      const dx = part.x - arm.x, dz = part.z - arm.z;
      assert.ok(Math.abs(dx * Math.cos(arm.yaw) - dz * Math.sin(arm.yaw)) < 1e-6);
      assert.ok(Math.hypot(dx, dz) <= arm.s[2] / 2 + 1e-6);
      assert.ok(Math.abs(arm.y - part.y) <= (arm.s[1] + part.s[1]) / 2);
    }
  });
}
// A dry centre is insufficient if the outer boards reach water or traffic.
{
  const samples = PR.samplesOf([{ P: [[0, 20], [40, 20]], water: 1, kind: 'beach', deckWidth: 4 }]);
  const ctx = { tx: 0, tz: 0, samples, H: (x, z) => .04 * x + .02 * z, bAt: () => [],
    rd: (x, z) => x < 10 && z < 19, cover: (x, z) => x > 30 && z > 21 ? 3 : 0 };
  const boards = PR.place(ctx).filter(it => it.rise != null);
  assert.equal(boards.length, 40);
  for (const it of boards) {
    assert.ok(it.x >= 10 && it.x <= 30, 'both edges are clear');
    assert.ok(Math.abs(it.rise / it.s[0] - .04) < 1e-6 && Math.abs(it.cross / it.s[2] - .02) < 1e-6, 'both slopes fit');
  }
  // A fold one metre off centre requires a second split on just one half.
  const fold = (x, z) => .2 * Math.abs(z - 19);
  const pieces = PR.place({ ...ctx, H: fold }).filter(it => it.rise != null);
  assert.equal(pieces.length, boards.length * 3);
  for (const it of pieces) for (const t of [-.5, 0, .5]) {
    const gap = it.y + it.s[1] / 2 + t * it.cross - fold(it.x, it.z + t * it.s[2]);
    assert.ok(gap > 0 && gap < .05, 'deck follows the fold');
  }
}
const tot = { posts: 0, rails: 0, benches: 0, lamps: 0, cross: 0 };
for (const st of sites) {
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  if (decks.some(([id]) => id === st.id)) {
    const deck = lines.find(l => l.id === st.id);
    let count = 0;
    for (const { tx, tz } of st.built) {
      const items = PR.place({ tx, tz, bAt, rd, H, samples, cover: (x, z) => cls(x, z) === 13 ? 3 : 0 });
      for (const it of items) if (it.rise != null) {
        assert.equal(it.s[2], deck.deckWidth);
        assert.equal(it.cross, 0);
        assert.ok(it.y + it.s[1] / 2 > 0 && it.y + it.s[1] / 2 < .05);
        count++;
      }
    }
    assert.equal(count, Math.ceil(len(deck.P) / .5), st.id + ': full deck, including both sides of chunk seams');
  }
  const c = st.built.find(c => c.tx === st.TX && c.tz === st.TZ);
  let here = 0;
  for (const cc of st.built) {
    // 이웃 3×3이 다 있는 가운데 청크만 정밀 검사, 나머지는 수만
    if (cc !== c) continue;
    const ctx = { tx: cc.tx, tz: cc.tz, bAt, rd, H, samples }, items = PR.place(ctx), stt = PR.placeSteps.last;
    assert.deepEqual(PR.place(ctx), items, 'deterministic');
    for (const k of ['posts', 'rails', 'benches', 'lamps']) tot[k] += stt[k];
    here = items.length;
    for (const it of items) {
      assert.ok(!rd(it.x, it.z, 0.3, 5), 'off the carriageway');
      assert.ok(!bAt(it.x, it.z).some(o => sp.isBldg(o) && sp.pip(it.x, it.z, o.pts)), 'outside buildings');
    }
    const rails = items.filter(i => Math.abs(i.s[1] - 0.05) < 1e-9 && Math.abs(i.s[2] - 0.04) < 1e-9);
    // 가로대 양끝 = 기둥 자리(선 꺾인 곳 바깥쪽은 2.5m보다 김). 이웃 청크 쪽 끝은 그 청크 기둥 표본으로
    const postAt = (x, z) => posts.some(q => Math.hypot(q.x - x, q.z - z) < 1e-6);
    for (const r of rails) {
      const ex = Math.cos(r.yaw) * r.s[0] / 2, ez = -Math.sin(r.yaw) * r.s[0] / 2;
      assert.ok(r.s[0] > 1 && r.s[0] < 4.5 && postAt(r.x - ex, r.z - ez) && postAt(r.x + ex, r.z + ez), `rail ends on posts (length ${r.s[0].toFixed(2)})`);
      if (Math.floor((r.x + ex) / CHUNK_SIZE) !== cc.tx || Math.floor((r.z + ez) / CHUNK_SIZE) !== cc.tz) tot.cross++;
    }
    // 표본 쪽 판정
    for (const p of samples.get(cc.tx + ',' + cc.tz) || []) {
      const ln = lines[p.line], [lx, lz] = (() => { let best = null, bd = Infinity; for (let i = 1; i < ln.P.length; i++) { const [ax, az] = ln.P[i - 1], [bx, bz] = ln.P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1))), q = [ax + dx * t, az + dz * t], d = Math.hypot(p.x - q[0], p.z - q[1]); if (d < bd) { bd = d; best = q; } } return best; })();
      const side = (p.x - lx) * p.nx + (p.z - lz) * p.nz;
      if (p.k === 'post') { assert.ok(side > 2, 'post on the water side'); assert.ok(p.s % 60 >= 4 - 1e-9, 'no post in the 4 m access gap'); }
      if (p.k === 'lamp') assert.ok(side < -2, 'lamp on the land side');
      if (p.k === 'bench') {
        const back = items.find(i => Math.abs(i.s[1] - 0.4) < 1e-9 && Math.hypot(i.x - (p.x - p.nx * 0.22), i.z - (p.z - p.nz * 0.22)) < 1e-6);
        if (back) assert.ok((back.x - p.x) * p.nx + (back.z - p.z) * p.nz < 0, 'bench back on the land side');
      }
    }
  }
  assert.ok(here > 100, `${st.id}: ${here} boxes in the centre chunk`);
}
assert.ok(tot.posts >= 100 && tot.rails >= 80 && tot.benches >= 4 && tot.lamps >= 6, `posts ${tot.posts}, rails ${tot.rails}, benches ${tot.benches}, lamps ${tot.lamps}`);
// 4
const st = sites[0], cc = new ChunkCollider();
for (const c of st.built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = st.built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
async function runtime(chunks) {
  const scene = new THREE.Scene(), layer = PR.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks } }, { prom, bike });
  const pp = { x: st.x, y: 0, z: st.z };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const res = { n: layer.mesh.count, items: layer.items.length };
  assert.equal(layer.mesh.name, 'promenades');
  layer.dispose();
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({});
assert.ok(rk.n > 300 && rk.n === rk.items, `runtime ${rk.n}`);
const rs = await runtime(Object.fromEntries(st.built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])));
assert.equal(rs.n, 0, 'Seoul-listed chunks: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  // 노드 fetch는 file: URL을 못 받음: 모듈이 자기 URL 기준으로 받는 자료 둘만 디스크에서
  globalThis.fetch = async url => { const s = String(url); if (s.startsWith('file:') && /\.json$/.test(s)) { const b = fs.readFileSync(fileURLToPath(s), 'utf8'); return { ok: true, json: async () => JSON.parse(b) }; } return origFetch(url); };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest }, game);
    const pp = { x: st.x, y: 0, z: st.z };
    let m;
    for (let f = 0; f < 4000 && !(m = game.streetPoles.life.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'promenades.js and its data loaded through the bundle (streetPoles.life.life)');
    assert.ok(scene.getObjectByName('promenades'), 'mesh name');
    layers.forEach(a => a.dispose());
  } finally { delete globalThis.document; globalThis.fetch = origFetch; }
}
console.log(`[PASS] regional-promenades Haeundae ${bl('haeundae').toFixed(0)} m, Gwangalli ${bl('gwangalli').toFixed(0)} m, rivers ${bike.rivers.length} | centre chunks: posts ${tot.posts}, rails ${tot.rails} (${tot.cross} across chunk edges), benches ${tot.benches}, lamps ${tot.lamps} | runtime ${rk.n} | Seoul 0`);
