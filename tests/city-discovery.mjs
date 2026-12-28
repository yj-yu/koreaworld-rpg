// 지방 도시 도착,발견,도장(public/journey) 검사: 굽기 일치, 데이터 모양, 도착/발견/완성/저장 판정, DOM 흉내로 UI 모듈 한 바퀴
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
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
const mem = new Map(), toasts = [];
function el() {
  const names = new Set();
  const classList = { add: name => names.add(name), remove: name => names.delete(name), contains: name => names.has(name) };
  return { classList, setAttribute() {}, style: {}, innerHTML: '' };
}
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
// Paging must preserve the visited-first order and the detail for every stop.
const pages = cd.cityPages(g0.x, g0.z);
assert.equal(pages.length, cards.length);
const details = ({ here, got, title, desc }) => ({ here, got, title, desc });
for (let offset = 0; offset < pages.length; offset += 18) {
  assert.deepEqual(pages.slice(offset, offset + 18).map(details), cards.slice(offset, offset + 18).map(details));
}
assert.deepEqual(pages.slice(pages.length), []);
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

// 22차 비평: 검색 순간이동 한 번에 첫 도착 +120 XP. 순간이동으로 내리면 100 m 걷거나 1분 머문 뒤에 받는다
{
  const c2 = cd.core.cities.find(c => !cd.core.saved.cities[c.id] && c.regions.length);
  const now2 = performance.now(), G2 = { st: { tpSearch: now2 - 20, tpFrom: [0, 0, now2] } }, paid2 = [], t2 = [];
  const cd2 = createCityDiscovery({ toast: m => t2.push(m), toXZ, G: G2, reward: (xp, won) => paid2.push([xp, won]) });
  const r0 = c2.regions[0], e2 = cd2.tick(r0.x, r0.z);
  assert.ok(e2.first, 'first arrival by teleport');
  assert.equal(paid2.length, 0, 'no XP at all on the jump: ' + JSON.stringify(paid2));
  cd2.tick(r0.x + 30, r0.z); assert.ok(!paid2.some(([xp]) => xp === REWARD.arrive[0]), 'still held after 30 m');
  cd2.tick(r0.x + 120, r0.z); assert.ok(paid2.some(([xp]) => xp === REWARD.arrive[0]), 'paid after walking 100 m: ' + JSON.stringify(paid2));
  assert.ok(t2.some(t => t.includes('첫 도착 도장') && t.includes('+' + REWARD.arrive[0] + ' XP')), t2.join(' | '));
  assert.equal(JSON.parse(globalThis.localStorage.getItem(STORE_KEY + ':held')).length, 0, 'nothing left waiting once paid');
}
// 기차 여행도 순간이동이지만 검색이 아니므로 바로 받는다
{
  const c3 = cd.core.cities.find(c => !JSON.parse(mem.get(STORE_KEY)).cities[c.id] && c.regions.length);
  const G3 = { st: { tpSearch: performance.now() - 9e4, tpFrom: [0, 0, performance.now()] } }, paid3 = [];
  const cd3 = createCityDiscovery({ toast: () => {}, toXZ, G: G3, reward: (xp, won) => paid3.push([xp, won]) });
  const r3 = c3.regions[0]; assert.ok(cd3.tick(r3.x, r3.z).first);
  assert.ok(paid3.length && paid3[0][0] >= REWARD.arrive[0], 'train arrival pays at once (with what it found there): ' + JSON.stringify(paid3));
}
// 기다리는 동안 게임을 끄면: 다음에 켤 때 받는다 (첫 도착은 다시 얻을 수 없으므로)
{
  const c4 = cd.core.cities.find(c => !JSON.parse(mem.get(STORE_KEY)).cities[c.id] && c.regions.length);
  const now4 = performance.now(), G4 = { st: { tpSearch: now4 - 20, tpFrom: [0, 0, now4] } }, paid4 = [];
  const cd4 = createCityDiscovery({ toast: () => {}, toXZ, G: G4, reward: (xp, won) => paid4.push([xp, won]) });
  const r4 = c4.regions[0]; assert.ok(cd4.tick(r4.x, r4.z).first); assert.equal(paid4.length, 0, 'held on the jump');
  assert.ok(JSON.parse(globalThis.localStorage.getItem(STORE_KEY + ':held')).some(r => r.xp === REWARD.arrive[0] && r.gift === c4.id), 'the wait is saved');
  const paid5 = [], cd5 = createCityDiscovery({ toast: () => {}, toXZ, G: { st: {} }, reward: (xp, won) => paid5.push([xp, won]) });
  cd5.tick(r4.x, r4.z); assert.ok(paid5.some(([xp]) => xp === REWARD.arrive[0]), 'paid after a reload: ' + JSON.stringify(paid5));
  const paid6 = [], cd6 = createCityDiscovery({ toast: () => {}, toXZ, G: { st: {} }, reward: (xp, won) => paid6.push([xp, won]) });
  cd6.tick(r4.x, r4.z); assert.ok(!paid6.some(([xp]) => xp === REWARD.arrive[0]), 'and only once');
}

