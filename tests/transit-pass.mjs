// 지역 교통 패스: 광역시에서 버스를 타고(traffic.riding) 300 m 넘게 가면 그 도시 도장, 6곳 중 5곳이면 완성(보상 한 번),
// 서울,도시 밖,걷기,순간이동 튐은 치지 않음, 저장, 카드, 퀘스트 연결, 영어 화면
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const { createTransitPass, PASS_CITIES, GOAL, RIDE_M } = await import('../public/journey/transit-pass.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const ids = new Set(CITY_DATA.cities.map(c => c.id));
for (const c of PASS_CITIES) assert.ok(ids.has(c), c);
assert.equal(GOAL, 5); assert.equal(PASS_CITIES.length, 6);

// 1. 순수 논리
const S = {}, p = createTransitPass(S), bus = { lineNo: '1001', lineName: 'A ~ B (추정)' };
assert.equal(p.step(0, 0, null, '부산'), null, 'walking');
assert.equal(p.step(0, 0, bus, null), null, 'outside cities');
assert.equal(p.step(0, 0, bus, '경기 수원시'), null, 'not a metro city');
assert.equal(p.riding, null);
p.step(0, 0, bus, '부산');
let ev = null; for (let x = 10; x <= RIDE_M - 10; x += 10) ev = p.step(x, 0, bus, '부산') || ev;
assert.equal(ev, null, 'under 300 m');
ev = p.step(RIDE_M + 5, 0, bus, '부산');
assert.deepEqual([ev.city, ev.no, ev.got, ev.complete], ['부산', '1001', 1, false]);
assert.equal(S.pass['부산'][1], '1001');
assert.equal(p.step(RIDE_M + 20, 0, bus, '부산'), null, 'once per city');
// 순간이동 튐(200 m 넘게 한 번에)은 거리로 안 침
p.step(0, 0, null, null); p.step(0, 0, bus, '대구'); p.step(5000, 0, bus, '대구');
assert.equal(p.step(5010, 0, bus, '대구'), null, 'jump ignored');
// 내렸다 다시 타면 처음부터
p.step(5010, 0, null, '대구'); p.step(5010, 0, bus, '대구'); assert.equal(p.riding.m, 0);
const ride = (c, no = '7') => { const b = { lineNo: no }; p.step(0, 0, null, null); p.step(0, 0, b, c); let e = null; for (let x = 20; x <= 400; x += 20) e = p.step(x, 0, b, c) || e; return e; };
assert.equal(ride('대구').got, 2); assert.equal(ride('인천').got, 3); assert.equal(ride('광주').got, 4);
const last = ride('대전'); assert.ok(last.complete && last.got === 5, 'complete at 5');
assert.equal(ride('울산').complete, false, 'complete reward only once');
assert.deepEqual(p.progress(), { got: 6, n: 6, goal: 5, done: true });
const bad = { pass: 'x' }; createTransitPass(bad); assert.deepEqual(bad.pass, {});

// 2. 화면: 0.5 s 폴(checkPass)과 같은 경로, G.traffic().riding
const els = [];
const el = () => { const e = { classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '' }; els.push(e); return e; };
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const timers = []; globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
globalThis.setInterval = () => ({ unref() {} });
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
let riding = null; const traffic = { get riding() { return riding; } };
const toasts = [], rewards = [];
const { createCityDiscovery, STORE_KEY, REWARD } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G: { traffic: () => traffic }, reward: (x, w) => rewards.push([x, w]) });
const bs = cd.core.cities.find(c => c.id === '부산').regions[0];
cd.checkPass(bs.x, bs.z); assert.equal(cd.pass.riding, null, 'walking');
riding = { lineNo: '1001', lineName: 'x' };
for (let i = 0; i <= 40; i++) cd.checkPass(bs.x + i * 10, bs.z);
assert.deepEqual(toasts, [`🚌 교통 패스 도장: 부산 (1/${GOAL}) +${REWARD.pass[0]} XP`]);
assert.deepEqual(rewards, [REWARD.pass]);
assert.equal(JSON.parse(mem.get(STORE_KEY)).pass['부산'][1], '1001');
// traffic 이 아직 없거나(지연 로드) 던져도 괜찮음
const cd2 = createCityDiscovery({ toast() {}, toXZ, G: { traffic: () => { throw Error('x'); } } });
assert.equal(cd2.checkPass(bs.x, bs.z), null);
const card = cd.passCard();
assert.equal(card.title, `🚌 지역 교통 패스 (1/${GOAL})`);
assert.ok(card.desc.includes('✅ <span>부산</span> <span>🚌 1001</span>') && card.desc.includes('⬜ <span>울산</span>'));
assert.ok(readFileSync(new URL('public/quests/quests.js', root), 'utf8').includes('if (cd.passCard) { const v = cd.passCard(); addCard(v.got, v.title, v.desc, []); }'));
assert.ok(readFileSync(new URL('public/journey/city-discovery.js', root), 'utf8').includes('checkFest(p.x, p.z); checkPass(p.x, p.z); }, 500)'), 'in the poll');

// 3. 영어 화면
const dict = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const left = [];
const chk = s => { for (const q of String(s).split(/<[^>]+>/)) if (/[가-힣]/.test(q) && /[가-힣]/.test(win.__i18n.tr(q))) left.push(q); };
chk(card.title); chk(card.desc); toasts.forEach(chk);
chk(`🏆 교통 패스 완성! +${REWARD.passAll[0]} XP, ${REWARD.passAll[1].toLocaleString()}원`);
assert.deepEqual(left, [], 'Korean left: ' + left.join(' | '));
assert.equal(win.__i18n.tr(toasts[0]), `🚌 Transit pass stamp: Busan (1/5) +${REWARD.pass[0]} XP`);
assert.equal(win.__i18n.tr(`🏆 교통 패스 완성! +300 XP, 3,000원`), '🏆 Transit pass complete! +300 XP, 3,000 won');
console.log(`[PASS] transit pass: ${PASS_CITIES.length} metro cities, ${RIDE_M} m bus ride via traffic.riding, ${GOAL} complete the pass, card, English`);
