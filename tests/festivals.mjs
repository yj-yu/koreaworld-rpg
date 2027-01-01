// 지역 축제 달력: 굽기 확인(korea.json fest 와 같은 기간,위치), 일반 이름(장소 + 주제), 기간 규칙(뉴스 앱과 같음), 계절 글,
// 등불 줄 배치(도로 안, 줄 높이), 화면(도착 배너 한 줄, 도시 밖 축제 알림, 등불 InstancedMesh 3개와 dispose, 달력 카드), 영어 화면
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import * as THREE from 'three';

const root = new URL('../', import.meta.url);
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/bake-festivals.mjs', root)), '--check'], { stdio: 'pipe' });
const KR = JSON.parse(readFileSync(new URL('public/data/news/korea.json', root), 'utf8'));
const { FEST_DATA } = await import('../public/journey/festival-data.js');
const { createFestivalCore, seasonText, kstNow, DECO_R, DROP_R, POLE_H, SAG } = await import('../public/journey/festival-core.js');
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];

// 1. 데이터: korea.json fest 와 같은 기간과 위치, 일반 이름
assert.equal(FEST_DATA.fests.length, KR.fest.length);
for (const [id, name, icon, la, lo, d, rule] of FEST_DATA.fests) {
  const f = KR.fest.find(k => k.id === id);
  assert.ok(f, id); assert.deepEqual([la, lo], f.at); assert.deepEqual(d, f.d || null); assert.equal(icon, f.e);
  if (!d) assert.deepEqual(rule, [f.dow, f.nth]);
  assert.match(name, /^[가-힣]+ [가-힣 ]+ 축제$/, 'place + theme + 축제: ' + name);
  assert.ok(!/군항제|0시|치맥|국제/.test(name), 'no proper event names: ' + name);
}

// 2. 기간 규칙과 계절 글 (KST)
const at = (y, mo, d, h = 12) => Date.UTC(y, mo - 1, d, h - 9);
const fc = createFestivalCore(FEST_DATA, toXZ), F = id => fc.fests.find(f => f.id === id);
assert.ok(fc.active(F('jinhae-blossom'), at(2027, 3, 25)) && fc.active(F('jinhae-blossom'), at(2027, 4, 3)) && !fc.active(F('jinhae-blossom'), at(2027, 4, 4)));
assert.ok(fc.active(F('hwacheon-ice'), at(2027, 1, 9)) && fc.active(F('hwacheon-ice'), at(2027, 1, 31)) && !fc.active(F('hwacheon-ice'), at(2027, 2, 1)), 'hwacheon 2027 byYear window');
assert.ok(fc.active(F('hwacheon-ice'), at(2028, 2, 1)) && !fc.active(F('hwacheon-ice'), at(2028, 2, 2)), 'hwacheon recurring fallback');
assert.ok(fc.active(F('busan-fireworks'), at(2026, 11, 7)), 'busan fireworks 2026 TourAPI verified date is Nov 7');
assert.ok(!fc.active(F('busan-fireworks'), at(2026, 11, 14)) && !fc.active(F('busan-fireworks'), at(2026, 11, 21)));
assert.ok(fc.active(F('busan-fireworks'), at(2028, 11, 11)) && !fc.active(F('busan-fireworks'), at(2028, 11, 4)), '2nd Saturday of November fallback in 2028');
assert.ok(fc.active(F('pohang-light'), at(2026, 11, 21)) && !fc.active(F('pohang-light'), at(2026, 5, 31)), 'pohang light 2026 moved to Nov 21');
assert.equal(kstNow(Date.UTC(2027, 2, 24, 15, 30)).md, '0325', 'KST rollover');
assert.equal(F('jinhae-blossom').season, '3월 말~4월 초');
assert.equal(F('gangneung-dano').season, '6월 초~중순');
assert.equal(F('daegu-chimaek').season, '7월 초');
assert.equal(F('busan-fireworks').season, '11월 둘째 토요일');
assert.equal(seasonText({ d: ['1229', '0105'] }), '12월 말~1월 초', 'wraps the year');
assert.ok(fc.active({ d: ['1229', '0105'] }, at(2027, 1, 3)) && fc.active({ d: ['1229', '0105'] }, at(2026, 12, 30)));
assert.equal(fc.activeList(at(2026, 12, 11)).length, 0, 'none today (11 Dec)');

