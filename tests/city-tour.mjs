// 시티 투어 버스: 이미 있는 데이터(사진 명소, 맛 지도, 정상 전망, 도시 명소)로 도시마다 3~5곳 고리, 가장 짧은 순서,
// J 창 카드(quests.js)에서 출발, 다음 정류장 지도 목적지, 미니맵 고리(번들 지도 drawMini 를 감싸 같은 캔버스에 덧그림, 같은 투영),
// 정류장마다 알림과 보상, 완주, 그만두면 앞 목적지 돌려줌, 실제 window.__game 모양(게터)과 0.5 s 폴, 영어 화면
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { PHOTO_DATA } = await import('../public/journey/photo-data.js');
const { FOOD_DATA } = await import('../public/journey/food-data.js');
const { VIEW_DATA } = await import('../public/journey/view-data.js');
const { VIEW_TOP } = await import('../public/journey/view-top.js');
const { buildTours, createTourCore, loopLen, TOUR_KM, MIN_STOPS, MAX_STOPS, REACH_M } = await import('../public/journey/tour-core.js');
const src = { cities: CITY_DATA.cities, photo: PHOTO_DATA.cities, food: FOOD_DATA.cities, views: VIEW_DATA.views, tops: VIEW_TOP };
const tours = buildTours(src, toXZ);

// 1. 투어: 이미 있는 데이터만, 도시 안, 3~5곳, 이름 겹침 없음, 가장 짧은 고리
const expectedCities = [
  '경기 동두천시', '경기 여주시', '경남 밀양시', '경남 산청군', '경남 의령군', '경남 창녕군',
  '경북 고령군', '경북 봉화군', '경북 예천군', '경북 청도군',
  '전남 무안군', '전북 순창군', '충남 계룡시', '충북 영동군', '충북 증평군',
  '전남 장성군', '전남 장흥군', '전남 화순군', '충남 서산시', '충남 예산군',
  '경북 경주시', '광주', '대구', '대전', '부산', '울산', '인천'];
assert.deepEqual(tours.map(t => t.id).sort(), expectedCities.slice().sort());
const dongducheon = tours.find(t => t.id === '경기 동두천시');
assert.deepEqual(dongducheon.stops.map(s => [s.name, s.kind]), [
  ['동두천 생연동 은행나무', 'tree'],
  ['동두천 지행동 은행나무', 'tree'],
  ['동두천 소요산', 'l'],
]);
const known = new Set([
  ...PHOTO_DATA.cities.flatMap(c => c.spots.map(s => s[0])), ...FOOD_DATA.cities.flatMap(c => c.spots.map(s => s[0])),
  ...VIEW_DATA.views.map(v => v[0]), ...CITY_DATA.cities.flatMap(c => c.spots.filter(s => s[1] === 'l' || s[1] === 'p').map(s => s[0])),
]);
const perms = a => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(p => [x, ...p])));
for (const t of tours) {
  const c = CITY_DATA.cities.find(x => x.id === t.id), [cx, cz] = toXZ(c.lat, c.lon);
  assert.ok(t.stops.length >= MIN_STOPS && t.stops.length <= MAX_STOPS, t.id);
  assert.equal(new Set(t.stops.map(s => s.name)).size, t.stops.length);
  for (const s of t.stops) { assert.ok(known.has(s.name), s.name + ' from repo data'); assert.ok(Math.hypot(s.x - cx, s.z - cz) <= TOUR_KM * 1000 * 1.02, s.name + ' near the centre'); }
  assert.ok(new Set(t.stops.map(s => s.kind === 'p' || s.kind === 'v' ? 'v' : s.kind)).size >= 2, t.id + ' mixes kinds');
  const best = Math.min(...perms(t.stops.slice(1)).map(p => loopLen([t.stops[0], ...p])));
  assert.ok(Math.abs(t.len - best) < 1e-6, t.id + ' shortest loop');
}
const dg = tours.find(t => t.id === '대구');
assert.deepEqual(dg.stops.map(s => s.name), ['동인동 찜갈비 골목', '대구 구 동촌역사', '칠성시장', '서문시장', '두류공원']);
const gj = tours.find(t => t.id === '경북 경주시');
assert.deepEqual(gj.stops.map(s => [s.name, s.kind]), [['경주 첨성대', 'l'], ['경주 구 불국사역사', 'h'], ['경주 불국사', 'l']]);
assert.equal(dg.stops[1].kind, 'h');
assert.equal(tours.find(t => t.id === '광주').stops[0].kind, 'l', 'Geungnakgang is still a working station');

