// 해돋이, 해넘이 도장: 이미 있는 자리 7곳(동해,남해 해돋이 5, 서해 해넘이 2), NOAA 일출 공식(서울 하지 05:11/19:56, 정동진 1월 1일 07:39 등),
// 시간대(T, env.tod: morning 또는 sunset)가 맞고 해 쪽(동 +x, 서 -x)을 60° 안으로 1.5 s 바라보면 도장, 처음 오면 알림, 나는 중엔 안 셈,
// 카메라와 시간대는 읽기만, J 창 카드(오늘 실제 시각), 실제 게터 G 와 0.5 s 폴, 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { sunTimes, hhmm, kstDate, createSunSpots, SUN_SPOTS, HOLD } = await import('../public/journey/sun-core.js');

// 1. 계산: 널리 알려진 값과 2분 안, 정오는 해 뜨고 지는 가운데, 하지가 동지보다 일찍 뜸
const near = (t, s) => { const [h, m] = s.split(':').map(Number); return Math.abs(t - (h * 60 + m)) <= 2; };
let t = sunTimes(37.5665, 126.978, 2026, 6, 21); assert.ok(near(t.rise, '05:11') && near(t.set, '19:57'), 'Seoul summer solstice ' + hhmm(t.rise) + ' ' + hhmm(t.set));
t = sunTimes(37.6913, 129.0343, 2026, 1, 1); assert.ok(near(t.rise, '07:39'), 'Jeongdongjin New Year ' + hhmm(t.rise));
t = sunTimes(33.4606, 126.9414, 2026, 1, 1); assert.ok(near(t.rise, '07:36'), 'Seongsan New Year ' + hhmm(t.rise));
assert.ok(Math.abs((t.rise + t.set) / 2 - t.noon) < 1e-9);
assert.ok(sunTimes(35, 129, 2026, 6, 21).rise < sunTimes(35, 129, 2026, 12, 21).rise);
assert.equal(sunTimes(80, 0, 2026, 6, 21), null, 'midnight sun');
assert.deepEqual(kstDate(Date.UTC(2026, 11, 11, 15, 30)), [2026, 12, 12]); assert.equal(hhmm(419.6), '07:00');

// 2. 자리: 이미 있는 데이터에서 모두 찾음
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { PHOTO_DATA } = await import('../public/journey/photo-data.js');
const { VIEW_DATA } = await import('../public/journey/view-data.js');
const { VIEW_TOP } = await import('../public/journey/view-top.js');
const src = { cities: CITY_DATA.cities, photo: PHOTO_DATA.cities, views: VIEW_DATA.views, tops: VIEW_TOP };
{
  const saved = {}, ss = createSunSpots(src, toXZ, saved);
  assert.equal(ss.spots.length, SUN_SPOTS.length, 'all spots resolved from repo data');
  assert.deepEqual(ss.spots.filter(s => s.kind === 'set').map(s => s.name), ['월미공원', '강화 마니산']);
  assert.deepEqual([ss.spots.find(s => s.name === '성산일출봉').lat, ss.spots.find(s => s.name === '성산일출봉').lon], VIEW_TOP['성산일출봉'].slice(0, 2), 'summit coordinates');
  for (const s of ss.spots) assert.ok(s.lon > (s.kind === 'rise' ? 126.9 : 126.3) && s.lon < (s.kind === 'rise' ? 129.5 : 126.7), s.name + ' on its coast');
  const jd = ss.spots.find(s => s.name === '정동진'), E = -Math.PI / 2, Wst = Math.PI / 2;
  const go = (o, k = HOLD) => { let ev; for (let i = 0; i < k; i++) ev = ss.step({ x: jd.x + 50, z: jd.z, ok: true, camYaw: E, tod: 'morning', ...o }, 9); return ev; };
  assert.equal(go({ tod: 'noon' }).stamped, undefined, 'wrong time of day');
  assert.equal(go({ camYaw: Wst }).stamped, undefined, 'facing west at a sunrise spot');
  assert.equal(go({ ok: false }).at, null, 'flying');
  assert.equal(go({}, HOLD - 1).stamped, undefined, 'must hold');
  assert.equal(ss.step({ x: jd.x + 50, z: jd.z, ok: true, camYaw: E + 0.9, tod: 'morning' }, 9).stamped?.name, '정동진', 'within 60 deg of east, third look');
  assert.equal(go({}).stamped, undefined, 'once');
  const wm = ss.spots.find(s => s.name === '월미공원');
  let ev; for (let i = 0; i < HOLD; i++) ev = ss.step({ x: wm.x, z: wm.z, ok: true, camYaw: Wst, tod: 'sunset' }); assert.equal(ev.stamped?.name, '월미공원');
  assert.equal(ss.todayTime(jd, Date.UTC(2025, 11, 31, 16)), '07:39', 'card time: real sunrise today (KST)');
}

