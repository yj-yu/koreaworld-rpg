// 지역 특산 기념품: 목록(도시 id 가 city-data 에 있음, 겹침 없음, 일반 이름), 상자(첫 도착에만, 한 번만, 이미 찍은 도시는 조용히 채움),
// 배너 한 줄, 퀘스트 카드, 저장, 영어 화면
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const { SOUVENIRS, createSouvenirs } = await import('../public/journey/souvenir.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');

// 1. 목록
const ids = new Set(CITY_DATA.cities.map(c => c.id));
assert.equal(new Set(SOUVENIRS.map(s => s[0])).size, SOUVENIRS.length, 'one per city');
for (const [id, icon, name] of SOUVENIRS) {
  assert.ok(ids.has(id), 'unknown city ' + id);
  assert.ok(/\p{Extended_Pictographic}/u.test(icon), 'icon ' + id);
  assert.ok(!/[A-Za-z®™©]/.test(name), 'generic Korean name, no brand marks: ' + name);
}
for (const id of ['부산', '대구', '인천', '광주', '대전', '울산', '전북 전주시', '경북 안동시']) assert.ok(SOUVENIRS.some(s => s[0] === id), id);

// 2. 상자
const S = {}, sv = createSouvenirs(S);
assert.equal(sv.grant('전북 전주시', 7).name, '비빔밥 만들기 키트'); assert.equal(S.souv['전북 전주시'], 7);
assert.equal(sv.grant('전북 전주시'), null, 'once');
assert.equal(sv.grant('경기 고양시'), null, 'city without a souvenir');
assert.deepEqual(sv.progress(), { got: 1, n: SOUVENIRS.length });
assert.equal(sv.items().filter(i => i.got).length, 1);
const bad = { souv: [1, 2] }; createSouvenirs(bad); assert.deepEqual(bad.souv, {}, 'corrupt save reset');

// 3. 화면
const els = [], timers = [];
const el = () => { const e = { classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '' }; els.push(e); return e; };
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
globalThis.setInterval = () => ({ unref() {} });
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { createCityDiscovery, STORE_KEY } = await import('../public/journey/city-discovery.js');
// 이 기능 전에 부산 도장을 찍어 둔 저장: 불러올 때 부산 기념품이 조용히 들어감
mem.set(STORE_KEY, JSON.stringify({ cities: { 부산: 1 }, spots: {}, food: {} }));
const toasts = [];
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G: {} });
assert.ok(cd.souv.saved['부산'], 'retro grant for stamped cities');
assert.ok(JSON.parse(mem.get(STORE_KEY)).souv['부산'], 'saved');
assert.equal(toasts.length, 0, 'silent');
const banner = els.find(e => e.id === 'city-banner');
const jj = cd.core.cities.find(c => c.id === '전북 전주시');
cd.tick(jj.regions[0].x, jj.regions[0].z);
assert.ok(banner.innerHTML.includes(`🎁 기념품: 🍚 <span>비빔밥 만들기 키트</span> (기념품 상자 2/${SOUVENIRS.length})`), 'banner line on first arrival');
assert.ok(JSON.parse(mem.get(STORE_KEY)).souv['전북 전주시'] > 0);
cd.tick(0, 0); cd.tick(jj.regions[0].x, jj.regions[0].z);
assert.ok(!banner.innerHTML.includes('🎁'), 'no gift on a return visit');
const gy = cd.core.cities.find(c => c.id === '경기 고양시');
cd.tick(0, 0); cd.tick(gy.regions[0].x, gy.regions[0].z);
assert.ok(!banner.innerHTML.includes('🎁'), 'no line for a city without a souvenir');
const card = cd.souvenirCard();
assert.equal(card.title, `🎁 기념품 상자 (2/${SOUVENIRS.length})`);
assert.ok(card.got && card.desc.includes('🍚 <span>전주</span> <span>비빔밥 만들기 키트</span>') && card.desc.includes('⬜ <span>안동</span> <span>탈 모양 열쇠고리</span>'));
assert.ok(readFileSync(new URL('public/quests/quests.js', root), 'utf8').includes('if (cd.souvenirCard) { const v = cd.souvenirCard(); addCard(v.got, v.title, v.desc, []); }'));

// 4. 영어 화면
const dict = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const left = [];
const chk = s => { for (const q of String(s).split(/<[^>]+>/)) if (/[가-힣]/.test(q) && /[가-힣]/.test(win.__i18n.tr(q))) left.push(q); };
chk(card.title); chk(card.desc);
cd.tick(0, 0); const ad = cd.core.cities.find(c => c.id === '경북 안동시'); cd.tick(ad.regions[0].x, ad.regions[0].z); chk(banner.innerHTML);
assert.deepEqual(left, [], 'Korean left: ' + left.slice(0, 8).join(' | '));
assert.equal(win.__i18n.tr('탈 모양 열쇠고리'), 'a mask keychain');
console.log(`[PASS] souvenirs: ${SOUVENIRS.length} generic local souvenirs, first arrival only, retro fill, banner, souvenir box card, English`);
