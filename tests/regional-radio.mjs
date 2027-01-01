// 지역 라디오: 광역시에 들어서면(같은 도시 30분에 한 번) 6.5 s 뒤 작은 라디오 칸(8 s): 둘레 움직이는 차 수(한산/보통/붐빔)와 시간대,
// 날씨 모드와 계절, 그 도시 안 오늘 장날,축제,야시장. 게임 상태만(네트워크, 실제 방송국 이름 없음), 그사이 떠나면 안 함, 실제 게터 G, 영어 문장별
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { compose, density, createRadioGate, METROS, COOLDOWN, DELAY, TRAFFIC_R, TRAFFIC_LINE, WEATHER_LINE, SEASON_LINE, TOD_LINE } = await import('../public/journey/radio-core.js');

// 1. 문장 고르기
assert.deepEqual([density(0), density(5), density(6), density(14), density(15)], ['low', 'low', 'mid', 'mid', 'high']);
let r = compose({ city: '대구', cars: 2, tod: 'noon', weather: 'clear', month: 7 });
assert.equal(r.title, '📻 대구 지역 라디오');
assert.deepEqual(r.lines, [{ icon: '🚗', text: TRAFFIC_LINE.low }, { icon: '🌤️', text: `${WEATHER_LINE.clear} ${SEASON_LINE.summer}` }]);
r = compose({ city: '부산', cars: null, tod: 'night', weather: 'snow', month: 1, market: '구포시장', fest: null, night: '부평깡통시장 야시장' });
assert.deepEqual(r.lines.map(l => l.icon), ['🚗', '🌤️', '🎪']);
assert.equal(r.lines[0].text, TOD_LINE.night, 'unknown car count: only the time-of-day line');
assert.equal(r.lines[2].text, '오늘은 구포시장 장날이에요 (추정). 저녁에는 부평깡통시장 야시장이 열려요 (추정).');
assert.equal(compose({ city: '인천', cars: null, tod: 'noon', weather: null, month: 4 }).lines[0].text, SEASON_LINE.spring);
for (const m of [3, 6, 9, 12]) assert.ok(compose({ city: 'x', month: m }).lines.length === 1);

// 2. 문: 광역시만, 들어설 때 한 번, 같은 도시는 30분
{
  const g = createRadioGate();
  assert.equal(g('강릉', 0), false, 'not a metro city');
  assert.equal(g('부산', 1), true); assert.equal(g('부산', 2), false, 'staying');
  assert.equal(g(null, 3), false); assert.equal(g('부산', 4), false, 'back within 30 min');
  g(null, 5); assert.equal(g('부산', COOLDOWN + 10), true, 'after 30 min');
  assert.equal(g('대구', COOLDOWN + 20), true, 'another metro');
  assert.deepEqual(METROS, ['부산', '대구', '인천', '광주', '대전', '울산']);
}