// 23차 비평: 지방 검색은 지도를 받느라 출발 기록(tpFrom)이 검색보다 수십 초 늦고, 모듈도 늦게 받아진다. 그래도 첫 도착, 찾은 곳,
//   철도 여행자 도장, 주간 50 km 이동은 기다렸다가(100 m 걷기) 알림과 함께 한 번만. 기차는 검색 뒤에 타도 바로 받는다
{
  mem.clear();
  const now = performance.now(), hub = CITY_DATA.cities.find(c => c.id === '부산') || CITY_DATA.cities[0];
  const G7 = { st: { pos: { x: 0, z: 0 }, tpSearch: now - 45e3, tpFrom: [0, 0, now - 12e3] } }, paid7 = [], t7 = [];
  const cd7 = createCityDiscovery({ toast: m => t7.push(m), toXZ, G: G7, reward: (xp, won) => paid7.push([xp, won]), requestedAt: now });
  const st0 = cd7.rail.stations.find(s => cd7.core.cityAt(s.x, s.z)) || cd7.rail.stations[0];
  cd7.checkTrip(st0.x, st0.z); cd7.checkRail(st0.x, st0.z); cd7.tick(st0.x, st0.z); cd7.checkWeek(st0.x, st0.z);
  assert.deepEqual(paid7, [], 'slow regional search jump pays nothing at once: ' + JSON.stringify(paid7) + ' ' + t7.join(' | '));
  assert.equal(cd7.trips.km, 0, 'a search jump adds no trip distance');
  // 지도를 받는 동안 출발지에서 돈 확인이 출발점을 적어도, 내린 뒤 거리를 세지 않는다
  const far = CITY_DATA.cities.find(c => c.regions.length && Math.hypot(c.regions[0].x - st0.x, c.regions[0].z - st0.z) > 2e5);
  if (far) {
    const ts = performance.now(); G7.st.tpSearch = ts; cd7.checkTrip(st0.x + 10, st0.z);
    G7.st.tpFrom = [st0.x + 10, st0.z, ts + 3e4]; const fr = far.regions[0];
    cd7.checkTrip(fr.x, fr.z); assert.equal(cd7.trips.km, 0, 'search across the country is not a 50 km trip: ' + cd7.trips.km);
  }
  const back = toast => t7.filter(t => t.includes(toast)).length;
  const before = paid7.length; cd7.tick(st0.x + 130, st0.z); cd7.checkRail(st0.x + 130, st0.z);
  // 먼 곳으로 다시 검색했으면 그곳이 새 기준이므로, 처음 자리 보상은 그 기준에서 걸어야. 같은 자리로 돌아와 다시 확인
  if (far) { G7.st.tpFrom = [0, 0, performance.now() - 7e4]; cd7.tick(st0.x + 130, st0.z); }
  assert.ok(paid7.length > before, 'held rewards pay after walking: ' + JSON.stringify(paid7));
  assert.ok(back('철도 여행자 도장') + back('첫 도착 도장') + back('기다린 보상') >= 1, t7.join(' | '));
  const sum = paid7.reduce((a, [x]) => a + x, 0);
  assert.ok(t7.filter(t => /\+\d+ XP/.test(t)).length >= paid7.length, 'every payment has a toast: ' + JSON.stringify(paid7) + ' ' + t7.join(' | '));
  cd7.tick(st0.x + 260, st0.z); assert.equal(paid7.reduce((a, [x]) => a + x, 0), sum, 'paid only once');
  // 기차: 검색 뒤 50초에 기차를 타도(쓴 검색은 다시 쓰지 않음) 바로 받는다
  const c8 = cd7.core.cities.find(c => c.regions.length && !cd7.core.saved.cities[c.id] && cd7.core.cityAt(c.regions[0].x, c.regions[0].z)?.id === c.id);
  G7.st.tpFrom = [0, 0, performance.now()]; const n8 = paid7.length;
  cd7.tick(0, 0); const e8 = cd7.tick(c8.regions[0].x, c8.regions[0].z); assert.ok(e8.first, c8.id);
  assert.ok(paid7.length > n8, 'train arrival after a used search pays at once');
}

