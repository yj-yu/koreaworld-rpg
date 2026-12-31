// 숨은 명소 핀: 광역시 6곳마다 3~5곳, 자리는 저장소 자료에서 구움(scripts/bake-local-legends.mjs --check), 그 도시 안(cityAt), 기존 도시,사진 명소와
// 200 m 넘게 떨어짐, 안벽 핀은 육지 쪽. 날지 않고 반경 안이면 한 번 발견(+XP), 도시 다 찾으면 보너스, 미니맵 핀(투영, 테두리), J 창 카드, 실제 게터 G, 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { bake, SPEC } = await import('../scripts/bake-local-legends.mjs');
const { LEGEND_DATA } = await import('../public/journey/legend-data.js');
const { createLegends, miniPoints, LEGEND_REWARD } = await import('../public/journey/legend-core.js');
const { WEEK_REWARD } = await import('../public/journey/challenge-core.js');
const { SHELF_REWARD } = await import('../public/journey/shelf-core.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { PHOTO_DATA } = await import('../public/journey/photo-data.js');
const { FOOD_DATA } = await import('../public/journey/food-data.js');
const { createCityCore } = await import('../public/journey/city-core.js');

// 1. 자료: 구운 그대로, 도시마다 3~5곳, 그 도시 안, 기존 명소와 겹치지 않음
assert.equal(fs.readFileSync(path.join(ROOT, 'public/journey/legend-data.js'), 'utf8'), await bake(), 'legend-data.js is the bake output');
const P = LEGEND_DATA.pins;
assert.equal(P.length, SPEC.length); assert.equal(new Set(P.map(p => p[0])).size, P.length, 'unique ids');
const METROS = ['부산', '대구', '인천', '광주', '대전', '울산'];
for (const c of METROS) { const n = P.filter(p => p[1] === c).length; assert.ok(n >= 3 && n <= 5, `${c}: ${n} pins`); }
assert.ok(P.every(p => METROS.includes(p[1])));
assert.ok(P.every(p => ['quay', 'boats', 'river', 'metro', 'arcade', 'night'].includes(p[5])));
const core = createCityCore(CITY_DATA, toXZ, {}, FOOD_DATA);
for (const p of P) assert.equal(core.cityAt(p[6], p[7])?.id, p[1], `${p[0]} inside ${p[1]}`);
const spots = [];
for (const c of CITY_DATA.cities) for (const s of c.spots) spots.push([s[0], ...toXZ(s[2], s[3])]);
for (const c of PHOTO_DATA.cities) for (const s of c.spots) spots.push([s[0], ...toXZ(s[2], s[3])]);
for (const p of P) { const [nm, d] = spots.reduce((b, s) => { const d = Math.hypot(s[1] - p[6], s[2] - p[7]); return d < b[1] ? [s[0], d] : b; }, ['', Infinity]); assert.ok(d > 200, `${p[0]} is ${Math.round(d)} m from existing spot ${nm}`); }
const ports = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/props/ports.json'), 'utf8'));
for (const [id, , , , , kind, ref] of SPEC) if (kind === 'quay') {
  const q = ports.quays.find(w => w.id === ref), p = P.find(w => w[0] === id), mx = (q.p[0] + q.p[2]) / 2, mz = (q.p[1] + q.p[3]) / 2;
  assert.ok((p[6] - mx) * q.n[0] + (p[7] - mz) * q.n[1] < -15, `${id} on the land side of quay ${ref}`);
}
const { METRO_DATA } = await import('../public/journey/metro-data.js');
assert.ok(METRO_DATA.stations.find(s => s[0] === '연산')[2].length > 1 && METRO_DATA.stations.find(s => s[0] === '반월당')[2].length > 1, 'transfer stations');

// 2. 핵심
{
  const saved = {}, L = createLegends(saved), pin = L.pins.find(p => p.id === 'daegu-seomun');
  assert.equal(L.step({ x: pin.x, z: pin.z, ok: false }), null, 'flying');
  assert.equal(L.step({ x: pin.x + pin.r + 1, z: pin.z, ok: true }), null, 'outside radius');
  const ev = L.step({ x: pin.x + pin.r - 1, z: pin.z, ok: true }, 7);
  assert.equal(ev.found.id, 'daegu-seomun'); assert.deepEqual([ev.got, ev.n, ev.cityDone], [1, 3, false]); assert.equal(saved.legend['daegu-seomun'], 7);
  assert.equal(L.step({ x: pin.x, z: pin.z, ok: true }), null, 'once');
  assert.equal(L.next(pin.x, pin.z, '대구').pin.city, '대구');
  for (const q of L.ofCity('대구')) if (!saved.legend[q.id]) var last = L.step({ x: q.x, z: q.z, ok: true });
  assert.equal(last.cityDone, true); assert.deepEqual(L.progress('대구'), { got: 3, n: 3 });
  // 미니맵: 앞(카메라 yaw 0 이면 -z)이 위, 걷기 반경 185 m 밖은 테두리
  const st = { mode: 'walk', camYaw: 0, pos: { x: 0, z: 0 } };
  const [a, b] = miniPoints([{ x: 0, z: -100 }, { x: 5000, z: 0 }], st, 200);
  assert.ok(Math.abs(a.x - 100) < 1e-9 && a.y < 100 && !a.edge, 'ahead is up');
  assert.ok(b.edge && Math.abs(Math.hypot(b.x - 100, b.y - 100) - 90) < 1e-9 && b.x > 100, 'far pin on the rim, to the right');
}

// 3. 게임: 게터 G, 미니맵 감싸기(시티 투어 감싸기와 함께), 알림,보상,저장, 카드
const ctxCalls = [];
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => ctxCalls.push([k, ...a])), set: (t, k, v) => { t[k] = v; return true; } });
const minic = { width: 200, height: 200, getContext() { throw new Error('bundle minimap canvas must not be drawn on'); } };
const miniBox = { kids: [], appendChild(c) { this.kids.push(c); } };
const el = tag => { const cls = new Set(); return { tag, getContext: tag === 'canvas' ? () => ctx : undefined, classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; };
const bodyCls = new Set();
globalThis.document = { createElement: el, getElementById: id => (id === 'minic' ? minic : id === 'mini' ? miniBox : null), head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: c => bodyCls.has(c), add: c => bodyCls.add(c), remove: c => bodyCls.delete(c) } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => { fn(); return 0; }; globalThis.clearTimeout = () => {};
let poll = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
let drawn = 0;
const mapApi = { dest: null, drawMini() { drawn++; } };
const st = { mode: 'walk', onGround: true, camYaw: 0, pos: { x: 0, z: 0 } };
const G = { st, env: { tod: 'noon' }, map: mapApi, heightAt: () => 0 };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
Object.defineProperty(G, 'weather', { get: () => ({}) });
const toasts = [], rewards = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
// 21:05 KST is during market hours, between fireworks shows. The
// synchronous timer stub above cannot run a live animation loop.
const realNow = Date.now;
Date.now = () => Date.UTC(2026, 11, 21, 12, 5);
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => rewards.push([x, w]) });
cd.weekly.state.ids = ['night', 'bus', 'trips'];
const yeon = cd.legends.pins.find(p => p.id === 'busan-yeonsan');
st.pos.x = yeon.x + 100; st.pos.z = yeon.z; poll(); assert.ok(!toasts.some(t => t.startsWith('📍')), 'not yet within 60 m');
assert.ok(mapApi.__legendPins, 'minimap wrapped on entering Busan');
mapApi.drawMini(st); assert.equal(drawn, 1, 'original draw still runs');
const ov = miniBox.kids[0]; assert.equal(miniBox.kids.length, 1); assert.equal(ov.id, 'legend-mini'); assert.deepEqual([ov.width, ov.style.position, ov.style.pointerEvents], [200, 'absolute', 'none'], 'overlay canvas inside #mini, clicks pass through');
const icons = ctxCalls.filter(c => c[0] === 'fillText').map(c => c[1]);
assert.ok(icons.length >= 1 && icons.every(i => cd.legends.ofCity('부산').some(p => p.icon === i)), 'Busan pin icons drawn: ' + icons.join(''));
// 사진 모드에서는 안 그림
ctxCalls.length = 0; bodyCls.add('photo-mode'); mapApi.drawMini(st); assert.deepEqual(ctxCalls.map(c => c[0]), ['setTransform', 'clearRect'], 'photo mode: cleared');
ctxCalls.length = 0; mapApi.drawMini(st); assert.equal(ctxCalls.length, 0, 'then idle'); bodyCls.delete('photo-mode');
// 날면 못 찾음, 걸어서 닿으면 찾음
st.mode = 'fly'; st.pos.x = yeon.x; poll(); assert.ok(!toasts.some(t => t.startsWith('📍')), 'not while flying');
st.mode = 'walk'; poll();
assert.equal(toasts.at(-1), `📍 숨은 명소 발견: 연산 환승역 출입구 (1/5) +${LEGEND_REWARD.pin[0]} XP`); assert.deepEqual(rewards.at(-1), LEGEND_REWARD.pin);
assert.ok(JSON.parse(mem.get('koreaCityStamps')).legend['busan-yeonsan']);
poll(); assert.equal(toasts.filter(t => t.includes('연산 환승역')).length, 1, 'once');
// 찾은 핀은 회색으로 그림
ctxCalls.length = 0; mapApi.drawMini(st); assert.ok(ctxCalls.some(c => c[0] === 'fillText' && c[1] === '🚇'));
// 부산 마지막 핀을 부평깡통시장에 두면 한 번에 두 보상을 받는다.
const busan = cd.legends.ofCity('부산'), market = busan.find(p => p.id === 'busan-bupyeong-night');
for (const p of busan) if (p !== market && !cd.legends.saved[p.id]) { st.pos.x = p.x; st.pos.z = p.z; poll(); }
const paid = rewards.length;
st.pos.x = market.x; st.pos.z = market.z; poll();
assert.ok(toasts.includes(`🏆 부산 숨은 명소 5곳 모두 찾음! +${LEGEND_REWARD.city[0]} XP, ${LEGEND_REWARD.city[1].toLocaleString()}원`));
const completion = LEGEND_REWARD.pin.map((n, i) => n + LEGEND_REWARD.city[i]);
const byXP = (a, b) => a[0] - b[0];
assert.deepEqual(rewards.slice(paid).sort(byXP), [completion, WEEK_REWARD.task].sort(byXP));
assert.ok(cd.weekly.state.done.night);
// The fifth pin also earns a souvenir on the next update.
poll();
assert.deepEqual(rewards.slice(paid + 2), [SHELF_REWARD]);
poll();
assert.equal(rewards.length, paid + 3, 'no reward repeats');
// 두 번의 그리기까지 같은 시각을 유지한다. 새해에는 축제 핀도 이 지도에 뜬다.
// 도시 밖이면 안 그림
st.pos.x = 0; st.pos.z = 0; poll(); ctxCalls.length = 0; mapApi.drawMini(st); assert.ok(!ctxCalls.some(c => c[0] === 'fillText' || c[0] === 'arc'), 'outside metro cities: no pins');
ctxCalls.length = 0; mapApi.drawMini(st); assert.equal(ctxCalls.length, 0, 'outside: idle');
Date.now = realNow;
// 카드: 가까운 핀 지도 표시
const card = cd.legendCard(yeon.x, yeon.z);
assert.equal(card.title, `📍 숨은 명소 (5/${P.length})`); assert.ok(card.desc.includes('✅ <span>부산</span> 5/5: '));
card.btns[0][1](); assert.ok(mapApi.dest && P.some(p => p[3] === mapApi.dest.label) && !cd.legends.saved[cd.legends.pins.find(p => p.name === mapApi.dest.label).id]);
assert.deepEqual(warns, []); console.warn = cw;
assert.ok(fs.readFileSync(path.join(ROOT, 'public/quests/quests.js'), 'utf8').includes('if (cd.legendCard) {'));

// 4. 영어
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ictx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ictx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
for (const x of [...toasts.filter(t => t.startsWith('📍') || t.startsWith('🏆')), card.title, ...P.map(p => p[3]), ...P.map(p => p[4])]) assert.ok(!/[가-힣]/.test(tr(x)), `${x} => ${tr(x)}`);
console.log(`[PASS] local legends: ${P.length} pins (3 to 5 per metro city) baked from repo data, inside their city, away from existing spots, quay pins on land; found once on foot, city bonus, minimap pins (projection, rim, photo mode, outside cities), card, English ("${tr(toasts.find(t => t.startsWith('📍')))}")`);