// 3. 게임
const made = [];
const el = tag => { const cls = new Set(), e = { tag, classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; made.push(e); return e; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const timers = []; globalThis.setTimeout = (fn, ms) => { timers.push([fn, ms]); return timers.length; }; globalThis.clearTimeout = () => {};
let poll = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
const { CITY_DATA } = await import('../public/journey/city-data.js');
const bs = CITY_DATA.cities.find(c => c.id === '부산'), [bx, bz] = toXZ(bs.lat, bs.lon);
const agents = [];
for (let i = 0; i < 20; i++) agents.push({ active: true, motion: [0, 0, 0, 0, bx + (i < 17 ? 10 * i % (TRAFFIC_R - 20) : 900), 0, bz] });
agents.push({ active: false, motion: [0, 0, 0, 0, bx, 0, bz] });
let wmode = 'rain';
const env = { tod: 'sunset' }, st = { mode: 'walk', onGround: true, camYaw: 0, pos: { x: bx, z: bz } };
const G = { st, env, map: { dest: null }, heightAt: () => 0 };
let riding = null;
Object.defineProperty(G, 'traffic', { get: () => ({ riding, agents }) });
Object.defineProperty(G, 'weather', { get: () => ({ mode: wmode }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G });
const radio = made.find(e => e.id === 'journey-radio'); assert.ok(radio, 'radio box');
const runRadio = () => { const i = timers.findIndex(([, ms]) => ms === DELAY); assert.ok(i >= 0, 'radio scheduled'); const [fn] = timers.splice(i, 1)[0]; fn(); };
const RD = Date.now; let clock = Date.UTC(2026, 11, 14, 3); Date.now = () => clock;
try {
  poll(); runRadio();
  assert.ok(radio.classList.contains('on'));
  const L = cd.radioLast;
  assert.equal(L.title, '📻 부산 지역 라디오');
  assert.equal(L.lines[0].text, `${TRAFFIC_LINE.high} ${TOD_LINE.sunset}`, '17 active cars within 300 m: busy, plus the evening rush');
  assert.equal(L.lines[1].text, `${WEATHER_LINE.rain} ${SEASON_LINE.winter}`, 'weather getter mode and the KST month');
  assert.ok(L.lines[2].text.includes('부평깡통시장 야시장'), 'Busan night market runs daily');
  assert.ok(radio.innerHTML.startsWith('<b>📻 부산 지역 라디오</b><div>🚗 <span>'), radio.innerHTML.slice(0, 80));
  // 8 s 뒤 닫힘
  timers.find(([, ms]) => ms === 8000)[0](); assert.ok(!radio.classList.contains('on'));
  // 머무는 동안 다시 안 함, 나갔다 30분 안에 들어와도 안 함
  poll(); assert.ok(!timers.some(([, ms]) => ms === DELAY));
  st.pos.x = bx + 60000; poll(); st.pos.x = bx; clock += 6e4; poll(); assert.ok(!timers.some(([, ms]) => ms === DELAY), 'cooldown');
  // 30분 뒤 다시: 날씨를 바꾸고, 그사이 떠나면 안 보임
  st.pos.x = bx + 60000; poll(); clock += COOLDOWN; st.pos.x = bx; poll();
  const before = cd.radioLast; st.pos.x = bx + 60000; runRadio(); assert.equal(cd.radioLast, before, 'left before it played');
  // 다른 광역시(대구): 차 정보 없음(agents 없음)이면 교통 줄은 시간대만
  const dg = CITY_DATA.cities.find(c => c.id === '대구'), [dx, dz] = toXZ(dg.lat, dg.lon);
  agents.length = 0; wmode = 'clear'; env.tod = 'noon'; st.pos.x = dx; st.pos.z = dz; clock += 1e3; poll(); runRadio();
  assert.equal(cd.radioLast.title, '📻 대구 지역 라디오');
  assert.equal(cd.radioLast.lines[0].text, TRAFFIC_LINE.low, 'no cars around: quiet');
  riding = {showNo:'1',showName:'도심',seq:[]};
  cd.checkBus(dx,dz);
  assert.ok(!radio.classList.contains('on'),'board without blocking the stop buttons');
  wmode = 'rain';
  riding = null; cd.checkBus(dx,dz);
  assert.ok(radio.classList.contains('on'));
  assert.ok(cd.radioLast.lines[1].text.includes(WEATHER_LINE.rain),'fresh weather after the ride');
  riding = {showNo:'1',showName:'도심',seq:[]};
  cd.checkBus(dx,dz);
  st.pos.x = bx; st.pos.z = bz;
  riding = null; cd.checkBus(bx,bz);
  assert.ok(!radio.classList.contains('on'),'never replay an announcement in another city');
} finally { Date.now = RD; }
assert.deepEqual(warns, []); console.warn = cw;
assert.ok(fs.readFileSync(path.join(ROOT, 'public/journey/city-discovery.js'), 'utf8').includes('= safe; checkRadio(p.x, p.z); checkRail(p.x, p.z);'));

// 4. 영어: 모든 문장과 조합
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ictx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ictx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
for (const cars of [null, 2, 10, 20]) for (const tod of ['noon', 'morning', 'sunset', 'night']) for (const w of [null, 'clear', 'haze', 'rain', 'snow', 'wind']) for (const m of [1, 4, 7, 10]) {
  const c = compose({ city: '울산', cars, tod, weather: w, month: m, market: '정선 아리랑시장', fest: '부산 바다 불꽃 축제', night: '부평깡통시장 야시장' });
  for (const t of [c.title, ...c.lines.map(l => l.text)]) assert.ok(!/[가-힣]/.test(tr(t)), `${t} => ${tr(t)}`);
}
console.log(`[PASS] regional radio: metro city entry (30 min per city), 6.5 s later an 8 s box from live state (cars within ${TRAFFIC_R} m, time of day, weather mode, KST season, market day, festival, night market), skipped if you left, English sentence by sentence ("${tr(cd.radioLast.lines[1].text)}")`);
