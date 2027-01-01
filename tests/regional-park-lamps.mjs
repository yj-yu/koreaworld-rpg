// [BLDG-D] gpu-a shots-1214-c 울산 3: 삼산 공원(35.5372,129.3370) 13시 잔디에 띠 모양 이음선, 21시 공원 전체 캄캄(정자,놀이터 안 보임, 가로등 없음)
//   public/props/small-parks.js smooth(잔디 판 색 = 공원,6 m 줄 묶음마다 하나), lamps(공원등 + 밤 층). 런타임 층은 둘 다 켬, 기본 끔
//  1. 옵션 없는 호출 = smooth,lamps 끔(예전 그대로), 결정적
//  2. smooth: 같은 공원 이웃 줄(1 m) 판 색이 같은 6 m 묶음 안에선 같음, 풀색 범위 0.97 ~ 1.03, 판 자리,크기 그대로
//  3. lamps: 넓이 LAMP_A m² 이상 공원마다 ≥ 1, 넓이/LAMP_PER 이하, 면 안 2.5 m, 건물,길 밖, 소품 2.5 m 밖, 머리 lh가 기둥 위. 쏜 자리 공원 ≥ 4
//  4. 런타임: 상자 수 = 배치 수, 머리 = 밤에만(uGlow > 0) 보이고 수 = 공원등 수, 빛 웅덩이(streetlight-pools 재질 그대로), dispose 뒤 장면 비움
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  const [ax, az] = toXZ(35.5410, 129.3330), [bx, bz] = toXZ(35.5335, 129.3410);
  for (let tx = Math.floor(ax / 500); tx <= Math.floor(bx / 500); tx++) for (let tz = Math.floor(az / 500); tz <= Math.floor(bz / 500); tz++) { const label = tx + ',' + tz, lat = 0, lon = 0;
    assert.ok(!manifest.chunks[`${tx},${tz}`], `${label} is not a Seoul chunk`);
    raws.push({ label, tx, tz, kr: true, buf: (await kr.buildChunk(tx, tz)).raw });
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
    assert.equal(last?.type, 'built', `${r.label} build`);
    built.push({ ...r, ...last });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}