// 2. 진행: 순서와 상관없이 닿은 곳, 다음은 고리 순서대로, 완주
{
  const saved = {}, tc = createTourCore(tours, saved);
  assert.equal(tc.step(dg.stops[0].x, dg.stops[0].z), null, 'nothing before start');
  tc.start('대구'); assert.equal(tc.next().i, 0);
  assert.equal(tc.step(dg.stops[1].x + REACH_M + 5, dg.stops[1].z), null);
  let ev = tc.step(dg.stops[1].x + REACH_M - 5, dg.stops[1].z); assert.equal(ev.i, 1); assert.equal(ev.next.i, 2);
  assert.equal(tc.step(dg.stops[1].x, dg.stops[1].z), null, 'once per stop');
  ev = tc.step(dg.stops[0].x, dg.stops[0].z); assert.equal(ev.next.i, 2, 'after the start, on to 3');
  tc.step(dg.stops[2].x, dg.stops[2].z); tc.step(dg.stops[3].x, dg.stops[3].z); ev = tc.step(dg.stops[4].x, dg.stops[4].z, 5);
  assert.ok(ev.done && ev.n === 5 && saved.tour.done['대구'] === 5 && tc.active === null);
}

// An index used to mean Chilseong Market. It now points at the former station.
// Recover legacy progress from discovery stamps without re-awarding completion.
{
  const legacy = { food: { '대구/칠성시장': 12 }, tour: { active: { id: '대구', got: [1] }, done: { 부산: 4 } } };
  const tc = createTourCore(tours, legacy);
  assert.deepEqual(tc.got, [2]);
  assert.equal(tc.next().stop.name, '서문시장');
  assert.equal(tc.step(dg.stops[2].x, dg.stops[2].z), null);
  assert.deepEqual(legacy.tour.done, { 부산: 4 });
  const recent = { spots: { '대구/대구 구 동촌역사': 15 }, tour: { active: { id: '대구', got: [1] } } };
  assert.deepEqual(createTourCore(tours, recent).got, [1]);
  const gw = { food: { '광주/말바우시장': 1, '광주/대인시장': 2 }, tour: { active: { id: '광주', got: [2, 1] } } };
  assert.deepEqual(createTourCore(tours, gw).got, [4], 'a removed stop must not become another visit');
  const saved = {};
  const first = createTourCore(tours, saved);
  first.start(gj.id);
  first.step(gj.stops[1].x, gj.stops[1].z);
  const reordered = { ...gj, stops: [gj.stops[1], gj.stops[2], gj.stops[0]] };
  const copy = JSON.parse(JSON.stringify(saved));
  copy.tour.active.got.push(1, -1, 42, null);
  const resumed = createTourCore([reordered], copy);
  assert.deepEqual(resumed.got, [0]);
  assert.equal(resumed.next().stop.name, '경주 불국사');
  assert.equal(resumed.step(gj.stops[1].x, gj.stops[1].z), null);
  resumed.step(gj.stops[0].x, gj.stops[0].z);
  assert.equal(resumed.step(gj.stops[2].x, gj.stops[2].z, 28).done, true);
  assert.equal(createTourCore(tours, copy).active, null);
  assert.equal(copy.tour.done[gj.id], 28);
}

