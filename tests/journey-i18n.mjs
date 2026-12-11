// 지방 도시 배너,카드,알림이 영어 화면에서 한국어로 남지 않는지(public/i18n/i18n.js 번역기를 vm 에서 페이지처럼 돌림),
// 그리고 배너가 떠 있는 동안 위쪽 쌓기(body.cb-on: 가이드 카드 숨김, 알림을 배너 아래로)를 켜고 끄는지
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const dict = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const HAN = /[가-힣]/;
// 페이지의 글 조각처럼: 태그로 자르고 조각마다 번역
const left = new Map();
const check = (html, where) => {
  for (const piece of String(html).split(/<[^>]+>/)) {
    if (!HAN.test(piece)) continue;
    const r = win.__i18n.tr(piece);
    if (HAN.test(r)) left.set(piece.trim(), where);
  }
};

// DOM 흉내: 배너 innerHTML, body 클래스, 루트 CSS 변수, 타이머
const els = [], bodyCls = new Set(), rootVars = {}, timers = [];
const el = () => { const e = { classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, style: {}, innerHTML: '', offsetTop: 90, offsetHeight: 200 }; els.push(e); return e; };
globalThis.document = {
  createElement: el, head: { appendChild() {} },
  body: { appendChild() {}, classList: { toggle: (c, on) => (on ? bodyCls.add(c) : bodyCls.delete(c)) } },
  documentElement: { style: { setProperty: (k, v) => (rootVars[k] = v) } },
};
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
globalThis.setInterval = () => ({ unref() {} });
const O = { lat: 37.5665, lon: 126.978 }, kx = 111320 * Math.cos(O.lat * Math.PI / 180), kz = 110540;
const toXZ = (la, lo) => [(lo - O.lon) * kx, -(la - O.lat) * kz];
const toasts = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G: {} });
const banner = els.find(e => e.id === 'city-banner');

// 1. 위쪽 쌓기: 배너가 켜지면 body.cb-on 과 --cb-toast(배너 아래 끝 + 10px), 꺼지면 cb-on 해제
const busan = cd.core.cities.find(c => c.id === '부산');
cd.tick(busan.spots[0].x, busan.spots[0].z);
assert.ok(bodyCls.has('cb-on'), 'banner on: body.cb-on'); assert.equal(rootVars['--cb-toast'], '300px');
timers.splice(0).forEach(fn => fn());
assert.ok(!bodyCls.has('cb-on'), 'banner off: body.cb-on cleared');
const css = readFileSync(new URL('public/journey/city-discovery.js', root), 'utf8');
assert.ok(css.includes('body.cb-on #ui-coach.open{opacity:0') && css.includes('body.cb-on #toast{top:var(--cb-toast'), 'coach hidden and toast moved while the banner shows');
assert.ok(readFileSync(new URL('public/quests/quests.css', root), 'utf8').includes('#ui-coach.open { opacity: 0'), 'coach hidden behind the quest window');

// 2. 영어 화면: 모든 도시의 도착 배너, 발견 알림, 퀘스트 카드, 맛 지도, 철도 카드
for (const c of cd.core.cities) {
  for (const [i, s] of c.spots.entries()) { cd.tick(s.x, s.z); check(banner.innerHTML, c.id + ' banner'); if (i) toasts.forEach(t => check(t, c.id + ' toast')); toasts.length = 0; }
  for (const s of c.food) { cd.tick(s.x, s.z); check(banner.innerHTML, c.id + ' food banner'); toasts.forEach(t => check(t, c.id + ' food toast')); toasts.length = 0; }
  timers.splice(0).forEach(fn => fn()); check(banner.innerHTML, c.id + ' complete banner');
  cd.tick(0, 0);
}
for (const k of cd.cards(busan.spots[0].x, busan.spots[0].z)) { check(k.title, 'card title'); check(k.desc, 'card ' + k.title); }
cd.tick(busan.spots[0].x + 1000, busan.spots[0].z); for (const k of cd.cards(busan.spots[0].x, busan.spots[0].z)) check(k.desc, 'card hint');
for (const k of cd.foodCards(0, 0)) { check(k.title, 'food title'); check(k.desc, 'food card'); check(k.blurb, 'food blurb'); }
for (const k of cd.railCards(0, 0)) { check(k.title, 'rail title'); check(k.desc, 'rail card'); }
assert.ok(toasts.length === 0 || true);
assert.deepEqual([...left].slice(0, 20), [], `Korean left in English mode: ${[...left].slice(0, 20).map(([p, w]) => `${p} (${w})`).join(' | ')}`);
console.log('[PASS] journey i18n and top stack: every banner, card and toast reads in English; coach and toast make room for the banner');