// 3. 등불 줄 배치: 기둥은 도로 가장자리 0.4 m 안, 등은 줄 위(가운데가 가장 낮음)
const road = { x: 0, z: 0, dx: 1, dz: 0, w: 10 }, L = fc.layout(road);
assert.equal(L.poles.length, 8); assert.equal(L.lanterns.length, 36); assert.equal(L.ropes.length, 40);
for (const [, z] of L.poles) assert.ok(Math.abs(Math.abs(z) - 4.6) < 1e-9);
const ys = L.lanterns.slice(0, 9).map(l => l[2]);
assert.ok(ys[4] < ys[0] && ys[4] >= POLE_H - SAG - .35 - 1e-9 && ys[0] < POLE_H, 'sagging string, lowest in the middle above 4.7 m');

// 4. 화면
const els = [], timers = [];
const el = () => { const e = { classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '' }; els.push(e); return e; };
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
globalThis.setInterval = () => ({ unref() {} });
const scene = new THREE.Scene(), toasts = [], tps = [];
const G = { st: { pos: { x: 0, z: 0 } }, env: { tod: 'noon' }, THREE, scene, heightAt: () => 20, streamer: { nearestRoad: (x, z) => ({ x, z, dx: 0, dz: 1, w: 12 }) } };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, teleport: (x, z, l) => tps.push([x, z, l]) });
const banner = els.find(e => e.id === 'city-banner');
// 도시 안 축제: 도착 배너 한 줄 (지금 날짜에 기대지 않게 festFor 를 날짜와 함께 확인하고, 배너는 tick 의 실제 날짜 대신 festFor 를 바꿔 끼우지 않고 문구만 확인)
const jj = F('jinju-lantern'), oct5 = at(2026, 10, 5);
assert.equal(cd.festFor('경남 진주시', oct5)?.id, 'jinju-lantern');
assert.equal(cd.festFor('경남 진주시', at(2026, 12, 11)), null);
assert.equal(cd.festFor('경기 고양시', oct5), null);
// 실제 tick 은 오늘 날짜(Date.now)를 씀: 오늘 진주 축제가 아니면 배너에 줄 없음
const jc = cd.core.cities.find(c => c.id === '경남 진주시');
cd.tick(jc.regions[0].x, jc.regions[0].z);
assert.equal(banner.innerHTML.includes('지금 축제 기간'), !!cd.festFor('경남 진주시'));
// 함평군 도장 추가 후 나비 축제도 도착 배너로 안내한다.
const hp = F('hampyeong-butterfly'), may1 = at(2027, 5, 1, 11);
assert.equal(cd.festFor('전남 함평군', may1)?.id, hp.id);
cd.checkFest(hp.x, hp.z, may1);
assert.deepEqual(toasts.filter(t => t.includes('축제 기간')), []);
// A traveller passing outside the new 2 km arrival circle still gets the
// normal 4 km approach notice once, without losing the city calendar.
cd.checkFest(hp.x + 4001, hp.z, may1);
assert.deepEqual(toasts.filter(t => t.includes('축제 기간')), []);
assert.notEqual(cd.core.cityAt(hp.x + 3000, hp.z)?.id, '전남 함평군');
cd.checkFest(hp.x + 3000, hp.z, may1);
cd.checkFest(hp.x + 2900, hp.z, may1);
assert.equal(toasts.filter(t => t.includes(hp.name)).length, 1);
assert.equal(cd.festFor('전남 함평군', may1)?.id, hp.id);
const now = Date.now;
try {
  Date.now = () => may1;
  cd.tick(hp.x, hp.z);
  assert.ok(!banner.innerHTML.includes(hp.name), 'the banner must not repeat an approach toast');
  cd.tick(0, 0);
  const may2 = at(2027, 5, 2, 11);
  Date.now = () => may2;
  cd.tick(hp.x, hp.z);
  assert.ok(banner.innerHTML.includes(hp.name), 'a direct visit keeps the festival banner');
  cd.checkFest(hp.x + 3000, hp.z, may2);
  assert.equal(toasts.filter(t => t.includes(hp.name)).length, 1, 'no duplicate notice on departure');
} finally {
  Date.now = now;
}
toasts.length = 0;
// 태백 눈 축제는 여전히 도심 밖이라 4 km 안에서 한 번만 안내한다.
const snow = F('taebaek-snow'), jan = at(2027, 1, 24, 11);
assert.equal(cd.core.cityAt(snow.x, snow.z), null);
cd.checkFest(snow.x + 4500, snow.z, jan);
assert.deepEqual(toasts.filter(t => t.includes('축제 기간')), [], 'outside the approach radius');
cd.checkFest(snow.x + 3000, snow.z, jan);
cd.checkFest(snow.x + 2000, snow.z, jan);
assert.deepEqual(toasts.filter(t => t.includes('축제 기간')), ['⛄ 지금 축제 기간: 태백 눈 축제 (1월 중순~말, 추정)']);
toasts.length = 0; cd.checkFest(jj.x + 2000, jj.z, oct5); assert.equal(toasts.length, 0, 'city festival: banner, not toast');
// 등불: 900 m 안에서 한 번, 1.3 km 밖이나 기간 끝나면 dispose
assert.equal(cd.deco, null, 'not built at 2 km');
cd.checkFest(jj.x + DECO_R - 100, jj.z, oct5);
const g = scene.getObjectByName('journey-festival-lanterns');
assert.ok(g && cd.deco.f.id === 'jinju-lantern');
assert.deepEqual(g.children.map(o => o.count), [8, 36, 40], '3 instanced meshes: poles, lanterns, ropes');
const m4 = new THREE.Matrix4(), p = new THREE.Vector3(); g.children[1].getMatrixAt(4, m4); p.setFromMatrixPosition(m4);
assert.ok(p.y > 20 + 4.5 && p.y < 20 + POLE_H, 'lantern above the road on the ground height');
let disposed = 0; g.children.forEach(o => o.geometry.addEventListener('dispose', () => disposed++));
cd.checkFest(jj.x, jj.z, oct5); assert.equal(scene.children.length, 1, 'built once');
cd.checkFest(jj.x + DROP_R + 50, jj.z, oct5); assert.equal(cd.deco, null); assert.equal(disposed, 3);
cd.checkFest(jj.x, jj.z, oct5); assert.ok(cd.deco);
cd.checkFest(jj.x, jj.z, at(2026, 10, 16)); assert.equal(cd.deco, null, 'dropped after the window');
// 카드
const card = cd.festCard(jj.x, jj.z, oct5);
assert.ok(card.title.startsWith('🎉 지역 축제 달력 (지금 ') && card.desc.includes('🎉 <span>진주 유등 축제</span> <span>(10월 초~중순)</span>'));
card.go(); assert.equal(tps.at(-1)[2], '진주 유등 축제');
assert.equal(cd.festCard(0, 0, at(2026, 12, 11)).go, null);
assert.ok(readFileSync(new URL('public/quests/quests.js', root), 'utf8').includes("if (cd.festCard) { const f = cd.festCard(P.x, P.z); addCard(f.got, f.title, f.desc, f.go ? [['🎉 지금 축제로', () => { toggle(false); f.go(); }]] : []); }"));

