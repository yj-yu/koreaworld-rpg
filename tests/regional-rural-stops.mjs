// 지방 마을 버스정류장(public/props-ext/korea-stops.js v 표시 + public/props/rural-stops.js) 검사, 실제 public/korea/bs_*.json 타일
//  1. korea-stops: 화순 읍내와 외딴 정류장 둘레에서 넘긴 xs마다 v = 1 ⇔ 모든 bs_ 타일 정류장 중 400 m 안이 자기 포함 2곳 이하(따로 다시 셈), 읍내는 v 없는 정류장이 대부분, 목록 길이는 전과 같음(모든 정류장 그대로)
//  2. src/props/bus-stops.js: v 정류장엔 서울식 유리 쉘터 없음, v 없는 정류장은 그대로(쉘터 수 = v 없는 반경 안 정류장 수)
//  3. rural-stops: v 정류장마다 마을 쉘터 상자 15개(바닥,기둥 4,지붕,뒷벽,옆벽 2,의자,의자 다리 2,표지 기둥,판,띠), 뒷벽은 정류장 쪽(−tz, tx), 지붕은 길 쪽이 높음,
//     표지 판은 길 쪽 앞, 번들 밖 소품 메시 이름(school-yards, civic-sites, church-lights, town-fronts, roof-life, metal-roofs, shop-fronts, apt-blocks, rural-stops),
//     바닥 윗면 = 최고 지반 + 0.15, 반경 420 m(저사양 280 m), xsV가 바뀌면 다시 놓음, dispose. 번들 URL 적재: game.streetPoles.life
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const BASE = pathToFileURL(path.resolve('public') + '/').href;
globalThis.document = { baseURI: BASE, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4), width: 1 }) }), width: 0, height: 0, style: {} }) };
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url), i = s.indexOf('/public/');
  const fp = i >= 0 ? decodeURIComponent(s.slice(i + 1).replace(/^file:\/\//, '')) : null;
  if (!fp || !fs.existsSync(fp)) return { ok: false, status: 404, json: async () => null };
  return { ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(fp, 'utf8')) };
};
const tick = async (n = 20) => { for (let k = 0; k < n; k++) await new Promise(r => setImmediate(r)); };
// 모든 bs_ 타일(전역) 정류장
const ALL = [];
for (const f of fs.readdirSync('public/korea').filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) for (const s of JSON.parse(fs.readFileSync('public/korea/' + f, 'utf8'))) ALL.push([s[0] / 10, s[1] / 10]);
const count400 = (x, z) => ALL.filter(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 160000).length;

const { createKoreaStops } = await import('../public/props-ext/korea-stops.js');
// 1. 화순 읍내 + 외딴 정류장(타일 안 400 m 이웃 ≤ 2인 첫 정류장)
const [hx, hz] = toXZ(35.0645, 126.9866);
const tileOf = (x, z) => Math.floor(x / 16000) + '_' + Math.floor(z / 16000);
const lone = JSON.parse(fs.readFileSync(`public/korea/bs_${tileOf(hx, hz)}.json`, 'utf8')).map(s => [s[0] / 10, s[1] / 10]).find(([x, z]) => count400(x, z) <= 2 && Math.hypot(x - hx, z - hz) > 3000);
assert.ok(lone, 'an isolated stop in the Hwasun tile');
const scene = { userData: {} };
const ks = createKoreaStops(scene);
const runAt = async (x, z) => { for (let k = 0; k < 6; k++) { ks.update(x, z); await tick(); } ks.update(x + 700, z); await tick(); ks.update(x, z); await tick(); return scene.userData.xs || []; };
let vN = 0, uN = 0;
const town = await runAt(hx, hz);
assert.ok(town.length >= 20, `Hwasun stops ${town.length}`);
for (const s of town) { assert.equal(!!s.v, count400(s.x, s.z) <= 2, `v flag = isolated (${s.name})`); s.v ? vN++ : uN++; }
assert.ok(uN > vN, `town stops mostly keep the city shelter (${uN} city, ${vN} village)`);
const rural = await runAt(...lone);
const rv = rural.filter(s => s.v);
for (const s of rural) assert.equal(!!s.v, count400(s.x, s.z) <= 2, 'v flag = isolated (rural)');
assert.ok(rv.length >= 1, `village stops near the lone stop ${rv.length}`);
const ver = scene.userData.xsV;

// 2. 서울식 쉘터는 v 없는 정류장만
const { createBusStops } = await import('../src/props/bus-stops.js');
{
  const sc = new THREE.Scene();
  sc.userData.xs = rural; sc.userData.xsV = 1;
  const bs = createBusStops({ scene: sc, graph: { busStops: [], edges: [] }, manifest: { origin: O }, heightAt: () => 0, coverAt: () => 0, isLowSpec: () => false,
    streamer: { hasTerrainAt: () => true, roadWaysAround: () => [], committedCount: 1 }, coll: { push: () => null }, streetlights: { lamps: [], version: 1 } });
  bs.update(1, { x: lone[0], z: lone[1] }, 'day');
  const inR = rural.filter(s => (s.x - lone[0]) ** 2 + (s.z - lone[1]) ** 2 < 420 * 420);
  assert.equal(bs.shelters.count, inR.filter(s => !s.v).length, 'Seoul-style shelters only at non-village stops');
  sc.userData.xs = town; sc.userData.xsV = 2;
  bs.update(1, { x: hx, z: hz }, 'day');
  assert.equal(bs.shelters.count, Math.min(160, town.filter(s => !s.v && (s.x - hx) ** 2 + (s.z - hz) ** 2 < 420 * 420).length), 'town shelters unchanged for non-village stops');
  bs.dispose();
}

