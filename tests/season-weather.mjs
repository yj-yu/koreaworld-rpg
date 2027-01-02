// 지방 계절 날씨 연출: 규칙(도시, KST 달, 하루 때), 날씨 모드 빌리기와 되돌리기, 사용자나 뉴스가 바꾸면 손 떼기,
// 날씨 모듈이 받아지기 전(대역, root 없음)에는 아무것도 안 함, 알림과 영어 화면
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const { pickRule, createSeasonFx, kstMonth, SEASON_RULES } = await import('../public/journey/season-core.js');

// 1. 규칙
assert.equal(pickRule('부산', 5, 'morning').id, 'sea-fog');
assert.equal(pickRule('인천', 7, 'morning').mode, 'haze');
assert.equal(pickRule('부산', 5, 'noon'), null, 'fog only in the morning');
assert.equal(pickRule('부산', 11, 'morning'), null, 'not in autumn');
assert.equal(pickRule('대구', 7, 'noon').id, 'summer-haze');
assert.equal(pickRule('대구', 7, 'night'), null);
assert.equal(pickRule('강원 평창군', 1, 'night').mode, 'snow');
assert.equal(pickRule('강원 강릉시', 12, 'noon').mode, 'snow');
assert.equal(pickRule('강원 강릉시', 3, 'noon'), null);
assert.equal(pickRule('경기 수원시', 1, 'noon'), null);
assert.equal(pickRule(null, 1, 'noon'), null);
assert.equal(kstMonth(Date.UTC(2026, 11, 31, 15, 30)), 1, 'KST: 31 Dec 15:30 UTC is already January');
assert.equal(kstMonth(Date.UTC(2026, 11, 31, 14, 0)), 12);

// 2. 빌리기와 되돌리기
const mkW = (mode = 'clear') => ({ mode, root: {}, calls: [], setWeather(m, silent) { this.calls.push([m, silent]); this.mode = m; return m; } });
let W = mkW(), fx = createSeasonFx();
assert.equal(fx.step('강원 평창군', 1, 'noon', W).applied.id, 'gangwon-snow');
assert.deepEqual(W.calls, [['snow', true]], 'silent: no weather toast from weather.js');
assert.equal(fx.step('강원 평창군', 1, 'noon', W).applied, null, 'once');
const e2 = fx.step('강원 강릉시', 1, 'noon', W);
assert.ok(e2.applied && !e2.restored && W.calls.length === 1 && W.mode === 'snow', 'next Gangwon city: hand over without flicker');
assert.equal(fx.step(null, 1, 'noon', W).restored, true); assert.equal(W.mode, 'clear', 'left: restored to clear');
// 하루 때가 바뀌면 되돌림
W = mkW(); fx = createSeasonFx();
fx.step('부산', 5, 'morning', W); assert.equal(W.mode, 'haze');
fx.step('부산', 5, 'noon', W); assert.equal(W.mode, 'clear');
// 비가 오고 있으면 덮지 않음
W = mkW('rain'); fx = createSeasonFx();
assert.equal(fx.step('부산', 5, 'morning', W).applied, null); assert.equal(W.mode, 'rain');
// 사용자가 바꾸면 손 떼고 다시 덮지 않음, 떠났다 오면 다시
W = mkW(); fx = createSeasonFx();
fx.step('대구', 7, 'noon', W); W.mode = 'clear';
assert.equal(fx.step('대구', 7, 'noon', W).applied, null, 'user chose clear: not re-applied');
W.mode = 'rain'; fx.step(null, 7, 'noon', W); assert.equal(W.mode, 'rain', 'not restored over the user choice');
W.mode = 'clear'; assert.equal(fx.step('대구', 7, 'noon', W).applied.id, 'summer-haze', 'back later: applied again');
fx.release(W); assert.equal(W.mode, 'clear');
// 날씨 모듈 없음
assert.deepEqual(createSeasonFx().step('부산', 5, 'morning', null), { applied: null, restored: false });

// 3. 화면: city-discovery 의 0.5초 확인
const els = [], timers = [];
const el = () => { const e = { classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '' }; els.push(e); return e; };
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
let poll = null; globalThis.setInterval = fn => ((poll = fn), { unref() {} });
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const toasts = [];
const real = mkW();
const G = { st: { pos: { x: 0, z: 0 } }, env: { tod: 'noon' }, weather: { mode: 'clear', setWeather() { throw Error('stand-in must not be used'); } } };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G });
const pc = cd.core.cities.find(c => c.id === '강원 평창군'), jan = Date.UTC(2027, 0, 10, 3);
// 대역(root 없음)이면 아무것도 안 함
assert.equal(cd.checkSeason(pc.regions[0].x, pc.regions[0].z, jan).applied, null);
G.weather = real;
// A regional forecast is still on the way. Let it claim the sky before
// applying a seasonal fallback, including when the fallback itself is wind.
const jeju = cd.core.cities.find(c => c.id.startsWith('제주 ')).regions[0];
real.livePending = true;
assert.equal(cd.checkSeason(jeju.x, jeju.z, jan).applied, null);
assert.equal(real.mode, 'clear');
real.livePending = false;
assert.equal(cd.checkSeason(pc.regions[0].x, pc.regions[0].z, jan).applied.id, 'gangwon-snow');
timers.splice(0).forEach(fn => fn());
assert.deepEqual(toasts, ['❄️ 평창: 겨울 눈 (계절 연출)']);
assert.equal(cd.checkSeason(0, 0, jan).restored, true); assert.equal(real.mode, 'clear');
assert.ok(typeof poll === 'function');
// 실황(그 자리 실제 날씨)을 받았으면 계절 연출은 덮지 않고, 빌려 둔 것은 돌려준다 (실황이 바뀐 날씨를 넣을 수 있게)
assert.equal(cd.checkSeason(pc.regions[0].x, pc.regions[0].z, jan).applied.id, 'gangwon-snow'); assert.equal(real.mode, 'snow');
real.liveData = { live: true };
const evL = cd.checkSeason(pc.regions[0].x, pc.regions[0].z, jan);
assert.equal(evL.applied, null); assert.equal(real.mode, 'clear', 'borrowed snow given back once live weather is in');
assert.equal(cd.checkSeason(pc.regions[0].x, pc.regions[0].z, jan).applied, null);
delete real.liveData; timers.splice(0);

// 4. 영어 화면
const dict = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const names = {
  'sea-fog': ['부산', '인천'],
  'summer-haze': ['대구'],
  'gangwon-snow': cd.core.cities.filter(c => /^강원 /.test(c.id)).map(c => c.name),
  'jeju-wind': cd.core.cities.filter(c => /^제주 /.test(c.id)).map(c => c.name),
  'jangma-rain': cd.core.cities.filter(c => /^(광주|전남 |전북 |경남 |제주 )/.test(c.id)).map(c => c.name),
};
for (const [id, , , , , icon, label] of SEASON_RULES) for (const n of names[id]) {
  const t = `${icon} ${n}: ${label} (계절 연출)`, r = win.__i18n.tr(t);
  assert.ok(!/[가-힣]/.test(r), `${t} => ${r}`);
}
assert.equal(win.__i18n.tr('❄️ 평창: 겨울 눈 (계절 연출)'), '❄️ Pyeongchang: winter snow (seasonal effect)');
console.log(`[PASS] season weather: ${SEASON_RULES.length} regional rules, borrow and restore, user wins, English`);
