// [BLDG-D] gpu-a shots-1214-h 수원 4: 팔달문시장 아케이드(37.2762,127.0180)에 좌판,물건이 없고 밤에 속이 어두움 검사 (node tests/regional-market-arcade-stalls.mjs)
//   public/props/market-streets.js arcadeStalls 옵션(런타임 create는 ARCADE_STALLS = 수원 팔달문시장 및 지역별 좌판): market-arcades.js 지붕 칸마다 좌판 + 물건, 칸 2개마다 매단 등(t: 2), 밤 층(등 발광 + 웅덩이)
//  1. 옵션 없음: 팔달문 3×3 배치에 t: 2, rec.under 없음(예전과 같음). 수원 팔달문시장 포함
//  2. 옵션: 결정적, 쏜 자리 40 m 안 좌판 6+, 등 4+, 좌판마다 가운데,네 모서리가 건물 밖이고 지붕 칸 안(가로 반폭 안, 골목 1.6 m 안), 좌판 위 물건 2 ~ 3, 물건 바닥 = 좌판 윗면
//     등 = 지붕 칸 가운데 처마 − 0.45 m, 등 수 = 칸 수 절반(올림), 좌판 수 ≤ 칸 × 2, 칸 폭 < 4.4 m엔 좌판 없음
//  3. 런타임(create): 낮(uGlow 0)엔 메시 2개 그대로, 밤(streetlight-pools uGlow 1)엔 market-arcade-lamps(등 수, 발광 = 1.2)와 웅덩이(같은 재질), 좌판,물건은 상자 메시(t: 2는 안 그림), dispose 뒤 장면 빔
import { MARKETS as VISITS } from '../public/markets/list.js';
import { table, MENU } from '../public/markets/mangwon-eat.js';
import { isOpen } from '../public/markets/mangwon-plan.js';
import { makeKit } from '../public/visit/kit.js';
import { counter } from '../public/markets/busan.js';
import { SHEETS, dress, stand } from '../public/markets/mangwon-shops.js';
import { maker } from '../public/markets/kit/build.js';
import { loadTable } from '../public/markets/kit/sheets.js';
import { MARKETS } from '../public/props/market-arcades.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { ChunkCollider } from '../src/streamer.js';
import { pathToFileURL } from 'node:url';
import { facesFromShop } from '../src/projecting-signs.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const { FOOD_DATA } = await import('../public/journey/food-data.js');
const KR = 'public/korea', stops = [];
for (const f of fs.readdirSync(KR).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) for (const s of JSON.parse(fs.readFileSync(path.join(KR, f), 'utf8'))) stops.push([s[0] / 10, s[1] / 10, String(s[4] || '').replace(/\s+/g, '')]);
const foodM = [];
JSON.stringify(FOOD_DATA).replace(/\["([^"]*시장)","m",(3\d\.\d+),(12\d\.\d+)/g, (_, n, la, lo) => { foodM.push([n.replace(/\s+/g, ''), +la, +lo]); return ''; });
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
const SITES = [['suwon-paldalmun', 37.2762, 127.0180], ...MARKETS.filter(m => m[4]?.goods)].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return { id, x, z, TX: Math.floor(x / CHUNK_SIZE), TZ: Math.floor(z / CHUNK_SIZE), raws: [] }; });

const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const st = SITES[0];
for (const site of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const ch = await kr.buildChunk(site.TX + dx, site.TZ + dz); site.raws.push({ tx: site.TX + dx, tz: site.TZ + dz, buf: ch.raw }); }
globalThis.fetch = origFetch;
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
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, hash: sp.hash, facesFromShop };
const MSmod = await import('../public/props/market-streets.js'), MS = MSmod.make(L), MA = MS.A;
const mk = MA.circlesOf({ manifest });

