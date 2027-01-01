// 광역시 날씨 순간(public/journey/weather-moments.js): 게임 날씨가 눈,비일 때 광역시에서 그 도시 첫눈,첫 비 알림 한 번(저장),
// 밖에서(나는 중,운전 중 아님) 모두 60초 버티면 도시마다 한 번 날씨 도장(+XP). 실제 0.5 s 폴로 돌려 알림 설정(모두,조용히,끔)을 따르는지 봄. J 카드, 안내, 영어
// 덤: 영어 개수 표시(n/m) 앞 낱말이 단수 명사가 아님(Photo spot 0/9 같은 것)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url), rd = p => readFileSync(new URL(p, root), 'utf8');
const { WX_CITIES, WX_KINDS, WX_NEED_S, WX_DT_MAX, WX_REWARD, createWeatherMoments } = await import('../public/journey/weather-moments.js');
const { isReward } = await import('../public/journey/toast-level.js');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];

// 1. core
assert.deepEqual(WX_CITIES, ['부산', '대구', '인천', '광주', '대전', '울산']);
assert.deepEqual(Object.keys(WX_KINDS), ['snow', 'rain']);
{
  const sv = { wx: [] }, w = createWeatherMoments(sv);
  assert.deepEqual(sv.wx, {});
  assert.deepEqual(w.step({ city: '부산', mode: 'clear', onFoot: true, now: 0 }), { first: null, stamp: null, city: '부산' });
  assert.deepEqual(w.step({ city: '강원 춘천시', mode: 'snow', onFoot: true, now: 0 }).first, null, 'metro cities only');
  assert.equal(w.step({ city: '부산', mode: 'rain', onFoot: true, now: 1e3 }).first, 'rain');
  assert.equal(w.step({ city: '부산', mode: 'rain', onFoot: true, now: 2e3 }).first, null, 'first rain once');
  for (let t = 3; t <= 30; t++) w.step({ city: '부산', mode: 'rain', onFoot: true, now: t * 1e3 });
  assert.equal(w.held('부산'), 29);
  w.step({ city: '부산', mode: 'rain', onFoot: false, now: 40e3 }); w.step({ city: '부산', mode: 'rain', onFoot: true, now: 80e3 }); assert.equal(w.held('부산'), 29, 'sheltered time and the gap after it do not count');
  w.step({ city: '부산', mode: 'rain', onFoot: true, now: 500e3 }); assert.equal(w.held('부산'), 29 + WX_DT_MAX, 'a long gap counts at most ' + WX_DT_MAX + ' s');
  w.step({ city: '부산', mode: 'clear', onFoot: true, now: 501e3 }); w.step({ city: '부산', mode: 'snow', onFoot: true, now: 600e3 });
  assert.equal(w.held('부산'), 31, 'clear sky pauses, time kept');
  let ev; for (let t = 601; t < 700 && !ev?.stamp; t++) ev = w.step({ city: '부산', mode: 'snow', onFoot: true, now: t * 1e3 });
  assert.equal(ev.stamp, 'snow'); assert.ok(sv.wx.부산.done && sv.wx.부산.kind === 'snow' && sv.wx.부산.rain === 1e3 && sv.wx.부산.snow === 600e3);
  assert.equal(w.step({ city: '부산', mode: 'snow', onFoot: true, now: 800e3 }).stamp, null, 'once per city');
  assert.deepEqual(w.progress(), { got: 1, n: 6 });
}

