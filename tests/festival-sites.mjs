// 지역 축제 자리: 기간 중 축제 자리에 등불 줄과 함께 노점(차도 밖, 기둥,서로 겹침 없음; 실제 청크 도로는 tests/festival-stalls-offroad.mjs), 미니맵 핀(20 km 안), 오늘의 도시 카드에 도시 밖 축제 '가까운 곳' 줄.
// 모두 게임이 주는 THREE(src/three-ns.js)로 만듦. 영어 한 문장
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import * as FULL from 'three';
import * as NS from '../src/three-ns.js';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const FC = await import('../public/journey/festival-core.js');
const { createFestivalCore, STALL_W, STALL_D, ROAD_CLEAR, PIN_R, NEAR_FEST_M, DECO_R, DROP_R } = FC;
const { FEST_DATA } = await import('../public/journey/festival-data.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { todayLines } = await import('../public/journey/today-core.js');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const core = createFestivalCore(FEST_DATA, toXZ);

// 1. 노점 배치(길 하나만 있는 빈 땅): 12칸 모두 차도 밖(가장자리 + ROAD_CLEAR), 앞이 길 쪽, 등불 기둥,서로 겹침 없음
const rect = ([x, z, yaw], road) => {
  // 길 좌표(따라 a, 가로 b)로: 노점은 길 따라 STALL_W, 깊이 STALL_D
  const a = (x - road.x) * road.dx + (z - road.z) * road.dz, b = (x - road.x) * -road.dz + (z - road.z) * road.dx;
  return { a0: a - STALL_W / 2, a1: a + STALL_W / 2, b0: b - STALL_D / 2, b1: b + STALL_D / 2, b, yaw };
};
for (const w of [26, 10, 7.2, 6, 4.5]) for (const ang of [0, 0.7, 2.2]) {
  const road = { x: 100, z: -50, dx: Math.cos(ang), dz: Math.sin(ang), w };
  const ways = [{ c: 3, w, pts: [[road.x - road.dx * 300, road.z - road.dz * 300], [road.x + road.dx * 300, road.z + road.dz * 300]] }];
  const S = core.stallSites(road, { ways }), L = core.layout(road), R = S.map(s => rect(s, road));
  assert.equal(S.length, 12, `stalls beside a ${w} m road`);
  assert.ok(R.some(r => r.b > 0) && R.some(r => r.b < 0), 'both sides');
  for (const r of R) {
    assert.ok(r.b0 >= w / 2 + ROAD_CLEAR - 1e-9 || r.b1 <= -w / 2 - ROAD_CLEAR + 1e-9, `off the carriageway (${w} m road)`);
    // 앞(지역 +z = (sin yaw, cos yaw))이 길 쪽
    const fz = Math.sin(r.yaw) * -road.dz + Math.cos(r.yaw) * road.dx; assert.ok(Math.abs(fz + Math.sign(r.b)) < 1e-9, 'counter faces the road');
    for (const [px, pz] of L.poles) { const a = (px - road.x) * road.dx + (pz - road.z) * road.dz, b = (px - road.x) * -road.dz + (pz - road.z) * road.dx; assert.ok(!(a > r.a0 - 0.1 && a < r.a1 + 0.1 && b > r.b0 - 0.1 && b < r.b1 + 0.1), 'stall clear of lantern poles'); }
  }
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const p = R[i], q = R[j]; assert.ok(p.a1 <= q.a0 || q.a1 <= p.a0 || p.b1 <= q.b0 || q.b1 <= p.b0, 'stalls do not overlap'); }
}