for (const st of SITES.slice(1)) {
  const H = (x, z) => 0.002 * (x - st.x) + 0.001 * (z - st.z);
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const ua = mk.filter(m => m.id === st.id);

  const { site } = await VISITS.find(v => v[0] === 'market-' + st.id)[4]();
  await Promise.all(SHEETS.map(loadTable));
  const anchors = [], trades = new Set();
  let triangles = 0;
  const total = { cells: 0, lamps: 0, stalls: 0, goods: 0 };
  for (const c of st.built) {
    const ctx = { tx: c.tx, tz: c.tz, roads, bAt, rd, H, mk, arcadeStalls: ua };
    // Chungmu shares a tile with existing stalls around Jagalchi.
    const base = MS.place({ ...ctx, arcadeStalls: [] });
    const placed = MS.place(ctx), counts = MS.placeSteps.last.under;
    assert.deepEqual(placed.slice(0, base.length), base);
    const out = placed.slice(base.length);
    if (!counts) continue;
    assert.deepEqual(MS.place(ctx), placed);
    for (const key in total) total[key] += counts[key];
    for (const item of out) assert.ok([item.x, item.y, item.z, ...item.s].every(Number.isFinite));
    const counters = out.filter(i => i.s[0] === 2.6);
    assert.equal(counters.length, counts.stalls);
    const shops = out.filter(i => i.shop).map(i => i.shop);
    assert.equal(shops.length, counts.stalls);
    for (const anchor of shops) {
      anchors.push(anchor);
      assert.equal(anchor.type, site.type);
      const { q, P } = counter(site, anchor), seller = stand(q, P);
      trades.add(q.trade);
      for (const e of [-1.26, 0, 1.26]) assert.ok(!rd(...P.at(e, 1.4), 0, 5), q.id + ' road');
      assert.ok(!inB(seller.x, seller.z), q.id + ' seller');
      assert.ok(!inB(...P.at(0, 1.9)), q.id + ' customer');
      for (const open of [true, false]) {
        const m = maker(anchor, SHEETS);
        dress(m, q, P, { open });
        assert.ok(m.triangles > 0);
        if (open) triangles += m.triangles;
      }
    }
    assert.equal(out.filter(i => i.s[0] === 2.88).length, 2 * counts.stalls);
    for (const i of counters) {
      assert.ok(!inB(i.x, i.z));
      for (const e of [-1.3, 1.3]) for (const d of [-0.45, 0.45]) {
        const x = i.x + Math.cos(i.yaw) * e + Math.sin(i.yaw) * d;
        const z = i.z - Math.sin(i.yaw) * e + Math.cos(i.yaw) * d;
        assert.ok(!inB(x, z), st.id);
      }
    }
    const pieces = { snacks: 8, fish: 5, produce: 4 }[ua[0].stall.display];
    assert.equal(out.length, 3 * (counts.stalls + counts.lamps) + pieces * counts.goods);
    assert.equal(out.filter(i => i.t === 2 && i.s[2] === ua[0].stall.lamp).length, counts.lamps);
  }
  assert.ok(total.cells >= 15 && total.stalls >= 4 && total.lamps >= 8, st.id);
  assert.ok(total.goods >= 2 * total.stalls);
  assert.equal(new Set(anchors.map(a => a.id)).size, total.stalls);
  assert.ok(trades.size >= 4);
  // Pay once on foot. A stale order must not debit a player after closing.
  const prev = globalThis.__game, save = globalThis.__god, paid = [];
  const a = counter(site, anchors[0]), [x, z] = a.P.at(0, 1.9);
  const player = { mode: 'walk', pos: { x, z } };
  let hour = 13;
  globalThis.__god = { s: {}, sv() {} };
  globalThis.__game = { st: player, clockH: () => hour, heightAt: () => 0, surfaceAt: () => 0,
    ensureQuests: async () => ({ stats: () => ({ won: 20000 }), addWon: n => paid.push(n) }) };
  const kit = makeKit({ THREE, scene: new THREE.Scene(), place: { id: 'market-' + st.id } });
  const orders = table(kit, [a], () => null);
  try {
    const out = [];
    orders.near(x, z, out, q => isOpen(q, hour, 3));
    assert.equal(out[0].s, a.q.id);
    const pending = out[0].run();
    hour = 3;
    await pending;
    assert.deepEqual(paid, []);
    hour = 13;
    await out[0].run();
    assert.deepEqual(paid, [-a.q.price]);
    if (MENU[a.q.trade]) assert.ok(player.seat);
    else assert.equal(kit.kept.bag[a.q.trade], 1);
  } finally {
    orders.dispose();
    kit.clear();
    globalThis.__game = prev;
    globalThis.__god = save;
  }
  console.log(st.id, total, trades.size, 'trades', triangles, 'close triangles');
}