// The HUD and the 500 ms position poll see the same platform while a
// train waits. Explore only after the player steps off, even in walk mode.
{
  mem.clear();
  const intervals = [], native = globalThis.setInterval;
  const G = { st: { mode: 'walk', pos: { x: 0, z: 0 }, metro: { ride: {} } } };
  const notices = [];
  let game;
  try {
    globalThis.setInterval = (fn, ms) => { intervals.push({ fn, ms }); return { unref() {} }; };
    game = createCityDiscovery({ G, toXZ, toast: m => notices.push(m) });
  } finally {
    globalThis.setInterval = native;
  }
  assert.equal(intervals.length, 1);
  const { fn: poll, ms } = intervals[0];
  assert.equal(ms, 500);
  const station = name => game.rail.stations.find(s => s.name === name);
  const via = station('제천'), stop = station('원주'), from = station('청량리');
  G.st.tpFrom = [from.x, from.z, performance.now(), 'travel'];
  for (const s of [via, stop]) {
    G.st.pos = { x: s.x, z: s.z };
    game.tick(s.x, s.z);
    poll();
  }
  assert.equal(game.railSummary().got, 0);
  assert.equal(game.core.stampCount(), 0);
  assert.equal(game.trips.n, 0);
  G.st.metro.ride = null;
  poll();
  game.tick(stop.x, stop.z);
  assert.equal(game.railSummary().got, 1);
  assert.equal(game.railLog.n, 0, 'boarding must consume a recent teleport');
  assert.equal(notices.filter(m => m.includes('철도 여행자 도장: 원주')).length, 1);
  const saved = JSON.parse(mem.get(STORE_KEY));
  assert.ok(saved.rail['원주'] && !saved.rail['제천']);

  // Yeonsan also has a local discovery outside the station.
  const transfer = game.metro.stations.find(s => s.id === 'busan/연산');
  const [x, z] = transfer.ent[0];
  G.st.metro.ride = {};
  G.st.pos = { x, z };
  poll();
  assert.ok(!game.metro.saved[transfer.id] && !game.legends.saved['busan-yeonsan']);
  G.st.metro.ride = null;
  poll();
  assert.ok(game.metro.saved[transfer.id] && game.legends.saved['busan-yeonsan']);
  for (const kind of ['spawn', 'search']) {
    G.st.tpFrom = [from.x, from.z, performance.now(), kind];
    assert.ok(!game.checkRail(via.x, via.z), kind);
    assert.equal(game.railLog.n, 0, kind);
  }
  assert.ok(game.rail.saved['제천'], 'visiting a station and taking a train are separate');
}

