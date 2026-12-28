// 광역시 기차 순례(public/journey/hopper-core.js): 하루(한국 시간 날짜) 안에 KTX,SRT 기차 여행(rail-core trip, 기존 순간이동 판정)으로 광역시 5곳을 오가면 배지.
// 실제 철도 자료로 서울 > 대전 > 대구 > 울산 > 부산 하루, 날짜 넘김(KST 자정), 광명 출발은 서울, 광역시 아닌 역 도착은 안 셈, 배지,보상 한 번, 다음 기차 단추,
// city-discovery checkRail(순간이동 출발점 st.tpFrom) 연결, J 창 카드(quests.js), 알림 정도 분류, 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { RAIL_DATA } = await import('../public/journey/rail-data.js');
const { createRailCore } = await import('../public/journey/rail-core.js');
const { createHopper, METRO_OF, METRO_ORDER, HOP_GOAL, HOP_REWARD, HOP_FROM_R } = await import('../public/journey/hopper-core.js');
const { isReward } = await import('../public/journey/toast-level.js');

// 1. 자료: 광역시 역은 철도 자료에 있고, 기차로 갈 수 있는 광역시 6곳(인천,세종은 KTX,SRT 역 없음)
const names = new Set(RAIL_DATA.stations.map(s => s[0]));
for (const n of Object.keys(METRO_OF)) assert.ok(names.has(n), 'station in rail data: ' + n);
assert.deepEqual([...new Set(Object.values(METRO_OF))].sort(), [...METRO_ORDER].sort());
assert.ok(METRO_ORDER.length >= HOP_GOAL && HOP_GOAL === 5);
for (const n of ['광명', '오송', '천안아산', '김천구미']) assert.ok(names.has(n) && !METRO_OF[n], 'not a metro city: ' + n);