const H = (x, z) => 0.002 * (x - st.x) + 0.001 * (z - st.z);
const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
const inB = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
const ua = mk.filter(m => m.id === 'suwon-paldalmun');
// 1
assert.deepEqual(MSmod.ARCADE_STALLS, ['suwon-paldalmun', ...mk.filter(m => m.stall).map(m => m.id)]);
const all = [], res = { cells: 0, stalls: 0, goods: 0, lamps: 0 };
for (const c of st.built) {
  const ctx = { tx: c.tx, tz: c.tz, roads, bAt, rd, H, mk };
  const plain = MS.place(ctx);
  assert.ok(!plain.some(it => it.t === 2) && !MS.placeSteps.last.under, 'no option: no arcade stalls');
  // 2
  const items = MS.place({ ...ctx, arcadeStalls: ua }), U = MS.placeSteps.last.under;
  assert.deepEqual(MS.place({ ...ctx, arcadeStalls: ua }), items, 'deterministic');
  const roofs = MA.place({ tx: c.tx, tz: c.tz, roads, bAt, H, mk: ua }).filter(i => i.t === 0);
  const extra = items.slice(plain.length);
  assert.deepEqual(items.slice(0, plain.length), plain, 'option only appends');
  if (!roofs.length) { assert.equal(extra.length, 0); continue; }
  const lamps = extra.filter(i => i.t === 2), stalls = extra.filter(i => i.t === 0 && i.s[0] === 2.6), goods = extra.filter(i => i.t === 0 && i.s[0] !== 2.6);
  assert.equal(lamps.length, Math.ceil(roofs.length / 2), 'a lamp every second roof cell');
  assert.ok(stalls.length <= roofs.length * 2 && extra.length === lamps.length + stalls.length + goods.length);
  for (const [k, l] of lamps.entries()) { const r = roofs[k * 2]; assert.ok(Math.hypot(l.x - r.x, l.z - r.z) < 1e-9 && Math.abs(l.y - (r.y - 0.45)) < 1e-9, 'lamp hangs under the cell eave'); }
  const local = (it, r) => { const dx = it.x - r.x, dz = it.z - r.z; return [dx * Math.cos(r.yaw) - dz * Math.sin(r.yaw), dx * Math.sin(r.yaw) + dz * Math.cos(r.yaw)]; };
  for (const s0 of stalls) {
    const r = roofs.find(r => { const [u, v] = local(s0, r); return Math.abs(v) < 1.6 && Math.abs(u) < r.s[0] / 2; });
    assert.ok(r && r.s[0] >= 4.4, 'stall inside a wide roof cell');
    const ly = s0.yaw, ex = Math.sin(ly), ez = Math.cos(ly);
    for (const [e, o] of [[0, 0], [-1.3, -0.45], [-1.3, 0.45], [1.3, -0.45], [1.3, 0.45]]) assert.ok(!inB(s0.x + Math.cos(ly) * e + ex * o, s0.z - Math.sin(ly) * e + ez * o), 'stall corners outside buildings');
    const top = s0.y + 0.375, on = goods.filter(g => Math.hypot(g.x - s0.x, g.z - s0.z) < 1.1 && Math.abs(g.y - g.s[1] / 2 - top) < 1e-9);
    assert.ok(on.length >= 2 && on.length <= 3, `goods on the stall ${on.length}`);
  }
  assert.equal(goods.length, stalls.reduce((a, s0) => a + goods.filter(g => Math.hypot(g.x - s0.x, g.z - s0.z) < 1.1).length, 0), 'every goods box on a stall');
  for (const k of Object.keys(res)) res[k] += U[k];
  all.push(...extra);
}
const nearS = all.filter(i => i.t === 0 && i.s[0] === 2.6 && Math.hypot(i.x - st.x, i.z - st.z) < 40).length, nearL = all.filter(i => i.t === 2 && Math.hypot(i.x - st.x, i.z - st.z) < 40).length;
assert.ok(nearS >= 6 && nearL >= 4, `shot spot: ${nearS} stalls, ${nearL} lamps within 40 m`);
// 3
const cc = new ChunkCollider();
for (const c of st.built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = st.built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
globalThis.document = { baseURI: pathToFileURL(path.resolve('public') + '/').href, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
const rt = {};
for (const glow of [0, 1]) {
  const scene = new THREE.Scene(), pm = new THREE.ShaderMaterial({ uniforms: { uGlow: { value: glow } } }), src = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pm);
  src.name = 'streetlight-pools'; src.renderOrder = 3; scene.add(src);
  const layer = MS.create({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: H, manifest: { origin: O, chunks: {} } });
  const pp = { x: st.x, y: 0, z: st.z };
  for (let f = 0; f < 4000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  layer.update(1 / 60, pp);
  const { heads, pools, lit } = layer.lamps, near = lit.filter(i => Math.hypot(i.x - st.x, i.z - st.z) < 40).length;
  assert.equal(layer.meshes.map(m => m.name).join(), 'market-streets,market-streets-text');
  assert.ok(near >= 4, `runtime lamps near the spot ${near}`);
  if (!glow) assert.ok(!heads && !scene.getObjectByName('market-arcade-lamps'), 'day: no lamp mesh');
  else {
    assert.ok(heads && heads.parent === scene && heads.count === lit.length && heads.visible && Math.abs(heads.material.emissiveIntensity - 1.2) < 1e-9, 'night lamps lit');
    assert.ok(pools && pools.material === pm && pools.count > 0 && pools.count <= heads.count && pools.visible && pools.renderOrder === 3, 'night pools');
  }
  rt[glow] = { boxes: layer.meshes[0].count, lamps: heads?.count || 0, pools: pools?.count || 0 };
  layer.dispose(); scene.remove(src);
  assert.equal(scene.children.length, 0, 'dispose');
}
console.log('[PASS] regional-market-arcade-stalls', JSON.stringify({ ...res, nearStalls: nearS, nearLamps: nearL, runtime: rt }));
process.exit(0);