// 3. 게임: 게터 G, 지도(목적지, drawMini), 미니맵 캔버스
const calls = [];
const ctx2d = new Proxy({}, { get: (o, k) => (k in o ? o[k] : typeof k === 'string' && /^[a-z]/.test(k) && !['fillStyle', 'strokeStyle', 'lineWidth', 'font', 'textAlign', 'textBaseline', 'lineCap', 'lineJoin'].includes(k) ? (...a) => calls.push([k, ...a]) : undefined), set: (o, k, v) => { o[k] = v; return true; } });
const minic = { width: 460, height: 460, getContext: () => ctx2d };
const el = () => { const cls = new Set(); return { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; };
globalThis.document = { createElement: el, getElementById: id => (id === 'minic' ? minic : null), head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {};
let poll = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
let origDraws = 0;
const prev = { x: 1, z: 2, label: 'old' };
const mapApi = { dest: prev, drawMini() { origDraws++; return 'orig'; } };
const st = { mode: 'walk', onGround: true, camYaw: 0, yaw: 0, miniUp: true, pos: { x: 0, z: 0 } };
const G = { st, map: mapApi, heightAt: () => 0 };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
Object.defineProperty(G, 'weather', { get: () => ({}) });
const toasts = [], rewards = [];
const { createCityDiscovery, REWARD } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => rewards.push([x, w]) });
const card0 = cd.tourCard(0, 0);
assert.equal(card0.title, '🚌 시티 투어 버스 (완주 0/160)'); assert.ok(card0.btns.length <= 16);
assert.equal(card0.btns[0][0], '지방 여행 수첩');
card0.btns.find(([b]) => b.startsWith('광역시와 세종'))[1]();
cd.tourCard(0, 0).btns.find(([b]) => b === '🚌 대구')[1]();
assert.equal(toasts.at(-1), '🚌 대구 시티 투어 출발: 5곳 한 바퀴 17.8km, 첫 정류장 동인동 찜갈비 골목 (지도에 표시, 차에서 Z: 자동 주행)');
assert.equal(mapApi.dest.label, '동인동 찜갈비 골목');
// 미니맵: 원래 그림 다음에 고리(점 5개, 닫힌 선 두 번: 흰 테두리와 보라)
assert.equal(mapApi.drawMini(st, null, true), 'orig'); assert.equal(origDraws, 1);
const s1 = dg.stops[1]; st.pos.x = s1.x; st.pos.z = s1.z; calls.length = 0; mapApi.drawMini(st);
assert.equal(calls.filter(c => c[0] === 'closePath').length, 2);
assert.equal(calls.filter(c => c[0] === 'arc').length, 1 + 5, 'clip circle + 5 stop dots');
const dots = calls.filter(c => c[0] === 'arc').slice(1);
assert.ok(Math.abs(dots[1][1] - 230) < 1e-6 && Math.abs(dots[1][2] - 230) < 1e-6, 'standing on stop 2 draws it at the minimap centre (map.js projection)');
const ppm = 230 / 185, d01 = [(dg.stops[0].x - s1.x) * ppm, (dg.stops[0].z - s1.z) * ppm];
assert.ok(Math.abs(dots[0][1] - 230 - d01[0]) < 1e-6 && Math.abs(dots[0][2] - 230 - d01[1]) < 1e-6, 'north-up walk scale 185 m');
assert.ok(calls.filter(c => c[0] === 'fillText').map(c => c[1]).join() === '1,2,3,4,5');
// 진행 방향 위(miniUp false, camYaw): map.js 와 같은 회전
st.miniUp = false; st.camYaw = 0.7; calls.length = 0; mapApi.drawMini(st);
{ const d = calls.filter(c => c[0] === 'arc')[1], ca = Math.cos(0.7), sa = Math.sin(0.7); assert.ok(Math.abs(d[1] - (230 + d01[0] * ca - d01[1] * sa)) < 1e-6 && Math.abs(d[2] - (230 + d01[0] * sa + d01[1] * ca)) < 1e-6); }
st.miniUp = true;
// 폴: 정류장 2 도착 알림, 다음 3, 보상
poll();
assert.equal(toasts.at(-1).startsWith('🚌 대구 시티 투어 1/5: 대구 구 동촌역사 도착! 다음 칠성시장 '), true, toasts.at(-1));
assert.deepEqual(rewards.at(-1), REWARD.tourStop); assert.equal(mapApi.dest.label, '칠성시장');
assert.equal(cd.tourCard(0, 0).title, '🚌 대구 시티 투어 (1/5)');
for (const i of [2, 3, 4, 0]) { st.pos.x = dg.stops[i].x; st.pos.z = dg.stops[i].z; poll(); }
assert.equal(toasts.at(-1), `🏆 대구 시티 투어 한 바퀴 완주! 동인동 찜갈비 골목까지 5곳 +${REWARD.tour[0]} XP, ${REWARD.tour[1].toLocaleString()}원`);
assert.deepEqual(rewards.at(-1), REWARD.tour);
assert.equal(mapApi.dest, prev, 'previous map destination restored');
assert.ok(JSON.parse(mem.get('koreaCityStamps')).tour.done['대구'] > 0, 'completion saved');
calls.length = 0; mapApi.drawMini(st); assert.equal(calls.length, 0, 'no ring when no tour');
// 그만두기
cd.startTour('부산'); assert.equal(cd.tourCard(0, 0).btns.length, 2); cd.stopTour();
assert.equal(toasts.at(-1), '🚌 부산 시티 투어 그만둠'); assert.equal(mapApi.dest, prev);
assert.equal(cd.tourCard(0, 0).title, '🚌 시티 투어 버스 (완주 1/160)');
cd.tourCard(0, 0).btns.find(([b]) => b === '🗺️ 권역 선택')[1]();
cd.tourCard(0, 0).btns.find(([b]) => b.startsWith('경북 '))[1]();
cd.tourCard(0, 0).btns.find(([label]) => label === '🚌 경주')[1]();
assert.equal(mapApi.dest.label, '경주 첨성대');
for (const s of gj.stops) { st.pos.x = s.x; st.pos.z = s.z; poll(); }
assert.equal(cd.tourCard(0, 0).title, '🚌 시티 투어 버스 (완주 2/160)');
assert.equal(mapApi.dest, prev);
// Pausing and resuming from the picker must preserve the previous map pin.
const damyang = cd.startTour('전남 담양군');
const [visited, target] = damyang.stops;
cd.checkTour(visited.x, visited.z);
const beforeResume = rewards.length;
cd.tourCard(0,0).btns.find(([name])=>name==='⏸ 저장하고 멈추기')[1]();
assert.equal(mapApi.dest,prev);
const savedTour = JSON.parse(mem.get('koreaCityStamps')).tour;
assert.deepEqual(savedTour.paused[damyang.id],[visited.name]);
cd.tourCard(target.x,target.z).btns.find(([name])=>name.startsWith('⏸ 이어가기'))[1]();
cd.tourCard(target.x,target.z).btns.find(([name])=>name==='▶ 담양')[1]();
assert.equal(mapApi.dest.label,target.name);
assert.equal(cd.checkTour(visited.x,visited.z),null);
assert.equal(rewards.length,beforeResume);
cd.stopTour();
assert.equal(mapApi.dest,prev);
mapApi.dest = mapApi.phoneGoal = { ...prev };
cd.startTour('부산'); mapApi.phoneGoal = null; cd.stopTour();
assert.equal(mapApi.dest, null, 'stopping a tour cannot revive finished phone directions');
cd.startTour('부산');
const stop = cd.tour.next().stop, manual = mapApi.dest = { ...prev };
assert.ok(cd.checkTour(stop.x, stop.z));
assert.equal(mapApi.dest, manual, 'passing a tour stop must not replace a newer pin');
cd.tourCard(0, 0).btns[0][1]();
assert.equal(mapApi.dest.label, cd.tour.next().stop.name, 'the player may resume tour directions');
cd.stopTour(); assert.equal(mapApi.dest, manual);
assert.deepEqual(warns, []); console.warn = cw;
const qs = fs.readFileSync(path.join(ROOT, 'public/quests/quests.js'), 'utf8');
assert.ok(qs.includes('if (cd.tourCard) {'), 'J window card');
assert.ok(fs.readFileSync(path.join(ROOT, 'public/journey/city-discovery.js'), 'utf8').includes('checkTrip(p.x, p.z); checkTour(p.x, p.z); checkMarket(p.x, p.z);'));

// 4. 영어 화면
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ictx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ictx);
await win.__i18n.enable();
for (const t of toasts) assert.ok(!/[가-힣]/.test(win.__i18n.tr(t)) && !/Siti|Tueo/.test(win.__i18n.tr(t)), 'English: ' + win.__i18n.tr(t));
assert.equal(win.__i18n.tr('🚌 시티 투어 버스 (완주 1/160)'), '🚌 City tour bus (1/160 completed)');
console.log(`[PASS] city tour bus: ${tours.length} city tours of 3 to 5 existing photo, food, view and landmark spots, shortest loop, J card start, map destination, minimap ring in map.js projection, toast per stop, completion, getter G poll, English`);
