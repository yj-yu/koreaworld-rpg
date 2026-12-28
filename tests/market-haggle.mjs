// 장날 흥정(public/journey/haggle-core.js): 오일장 노점(stalls.at) 가까이 걸을 때 Shift+H 로 짧은 흥정 한 장면.
// 정해 둔 다정한 말(묻고, 답하고), 기념품 하나 작은 할인(5~12%, 500원 단위), 돈은 그대로(보상은 장마다 처음 한 번 XP 만), 그날 다시 하면 '벌써 깎아 드렸어요',
// 알림 하루 한 번, 키는 노점 가까이에서만(평소 H 는 키 막대 숨기기), 운전 중,장 닫힌 때 없음, 장 카드 한 줄, 여정 안내, 영어
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const root = new URL('../', import.meta.url), rd = p => readFileSync(new URL(p, root), 'utf8');
const HG = await import('../public/journey/haggle-core.js');
const { GOODS, ASK, YES, AGAIN, HAGGLE_R, HAGGLE_XP, CUT_MIN, CUT_MAX, CUT_STEP, LOG_MAX, dealFor, nearStall, createHaggle } = HG;
const { MARKET_DATA } = await import('../public/journey/market-data.js');
const { createMarketCore, PROP_R } = await import('../public/journey/market-core.js');
const { KEYS, keyIs, buildGuide } = await import('../public/journey/guide-core.js');
const { isReward } = await import('../public/journey/toast-level.js');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const at = (y, mo, d, h = 10) => Date.UTC(y, mo - 1, d, h - 9);

// 1. 자료: 흔한 장터 물건(상표 없음, 한글 이름), 값은 천 원 단위, 말은 존댓말이고 쉼표 없음
assert.equal(GOODS.length, 10);
for (const [icon, name, price] of GOODS) {
  assert.ok(/^[가-힣 ]+$/.test(name) && name.length <= 10, name);
  assert.ok(Number.isInteger(price / 1000) && price >= 5000 && price <= 20000, name + ' ' + price);
  assert.equal([...new Intl.Segmenter().segment(icon)].length, 1);
}
const BAD = ['바가지', '사기', '촌', '놈', '년', '새끼', '해라', '하냐', '했냐', '어이'];
for (const l of [...ASK, ...YES, AGAIN]) {
  assert.ok(!l.includes(','), 'no comma (English i18n splits on ", "): ' + l);
  assert.ok(/(요|요\?|죠|세요|까요\?|나요\?)$/.test(l), 'polite ending: ' + l);
  for (const b of BAD) assert.ok(!l.includes(b), `no rude word (${b}): ${l}`);
  assert.ok(!/[A-Za-z0-9]/.test(l) && l.length <= 30, l);
}
// 그날 그 장의 흥정: 같은 장,같은 날이면 같음, 할인은 5~12% 를 500원 단위로(최소 500원), 여러 날이면 물건,말이 고루
const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 1) + i * 864e5).toISOString().slice(0, 10));
const seen = { g: new Set(), a: new Set(), y: new Set() };
for (const m of MARKET_DATA.markets.map(r => r[0])) for (const d of days) {
  const e = dealFor(m, d);
  assert.deepEqual(dealFor(m, d), e);
  assert.ok(e.cut % CUT_STEP === 0 && e.cut >= CUT_STEP && e.final === e.price - e.cut, JSON.stringify(e));
  assert.ok(e.cut <= Math.ceil(e.price * CUT_MAX / CUT_STEP) * CUT_STEP && e.cut >= Math.min(CUT_STEP, e.price) && e.cut / e.price >= CUT_MIN - CUT_STEP / e.price, `${e.cut}/${e.price}`);
  seen.g.add(e.name); seen.a.add(e.ask); seen.y.add(e.yes);
}
assert.deepEqual([seen.g.size, seen.a.size, seen.y.size], [GOODS.length, ASK.length, YES.length], 'every item and line shows up');
// 노점 거리
assert.equal(nearStall([[0, 0], [10, 0]], 9, 0), 1); assert.equal(nearStall([[0, 0]], HAGGLE_R + 0.1, 0), null); assert.equal(nearStall(null, 0, 0), null);
// core: 처음, 그날 다시, 다음 날(XP 없음), 기록 LOG_MAX, 잘못 저장된 값
{
  const sv = { hag: [], hagLog: 'x' }, h = createHaggle(sv);
  const a = h.haggle('구포시장', '2026-12-12');
  assert.ok(a.first && !a.again && a.final < a.price);
  assert.deepEqual(h.haggle('구포시장', '2026-12-12'), { again: true, line: AGAIN });
  const b = h.haggle('구포시장', '2026-12-17'); assert.ok(!b.first && !b.again);
  assert.deepEqual(sv.hag.구포시장, { d: '2026-12-17', n: 2 }); assert.equal(h.count(), 1);
  for (let i = 0; i < 9; i++) h.haggle('장' + i, '2026-12-12');
  assert.equal(h.log.length, LOG_MAX); assert.equal(h.log[0].m, '장8');
}