// 3. 게임: 게터 G, env.tod 와 camYaw 는 읽기만
const el = () => { const cls = new Set(); return { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => { fn(); return 0; }; globalThis.clearTimeout = () => {};
let poll = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
const env = { tod: 'noon' }, st = { mode: 'walk', onGround: true, camYaw: -Math.PI / 2, pos: { x: 0, z: 0 } }, mapApi = { dest: null };
const G = { st, env, map: mapApi, heightAt: () => 0 };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
Object.defineProperty(G, 'weather', { get: () => ({}) });
const toasts = [], rewards = [];
const { createCityDiscovery, REWARD } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => rewards.push([x, w]) });
const ij = cd.sun.spots.find(s => s.name === '이기대');
st.pos.x = ij.x + 20; st.pos.z = ij.z;
const RD = Date.now; Date.now = () => Date.UTC(2026, 11, 11, 23);
try {
  poll(); poll();
  const tt = cd.sun.todayTime(ij);
  assert.deepEqual(toasts.filter(x => x.startsWith('🌅 이기대')), [`🌅 이기대: 해돋이 명소예요. T 키로 아침 시간대로 바꾸고 동쪽 바다를 바라보면 도장 (실제 오늘 해돋이 ${tt}, 계산)`], 'hint once');
  env.tod = 'morning'; for (let i = 0; i < HOLD; i++) poll();
} finally { Date.now = RD; }
assert.ok(toasts.at(-1).startsWith('🌅 해돋이 도장: 이기대 (1/7)')); assert.deepEqual(rewards.at(-1), REWARD.sun);
assert.equal(env.tod, 'morning'); assert.equal(st.camYaw, -Math.PI / 2, 'time of day and camera untouched');
assert.ok(JSON.parse(mem.get('koreaCityStamps')).sun['이기대']);
// 다 모으면 완성 보상
for (const s of cd.sun.spots) if (s.name !== '강화 마니산') cd.sun.saved[s.id] = 1;
const mn = cd.sun.spots.find(s => s.name === '강화 마니산'); st.pos.x = mn.x; st.pos.z = mn.z; env.tod = 'sunset'; st.camYaw = Math.PI / 2;
for (let i = 0; i < HOLD; i++) poll();
assert.ok(toasts.includes(`🏆 해돋이, 해넘이 7곳 모두! +${REWARD.sunAll[0]} XP, ${REWARD.sunAll[1].toLocaleString()}원`));
assert.deepEqual(rewards.at(-1), [REWARD.sun[0] + REWARD.sunAll[0], REWARD.sun[1] + REWARD.sunAll[1]]);
// 카드
const card = cd.sunCard(0, 0, Date.UTC(2025, 11, 31, 16));
assert.equal(card.title, '🏆 해돋이, 해넘이 (7/7)'); assert.ok(card.desc.includes('✅ 🌅 <span>정동진</span> <span>해돋이 07:39</span>'));
assert.equal(card.btns.length, 0, 'nothing left to mark');
assert.deepEqual(warns, []); console.warn = cw;
assert.ok(fs.readFileSync(path.join(ROOT, 'public/quests/quests.js'), 'utf8').includes('if (cd.sunCard) {'));
assert.ok(fs.readFileSync(path.join(ROOT, 'public/journey/city-discovery.js'), 'utf8').includes('checkRail(p.x, p.z); checkSun(p.x, p.z); checkPhoto(p.x, p.z);'));

// 4. 영어
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ictx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ictx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
for (const x of [...toasts, card.title, '해돋이 07:39', '해넘이 17:20', ...cd.sun.spots.map(s => s.name)]) assert.ok(!/[가-힣]/.test(tr(x)), tr(x));
assert.equal(tr('🌇 해넘이 도장: 강화 마니산 (7/7) +40 XP'), '🌇 Sunset stamp: ' + tr('강화 마니산') + ' (7/7) +40 XP');
console.log('[PASS] sun spots: 7 coastal sunrise and sunset spots from repo data, NOAA times (Seoul solstice 05:11, Jeongdongjin New Year 07:39), time of day plus facing the sun for 1.5 s, hint once, not flying, camera untouched, card with real times, English');
