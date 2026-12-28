// 정상 전망: 굽기 확인(아틀라스 산 정상, 사진 명소 v/h), 높은 곳 판정(지형 높이), 직접 둘러보기 270° 로 도장(카메라를 바꾸지 않음),
// 걷기만, 한 번만, 안내(화살표, 도심 방향), 카드, 영어 화면
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

import { regionalPeaks } from '../scripts/viewpoint-peaks.mjs';
const root = new URL('../', import.meta.url);
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/bake-viewpoints.mjs', root)), '--check'], { stdio: 'pipe' });
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { VIEW_DATA } = await import('../public/journey/view-data.js');
const { PHOTO_DATA } = await import('../public/journey/photo-data.js');
const { createViewCore, TURN, RING_M } = await import('../public/journey/view-core.js');
const ATLAS = JSON.parse(readFileSync(new URL('public/data/korea-atlas.json', root), 'utf8'));

// 1. 데이터: 정상은 아틀라스 places 또는 OSM 그대로, 나머지는 사진 명소 전망대,언덕 공원 그대로(바닷가 공원 제외)
for (const [n, k, la, lo] of VIEW_DATA.views) {
  const source = regionalPeaks.find(([, , a, b]) => a === la && b === lo);
  if (n === '목포 유달산') {
    assert.equal(k, 'peak');
    assert.deepEqual([la, lo], [34.78995, 126.37251]);
  } else if (source) {
    assert.ok(n.endsWith(' ' + source[1]), n);
    assert.equal(k, 'peak');
  }
  else if (k === 'peak') { const p = ATLAS.places.find(q => q[0] === n); assert.ok(p, n); assert.deepEqual([la, lo], [p[3], p[4]]); }
  else { const s = PHOTO_DATA.cities.flatMap(c => c.spots).find(q => q[0] === n); assert.ok(s && s[1] === (k === 'view' ? 'v' : 'h'), n); assert.deepEqual([la, lo], [s[2], s[3]]); }
}
assert.ok(!VIEW_DATA.views.some(v => ['이기대', '대왕암공원'].includes(v[0])), 'coastal parks are not high points');
assert.equal(VIEW_DATA.views.filter(v => v[1] === 'peak').length, 6 + regionalPeaks.length);
assert.equal(new Set(regionalPeaks.map(p => p[0])).size, regionalPeaks.length);

// 2. 높은 곳 판정: 봉우리(가운데가 둘레보다 높음)만
const S = {}, vc = createViewCore(VIEW_DATA, toXZ, S), mn = vc.views.find(v => v.name === '강화 마니산');
const hill = (cx, cz, H) => (x, z) => H * Math.max(0, 1 - Math.hypot(x - cx, z - cz) / 600); // 꼭대기 H m 원뿔
const flat = () => 5;
assert.ok(vc.isTop(mn.x, mn.z, hill(mn.x, mn.z, 400)));
assert.ok(!vc.isTop(mn.x, mn.z, flat), 'flat ground');
assert.ok(!vc.isTop(mn.x + 300, mn.z, hill(mn.x, mn.z, 400)), 'on the slope, the summit is higher');
assert.ok(!vc.isTop(mn.x, mn.z, () => undefined), 'no terrain loaded');
assert.ok(!vc.isTop(mn.x, mn.z, hill(mn.x, mn.z, 30)), 'small bump under 12 m above the ring mean');

// 3. 둘러보기: 270° 를 직접 돌려야 도장, 걷기만, 한 번만, 벗어나면 처음부터
const H = hill(mn.x, mn.z, 400);
let yaw = 0, r = vc.step({ x: mn.x, z: mn.z, walk: true, camYaw: yaw }, H);
assert.ok(r.at === mn && r.turned === 0);
for (let i = 0; i < 10; i++) { yaw += 0.4; r = vc.step({ x: mn.x, z: mn.z, walk: true, camYaw: yaw }, H); }
assert.ok(r.at && !r.stamped && Math.abs(r.turned - 4 / TURN) < 1e-9, 'counts turning');
// 왔다갔다도 둘러본 양으로 침(절댓값), 순간 점프는 한 걸음에 최대 180°
yaw -= 0.4; r = vc.step({ x: mn.x, z: mn.z, walk: true, camYaw: yaw }, H); assert.ok(r.turned > 4 / TURN);
assert.equal(vc.step({ x: mn.x, z: mn.z, walk: false, camYaw: yaw }, H).at, null, 'not while flying or driving');
r = vc.step({ x: mn.x, z: mn.z, walk: true, camYaw: yaw }, H); assert.equal(r.turned, 0, 'reset after leaving the state');
let stamped = null; for (let i = 0; i < 20 && !stamped; i++) { yaw += 0.4; stamped = vc.step({ x: mn.x, z: mn.z, walk: true, camYaw: yaw }, H, 9).stamped; }
assert.equal(stamped, mn); assert.equal(S.view['강화 마니산'], 9);
assert.equal(vc.step({ x: mn.x, z: mn.z, walk: true, camYaw: yaw + 1 }, H).at, null, 'once');
// 방향: 앞 0, 왼쪽 양수 (카메라 앞 = (-sin yaw, -cos yaw))
assert.ok(Math.abs(vc.rel(0, 0, 0, -100, 0)) < 1e-9); assert.ok(vc.rel(0, 0, -100, 0, 0) > 1); assert.ok(vc.rel(0, 0, 100, 0, 0) < -1);
assert.ok(RING_M === 150);