// 2. 게임: 정선 아리랑시장 장날(12일) 10시, 노점을 세우고 걸어서 다가감
const timers = [], listeners = new Map();
const el = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '' });
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
globalThis.setInterval = () => ({ unref() {} });
globalThis.addEventListener = (t, f, c) => { if (t === 'keydown' && c === true) listeners.set(f, 1); };
globalThis.removeEventListener = (t, f) => { if (t === 'keydown') listeners.delete(f); };
const runTimers = () => { while (timers.length) timers.shift()(); };
const scene = new THREE.Scene(), toasts = [], paid = [];
const G = { st: { pos: { x: 0, z: 0 }, mode: 'walk' }, env: { tod: 'noon' }, THREE, scene, heightAt: () => 300, streamer: { nearestRoad: (x, z) => ({ x, z, dx: 0, dz: 1, w: 8 }) } };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]) });
const mc = createMarketCore(MARKET_DATA, toXZ), js = mc.markets.find(m => m.name === '정선 아리랑시장');
const day = at(2026, 12, 12, 10), late = at(2026, 12, 12, 18), next = at(2026, 12, 17, 11);
cd.checkMarket(js.x + PROP_R - 50, js.z, day);
assert.equal(cd.stalls?.m?.name, js.name);
const [sx, sz] = cd.stalls.at[3];
// 멀면 없음, 키도 안 잡음
assert.equal(cd.checkHaggle(sx + 30, sz, day), null); assert.equal(listeners.size, 0);
toasts.length = 0;
// 노점 앞: 알림 한 번(하루), 키 잡음
assert.equal(cd.checkHaggle(sx + 2, sz, day), cd.stalls.m);
assert.deepEqual(toasts, [`🧺 ${js.name} 노점: Shift+H 로 흥정해 보기`]);
cd.checkHaggle(sx + 1, sz, day); assert.equal(toasts.length, 1, 'notice once a day'); assert.equal(listeners.size, 1);
const kd = [...listeners.keys()][0];
// 운전 중,장 닫힌 때는 없음
G.st.mode = 'drive'; assert.equal(cd.checkHaggle(sx, sz, day), null); assert.equal(listeners.size, 0, 'released while driving'); G.st.mode = 'walk';
cd.checkHaggle(sx, sz, day); assert.equal(listeners.size, 1);
assert.equal(cd.haggleNow(sx, sz, late), null); assert.equal(toasts.at(-1), '🤝 흥정은 장날 노점 가까이에서 걸을 때 Shift+H');
// 흥정: 묻고(바로), 답하고(1.2 s), 값(2.4 s). 처음이라 +XP, 돈은 0
toasts.length = 0;
const ev = cd.haggleNow(sx, sz, day), d0 = dealFor(js.name, '2026-12-12');
assert.ok(ev.first && ev.name === d0.name && ev.final === d0.final);
assert.deepEqual(toasts, [`🙋 ${d0.ask}`]);
runTimers();
const res = `🤝 흥정: ${d0.icon} ${d0.name} ${d0.price.toLocaleString()}원 > ${d0.final.toLocaleString()}원 (${d0.cut.toLocaleString()}원 깎음) +${HAGGLE_XP} XP`;
assert.deepEqual(toasts, [`🙋 ${d0.ask}`, `🧑‍🌾 ${d0.yes}`, res]);
assert.ok(isReward(res) && !isReward(`🧑‍🌾 ${d0.yes}`));
assert.deepEqual(paid, [[HAGGLE_XP, 0]], 'XP only, no money');
assert.ok(JSON.parse(mem.get('koreaCityStamps')).hag[js.name], 'saved');
// 그날 다시: 상인의 '벌써' 한 줄, 보상 없음
toasts.length = 0; cd.haggleNow(sx, sz, day); runTimers();
assert.deepEqual(toasts, [`🧑‍🌾 ${AGAIN}`]); assert.equal(paid.length, 1);
// 다음 장날(17일): 새 흥정, XP 없음
cd.checkMarket(js.x, js.z, next); const [nx, nz] = cd.stalls.at[0];
toasts.length = 0; const e2 = cd.haggleNow(nx, nz, next); runTimers();
const d1 = dealFor(js.name, '2026-12-17');
assert.ok(!e2.first && toasts.at(-1) === `🤝 흥정: ${d1.icon} ${d1.name} ${d1.price.toLocaleString()}원 > ${d1.final.toLocaleString()}원 (${d1.cut.toLocaleString()}원 깎음)`);
assert.equal(paid.length, 1, 'XP once per market');
// 키: Shift+H 만(Ctrl 등 없이), 입력 칸이면 안 잡음, 평소 H 는 지나감(키 막대 숨기기)
const ev3 = (o) => { const e = { code: 'KeyH', shiftKey: false, prevented: 0, stopped: 0, preventDefault() { this.prevented++; }, stopImmediatePropagation() { this.stopped++; }, ...o }; kd(e); return e; };
const realNow = Date.now; Date.now = () => next;
G.st.pos = { x: nx, z: nz };
try {
  toasts.length = 0;
  assert.equal(ev3({}).prevented, 0, 'plain H untouched');
  assert.equal(ev3({ shiftKey: true, ctrlKey: true }).prevented, 0);
  const e = ev3({ shiftKey: true }); assert.ok(e.prevented && e.stopped); runTimers();
  assert.deepEqual(toasts, [`🧑‍🌾 ${AGAIN}`], 'Shift+H haggles (already done today)');
  assert.equal(ev3({ shiftKey: true, repeat: true }).prevented, 1); assert.equal(toasts.length, 1, 'held key does not repeat');
} finally { Date.now = realNow; }
assert.ok(keyIs(KEYS.haggle, { code: 'KeyH', shiftKey: true }) && KEYS.haggle.label === 'Shift+H');
// 장 카드 한 줄(마지막 흥정), quests.js 가 붙임
const card = cd.marketCard(js.x, js.z, next);
assert.equal(card.haggle, `<br><small><span>🤝 최근 흥정:</span> <span>${js.name}</span> <span>${d1.icon} ${d1.name}</span> <span>${d1.price.toLocaleString()}원 > ${d1.final.toLocaleString()}원</span></small>`);
assert.ok(rd('public/quests/quests.js').includes("addCard(m.got, m.title, m.desc + (m.haggle || ''),"));
assert.ok(rd('public/journey/city-discovery.js').includes('safe.checkTaste(G.st.pos.x, G.st.pos.z); safe.checkHaggle(G.st.pos.x, G.st.pos.z);'), 'polled');
// 돈 체계 그대로: 흥정은 reward(XP, 0) 하나뿐
const hsrc = rd('public/journey/city-discovery.js').split('function haggleNow(')[1].split(/\r?\n  }\r?\n/)[0];
assert.deepEqual([...hsrc.matchAll(/reward\?\.\(([^)]*)\)/g)].map(m => m[1]), ['HAGGLE_XP, 0']);
assert.ok(!/money|wallet|spend|cash/i.test(rd('public/journey/haggle-core.js').replace(/\/\/.*$/gm, '')));
// 여정 안내: 오일장 칸에 한 줄과 키
const gsrc = rd('public/journey/guide-core.js');
assert.ok(gsrc.includes("'장날 노점 가까이에서 걸을 때 흥정 한 번 (기념품 값을 조금 깎아 줘요 / 돈은 그대로)'") && gsrc.includes("[[K.haggle.label, '흥정 (장날 노점 가까이 / 운전 중 제외)']]"));