// 2. 게임: 진주 유등 축제(10/1~10/15 추정) 자리
const D = {};
const ctxLog = [];
const canvas2d = { setTransform() {}, clearRect() {}, save() {}, restore() {}, beginPath() {}, arc() {}, clip() {}, fill() {}, stroke() {}, fillText: (t, x, y) => ctxLog.push(t) };
const mkEl = tag => ({ tag, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild(c) { this.children.push(c); }, getContext: () => canvas2d, width: 220, height: 220 });
D.mini = mkEl('div'); D.minic = mkEl('canvas');
globalThis.document = { createElement: mkEl, getElementById: id => D[id] || null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setInterval = () => ({ unref() {} }); globalThis.setTimeout = () => 0;
const scene = new FULL.Scene(), roads = [];
let drawn = 0;
const G = { st: { mode: 'walk', pos: { x: 0, z: 0 }, camYaw: 0 }, env: {}, map: { dest: null, drawMini() { drawn++; } }, scene, THREE: NS, heightAt: () => 10,
  streamer: { nearestRoad: (x, z) => { const r = { x: x + 20, z, dx: 1, dz: 0, w: 9 }; roads.push(r); return r; }, *roadWaysAround(x, z) { yield { c: 3, w: 9, pts: [[x + 20 - 400, z], [x + 20 + 400, z]] }; } } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const tele = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G, teleport: (x, z, n) => tele.push([x, z, n]) });
const jj = cd.fest.fests.find(f => f.id === 'jinju-lantern'), at = (y, m, d) => Date.UTC(y, m - 1, d, 3);
const oct5 = at(2026, 10, 5);
assert.equal(cd.checkFestStalls(jj.x + DECO_R + 100, jj.z, oct5), null, 'not built outside DECO_R');
const st = cd.checkFestStalls(jj.x + 50, jj.z, oct5);
const g = scene.getObjectByName('journey-festival-stalls');
assert.ok(st && g && st.f.id === 'jinju-lantern');
assert.deepEqual(g.children.map(o => [o.name, o.count]), [['canopy', 12], ['counter', 12], ['pole', 24], ['lamp', 12]]);
assert.ok(g.children.every(o => o.isInstancedMesh && o.material.isMeshStandardMaterial), 'day-lit materials, built from three-ns');
const m4 = new FULL.Matrix4(), p = new FULL.Vector3(); g.children[0].getMatrixAt(0, m4); p.setFromMatrixPosition(m4);
const road0 = roads.at(-1), [sx, sz] = cd.fest.stallSites(road0, { ways: [...G.streamer.roadWaysAround(jj.x, jj.z)], center: [jj.x, jj.z], ground: G.heightAt })[0];
assert.ok(Math.abs(sz - road0.z) >= 4.5 + ROAD_CLEAR + STALL_D / 2, 'game stall off the 9 m carriageway');
// 인스턴스 행렬은 float32: 100 km 좌표에서 1 cm 안
assert.ok(Math.abs(p.x - sx) < 0.01 && Math.abs(p.z - sz) < 0.01 && Math.abs(p.y - 12.35) < 0.01, 'canopy at the stall spot, on the ground');
// 등불 줄은 그대로 따로(같은 길 질의)
cd.checkFest(jj.x + 50, jj.z, oct5);
assert.deepEqual(scene.getObjectByName('journey-festival-lanterns').children.map(o => o.count), [8, 36, 40]);
assert.equal(scene.children.length, 2);
cd.checkFestStalls(jj.x + 50, jj.z, oct5); assert.equal(scene.children.filter(o => o.name === 'journey-festival-stalls').length, 1, 'built once');
let disposed = 0; g.children.forEach(o => o.geometry.addEventListener('dispose', () => disposed++));
cd.checkFestStalls(jj.x + DROP_R + 50, jj.z, oct5); assert.equal(cd.festStalls, null); assert.equal(disposed, 4, 'disposed when far');
cd.checkFestStalls(jj.x, jj.z, oct5); assert.ok(cd.festStalls);
cd.checkFestStalls(jj.x, jj.z, at(2026, 10, 16)); assert.equal(cd.festStalls, null, 'dropped after the window');
cd.checkFestStalls(jj.x, jj.z, at(2026, 7, 1)); assert.equal(cd.festStalls, null, 'nothing out of season');