// 2. 게임: 실제 폴(0.5 s)로
let T = Date.UTC(2026, 11, 20, 3);
Date.now = () => T;
const timers = [];
const el = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {} });
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
let poll = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const all = [], paid = [];
const G = { st: { pos: { x: 0, z: 0 }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: () => 0 };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
assert.ok(poll, 'the 0.5 s poll');
const wxT = () => all.filter(m => /^(❄️|🌧️|☔)/u.test(m));
const centre = name => { const c = cd.core.cities.find(q => q.name === name); const p = c.regions[0]; assert.equal(cd.core.cityAt(p.x, p.z), c); return p; };
const BS = centre('부산'), DG = centre('대구');
const run = (p, s, mode = 'walk', step = 1) => { G.st.pos = { x: p.x, z: p.z }; G.st.mode = mode; for (let i = 0; i < s; i += step) { T += step * 1e3; poll(); } };
const wxPaid = () => paid.filter(([x, w]) => x === WX_REWARD[0] && w === WX_REWARD[1]).length;
// 맑음 부산, 서울 쪽 눈: 없음
run(BS, 3); G.weather.mode = 'snow'; run({ x: 0, z: 0 }, 3);
assert.deepEqual(wxT(), []);
// 부산 비(알림: 모두): 첫 비 알림, 저장
G.weather.mode = 'rain'; run(BS, 1);
assert.deepEqual(wxT(), ['🌧️ 부산에 비가 와요. 밖에서 1분 걸으면 날씨 도장']); assert.ok(!isReward(wxT()[0]), 'an ambient notice');
assert.ok(JSON.parse(mem.get('koreaCityStamps')).wx.부산.rain);
// 30초 걷고, 운전 30초, 날기 30초: 안 셈
run(BS, 30); run(BS, 30, 'drive'); run(BS, 30, 'fly');
assert.equal(cd.wx.held('부산'), 30);
// 알림 '조용히': 첫눈 알림은 숨김(저장은 됨), 도장 알림(+XP)은 보임
cd.setToastLevel('quiet'); all.length = 0;
G.weather.mode = 'snow'; run(BS, 31);
assert.ok(cd.wx.saved.부산.snow, 'first snow recorded'); assert.ok(cd.wx.stamped('부산'));
assert.deepEqual(wxT(), [`❄️ 부산 날씨 도장: 눈 속을 1분 걸었어요! +${WX_REWARD[0]} XP, ${WX_REWARD[1].toLocaleString()}원`]); assert.ok(isReward(wxT()[0]));
assert.equal(wxPaid(), 1);
// 알림 '끔': 대구 첫눈,도장 알림 모두 숨김, 보상은 받음
cd.setToastLevel('off'); all.length = 0;
run(DG, 62);
assert.deepEqual(wxT(), []); assert.ok(cd.wx.stamped('대구')); assert.equal(wxPaid(), 2);
// 다시 모두: 도장 있는 부산의 비는 이미 알림 → 조용, 새 판에서도 저장된 첫 비라 조용
cd.setToastLevel('all'); all.length = 0;
G.weather.mode = 'rain'; run(BS, 5); assert.deepEqual(wxT(), []);
// 도장 뒤 처음 보는 날씨는 짧게(도장 문구 없이): 대구 비
run(DG, 1); assert.deepEqual(wxT(), ['🌧️ 대구에 비가 와요']);
// 버튼 대답은 늘 보임: 직접 부른 checkWx(폴 밖)는 '끔'에서도 보임
cd.setToastLevel('off'); all.length = 0; G.weather.mode = 'snow';
const IC = centre('인천'); G.st.pos = { x: IC.x, z: IC.z }; cd.checkWx(IC.x, IC.z, T);
assert.deepEqual(wxT(), ['❄️ 인천의 첫눈이에요. 밖에서 1분 걸으면 날씨 도장'], 'outside the poll is not ambient');
cd.setToastLevel('all');
// J 카드
const card = cd.wxCard();
assert.equal(card.title, '☔ 날씨 도장 (2/6)');
assert.ok(card.desc.startsWith('❄️ <span>부산</span><span>, </span>❄️ <span>대구</span><span>, </span>⬜ <span>인천</span>'), card.desc);
// 연결
assert.ok(rd('public/journey/city-discovery.js').includes('safe.checkBites(G.st.pos.x, G.st.pos.z); safe.checkWx(G.st.pos.x, G.st.pos.z);'), 'polled');
assert.ok(rd('public/quests/quests.js').includes('if (cd.wxCard) { const v = cd.wxCard(); addCard(v.got, v.title, v.desc, []); }'));
assert.ok(rd('public/journey/guide-core.js').includes("if (f.wx) add('wx', '☔ 날씨 도장', ["));

// 3. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
const lines = [card.title, ...[...card.desc.matchAll(/<span>([^<]*)<\/span>/g)].map(m => m[1])];
for (const c of WX_CITIES) lines.push(`🌧️ ${c}에 비가 와요`, `🌧️ ${c}에 비가 와요. 밖에서 1분 걸으면 날씨 도장`, `❄️ ${c}의 첫눈이에요`, `❄️ ${c}의 첫눈이에요. 밖에서 1분 걸으면 날씨 도장`,
  `❄️ ${c} 날씨 도장: 눈 속을 1분 걸었어요! +60 XP, 600원`, `🌧️ ${c} 날씨 도장: 빗속을 1분 걸었어요! +60 XP, 600원`);
for (const s of lines) assert.ok(!/[가-힣]/.test(tr(s)), s + ' > ' + tr(s));
assert.equal(tr('❄️ 부산의 첫눈이에요'), '❄️ First snow in Busan');
// 개수 표시: 사진 명소, 사진 도장, 노점은 복수, 1 일 때 어색한 '1 trips' 없음
assert.equal(tr('📸 사진 명소 0/9'), '📸 Photo spots 0/9');
assert.equal(tr('✅ 사진 도장 3/9'), '✅ Photo stamps 3/9');
assert.equal(tr('노점 2/4'), 'Stalls 2/4');
assert.equal(tr('(1번 탐)'), '(trips: 1)'); assert.equal(tr('(도장 1)'), '(stamps: 1)'); assert.equal(tr('2026년 도장 1'), 'Stamps in 2026: 1');
// 사전 전체: 'n/m' 바로 앞 낱말이 개수를 세는 단수 명사가 아님(묶음 이름 'souvenir box', 차례 'errand 2/3' 같은 것은 괜찮음)
const SINGULAR = new Set(['spot', 'stamp', 'stall', 'city', 'food', 'festival', 'photo', 'station', 'stop', 'view', 'summit', 'legend', 'souvenir', 'pin', 'dish', 'trip', 'hero', 'market', 'sight', 'stop']);
const bad = [];
for (const v of Object.values(dict)) for (const m of String(v).matchAll(/([A-Za-z]+):? \(?\{\d\}\/\{\d\}/g)) if (SINGULAR.has(m[1].toLowerCase())) bad.push(v);
assert.deepEqual(bad, [], 'count labels read as plurals');
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/weather-moments.js')));

console.log(`[PASS] weather moments: ${WX_CITIES.length} metro cities, in-game snow or rain gives that city's first-snow / first-rain notice once (saved), ${WX_NEED_S} s outside on foot (driving, flying, clear sky pause; gaps count at most ${WX_DT_MAX} s) gives a weather stamp once per city +${WX_REWARD[0]} XP; run through the real 0.5 s poll: notices follow the toast setting (all / quiet keeps the stamp / off hides both, reward still paid); J card, guide, English; count labels plural (Photo spots, Photo stamps, Stalls, trips: 1)`);