const sp = await import('../src/street-props.js');
const { SMALL_PARKS } = await import('../public/props/small-parks-data.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const SP = (await import('../public/props/small-parks.js')).make(L), BY = SP.index(SMALL_PARKS);
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const [sx, sz] = toXZ(35.5372, 129.3370), shot = SMALL_PARKS.reduce((m, p) => Math.hypot(p[0] - sx, p[1] - sz) < Math.hypot(m[0] - sx, m[1] - sz) ? p : m);
const N = { parks: 0, lit: 0, lamps: 0, rowsSame: 0, rowPairs: 0 }, res = {};
for (const c of built) {
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  if (nb.length < 9 || !BY.get(`${c.tx},${c.tz}`)) continue;
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ox = c.tx * 500, oz = c.tz * 500, H = (x, z) => 0.003 * (x - ox) - 0.002 * (z - oz);
  const ctx = { tx: c.tx, tz: c.tz, bAt, rd, H, BY };
  const old = SP.place(ctx);
  assert.deepEqual(SP.place({ ...ctx, smooth: false, lamps: false }), old, 'options off = no options');
  const sm = SP.place({ ...ctx, smooth: true });
  assert.equal(sm.length, old.length, 'smooth: same items');
  sm.forEach((it, i) => { const o = old[i]; assert.ok(it.x === o.x && it.y === o.y && it.z === o.z && JSON.stringify(it.s) === JSON.stringify(o.s), 'smooth: same place and size'); });
  const G = sm.filter(it => it.g && it.col[1] > it.col[0]);
  for (const it of G) { const f = it.col[1] / (0.46 ** 2.2); assert.ok(f > 0.97 - 1e-9 && f < 1.03 + 1e-9, `grass tone ${f}`); }
  // 이웃 줄(z 1 m 차) 같은 x 범위 판끼리 같은 6 m 묶음이면 같은 색
  const byZ = new Map(); for (const it of G) { const k = it.z.toFixed(2); (byZ.get(k) || byZ.set(k, []).get(k)).push(it); }
  for (const it of G) { const nx = byZ.get((it.z + 1).toFixed(2)) || []; for (const q of nx) { if (Math.abs(q.x - it.x) > 0.5 || Math.floor(q.z / 6) !== Math.floor(it.z / 6)) continue; N.rowPairs++; if (JSON.stringify(q.col) === JSON.stringify(it.col)) N.rowsSame++; } }
  const out = SP.place({ ...ctx, smooth: true, lamps: true }), st = SP.placeSteps.last;
  assert.deepEqual(SP.place({ ...ctx, smooth: true, lamps: true }), out, 'deterministic');
  const heads = out.filter(it => it.lh), parks = BY.get(`${c.tx},${c.tz}`);
  assert.equal(heads.length, st.lamps);
  N.parks += parks.length; N.lamps += st.lamps;
  for (const pk of parks) {
    const mine = heads.filter(h => sp.pip(h.x, h.z, pk.ring) || Math.hypot(h.x - pk.x, h.z - pk.z) < 1);
    if (pk.A >= 600 && pk.ring.length >= 6) { if (mine.length) N.lit++; assert.ok(mine.length <= Math.ceil(pk.A / 350), 'lamp cap'); }
    if (pk.x === shot[0] && pk.z === shot[1]) res.shotLamps = mine.length;
  }
  for (const h of heads) {
    const post = out.find(it => it.s[0] === 0.14 && Math.hypot(it.x - h.x, it.z - h.z) < 0.6 && Math.abs(it.y + it.s[1] / 2 - (h.y + 0.15)) < 0.05);
    assert.ok(post, 'head on a post');
    assert.ok(!inB(post.x, post.z) && !rd(post.x, post.z, 0.3, 6), 'post clear of buildings and roads');
    const pk = parks.find(p => sp.pip(post.x, post.z, p.ring)); assert.ok(pk, 'post inside a park');
    assert.ok([[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].every(([a, b]) => sp.pip(post.x + a, post.z + b, pk.ring)), '2.5 m inside the ring');
    assert.ok(pk.props.every(q => Math.hypot(q[1] - post.x, q[2] - post.z) >= 2.5 - 1e-9), 'clear of park props');
  }
}
assert.ok(N.rowPairs > 50 && N.rowsSame === N.rowPairs, `smooth rows ${N.rowsSame}/${N.rowPairs}`);
assert.ok(N.lit >= 3 && res.shotLamps >= 4, `lit parks ${JSON.stringify(N)} shot ${res.shotLamps}`);
// 4. 런타임
const cc = new ChunkCollider(); for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = byKey.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`); if (c) yield* c.roadSegs; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) }, addTrees: () => () => {} });
const scene = new THREE.Scene(), uGlow = { value: 0 }, src = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShaderMaterial({ uniforms: { uGlow } }));
src.name = 'streetlight-pools'; scene.add(src);
const layer = SP.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: O, chunks: {} } }, SMALL_PARKS);
const p0 = { x: shot[0], y: 0, z: shot[1] };
for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p0); await new Promise(r => setImmediate(r)); }
const lit = layer.items.filter(it => it.lh).length;
assert.ok(layer.mesh.count === layer.items.length && lit >= 4 && layer.heads && !layer.heads.visible, `runtime ${layer.mesh.count} ${layer.items.length} lamps ${lit}`);
uGlow.value = 1; layer.update(1 / 60, p0);
assert.ok(layer.heads.visible && layer.heads.count === lit && layer.heads.material.emissiveIntensity > 1 && layer.pools?.material === src.material && layer.pools.visible && layer.pools.count === lit, 'lamps glow at night with pools');
const rt = { boxes: layer.mesh.count, lamps: lit, pools: layer.pools.count };
layer.dispose(); scene.remove(src);
assert.equal(scene.children.length, 0, 'dispose');
console.log('[PASS] regional-park-lamps', JSON.stringify({ ...N, ...res, runtime: rt }));
process.exit(0);
