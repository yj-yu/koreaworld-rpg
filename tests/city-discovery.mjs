// 지방 도시 도착,발견,도장(public/journey) 검사: 굽기 일치, 데이터 모양, 도착/발견/완성/저장 판정, DOM 흉내로 UI 모듈 한 바퀴
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/bake-city-discovery.mjs', root)), '--check'], { stdio: 'pipe' });

const { CITY_DATA } = await import('../public/journey/city-data.js');
const { FOOD_DATA } = await import('../public/journey/food-data.js');
const { createCityCore, SPOT_R } = await import('../public/journey/city-core.js');

// 1. 데이터 모양
const ids = new Set(), spotIds = new Set();
assert.ok(CITY_DATA.cities.length >= 40, `cities ${CITY_DATA.cities.length}`);
for (const c of CITY_DATA.cities) {
  assert.ok(!ids.has(c.id), 'dup city ' + c.id); ids.add(c.id);
  assert.ok(c.name && c.full && c.regions.length, c.id);
  assert.ok(c.spots.length >= 1 && c.spots.length <= CITY_DATA.maxSpots, `${c.id} spots ${c.spots.length}`);
  for (const [name, kind, la, lo] of c.spots) {
    const id = c.id + '/' + name; assert.ok(!spotIds.has(id), 'dup spot ' + id); spotIds.add(id);
    assert.ok(kind in SPOT_R, `${id} kind ${kind}`);
    assert.ok(la > 33 && la < 38.7 && lo > 124.5 && lo < 132, `${id} at ${la},${lo}`);
  }
}
for (const m of ['부산', '대구', '광주', '대전', '인천', '울산']) assert.ok(CITY_DATA.cities.find(c => c.id === m)?.spots.length >= 3, m + ' needs 3+ spots');
assert.ok(CITY_DATA.cities.some(c => c.spots.some(s => s[1] === 'r')), 'rail stations used');
// For a specified county the nearest city can be on the other side of the boundary.
assert.ok(spotIds.has('충남 부여군/부여 무량사 오층석탑'));
assert.ok(!spotIds.has('충남 보령시/부여 무량사 오층석탑'));
assert.ok(!spotIds.has('전남 나주시/함평 구 학다리역 급수탑'));
assert.ok(!spotIds.has('충남 공주시/청양 서정리 구층석탑'));
assert.ok(spotIds.has('강원 강릉시/강릉 경포대') && spotIds.has('강원 강릉시/강릉 경포해변'));
for (const f of ['public/journey/city-data.js', 'public/journey/city-core.js', 'public/journey/city-discovery.js', 'scripts/bake-city-discovery.mjs'])
  assert.ok(!new RegExp('[\\u00b7\\u2013\\u2014]').test(readFileSync(new URL(f, root), 'utf8')), f + ' AI punctuation');