// 3. 마을 쉘터
const sp = await import('../src/street-props.js');
const { make } = await import('../public/props/rural-stops.js');
const RS = make({ THREE, createStreetProps: sp.createStreetProps, mergeParts: sp.mergeParts, warm: sp.warm, run: sp.run });
const H = (x, z) => 20 + 0.03 * (x - lone[0]) + 0.02 * (z - lone[1]);
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
for (const s of rv) {
  const it = RS.placeStop(s, H), tl = Math.hypot(s.tx, s.tz), ux = s.tx / tl, uz = s.tz / tl, nx = -uz, nz = ux;
  assert.equal(it.length, 15, 'boxes per village shelter');
  const loc = o => [(o.x - s.x) * ux + (o.z - s.z) * uz, (o.x - s.x) * nx + (o.z - s.z) * nz];
  let hi = -Infinity; for (const [a, d] of [[0, 0], [-1.9, -1], [1.9, -1], [-1.9, 1], [1.9, 1]]) hi = Math.max(hi, H(s.x + ux * a + nx * d, s.z + uz * a + nz * d));
  const pad = it[0];
  assert.ok(near(pad.y + pad.s[1] / 2, hi + 0.15), 'pad top = highest ground + 0.15');
  const back = it.find(o => near(o.s[0], 3.2) && near(o.s[2], 0.04));
  assert.ok(loc(back)[1] > 0.5, 'back wall on the stop side (away from the road)');
  const roof = it.find(o => o.p);
  // 지붕 앞(길 쪽, 로컬 −z) 끝이 뒤보다 높음: 로컬 x축 회전 p > 0이면 +z 끝이 내려감
  assert.ok(roof.p > 0 && near(roof.yaw, Math.atan2(-uz, ux)), 'roof slopes down to the back');
  const plate = it.find(o => near(o.s[2], 0.6) && near(o.s[1], 0.45));
  assert.ok(loc(plate)[1] < -0.5 && loc(plate)[0] < -2, 'sign plate at the road side, upstream');
  assert.ok(near(plate.y, H(plate.x, plate.z) + 2.35), 'sign on its own ground');
  for (const o of it) assert.ok(Math.abs(loc(o)[0]) <= 2.4 && Math.abs(loc(o)[1]) <= 1.2, 'parts within the stop footprint');
}
// 런타임
async function runtime(low) {
  const sc = new THREE.Scene();
  sc.userData.xs = rural; sc.userData.xsV = ver;
  const layer = RS.create({ scene: sc, heightAt: H, isLowSpec: () => low });
  layer.update(1 / 60, { x: lone[0], z: lone[1] });
  const r = low ? 280 : 420, want = rural.filter(s => s.v && (s.x - lone[0]) ** 2 + (s.z - lone[1]) ** 2 < r * r).length;
  assert.equal(layer.stops.length, want, `village stops in ${r} m`);
  assert.equal(layer.mesh.count, 15 * want, 'drawn boxes');
  assert.equal(layer.mesh.name, 'rural-stops');
  sc.userData.xs = []; sc.userData.xsV = ver + 1;
  layer.update(1 / 60, { x: lone[0], z: lone[1] });
  assert.equal(layer.mesh.count, 0, 'redraw on xsV change');
  layer.dispose();
  assert.equal(sc.children.length, 0, 'dispose');
  return want;
}
const w420 = await runtime(false), w280 = await runtime(true);
assert.ok(w420 >= 1 && w280 <= w420);
// 번들 URL 적재
{
  const { createAllStreetProps } = await import('../src/street-props-bundle.js');
  const { ChunkCollider } = await import('../src/streamer.js');
  const sc = new THREE.Scene();
  sc.userData.xs = rural; sc.userData.xsV = 1;
  const shop = new THREE.MeshBasicMaterial(); shop.emissiveIntensity = 0.04;
  const streamer = { root: { children: [] }, mats: { shop, road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, roadWaysAround: () => [], korea: { buildChunk: async () => ({ signs: [] }) } };
  const game = {}, layers = createAllStreetProps({ scene: sc, streamer, coll: new ChunkCollider(), isLowSpec: () => false, heightAt: H, manifest }, game);
  // gpu-a 요청(shots-1211-j 1): 번들 밖 소품 메시마다 이름
  const NAMES = ['rural-stops', 'school-yards', 'school-yards-clock', 'civic-sites', 'civic-sites-text', 'church-lights', 'church-lights-neon', 'town-fronts', 'town-fronts-text',
    'roof-life', 'roof-life-1', 'roof-life-2', 'roof-life-3', 'metal-roofs', 'shop-fronts', 'shop-fronts-1', 'shop-fronts-2', 'shop-fronts-3', 'apt-blocks'];
  for (let f = 0; f < 2000 && !(game.streetPoles.life.items.length && NAMES.every(n => sc.getObjectByName(n))); f++) { for (const a of layers) a.update(1 / 60, { x: lone[0], y: 0, z: lone[1] }); await tick(1); }
  assert.ok(game.streetPoles.life.items.length >= 15, 'rural-stops.js loaded from public/props through the bundle (game.streetPoles.life)');
  for (const n of NAMES) assert.ok(sc.getObjectByName(n), `out-of-bundle mesh named ${n}`);
  layers.forEach(a => a.dispose());
}
ks.dispose();
delete globalThis.document;
globalThis.fetch = origFetch;
console.log(`[PASS] regional-rural-stops Hwasun ${uN} city / ${vN} village stops | near lone stop ${rv.length} village | shelters skip village stops | rural shelters ${w420} in 420 m, ${w280} in 280 m`);