// 5. 영어 화면: 모든 축제 이름과 계절, 배너 줄, 알림, 카드
const dict = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const left = [];
const chk = s => { for (const q of String(s).split(/<[^>]+>/)) if (/[가-힣]/.test(q) && /[가-힣]/.test(win.__i18n.tr(q))) left.push(q); };
for (const f of fc.fests) { chk(`${f.icon} 지금 축제 기간: <span>${f.name}</span> <span>(${f.season}, 추정)</span>`); chk(`${f.icon} 지금 축제 기간: ${f.name} (${f.season}, 추정)`); }
chk(card.title); chk(card.desc); chk('🎉 지금 축제로');
assert.deepEqual(left, [], 'Korean left: ' + left.slice(0, 8).join(' | '));
assert.equal(win.__i18n.tr('🌸 지금 축제 기간: 진해 벚꽃 축제 (3월 말~4월 초, 추정)'), '🌸 Festival on now: Jinhae cherry blossom festival (late March to early April, estimated)');
assert.equal(win.__i18n.tr('(11월 둘째 토요일)'), '(second Saturday of November)');
console.log(`[PASS] festivals: ${fc.fests.length} regional festivals (korea.json fest, estimated windows, place + theme names), banner and toast, lantern strings (3 draw calls) with dispose, calendar card, English`);
