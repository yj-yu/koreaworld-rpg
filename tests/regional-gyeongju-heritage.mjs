// [BLDG-D] gpu-a shots-1214-e 경주,포항: 1 대릉원(35.8385,129.2120) 봉분 자리가 넓은 맨 땅, 2 황리단길이 상가 거리로 안 보임, 3 20시 경주 한옥 캄캄, 4 영일대(36.0570,129.3780에서 90°) 안 보임
//   public/props/heritage-sites.js(고분 봉분, 바다 누각 + 다리, hanok-lanes.js create가 같이 만듦), public/props/hanok-lanes.js(경주 황남,교촌 히어로 구역 + 한옥 상가 앞면),
//   자료 public/props/heritage-data.js(scripts/bake-heritage-sites.mjs, OSM ODbL), world-static heroLandmarks 'pohang-yeongildae'
//  1. 자료: bake --check, 글 없음, 고분 ≥ 50(유한, a ≥ b ≥ 3, 높이 1.2 ~ 23), 쏜 자리 200 m 안 ≥ 8, 상가 점 ≥ 100, 영일대 바닥 4점 + 다리 선
//  2. 고분 배치(워커 빌드): 결정적, 놓인 봉분 ≥ 50 그리고 쏜 자리 200 m 안 ≥ 8, 바닥 ≤ 테두리 8점,가운데 지반 − SINK, 꼭대기 = 가운데 지반 + h, 가운데,0.6 반경 8점이 건물,길 밖
//  3. 한옥 상가(히어로 모드 + shops): shops 없는 결과가 앞부분 그대로, 앞면 ≥ 40, 앞면마다 상가 점 SHOP_D + 폭/2 안, 기둥이 집,건물 밖, 불빛 lh 수 = 앞면 수 + 등롱, 앞면끼리 3.5 m 이상
//  4. 영일대: 히어로 배제를 켠 청크엔 워커 상자 없음(다른 건물 그대로), 누각 꼭대기 = 지반 + PLINTH + 11.35(± 0.5), 기둥이 바닥 사각 + 1 m 안, 다리가 물가에서 누각까지, 등 ≥ 20
//  5. 런타임(o.hanokHeroes): 경주 구역 청크엔 히어로 모드만(일반 담 중복 없음: 같은 자리 담 상자 없음), 등롱 밤에만, 고분 메시 tumuli, 누각 sea-pavilions + 밤 등, dispose 뒤 장면 비움
import assert from 'node:assert/strict';
import { checkPackedLanes } from './helpers/packed-hanok.mjs';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { GYEONGJU_HERO_QUARTERS, SHOP_D, SHOP_W } from '../public/props/hanok-lanes.js';
import { TUMULI, SHOPS, PAVILIONS } from '../public/props/heritage-data.js';
import { DOME, SINK, PLINTH } from '../public/props/heritage-sites.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
// 구역 원(황남, 교촌) + 대릉원 쏜 자리 + 영일대가 닿는 청크와 이웃
const GQ = GYEONGJU_HERO_QUARTERS, [DX, DZ] = toXZ(35.8385, 129.2120);
const circles = [...GQ.map(([, la, lo, r]) => [...toXZ(la, lo), r]), [DX, DZ, 250], [...toXZ(36.0616, 129.3830), 120]];
const siteKeys = new Set();
for (const [x, z, r] of circles) for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) siteKeys.add(`${tx},${tz}`);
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
  globalThis.__wself = globalThis.self;
  for (const r of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.push({ ...r, coll: last.coll, roadSegs: last.roadSegs }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }


const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, hash: sp.hash, run: sp.run, ring: sp.ring, edge: sp.edge, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg };
const HL = (await import('../public/props/hanok-lanes.js')).make(L), HS = (await import('../public/props/heritage-sites.js')).make(L);
const LM = JSON.parse(fs.readFileSync('public/data/landmarks-meta.json', 'utf8')), ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const res = {};
// 1
execFileSync(process.execPath, ['scripts/bake-heritage-sites.mjs', '--check'], { stdio: 'pipe' });
{ const t = fs.readFileSync('public/props/heritage-data.js', 'utf8'); assert.ok(!/[가-힣]/.test(t.slice(t.indexOf('export const'))), 'no text in the data'); }
assert.ok(TUMULI.length >= 50 && TUMULI.every(t => t.length === 6 && t.every(Number.isFinite) && t[2] >= t[3] && t[3] >= 3 && t[5] >= 1.2 && t[5] <= 23), 'tumuli data');
const nearShot = T => T.filter(t => Math.hypot(t[0] - DX, t[1] - DZ) < 200).length;
assert.ok(nearShot(TUMULI) >= 8, `tumuli near the shot ${nearShot(TUMULI)}`);
assert.ok(SHOPS.length / 3 >= 100 && SHOPS.every(Number.isFinite), 'shops data');
const [pv] = PAVILIONS; assert.ok(pv[0] === 'yeongildae' && pv[1].length === 8 && pv[2].length >= 4, 'yeongildae data');
// 2
const byKey = new Map(built.map(c => [`${c.tx},${c.tz}`, c]));
const ctxOf = c => {
  const nb = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = byKey.get(`${c.tx + a},${c.tz + b}`); if (q) nb.push(q); }
  const blds = nb.flatMap(q => q.coll.filter(b => sp.isBldg(b) && b.pts)), roads = nb.flatMap(q => q.roadSegs || []);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const ox = c.tx * 500, oz = c.tz * 500, H = (x, z) => 0.003 * (x - ox) - 0.002 * (z - oz) + 0.5 * Math.sin(x * 0.05) * Math.cos(z * 0.04);
  return { tx: c.tx, tz: c.tz, bAt, rd, H, roads, coll: c.coll, blds };
};
const tum = [];
for (const c of built) {
  if (!siteKeys.has(`${c.tx},${c.tz}`)) continue;
  const ctx = ctxOf(c), out = HS.tumuli(ctx);
  assert.deepEqual(HS.tumuli(ctx), out, 'deterministic');
  const inB = (x, z) => ctx.bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  for (const it of out) {
    const t = TUMULI.find(q => q[0] === it.x && q[1] === it.z), [, , a, b, yd, h] = t, yaw = yd * Math.PI / 180, c0 = Math.cos(yaw), s0 = Math.sin(yaw);
    const at = (u, v, k) => [it.x + (c0 * u * a + s0 * v * b) * k, it.z + (-s0 * u * a + c0 * v * b) * k], R8 = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
    assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite) && it.s[0] === a && it.s[2] === b && it.col[1] > it.col[0], 'finite grass mound');
    assert.ok(R8.every(([u, v]) => it.y <= ctx.H(...at(u, v, 1)) - SINK + 1e-9) && it.y <= ctx.H(it.x, it.z) - SINK + 1e-9, 'base under the rim');
    assert.ok(Math.abs(it.y + it.s[1] - (ctx.H(it.x, it.z) + h)) < 1e-9, 'top = ground + h');
    assert.ok(!inB(it.x, it.z) && !ctx.rd(it.x, it.z, 0.3, 6) && R8.every(([u, v]) => { const [x, z] = at(u, v, 0.6); return !inB(x, z) && !ctx.rd(x, z, 0.3, 6); }), 'clear of buildings and roads');
    tum.push(it);
  }
}
const tShot = tum.filter(t => Math.hypot(t.x - DX, t.z - DZ) < 200).length;
assert.ok(tum.length >= 50 && tShot >= 8, `tumuli placed ${tum.length}, near the shot ${tShot}`);
Object.assign(res, { tumuli: tum.length, tumuliNearShot: tShot, tumuliData: TUMULI.length });
// 3
const hero = HL.heroesOf(O, ws, LM);
const gq = hero.Q.filter(q => q.id !== 'jeonju');
assert.ok(gq.length === 2 && hero.houses.length >= 900, `Gyeongju hero quarters ${gq.length}, houses ${hero.houses.length}`);
const pipF = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const inHero = (x, z) => hero.houses.some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pipF(x, z, b.pts));
const excluded = o => { let cx = 0, cz = 0; const m = o.pts.length / 2; for (let i = 0; i < o.pts.length; i += 2) { cx += o.pts[i]; cz += o.pts[i + 1]; } return hero.ex.some(P => pipF(cx / m, cz / m, P)); };
const S = { shops: 0, lanterns: 0, lanes: 0 }, fronts = [];
for (const c of built) {
  if (!siteKeys.has(`${c.tx},${c.tz}`)) continue;
  const ctx = ctxOf(c), base = HL.place({ ...ctx, hero }), out = HL.place({ ...ctx, hero, shops: SHOPS }), st = HL.placeSteps.last;
  assert.deepEqual(out.slice(0, base.length), base, 'shops only append');
  assert.deepEqual(HL.place({ ...ctx, hero, shops: SHOPS }), out, 'deterministic');
  S.shops += st.shops; S.lanterns += st.lanterns; S.lanes += st.lanes;
  const add = out.slice(base.length), inB = (x, z) => inHero(x, z) || ctx.bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts) && !excluded(o));
  assert.equal(add.filter(it => it.lh).length, 2 * st.shops, 'one glow pane and one lantern per front');
  for (const it of add) {
    assert.ok([it.x, it.y, it.z, it.yaw, it.p || 0, ...it.s, ...it.col].every(Number.isFinite) && it.s.every(v => v > 0), 'finite');
    if (it.s[0] === 0.2 && it.s[1] === 2.5) assert.ok(!inB(it.x, it.z), 'shop post outside houses and buildings');
  }
  for (const [x, z] of st.shopAt) {
    let d = Infinity; for (let i = 0; i < SHOPS.length; i += 3) d = Math.min(d, Math.hypot(SHOPS[i] - x, SHOPS[i + 1] - z));
    assert.ok(d <= SHOP_D + SHOP_W / 2 + 0.2, `front near a shop point (${d.toFixed(1)} m)`);
    fronts.push([x, z]);
  }
}
for (let i = 0; i < fronts.length; i++) for (let j = i + 1; j < fronts.length; j++) assert.ok(Math.hypot(fronts[i][0] - fronts[j][0], fronts[i][1] - fronts[j][1]) >= 3.5 - 1e-6, 'fronts 3.5 m apart');
assert.ok(S.shops >= 40 && S.lanterns >= 100, `Gyeongju shops ${JSON.stringify(S)}`);
Object.assign(res, { gyeongju: S });
// 4
const [YX, YZ] = (() => { let x = 0, z = 0; for (let i = 0; i < 8; i += 2) { x += pv[1][i]; z += pv[1][i + 1]; } return [x / 4, z / 4]; })();
{
  const D = await import('../src/districts.js'), h = ws.heroLandmarks.find(l => l.id === 'pohang-yeongildae');
  assert.ok(h && h.kr === 1 && h.est === 1 && h.exclusionPoly?.length === 4, 'yeongildae hero entry');
  D.setSeoulHeroLandmarks(ws.heroLandmarks);
  const f0 = globalThis.fetch; globalThis.fetch = async url => { const s = String(url);
    if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
    if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
    const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
    return new Response(null, { status: 404 }); };
  const tx = Math.floor(YX / 500), tz = Math.floor(YZ / 500), c0 = byKey.get(`${tx},${tz}`), bl = q => q.coll.filter(o => o.pts && !o.bx && !o.ledge && !o.tank);
  let n1, there;
  try {
    const kr2 = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr2.readyP;
    globalThis.self = globalThis.__wself;
    const buf = (await kr2.buildChunk(tx, tz)).raw; last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: buf.slice(0) } });
    n1 = bl(last).length; there = bl(last).filter(o => sp.pip(YX, YZ, o.pts)).length;
  } finally { globalThis.fetch = f0; delete globalThis.self; delete globalThis.__wself; D.setSeoulHeroLandmarks([]); }
  assert.ok(bl(c0).some(o => sp.pip(YX, YZ, o.pts)), 'worker box there without the hero');
  assert.equal(there, 0, 'worker box excluded');
  assert.equal(bl(c0).length - n1, 1, 'only that building goes');
  const ctx = ctxOf(c0), out = HS.pavilion(ctx), st = HS.pavilionSteps.last, g = ctx.H(YX, YZ);
  assert.deepEqual(HS.pavilion(ctx), out, 'deterministic');
  assert.ok(out.every(it => [it.x, it.y, it.z, it.yaw, it.p || 0, ...it.s, ...it.col].every(Number.isFinite) && it.s.every(v => v > 0)), 'finite');
  const top = Math.max(...out.map(it => it.y + it.s[1] / 2));
  assert.ok(Math.abs(top - (g + PLINTH + 11.35)) < 0.5 && top - g > 10 && top - g < 16, `pavilion top ${(top - g).toFixed(2)} m`);
  const cols = out.filter(it => it.s[0] >= 0.4 && it.s[0] <= 0.45 && it.s[1] >= 3.4 && it.s[2] === it.s[0]);
  assert.ok(cols.length === st.columns && cols.every(it => sp.pip(it.x, it.z, pv[1]) || [0, 2, 4, 6].some(i => Math.hypot(it.x - pv[1][i], it.z - pv[1][i + 1]) < 1.5)), 'columns on the footprint');
  const [bx0, bz0] = pv[2], [bx1, bz1] = pv[2].slice(-2), deck = out.filter(it => it.s[2] === 3 && it.s[1] === 0.35);
  assert.ok(deck.length === st.bridge && deck.length >= 20, `bridge deck ${deck.length}`);
  const dd = (x, z) => Math.min(...deck.map(it => Math.hypot(it.x - x, it.z - z)));
  assert.ok(dd(bx0, bz0) < 3 && dd(bx1, bz1) < 3, 'deck from the shore to the pavilion');
  assert.ok(st.lamps >= 20 && out.filter(it => it.lh).length === st.lamps, `lamps ${st.lamps}`);
  Object.assign(res, { yeongildae: { ...st, top: +(top - g).toFixed(2) } });
}
// 5
const cc = new ChunkCollider();
for (const c of built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
function* ways(x, z) { const c = byKey.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`); if (c) yield* c.roadSegs; }
const streamerOf = () => ({ root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } });
const scene = new THREE.Scene(), srcMat = new THREE.ShaderMaterial({ uniforms: { uGlow: { value: 0 } } }), srcMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), srcMat);
srcMesh.name = 'streetlight-pools'; scene.add(srcMesh);
const layerOptions = () => ({ scene, streamer: streamerOf(), coll: cc, isLowSpec: () => false, heightAt: () => 0, manifest: { origin: O, chunks: {} } });
const layer = HL.create({ ...layerOptions(), hanokHeroes: hero });
const settle = async p => { for (let f = 0; f < 6000 && (f < 10 || layer.busy || layer.heritage.busy || (!layer.items.length && f < 600)); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); } };
const [hx, hz] = toXZ(35.8368, 129.2112);
await settle({ x: hx, y: 0, z: hz });
const expected = layer.items.slice();
const lit = layer.items.filter(it => it.lh).length, wallKey = new Map();
for (const it of layer.items) if (it.s[0] === 0.45) { const k = `${it.x.toFixed(2)},${it.z.toFixed(2)}`; wallKey.set(k, (wallKey.get(k) || 0) + 1); }
assert.ok([...wallKey.values()].every(n => n === 1), 'no doubled wall pieces (plain quarter dropped)');
assert.ok(layer.mesh.count === layer.items.length - lit && lit >= 100 && !layer.heads.visible, `runtime boxes ${layer.mesh.count} items ${layer.items.length} lanterns ${lit}`);
const tm = scene.getObjectByName('tumuli');
assert.ok(tm && tm.count >= 8, `tumuli mesh ${tm?.count}`);
srcMat.uniforms.uGlow.value = 1; layer.update(1 / 60, { x: hx, y: 0, z: hz });
assert.ok(layer.heads.visible && layer.heads.count === Math.min(lit, 1200), 'lanterns and shop windows glow at night');
const rt = { boxes: layer.mesh.count, lit, tumuli: tm.count };
srcMat.uniforms.uGlow.value = 0;
await settle({ x: YX, y: 0, z: YZ });
const pm = scene.getObjectByName('sea-pavilions'), ph = scene.getObjectByName('sea-pavilion-lamps');
assert.ok(pm && pm.count > 100 && !ph.visible, `pavilion mesh ${pm?.count}`);
srcMat.uniforms.uGlow.value = 1; layer.update(1 / 60, { x: YX, y: 0, z: YZ });
assert.ok(ph.visible && ph.count >= 20 && ph.material.emissiveIntensity > 1 && ph.material instanceof THREE.MeshLambertMaterial, `pavilion lamps ${ph.count}`);
Object.assign(rt, { pavilion: pm.count, pavilionLamps: ph.count });
layer.dispose();
assert.deepEqual(scene.children, [srcMesh], 'dispose');
await checkPackedLanes(L, layerOptions(), { x: hx, y: 0, z: hz }, ws, LM, /^palace-kr-hanok-(?:gyochon|hwangnam)-/, expected);
assert.deepEqual(scene.children, [srcMesh], 'packed layer dispose');
console.log('[PASS] regional-gyeongju-heritage', JSON.stringify(res), '| runtime', JSON.stringify(rt));
process.exit(0);