// 2. 판정 (서울 시청 원점 평면 근사)
const O = { lat: 37.5665, lon: 126.978 }, kx = 111320 * Math.cos(O.lat * Math.PI / 180), kz = 110540;
const toXZ = (la, lo) => [(lo - O.lon) * kx, -(la - O.lat) * kz];
const busanD = CITY_DATA.cities.find(c => c.id === '부산');
const core = createCityCore(CITY_DATA, toXZ, null);
const busan = core.cities.find(c => c.id === '부산');
let ev = core.step(0, 0, 1);
assert.equal(ev.arrive, null, 'Seoul city hall is not a regional city');
const [s0] = busan.spots;
ev = core.step(s0.x + 30, s0.z, 2);
assert.equal(ev.arrive?.id, '부산'); assert.equal(ev.first, true);
assert.deepEqual(ev.found.map(s => s.id), [s0.id]);
ev = core.step(s0.x + 31, s0.z, 3);
assert.equal(ev.arrive, null, 'no repeat banner while inside'); assert.equal(ev.found.length, 0);
// 도시 경계 근처를 오가도 1.3배 밖으로 나가기 전엔 다시 알리지 않음, 멀리 나갔다 오면 다시 알리되 첫 도장은 아님
ev = core.step(0, 0, 4); assert.equal(core.current, null);
ev = core.step(s0.x, s0.z, 5); assert.equal(ev.arrive?.id, '부산'); assert.equal(ev.first, false);
let complete = null;
for (const s of busan.spots.slice(1)) { ev = core.step(s.x + s.r * .5, s.z, 6); if (ev.complete) complete = ev.complete; assert.equal(ev.found.length >= 1 || core.saved.spots[s.id] > 0, true, s.id); }
assert.equal(complete?.id, '부산', 'complete after all spots'); assert.equal(core.completeCount(), 1);
assert.equal(core.progress(busan).got, busanD.spots.length);
// 저장한 것으로 새로 만들면 첫 도장 아님, 발견 그대로
const core2 = createCityCore(CITY_DATA, toXZ, JSON.parse(JSON.stringify(core.saved)));
ev = core2.step(s0.x, s0.z, 7); assert.equal(ev.first, false); assert.equal(ev.found.length, 0); assert.equal(core2.stampCount(), 1);
// 망가진 저장값도 견딤
assert.equal(createCityCore(CITY_DATA, toXZ, { cities: 3, spots: null }).stampCount(), 0);
// 발견 반경 밖은 못 찾음
const core3 = createCityCore(CITY_DATA, toXZ, null);
ev = core3.step(s0.x + s0.r + 5, s0.z, 1); assert.equal(ev.arrive?.id, '부산'); assert.ok(!ev.found.some(s => s.id === s0.id));
assert.ok(core3.nextSpot(s0.x + s0.r + 5, s0.z).d > 0);

// 첫 목적지가 외딴 명소이거나 이웃 도심에 더 가까운 역이어도 해당 도시에서 시작한다.
// 모든 지점에서 직전 도시가 없는 상태와 저장 후 재방문을 따로 검증한다.
const origin = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const world = (la, lo) => [(lo - origin.lon) * origin.kx, -(la - origin.lat) * origin.kz];
const fresh = state => createCityCore(CITY_DATA, world, state, FOOD_DATA);
for (const city of fresh().cities) for (const p of [...city.spots, ...city.food]) {
  const q = fresh(), key = p.food ? 'food' : 'spots';
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6;
    assert.equal(q.cityAt(p.x + p.r * .99 * Math.cos(a), p.z + p.r * .99 * Math.sin(a))?.id, city.id, p.id);
  }
  const first = q.step(p.x, p.z, 11);
  assert.equal(first.arrive?.id, city.id, p.id);
  assert.ok(first.first && (p.food ? first.foodFound : first.found).some(s => s.id === p.id), p.id);
  assert.equal(q.saved[key][p.id], 11, p.id);
  for (const r of [0, 1.02, .98, 1.02, .98]) {
    assert.equal(q.step(p.x + p.r * r, p.z, 12).arrive, null, 'repeated arrival at ' + p.id);
  }
  const reload = fresh(JSON.parse(JSON.stringify(q.saved)));
  const again = reload.step(p.x, p.z, 13);
  assert.equal(again.arrive?.id, city.id, p.id);
  assert.ok(!again.first && !again.found.length && !again.foodFound.length && !again.complete && !again.foodComplete, p.id);
  assert.equal(reload.saved[key][p.id], 11, p.id);
}
// 이웃 두 도시의 명소와 시장 반경이 겹친다면 더 가까운 지점이 우선이다.
{
  const q = createCityCore({ cities: [
    { id: 'a', regions: [[5000, 0, 1]], spots: [['s', 'r', 0, 0]] },
    { id: 'b', regions: [[0, 0, 1]], spots: [] },
  ] }, (x, z) => [x, z], {}, { cities: [{ id: 'b', spots: [['m', 'm', 400, 0]] }] });
  assert.equal(q.cityAt(-210, 0).id, 'b', 'outside the sight, use the nearest city');
  assert.equal(q.step(150, 0).arrive.id, 'a', 'nearest sight wins over the city centre');
  assert.equal(q.step(-210, 0).arrive, null, 'a short step out should not restart the banner');
  assert.equal(q.step(-270, 0).arrive.id, 'b', 'past the exit margin');
  q.step(150, 0);
  assert.equal(q.step(220, 0).foodFound[0].id, 'b/m', 'a new discovery takes priority over the exit margin');
  delete q.saved.food['b/m'];
  assert.equal(q.step(220, 0).foodFound[0].id, 'b/m', 'cached location must not cache stamp state');
}