// 2. 하루: 서울역 > 대전역 > 동대구역 > 울산 > 부산역(모두 기존 trip 판정이 받는 기차 여행)
const saved = {}, rail = createRailCore(RAIL_DATA, toXZ, saved), hop = createHopper(saved, rail);
const S = n => rail.stations.find(s => s.name === n);
const kst = (y, m, d, h, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
const ride = (a, b, now, dx = 0) => { const A = S(a), B = S(b), t = rail.trip(A.x + dx, A.z, B.x + 30, B.z); assert.ok(t, `${a} > ${b} is a train trip`); return [hop.onTrip(t, A.x + dx, A.z, now), t]; };
// The coastal route adds new terminals for existing metro cities. Both
// conventional and high speed stations should count toward the same city.
const coastalDay = kst(2026, 12, 10, 9);
assert.deepEqual(ride('부전', '태화강', coastalDay)[0].added, ['부산', '울산']);
assert.deepEqual(ride('부산역', '울산', coastalDay)[0].added, []);
assert.deepEqual(ride('울산', '서대구', coastalDay)[0].added, ['대구']);
assert.deepEqual(ride('울산', '동대구역', coastalDay)[0].added, []);
let day1 = kst(2026, 12, 12, 8);
assert.deepEqual(hop.state(day1).cities, []);
let [ev] = ride('서울역', '대전역', day1);
assert.ok(ev.counted); assert.deepEqual(ev.added, ['서울', '대전']); assert.ok(!ev.done);
[ev] = ride('대전역', '동대구역', day1 + 36e5); assert.deepEqual(ev.added, ['대구']);
// 광역시 아닌 역 도착은 안 셈
[ev] = ride('동대구역', '김천구미', day1 + 2 * 36e5); assert.equal(ev.counted, false); assert.equal(hop.state(day1).legs.length, 2);
[ev] = ride('동대구역', '울산', day1 + 3 * 36e5); assert.deepEqual(ev.added, ['울산']); assert.ok(!ev.done);
// 같은 도시 다시는 더하지 않음
[ev] = ride('울산', '동대구역', day1 + 4 * 36e5); assert.deepEqual(ev.added, []); assert.ok(ev.counted);
[ev] = ride('동대구역', '부산역', day1 + 5 * 36e5);
assert.deepEqual(ev.added, ['부산']); assert.ok(ev.done && ev.first, 'five metro cities in one day: badge');
let st = hop.state(day1 + 5 * 36e5);
assert.deepEqual(st.cities, ['서울', '대전', '대구', '울산', '부산']); assert.equal(st.got, 5); assert.equal(st.legs.length, 5); assert.ok(st.badge > 0 && st.days === 1 && st.best === 5);
[ev] = ride('부산역', '울산', day1 + 6 * 36e5); assert.ok(!ev.done, 'done fires once a day');
// 3. KST 자정에 비움(23:50 은 같은 날, 다음 날 00:10 은 새날). 배지,가장 많이 간 날은 그대로
assert.equal(hop.state(kst(2026, 12, 12, 23, 50)).got, 5);
st = hop.state(kst(2026, 12, 13, 0, 10));
assert.deepEqual([st.got, st.legs.length, st.best, st.days], [0, 0, 5, 1]); assert.ok(st.badge);
// 다른 날 다시 해내면 날 수만 늘고 처음 보상은 없음. 이번엔 광명에서(서울 HOP_FROM_R 안) 출발
const day2 = kst(2026, 12, 20, 9);
const GM = S('광명'), tG = rail.trip(GM.x, GM.z, S('대전역').x, S('대전역').z);
assert.ok(tG, 'Gwangmyeong > Daejeon is a train trip');
ev = hop.onTrip({ ...tG, from: '광명' }, GM.x, GM.z, day2); assert.deepEqual(ev.added, ['서울', '대전'], 'Gwangmyeong departure counts as Seoul');
assert.ok(Math.hypot(GM.x - S('서울역').x, GM.z - S('서울역').z) < HOP_FROM_R);
ride('대전역', '광주송정역', day2 + 36e5);
// 호남선은 대전을 지나지 않음: 오송(광역시 아님)에서 경부선으로 갈아탐
[ev] = ride('광주송정역', '오송', day2 + 2 * 36e5); assert.equal(ev.counted, false);
[ev] = ride('오송', '동대구역', day2 + 3 * 36e5); assert.deepEqual(ev.added, ['대구']);
[ev] = ride('동대구역', '부산역', day2 + 4 * 36e5);
assert.ok(ev.done && !ev.first); assert.equal(hop.state(day2 + 4 * 36e5).days, 2);
// 4. 다음 기차: 오늘 안 간 광역시 역, 지금 자리에서 바로 기차 여행이 되는 곳
const day3 = kst(2026, 12, 21, 9);
const seoul = S('서울역');
let nx = hop.next(seoul.x, seoul.z, day3);
assert.ok(nx && METRO_OF[nx.st.name] === nx.city && nx.city !== '서울', 'from Seoul station: another metro city (Yongsan and Suseo are too close to be a trip)');
assert.ok(rail.trip(seoul.x, seoul.z, nx.st.x, nx.st.z), 'the suggestion is a real train trip from here');
hop.onTrip({ line: 'x', from: '서울역', to: nx.st.name, min: 60 }, seoul.x, seoul.z, day3);
const nx2 = hop.next(nx.st.x, nx.st.z, day3);
assert.ok(nx2 && !hop.state(day3).cities.includes(nx2.city), 'never suggests a city already done today');
// 엉망 저장
assert.equal(createHopper({ hop: 7 }, rail).state(day3).got, 0);
assert.equal(createHopper({ hop: [] }, rail).state(day3).best, 0);

// 5. 게임 연결: 순간이동 출발점(st.tpFrom) + checkRail 이 기차 여행을 세고, 보상 한 번, J 카드와 단추
const mem = new Map(), toasts = [], timers = [], paid = [], tele = [];
const mkEl = () => { const e = { classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {} }; return e; };
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.document = { createElement: mkEl, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
globalThis.setInterval = () => ({ unref() {} }); globalThis.setTimeout = fn => (timers.push(fn), 0); globalThis.clearTimeout = () => {};
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const G = { st: { pos: { x: 0, z: 0 }, tpFrom: null } };
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, teleport: (x, z, l) => tele.push([x, z, l]), reward: (xp, won) => paid.push([xp, won]) });
const go = (a, b) => { const A = S(a), B = S(b); G.st.tpFrom = [A.x, A.z, performance.now()]; G.st.pos = { x: B.x + 40, z: B.z }; cd.checkRail(B.x + 40, B.z); timers.splice(0).forEach(f => f()); };
let card = cd.hopperCard(seoul.x, seoul.z);
assert.equal(card.title, `🚄 광역시 기차 순례 (오늘 0/${HOP_GOAL})`); assert.ok(card.desc.includes('⬜ <span>서울</span>') && card.desc.includes('오늘 탄 기차가 아직 없어요'));
assert.ok(card.btns.length === 1 && card.btns[0][0].startsWith('🚄 다음 기차: '));
card.btns[0][1](); assert.equal(tele.length, 1); assert.ok(METRO_OF[tele[0][2]], 'button rides to a metro city station');
go('서울역', '대전역');
assert.ok(toasts.includes(`🚄 광역시 기차 순례: 오늘 2/${HOP_GOAL} (서울/대전)`), toasts.join(' | '));
assert.ok(isReward(toasts.at(-1)), 'progress counts as a stamp notice (shown when notices are quiet)');
go('대전역', '동대구역'); go('동대구역', '울산');
const paidBefore = paid.length;
go('울산', '부산역');
card = cd.hopperCard(S('부산역').x, S('부산역').z);
assert.equal(card.got, true); assert.equal(card.title, `🏅 광역시 기차 순례 (오늘 ${HOP_GOAL}/${HOP_GOAL})`);
assert.ok(card.desc.includes('✅ <span>부산</span>') && card.desc.includes('<span>울산</span> → <span>부산역</span>') && card.desc.includes('🏅 배지 (해낸 날 1일)'), card.desc);
assert.ok(paid.slice(paidBefore).some(([x, w]) => x === HOP_REWARD[0] && w === HOP_REWARD[1]), 'badge reward paid');
go('부산역', '울산');
assert.equal(paid.filter(([x, w]) => x === HOP_REWARD[0] && w === HOP_REWARD[1]).length, 1, 'badge reward once');
assert.ok(JSON.parse(mem.get('koreaCityStamps')).hop.badge > 0, 'saved with the other stamps');
// 오래된 출발점(5 초 넘음)은 기차 여행 아님
const legs = cd.hopper.state().legs.length; G.st.tpFrom = [seoul.x, seoul.z, performance.now() - 10e3]; cd.checkRail(S('대전역').x, S('대전역').z);
assert.equal(cd.hopper.state().legs.length, legs);
// J 창(quests.js) '전국 도시' 탭에 카드
assert.ok(/if \(cd\.hopperCard\) \{ const v = cd\.hopperCard\(P\.x, P\.z\); addCard\(v\.got, v\.title, v\.desc, v\.btns\.map/.test(rd('public/quests/quests.js')));

// 6. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
assert.equal(tr(`🚄 광역시 기차 순례 (오늘 2/${HOP_GOAL})`), `🚄 Metro city rail hopper (today 2/${HOP_GOAL})`);
assert.equal(tr(`🚄 광역시 기차 순례: 오늘 2/${HOP_GOAL} (서울/대전)`).replace(/\(.*\)$/, ''), `🚄 Metro city rail hopper: today 2/${HOP_GOAL} `);
assert.equal(tr('🏅 광역시 기차 순례'), '🏅 Metro city rail hopper');
assert.equal(tr(`하루에 광역시 ${HOP_GOAL}곳을 기차로 다녔어요`), `You rode trains between ${HOP_GOAL} metro cities in one day`);
for (const s of ['오늘 탄 기차가 아직 없어요', '가장 많이 간 날 3곳', '🏅 배지 (해낸 날 2일)', '🚄 다음 기차: 부산역', `하루(한국 시간 날짜) 안에 고속, 일반열차로 광역시 ${HOP_GOAL}곳을 오가면 배지예요. 기차역 800 m 안으로 바로 가면 기차 여행이에요`])
  assert.ok(!/[가-힣]/.test(tr(s)) || s.startsWith('🚄 다음 기차'), tr(s));
for (const c of METRO_ORDER) assert.ok(!/[가-힣]/.test(tr(c)), c);
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/hopper-core.js')));

console.log(`[PASS] rail hopper: ${METRO_ORDER.length} metro cities reachable by KTX/SRT; Seoul > Daejeon > Daegu > Ulsan > Busan in one KST day earns the badge (+${HOP_REWARD[0]} XP once, days counted after), non-metro arrivals and repeats not counted, reset at KST midnight, Gwangmyeong departure counts as Seoul, next-train button is a real trip to a city not done today; wired through checkRail (teleport origin), J card, quiet-level stamp notice; English`);