// 4. 화면: 0.5 s 폴 경로(checkView), st.camYaw 읽기만
const els = [];
const mkEl = () => { const cls = new Set(), e = { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; els.push(e); return e; };
globalThis.document = { createElement: mkEl, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const timers = []; globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
globalThis.setInterval = () => ({ unref() {} });
const { createCityDiscovery, STORE_KEY, REWARD } = await import('../public/journey/city-discovery.js');
const dr = createViewCore(VIEW_DATA, toXZ, {}).views.find(v => v.name === '두류공원');
const st = { mode: 'walk', onGround: true, camYaw: 0, pos: { x: dr.x, z: dr.z } };
const toasts = [], rewards = [];
const G = { st, heightAt: hill(dr.x, dr.z, 120) };
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => rewards.push([x, w]), teleport: (x, z, l) => toasts.push('tp ' + l) });
const hint = els.find(e => e.id === 'view-hint');
cd.checkView(dr.x, dr.z);
assert.ok(hint.classList.contains('on') && hint.innerHTML.includes('둘러보기 0%') && hint.innerHTML.includes('<span>대구</span> 도심 방향'));
assert.deepEqual(toasts, ['🏔️ 두류공원: 높은 곳이에요. 마우스로 천천히 한 바퀴 둘러보면 전망 도장']);
const yaw0 = st.camYaw;
cd.checkView(dr.x, dr.z); assert.equal(st.camYaw, yaw0, 'camera untouched'); assert.equal(toasts.length, 1, 'hint toast once per visit');
for (let i = 0; i < 20; i++) { st.camYaw += 0.3; cd.checkView(dr.x, dr.z); }
assert.ok(toasts.includes(`🏔️ 전망 도장: 두류공원 (1/${VIEW_DATA.views.length}) +${REWARD.view[0]} XP`));
assert.deepEqual(rewards, [REWARD.view]); assert.ok(!hint.classList.contains('on'), 'hint hidden after the stamp');
assert.ok(JSON.parse(mem.get(STORE_KEY)).view['두류공원']);
// 운전 중, 버스 탑승 중에는 없음
st.mode = 'drive'; const mn2 = cd.view.views.find(v => v.name === '보문산공원'); G.heightAt = hill(mn2.x, mn2.z, 120);
assert.equal(cd.checkView(mn2.x, mn2.z).at, null); st.mode = 'walk';
G.traffic = () => ({ riding: { lineNo: '1' } }); assert.equal(cd.checkView(mn2.x, mn2.z).at, null); delete G.traffic;
assert.ok(cd.checkView(mn2.x, mn2.z).at);
// heightAt 이 던져도 안전
G.heightAt = () => { throw Error('x'); }; assert.equal(cd.checkView(mn2.x, mn2.z).at, null);
// 카드
const card = cd.viewCard(dr.x, dr.z);
assert.equal(card.title, `🏔️ 정상 전망 (1/${VIEW_DATA.views.length})`);
assert.ok(card.desc.includes('✅ <span>두류공원</span>') && card.desc.includes('⬜ <span>강화 마니산</span>'));
card.go(); assert.ok(toasts.at(-1).startsWith('tp '));
assert.ok(readFileSync(new URL('public/quests/quests.js', root), 'utf8').includes("if (cd.viewCard) { const v = cd.viewCard(P.x, P.z); addCard(v.got, v.title, v.desc, v.go ? [['🏔️ 다음 전망 지점으로', () => { toggle(false); v.go(); }]] : []); }"));
assert.ok(readFileSync(new URL('public/journey/city-discovery.js', root), 'utf8').includes('checkView(p.x, p.z); checkFest(p.x, p.z);'), 'in the poll');

// 5. 영어 화면
const dict = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const left = [];
const chk = s => { for (const p of String(s).split(/<[^>]+>/)) if (/[가-힣]/.test(p) && /[가-힣]/.test(win.__i18n.tr(p))) left.push(p); };
chk(card.title); chk(card.desc); toasts.filter(t => !t.startsWith('tp ')).forEach(chk);
chk('<span class="vh-a">⟲</span> 둘러보기 37%<div class="vh-d">◀ <span>대구</span> 도심 방향</div>');
for (const v of VIEW_DATA.views) chk(`🏔️ ${v[0]}: 높은 곳이에요. 마우스로 천천히 한 바퀴 둘러보면 전망 도장`);
chk(`🏆 정상 전망 ${VIEW_DATA.views.length}곳 모두! +${REWARD.viewAll[0]} XP, ${REWARD.viewAll[1].toLocaleString()}원`); chk('🏔️ 다음 전망 지점으로');
assert.deepEqual(left, [], 'Korean left: ' + left.join(' | '));
assert.equal(win.__i18n.tr('🏔️ 전망 도장: 두류공원 (1/12) +50 XP'), '🏔️ View stamp: Duryu Park (1/12) +50 XP');
console.log(`[PASS] view from the top: ${VIEW_DATA.views.length} viewpoints (5 atlas peaks, Yudalsan, ${regionalPeaks.length} OSM peaks, ${VIEW_DATA.views.length - 6 - regionalPeaks.length} hill or observatory photo spots), terrain high-point check, 270 deg look-around by the player (camera untouched), walk only, once, hint, card, English`);