// 3. UI 모듈: DOM, localStorage 흉내
const mem = new Map(), toasts = [], el = () => ({ classList: { add() {}, remove() {} }, setAttribute() {}, style: {}, innerHTML: '' });
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {} } };
const { createCityDiscovery, STORE_KEY, REWARD } = await import('../public/journey/city-discovery.js');
const G = {}, tele = [], paid = [];
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, teleport: (x, z, l) => tele.push([x, z, l]), G, reward: (xp, won) => paid.push([xp, won]) });
assert.equal(G.cities, cd); assert.equal(createCityDiscovery({ G }), cd, 'one instance per game');
cd.tick(0, 0);
const gyeongju = cd.core.cities.find(c => c.id === '경북 경주시');
const g0 = gyeongju.spots[0];
ev = cd.tick(g0.x, g0.z);
assert.equal(ev.arrive?.id, '경북 경주시');
assert.equal(toasts.length, 0, 'found-on-arrival goes in the banner, not a toast');
assert.deepEqual(paid, [[REWARD.arrive[0] + REWARD.spot[0], REWARD.arrive[1] + REWARD.spot[1]]], 'first arrival + one find paid once');
cd.tick(0, 0); cd.tick(g0.x, g0.z); assert.equal(paid.length, 1, 're-arrival pays nothing');
const g1 = gyeongju.spots[1];
if (g1) { cd.tick(g1.x, g1.z); assert.ok(toasts.some(t => t.includes('경주 발견: ' + g1.name)), toasts.join(' | ')); }
const saved = JSON.parse(mem.get(STORE_KEY));
assert.ok(saved.cities['경북 경주시'] && saved.spots[g0.id], 'saved to localStorage');
const cards = cd.cards(g0.x, g0.z);
assert.equal(cards.length, CITY_DATA.cities.length); assert.ok(cards[0].got && cards[0].title.includes('경주'), cards[0].title);
cards[0].go(); assert.equal(tele.length, 1); assert.ok(Math.hypot(tele[0][0] - g0.x, tele[0][1] - g0.z) > 1, 'go lands at city centre, not on a spot');
assert.deepEqual(cd.summary(), { cities: 1, complete: gyeongju.spots.length === 1 ? 1 : 0, total: CITY_DATA.cities.length });

// 4. 다음 발견 지도 표시: 앞 목적지를 기억했다가, 찾으면 다음으로, 다 찾거나 떠나면 돌려놓음
const busanC = cd.core.cities.find(c => c.id === '부산'), prev = { x: 1, z: 2, label: 'taxi' };
G.map = { dest: prev };
cd.tick(busanC.spots[0].x, busanC.spots[0].z);
const m1 = cd.mark();
assert.ok(m1 && G.map.dest !== prev && G.map.dest.label === m1.spot.name, 'marked nearest unfound');
cd.tick(m1.spot.x, m1.spot.z);
const left = busanC.spots.filter(s => !cd.core.saved.spots[s.id]);
if (left.length) assert.ok(G.map.dest !== prev && left.some(s => s.name === G.map.dest.label), 'moved to next unfound after a find');
cd.tick(0, 0); assert.equal(G.map.dest, prev, 'leaving the city restores the previous destination');
G.map.dest = null; cd.tick(busanC.spots[0].x, busanC.spots[0].z); cd.mark(); const other = { x: 9, z: 9 }; G.map.dest = other;
cd.tick(0, 0); assert.equal(G.map.dest, other, 'never clears a destination another module set');
assert.equal(createCityDiscovery({ G }).mark, cd.mark);
cd.tick(busanC.spots[0].x, busanC.spots[0].z); const hv = cd.hint(); assert.ok(!hv || (hv.name.endsWith(' ✨') && hv.d > 0), 'HUD hint'); cd.tick(0, 0); assert.equal(cd.hint(), null, 'no hint outside a city');

console.log(`[PASS] city discovery: ${CITY_DATA.cities.length} cities, ${spotIds.size} spots, arrive/find/complete/save`);
