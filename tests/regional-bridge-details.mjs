// 지방 강 다리 상판 세부(public/props/bridge-details.js) 검사 (node tests/regional-bridge-details.mjs)
//  태화강(울산), 금호강(대구), 영산강(광주), 갑천(대전) 다리 자리 3×3 워커 짓기, 가운데 청크 배치
//  1. 지금 모습: 상판(bridge && ys)이 있고 길 가로등 배치(src/props/streetlight-placement.js)는 다리를 건너뜀(상판 위 등 0)
//  2. 손스침 기둥,대 = 상판 가장자리 안쪽 0.18m(±0.15), 높이 = 상판 + 난간 0.98 위. 대 양 끝에 기둥. 고속도로(등급 0) 상판 위 없음
//     다른 상판 중심선이 반폭 + 0.25 안(높이 차 < 3.4)인 틈 자리엔 기둥 없음
//  3. 가로등: 기둥 밑 = 난간 위, 머리 = 상판 폭 안, 같은 상판,같은 쪽 간격 ≥ 간격 − 0.5, 웅덩이 = 상판 폭 안,상판 위. 결정적
//  4. 런타임: 지방 그림 = 배치 수, 기울인 대의 행렬 양 끝이 기둥 위와 맞음, 밤(uGlow 1) 머리,웅덩이 보임(수 = 등,웅덩이 수), 낮 안 보임, 서울 청크 0, dispose,
//     번들 URL 적재 streetPoles.life.life.life.life(메시 이름 bridge-details), 휴게소는 그대로 .life.life.life
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { createQueues } from '../public/traffic-ext/regional.js';
import { buildRoadGraph, hashSeed, sampleEdgeAt, turnOf } from '../src/traffic/road-graph.js';
import { laneCount } from '../src/traffic/lanes.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
// taehwa: the 316 m, 22 m wide Taehwa river bridge. The first spot (35.51426, 129.33943, 4 km south) was no river bridge: the old packs
//   flagged 21 roads of that chunk, alleys included, as bridges, and the refit to the surveyed bridge outlines (2026-12-19) cleared them
const SITES = [['taehwa', 35.55127, 129.32339], ['geumho', 35.91175, 128.63424], ['yeongsan', 35.16268, 126.85181], ['gapcheon', 36.37256, 127.39347]].map(([id, la, lo]) => {
  const [x, z] = toXZ(la, lo);
  return { id, x, z, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), raws: [] };
});
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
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
  for (const st of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { assert.ok(!manifest.chunks[`${st.TX + dx},${st.TZ + dz}`]); st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: (await kr.buildChunk(st.TX + dx, st.TZ + dz)).raw }); }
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
  for (const st of SITES) st.built = st.raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }

const sp = await import('../src/street-props.js');
const BD = (await import('../public/props/bridge-details.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
const { placeStreetlights } = await import('../src/props/streetlight-placement.js');
const near = (r, x, z) => {
  let best = { d: 1e9 };
  for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0, d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best.d) best = { d, y: r.ys[i - 1] + (r.ys[i] - r.ys[i - 1]) * t };
  }
  return best;
};
const tot = {};
for (const st of SITES) {
  const centre = st.built.find(c => c.tx === st.TX && c.tz === st.TZ), own = centre.roads, roads = st.built.flatMap(c => c.roads);
  const decks = own.filter(r => r.bridge && r.ys && r.c >= 1 && r.c <= 5), elev = roads.filter(r => r.bridge && r.ys);
  // 광주 영산강. 접속점을 0.1 m로 맞춘 뒤 순방향 차도 상판 높이를 거꾸로 읽어 차량이 5.8 m 떴다.
  if (st.id === 'yeongsan') {
    const deck = decks.find(r => Math.hypot(r.pts[0][0] + 11286.6, r.pts[0][1] - 266692) < .5);
    assert.ok(deck, '영산강 서쪽 진입로');
    const graph = { nodes: [], edges: [], lights: [], edgeBuckets: new Map() };
    const ways = roads.filter(r => r.c <= 4 && (!r.ys || r.bridge && r.f < 128) && r.pts.length > 1);
    createQueues({ graph, buildRoadGraph, hashSeed, laneCount, turnOf }).attach(ways, O, null, new Set(), [], [], [], []);
    const [x, z] = deck.pts[0], nearStart = (e, i) => Math.hypot(e.pts.at(i) - x, e.pts.at(i + 1) - z) < .5;
    const pair = graph.edges.filter(e => e.ys && (nearStart(e, 0) || nearStart(e, -2)));
    assert.equal(pair.length, 2, '영산강 양방향 경로');
    for (const e of pair) {
      const forward = nearStart(e, 0), sample = [];
      for (let i = 0; i < deck.ys.length; i++) {
        const j = forward ? i : e.ys.length - 1 - i;
        sampleEdgeAt(e, [e.cumLen[j]], sample);
        assert.ok(Math.abs(sample[4] - deck.ys[i]) < .01, '영산강 차량과 상판의 높이 일치');
      }
    }
  }
  // 1
  assert.ok(decks.some(r => r.c <= 3 && r.w >= 14), `${st.id}: a wide raised river bridge deck in the centre chunk`);
  {
    const lamps = placeStreetlights({ roads, cx: st.TX * CHUNK_SIZE + 250, cz: st.TZ * CHUNK_SIZE + 250, R: 400, maxCount: 4000, heightAt: () => 0, coverAt: () => 0, isBlocked: () => false });
    assert.ok(lamps.length > 0 && lamps.every(l => Number.isFinite(l.x) && Number.isFinite(l.z)), `street lamps placed around (${lamps.length})`);
    for (const l of lamps) assert.ok(!decks.some(r => near(r, l.x, l.z).d < r.w / 2 - 0.5), 'street lamps skip bridge decks today');
  }
  const ctx = { tx: st.TX, tz: st.TZ, own, roads }, items = BD.place(ctx), stt = { ...BD.placeSteps.last };
  assert.deepEqual(BD.place(ctx), items, 'deterministic');
  for (const k in stt) tot[k] = (tot[k] || 0) + stt[k];
  st.stt = stt;
  assert.ok(stt.rails > 100 && stt.lamps >= 8 && stt.pools >= 4, `${st.id}: ${JSON.stringify(stt)}`);
  const owner = it => ({ r: own[it.di], ...near(own[it.di], it.x, it.z) });
  // 2
  const posts = items.filter(i => i.s[0] === 0.05), rails = items.filter(i => i.s[1] === 0.06 || i.s[1] === 0.04);
  assert.equal(posts.length, stt.posts);
  // 꺾인 점(워커 난간도 점 법선으로 꺾음)은 중심선 거리가 조금 다를 수 있음: 99% 이상이 허용 안, 최대 1m
  let offLine = 0;
  for (const p of posts) {
    const o = owner(p), dd = Math.abs(o.d - (o.r.w / 2 - 0.18)), dy = Math.abs(p.y - 0.225 - 0.98 - o.y);
    assert.ok(dd < 1 && dy < 0.5, `post near the parapet line (${dd.toFixed(2)}, ${dy.toFixed(2)})`);
    if (dd >= 0.15 || dy >= 0.05) offLine++;
    for (const r of elev) if (r !== o.r) { const q = near(r, p.x, p.z); assert.ok(!(q.d < r.w / 2 + 0.25 && Math.abs(q.y - o.y) < 3.4), 'no post where another deck joins (worker parapet gap)'); }
  }
  assert.ok(offLine <= posts.length * 0.01, `posts on the parapet top ${posts.length - offLine}/${posts.length}`);
  const postAt = (x, z) => posts.some(p => Math.hypot(p.x - x, p.z - z) < 0.1);
  for (const r of rails) {
    const c = Math.cos(r.yaw), s = Math.sin(r.yaw), h = (r.s[0] - 0.04) / 2 * Math.cos(r.p);
    assert.ok(postAt(r.x + c * h, r.z - s * h) && postAt(r.x - c * h, r.z + s * h), 'every rail ends at posts');
    const o = owner(r), lift = r.s[1] === 0.06 ? 0.45 : 0.22;
    assert.ok(Math.abs(r.y - lift - 0.98 - o.y) < 0.15, 'rail follows the deck');
  }
  // 3
  const heads = items.filter(i => i.lh);
  assert.equal(heads.length, stt.lamps);
  const poles = items.filter(i => i.s[0] === 0.22);
  assert.equal(poles.length, stt.lamps);
  for (const p of poles) { const o = owner(p); assert.ok(Math.abs(p.y - p.s[1] / 2 - 0.98 - o.y) < 0.05 && Math.abs(o.d - (o.r.w / 2 - 0.18)) < 0.05, 'pole base on the parapet'); }
  for (const h of heads) {
    const o = owner(h);
    assert.ok(o.d < o.r.w / 2 - 0.5, 'lamp head over the deck');
    assert.ok(h.y > o.y + 6, 'lamp head high above the deck');
    if (h.pool) { const q = owner({ ...h.pool, di: h.di }); assert.ok(q.d + 6 * h.pool.k <= q.r.w / 2 + 0.05, 'pool within the deck width'); assert.ok(h.pool.y >= q.y && h.pool.y - q.y < 0.45, 'pool on the deck'); }
  }
  for (let i = 0; i < poles.length; i++) for (let j = i + 1; j < poles.length; j++) {
    const a = poles[i], b = poles[j], oa = owner(a), ob = owner(b);
    if (oa.r === ob.r && Math.hypot(a.x - b.x, a.z - b.z) < 1) assert.fail('two lamps in one spot');
  }
  // 고속도로 상판 위 없음
  for (const r of own.filter(r => r.bridge && r.ys && r.c === 0)) for (const it of items) assert.ok(near(r, it.x, it.z).d > r.w / 2 - 0.3 || owner(it).d < 0.3 + owner(it).r.w / 2, 'nothing on motorway decks');
}
// 4
const st = SITES[1], cc = new ChunkCollider();
for (const c of st.built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = st.built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
const H = () => 0;
async function runtime(chunksM, night) {
  const scene = new THREE.Scene(), uGlow = { value: 0 }, src = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShaderMaterial({ uniforms: { uGlow } }));
  src.name = 'streetlight-pools'; scene.add(src);
  const L2 = BD.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks: chunksM } });
  const pp = { x: st.x, y: 0, z: st.z };
  for (let f = 0; f < 3000 && (f < 10 || L2.busy); f++) { L2.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const res = { n: L2.mesh.count, items: L2.items.length, lamps: L2.items.filter(i => i.lh).length, pools: L2.items.filter(i => i.pool).length, dayHeads: L2.night.heads.visible };
  // 기울인 대: 인스턴스 행렬로 옮긴 양 끝(로컬 x ±0.5)이 기둥 위(난간 + 0.45 또는 0.22) 높이,자리와 맞음
  {
    const its = L2.items, M = new THREE.Matrix4(), e = new THREE.Vector3();
    let tilted = 0;
    its.forEach((it, i) => {
      if (!(it.s[1] === 0.06 && Math.abs(it.p) > 0.03)) return;
      tilted++;
      L2.mesh.getMatrixAt(i, M);
      for (const sx of [-0.5, 0.5]) {
        e.set(sx * (it.s[0] - 0.04) / it.s[0], 0, 0).applyMatrix4(M);
        const post = its.find(q => q.s[0] === 0.05 && Math.hypot(q.x - e.x, q.z - e.z) < 0.12);
        assert.ok(post && Math.abs(post.y - 0.225 + 0.45 - e.y) < 0.03, 'tilted rail ends meet the post tops');
      }
    });
    res.tilted = tilted;
  }
  const m = L2.mesh, gl = { isWebGLRenderer: true }, before = scene.onBeforeRender;
  m.onBeforeRender(gl, scene); // retire the initial warm-up hook
  uGlow.value = night; L2.update(1 / 60, pp);
  Object.assign(res, { heads: L2.night.heads.visible ? L2.night.heads.count : 0, poolsN: L2.night.pools?.visible ? L2.night.pools.count : 0 });
  assert.equal(L2.mesh.name, 'bridge-details');
  if (m.count) {
    const game = globalThis.__game, cam = new THREE.PerspectiveCamera(55, 1, .1, 2000);
    globalThis.__game = { camera: cam };
    const matrix = m.instanceMatrix, color = m.instanceColor, n = m.count;
    let least = n;
    try {
      cam.position.set(st.x, H(st.x, st.z) + 4, st.z);
      for (let i = 0; i < 16; i++) {
        cam.rotation.y = i * Math.PI / 8;
        cam.updateMatrixWorld();
        scene.onBeforeRender(gl, scene, cam);
        for (const a of Object.values(m.geometry.attributes)) if (a.isInstancedBufferAttribute) a.onUploadCallback();
        m.onBeforeRender(gl, scene, cam);
        least = Math.min(least, m.count);
        assert.equal(m.instanceMatrix === matrix, m.instanceColor === color);
        m.onAfterRender();
        assert.equal(m.instanceMatrix, matrix);
        assert.equal(m.instanceColor, color);
        assert.equal(m.count, n);
      }
      assert.ok(least < n, 'bridge rows outside the picture');
      const away = { ...pp, x: pp.x + 3000 };
      for (let f = 0; f < 3000 && (!f || L2.busy); f++) {
        L2.update(1 / 60, away);
        await new Promise(r => setImmediate(r));
      }
      assert.equal(m.count, 0);
      m.onBeforeRender(gl, scene, cam);
      assert.equal(m.instanceMatrix, matrix, 'a rebuild discards the previous view');
      assert.equal(m.count, 0);
      m.onAfterRender();
    } finally {
      if (game === undefined) delete globalThis.__game;
      else globalThis.__game = game;
    }
  }
  L2.dispose(); scene.remove(src);
  assert.equal(scene.onBeforeRender, before);
  assert.equal(scene.children.length, 0, 'dispose');
  return res;
}
const rk = await runtime({}, 1);
assert.ok(rk.n > 500 && rk.n === rk.items && rk.tilted > 20, `runtime ${rk.n}, tilted rails ${rk.tilted}`);
assert.equal(rk.dayHeads, false, 'no glow by day');
assert.ok(rk.heads === rk.lamps && rk.lamps > 0 && rk.poolsN === rk.pools && rk.pools > 0, `night ${JSON.stringify(rk)}`);
const rs = await runtime(Object.fromEntries(st.built.map(c => [`${c.tx},${c.tz}`, { tx: c.tx, tz: c.tz }])), 1);
assert.ok(rs.n === 0 && rs.heads === 0, 'Seoul-listed chunks: none');
{
  globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
  globalThis.fetch = async url => { const s = String(url); if (s.startsWith('file:') && /\.json$/.test(s)) return { ok: false, json: async () => null }; return origFetch(url); };
  try {
    const { createAllStreetProps } = await import('../src/street-props-bundle.js');
    const scene = new THREE.Scene(), game = {}, layers = createAllStreetProps({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest }, game);
    const p = { x: st.x, y: 0, z: st.z };
    let m;
    for (let f = 0; f < 5000 && !(m = game.streetPoles?.life?.life?.life?.life)?.items?.length; f++) { for (const a of layers) a.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
    assert.ok(m?.items?.length > 0, 'bridge-details.js loaded through the bundle (streetPoles.life.life.life.life)');
    assert.ok(scene.getObjectByName('bridge-details'), 'mesh name');
    assert.ok(game.streetPoles.life.life.life.items !== undefined, 'rest areas still at streetPoles.life.life.life');
    for (const a of layers) a.dispose();
  } finally { delete globalThis.document; globalThis.fetch = origFetch; }
}
console.log(`[PASS] regional-bridge-details | ${SITES.map(s => `${s.id}: decks ${s.stt.decks}, rail spans ${s.stt.rails}, lamps ${s.stt.lamps} (pools ${s.stt.pools}), gaps ${s.stt.gaps}`).join(' | ')} | runtime ${rk.n}, night heads ${rk.heads}, pools ${rk.poolsN} | Seoul 0`);
