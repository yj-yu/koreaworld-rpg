// 광역시 사진 명소: 굽기 확인, 데이터(광역시마다 1~2곳, 그 도시 안), 판정(사진 모드에서만 한 번 도장, 전체 완성),
// 화면(가까이 오면 알림 한 번, 사진 모드면 구도 틀, 도장 알림과 보상, 저장, 퀘스트 카드와 '다음 명소로'),
// 영어 화면(public/i18n/i18n.js 를 vm 에서 페이지처럼 돌려 글 조각마다 한국어가 안 남는지)
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/bake-photo-spots.mjs', root)), '--check'], { stdio: 'pipe' });
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { PHOTO_DATA } = await import('../public/journey/photo-data.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { createPhotoCore, NEAR_R } = await import('../public/journey/photo-core.js');

// 1. 데이터: 광역시 6곳 모두, 도시마다 1~2곳, 도시 지역 안, 근거 정류장 1곳 이상
const METRO = ['부산', '대구', '인천', '광주', '대전', '울산'];
assert.deepEqual(PHOTO_DATA.cities.map(c => c.id).sort(), METRO.slice().sort());
assert.equal(PHOTO_DATA.estimated, true);
for (const c of PHOTO_DATA.cities) {
  assert.ok(c.spots.length >= 1 && c.spots.length <= 2, c.id + ' 1 or 2 spots');
  const city = CITY_DATA.cities.find(k => k.id === c.id);
  for (const [name, kind, la, lo, nEv] of c.spots) {
    assert.ok('vhc'.includes(kind) && nEv >= 1, name);
    const [x, z] = toXZ(la, lo);
    assert.ok(city.regions.some(([rla, rlo, k]) => { const [rx, rz] = toXZ(rla, rlo); return Math.hypot(x - rx, z - rz) < k * 1e3 * 1.6; }), name + ' inside ' + c.id);
  }
}

// 2. 판정
const saved = {};
const core = createPhotoCore(PHOTO_DATA, toXZ, saved);
const n = core.spots.length, [a, b] = core.spots;
assert.equal(core.near(a.x + NEAR_R - 20, a.z), a); assert.equal(core.near(a.x + NEAR_R + 20, a.z), null);
assert.equal(core.shoot(a.x, a.z, false).stamped, null, 'no stamp without photo mode');
assert.equal(core.shoot(a.x, a.z, true, 5).stamped, a); assert.equal(saved.photo[a.id], 5);
assert.equal(core.shoot(a.x, a.z, true).stamped, null, 'stamped once');
assert.equal(core.next(a.x, a.z) === a, false);
for (const s of core.spots.slice(1, -1)) core.shoot(s.x, s.z, true);
const last = core.spots[n - 1];
assert.equal(core.shoot(last.x, last.z, true).complete, true); assert.deepEqual(core.progress(), { got: n, n });
assert.equal(core.next(0, 0), null);

// 3. 화면: DOM, 타이머 흉내
const els = [], bodyCls = new Set(), timers = [];
const el = () => { const e = { classList: { on: new Set(), add(c) { this.on.add(c); }, remove(c) { this.on.delete(c); }, toggle(c, v) { v ? this.on.add(c) : this.on.delete(c); }, contains(c) { return this.on.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', offsetTop: 0, offsetHeight: 0 }; els.push(e); return e; };
globalThis.document = {
  createElement: el, head: { appendChild() {} },
  body: { appendChild() {}, classList: { toggle: (c, on) => (on ? bodyCls.add(c) : bodyCls.delete(c)), contains: c => bodyCls.has(c) } },
  documentElement: { style: { setProperty() {} } },
};
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
// The 500 ms journey poll observes the photo frame. The quiz timer is independent.
let poll = null;
globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const toasts = [], rewards = [], tps = [];
const G = { st: { pos: { x: 0, z: 0 } } };
const { createCityDiscovery, STORE_KEY, REWARD } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => rewards.push([x, w]), teleport: (x, z, l) => tps.push([x, z, l]) });
const frame = els.find(e => e.id === 'photo-frame');
const s0 = cd.photo.spots.find(s => s.name === '태화강전망대');
// 3a. 가까이 오면 알림 한 번(poll 이 서울 안팎 어디서나 봄), 사진 모드 아니면 틀 없음
G.st.pos = { x: s0.x + 100, z: s0.z }; poll(); poll();
assert.equal(toasts.filter(t => t.startsWith('📸 사진 명소 태화강전망대')).length, 1, 'hint once');
assert.ok(!frame.classList.contains('on'));
// 3b. 사진 모드: 틀 켜짐, 도장, 보상, 저장
bodyCls.add('photo-mode'); toasts.length = 0; poll();
assert.ok(frame.classList.contains('on') && frame.innerHTML.includes('태화강전망대') && frame.innerHTML.includes('울산'));
assert.ok(toasts.some(t => t.startsWith('📸 사진 도장: 태화강전망대 (1/')));
assert.deepEqual(rewards.at(-1), REWARD.photo);
assert.ok(JSON.parse(mem.get(STORE_KEY)).photo[s0.id] > 0, 'saved');
assert.ok(frame.innerHTML.includes('✅ 사진 도장 1/'));
poll(); assert.equal(rewards.length, 1, 'no second reward');
// 3c. 명소를 벗어나면 틀 꺼짐, 사진 모드 끝
G.st.pos = { x: s0.x + 5000, z: s0.z }; poll(); assert.ok(!frame.classList.contains('on'));
bodyCls.delete('photo-mode');
// 3d. 퀘스트 카드: 하나, 목록, 다음 명소로(가장 가까운 미도장)
const [card] = cd.photoCards(s0.x, s0.z);
assert.ok(card.title.includes(`(1/${n})`) && card.desc.includes('✅ <span>울산</span> <span>태화강전망대</span>'));
card.go(); assert.equal(tps.at(-1)[2], '대왕암공원');
// 3e. 모두 찍으면 완성 알림과 보상
bodyCls.add('photo-mode');
for (const s of cd.photo.spots) { G.st.pos = { x: s.x, z: s.z }; poll(); }
timers.splice(0).forEach(fn => fn());
assert.ok(toasts.some(t => t.startsWith(`🏆 사진 명소 ${n}곳 모두 찍음`)));
assert.deepEqual(rewards.at(-1), [REWARD.photo[0] + REWARD.photoAll[0], REWARD.photo[1] + REWARD.photoAll[1]]);
assert.equal(cd.photoCards(0, 0)[0].go, null);
// 3f. 사진 모드에서 다른 화면 요소를 숨기는 규칙(src/ui/ui.css)보다 틀 규칙이 강해야 함
const src = readFileSync(new URL('public/journey/city-discovery.js', root), 'utf8');
assert.ok(src.includes('body.photo-mode > #photo-frame:not(#c):not(#ui-photo):not(#mb-root):not(#ui-menu):not(#toast):not(#koop-share){visibility:visible!important}'));
assert.ok(readFileSync(new URL('src/ui/ui.css', root), 'utf8').includes('body.photo-mode > :not(#c):not(#ui-photo):not(#mb-root):not(#ui-menu):not(#toast):not(#koop-share) { visibility: hidden !important; }'), 'ui.css hide rule unchanged');

// 4. 영어 화면: 틀, 카드, 알림의 글 조각마다 번역
const dict = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const left = [];
const check = html => { for (const p of String(html).split(/<[^>]+>/)) if (/[가-힣]/.test(p) && /[가-힣]/.test(win.__i18n.tr(p))) left.push(p.trim()); };
mem.delete(STORE_KEY);
for (const s of cd.photo.spots) { delete cd.photo.saved[s.id]; }
toasts.length = 0; bodyCls.delete('photo-mode');
for (const s of cd.photo.spots) {
  G.st.pos = { x: s.x, z: s.z }; poll(); bodyCls.add('photo-mode'); poll(); check(frame.innerHTML); bodyCls.delete('photo-mode');
  G.st.pos = { x: s.x + 9000, z: s.z }; poll();
}
timers.splice(0).forEach(fn => fn());
toasts.forEach(check);
cd.photoCards(0, 0).forEach(c => { check(c.title); check(c.desc); });
check('📸 다음 명소로');
assert.deepEqual(left, [], 'Korean left in English mode: ' + left.join(' | '));
console.log(`[PASS] photo spots: ${n} viewpoints in ${PHOTO_DATA.cities.length} metro cities (repo evidence), photo-mode stamp, frame, cards, English`);