// 3. 미니맵 핀: 기간 중 20 km 안, 미니맵 그릴 때 내 캔버스에 아이콘
assert.deepEqual(cd.checkFestPins(jj.x + 15e3, jj.z, oct5).map(f => f.id), ['jinju-lantern']);
assert.deepEqual(cd.checkFestPins(jj.x + PIN_R + 1e3, jj.z, oct5), [], 'not beyond 20 km');
assert.deepEqual(cd.checkFestPins(jj.x, jj.z, at(2026, 10, 20)), [], 'not after the festival');
cd.checkFestPins(jj.x + 100, jj.z, oct5);
G.st.pos.x = jj.x + 100; G.st.pos.z = jj.z;
ctxLog.length = 0; G.map.drawMini(G.st, null, true);
assert.ok(drawn === 1 && ctxLog.includes('🏮'), 'pin drawn on the minimap overlay');
assert.ok(D.mini.children.some(c => c.id === 'fest-mini'), 'own canvas inside #mini');

// 4. 오늘의 도시: 도시 밖 축제(화천,태백,함평 등)는 가까운 도시 카드에 '가까운 곳' 한 줄과 단추
const outside = cd.fest.fests.filter(f => !cd.core.cityAt(f.x, f.z));
assert.ok(outside.length >= 2, 'festivals outside stamp cities: ' + outside.map(f => f.id));
let shown = 0;
for (const f of outside) {
  // 그 축제 기간의 한 날: 1년을 훑어 첫 날
  let day = null; for (let k = 0; k < 366 && day == null; k++) { const tt = Date.UTC(2026, 0, 1, 3) + k * 864e5; if (cd.fest.active(f, tt)) day = tt; }
  assert.ok(day != null);
  const near = CITY_DATA.cities.map(c => { const [x, z] = toXZ(c.lat, c.lon); return { c, d: Math.hypot(x - f.x, z - f.z) }; }).sort((a, b) => a.d - b.d)[0];
  assert.ok(near.d < NEAR_FEST_M, `${f.id} has a city within ${NEAR_FEST_M / 1000} km`);
  const city = cd.core.cities.find(c => c.id === near.c.id), s = cd.todayState(city, day);
  if (s.fest) continue;
  assert.equal(s.nearFest?.name, f.name, `${f.id} shows in ${city.id}`);
  assert.equal(s.nearFest.km, Math.round(near.d / 1000));
  const card = cd.todayCard(...toXZ(near.c.lat, near.c.lon), day);
  assert.ok(card.desc.includes(`가까운 곳에서 ${f.name} 기간이에요 (약 ${s.nearFest.km}km 추정)`));
  if (!s.markets.length) { tele.length = 0; card.btns[0][1](); assert.equal(card.btns[0][0], '🎉 지금 축제로'); assert.equal(tele[0][2], f.name); }
  shown++;
}
assert.equal(shown, outside.length, 'every festival outside a stamp city shows in a nearby city card');
// 도시 안 축제는 그대로(가까운 줄 없음)
const jcity = cd.core.cities.find(c => c.id === '경남 진주시'), js = cd.todayState(jcity, oct5);
assert.equal(js.fest, jj.name); assert.equal(js.nearFest, null);
assert.deepEqual(todayLines({ m: 1, d: 15, dow: 4, weather: null, month: 1, sun: null, markets: [], nextMarket: null, fest: null, nextFest: null, nearFest: { name: '가 축제', km: 31 }, night: null, dish: null }).map(l => l.text).slice(-1), ['가까운 곳에서 가 축제 기간이에요 (약 31km 추정)']);

// 5. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout, clearTimeout, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
for (const f of outside) {
  const out = win.__i18n.tr(`가까운 곳에서 ${f.name} 기간이에요 (약 31km 추정)`);
  assert.ok(!/[가-힣]/.test(out) && / is on nearby \(about 31 km away, estimated\)$/.test(out), out);
}
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/festival-core.js')));

console.log(`[PASS] festival sites: 12 stalls beside the lantern road on 5 widths (off the carriageway by the edge + ROAD_CLEAR, both sides, counter facing the road, clear of poles and each other), built from three-ns as their own group (4 instanced meshes), once, disposed far or after the window; minimap pin within ${PIN_R / 1000} km while on; ${shown} festivals outside stamp cities shown as 'nearby' in the nearest city card with a teleport button; English`);