// 3. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
for (const s of [...GOODS.map(g => g[1]), ...ASK, ...YES, AGAIN, ...ASK.map(a => '🙋 ' + a), ...YES.map(y => '🧑‍🌾 ' + y), '🧑‍🌾 ' + AGAIN, res, toasts[0], '🤝 최근 흥정:', '🤝 흥정은 장날 노점 가까이에서 걸을 때 Shift+H', `🧺 ${js.name} 노점: Shift+H 로 흥정해 보기`])
  assert.ok(!/[가-힣]/.test(tr(s)), s + ' > ' + tr(s));
assert.equal(tr(`🤝 흥정: 🍯 꿀 한 병 15,000원 > 13,500원 (1,500원 깎음) +${HAGGLE_XP} XP`), `🤝 Haggled: 🍯 Jar of honey 15,000 won > 13,500 won (1,500 won off) +${HAGGLE_XP} XP`);
for (const s of [rd('public/journey/haggle-core.js'), hsrc]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

console.log(`[PASS] market haggle: Shift+H within ${HAGGLE_R} m of a market-day stall (notice once a day, key held only there, not while driving or closed) plays a fixed friendly ask and reply and ${Math.round(CUT_MIN * 100)} to ${Math.round(CUT_MAX * 100)}% off one of ${GOODS.length} generic souvenirs (same deal per market per day), +${HAGGLE_XP} XP once per market and no money moved, "already" line the same day, market card line, guide line, English`);