// 새 클라이언트: main.js 가 내린 순간 tpFrom[3]='search' 를 적는다. 지도를 늦게 받아도 같은 판정으로 미룬다
{
  mem.clear();
  const now = performance.now(), paid9 = [], c9 = CITY_DATA.cities.find(c => c.regions.length);
  const G9 = { st: { pos: { x: 0, z: 0 } } };
  const cd9 = createCityDiscovery({ toast: () => {}, toXZ, G: G9, reward: (xp, won) => paid9.push([xp, won]), requestedAt: now });
  const r9 = cd9.core.cities.find(c => c.id === c9.id).regions[0]; G9.st.tpFrom = [0, 0, performance.now(), 'search'];
  cd9.checkTrip(r9.x, r9.z); cd9.checkRail(r9.x, r9.z); cd9.tick(r9.x, r9.z); cd9.checkWeek(r9.x, r9.z);
  assert.equal(cd9.core.current?.id, c9.id, 'jump actually reached the target city');
  assert.deepEqual(paid9, [], 'tagged search jump pays nothing at once');
  assert.equal(cd9.trips.km, 0, 'tagged search jump adds no trip distance');
}
// The phone can arrive or be cancelled while the next discovery owns the map.
{
  mem.clear();
  const map = {}, G = { map }, trip = createCityDiscovery({ G, toXZ });
  const city = trip.core.cities.find(c => c.id === '경기 고양시');
  const site = city.spots.find(s => s.name.includes('KINTEX'));
  const pin = { x: site.x, z: site.z, label: site.name };
  for (const first of [true, false]) {
    const route = map.dest = map.phoneGoal = { ...pin };
    const visit = trip.tick(site.x + 40, site.z);
    assert.equal(!!visit.first, first);
    assert.ok(trip.mark() && map.dest !== route);
    trip.tick(site.x, site.z);
    map.phoneGoal = null;
    trip.tick(0, 0);
    assert.equal(map.dest, null, 'Z must not drive back to a completed phone route');
  }
  const borrow = () => { trip.tick(site.x, site.z); assert.ok(trip.mark()); };
  map.dest = map.phoneGoal = pin;
  borrow(); trip.tick(0, 0);
  assert.equal(map.dest, pin, 'an active phone route resumes');
  borrow(); map.phoneGoal = { ...pin }; trip.tick(0, 0);
  assert.equal(map.dest, null, 'a new route at the same place cannot revive the old one');
  map.dest = pin;
  borrow(); map.phoneGoal = null; trip.tick(0, 0);
  assert.equal(map.dest, pin, 'a manual pin at the same place is independent');
  map.phoneGoal = pin;
  borrow(); map.phoneGoal = null; const manual = map.dest = { ...pin }; trip.tick(0, 0);
  assert.equal(map.dest, manual, 'a newer pin wins');

  // Releasing the lower marker first must also detach it from the upper one.
  map.dest = map.phoneGoal = pin;
  borrow(); trip.startTour('부산');
  const tour = map.dest;
  trip.tick(0, 0);
  assert.equal(map.dest, tour);
  trip.stopTour();
  assert.equal(map.dest, pin, 'skip the discovery that already ended');

  borrow(); trip.startTour('부산'); trip.mark();
  trip.stopTour(); trip.tick(0, 0);
  assert.equal(map.dest, pin, 'restarting the lower marker cannot leave a cycle');

  trip.startTour('부산'); borrow();
  const discovery = map.dest, stop = trip.tour.next().stop;
  assert.ok(trip.checkTour(stop.x, stop.z));
  assert.equal(map.dest, discovery, 'a hidden tour can advance without taking the map');
  trip.tick(0, 0);
  assert.equal(map.dest.label, trip.tour.next().stop.name, 'resume at the current stop');
  trip.stopTour();
  assert.equal(map.dest, pin);

  const { createPass } = await import('../public/journey/regional-pass/progress.js');
  const { routes } = await import('../public/journey/regional-pass/trails.js');
  const pass = createPass({ saved: {}, save() {}, map: () => G.map, toXZ, english: () => false });
  for (const original of [pin, manual]) {
    map.phoneGoal = pin; map.dest = original;
    borrow(); pass.start('trails', routes[0]);
    map.phoneGoal = null; trip.tick(0, 0); pass.stop();
    assert.equal(map.dest, original === pin ? null : manual, 'only the older manual pin survives');
  }
  borrow(); trip.startTour('부산'); map.dest = manual;
  trip.tick(0, 0); trip.stopTour();
  assert.equal(map.dest, manual, 'a new mark during overlapping activities wins');

  // Importing a save must also update a tour covered by the regional pass.
  const { encode } = await import('../public/journey/save-code.js');
  const other = trip.tour.tours.find(t => t.id !== '부산');
  for (const active of [null, { id: other.id, got: [] }]) {
    trip.startTour('부산');
    pass.start('trails', routes[0]);
    const cover = map.dest;
    const code = await encode({ tour: { active, done: {} } });
    assert.ok((await trip.importCode(code, 'replace')).ok);
    assert.equal(map.dest, cover);
    pass.stop();
    if (active) {
      assert.equal(trip.tour.active.id, active.id);
      assert.equal(map.dest.label, trip.tour.next().stop.name);
    } else {
      assert.equal(trip.tour.active, null);
      assert.equal(map.dest, manual);
    }
    trip.stopTour();
    assert.equal(map.dest, manual);
  }

  // A non-explicit update must release the original map before it looks
  // at the next one. A matching label on the new map can be a manual pin.
  map.dest = map.phoneGoal = pin;
  trip.startTour('부산');
  const oldTour = map.dest, custom = { ...oldTour };
  G.map = { dest: custom };
  trip.checkTour(0, 0);
  assert.equal(map.dest, pin);
  assert.equal(G.map.dest, custom);
  trip.stopTour();
  assert.equal(G.map.dest, custom);

  G.map = map;
  trip.startTour('부산');
  pass.start('trails', routes[0]);
  const passMarker = map.dest;
  G.map = {};
  map.phoneGoal = null;
  trip.checkTour(0, 0);
  assert.equal(map.dest, passMarker);
  assert.equal(G.map.dest.label, trip.tour.next().stop.name);
  pass.stop();
  assert.equal(map.dest, null, 'the old map cannot restore a cancelled phone goal');
  trip.stopTour();
  assert.equal(G.map.dest, null, 'the new map has no prior destination');

  G.map = map;
  map.dest = manual;
  pass.start('trails', routes[0]);
  const oldMarker = map.dest, inherited = G.map = { dest: oldMarker };
  pass.point();
  assert.equal(map.dest, manual);
  assert.equal(inherited.dest.label, oldMarker.label);
  assert.notEqual(inherited.dest, oldMarker);
  pass.stop();
  assert.equal(inherited.dest, null, 'a copied temporary pin is not an independent choice');
}
console.log(`[PASS] city discovery: ${CITY_DATA.cities.length} cities, ${spotIds.size} spots, arrive/find/complete/save`);
