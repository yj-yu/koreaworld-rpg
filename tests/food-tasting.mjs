// 맛보기(public/journey/taste-core.js): 맛 지도 장소 가까이에서 Shift+T 로 그 고장 요리(food-data.js dishes, 일반 이름) 한 그릇,
// 처음 한 번 XP, 도시 요리 모두면 보너스, 맛보기 기록(J 창 카드), 걸을 때만(운전 중 아님), 가까이 있을 때만 키를 잡음, 알림 정도, 여정 안내, 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const en = JSON.parse(rd('public/i18n/en.json'));

// 1. 데이터: 굽기 일치, 도시마다 요리 2~3개, 일반 이름(가게,상표 없음), 영어
execFileSync(process.execPath, [path.join(ROOT, 'scripts/bake-food-discovery.mjs'), '--check'], { stdio: 'pipe' });
const { FOOD_DATA } = await import('../public/journey/food-data.js');
const { TASTE_R, TASTE_REWARD, dishOf, createTasting } = await import('../public/journey/taste-core.js');
const allDish = [];
for (const c of FOOD_DATA.cities) {
  assert.ok(c.dishes.length >= 2 && c.dishes.length <= 3, c.id);
  for (const [ko, enT, icon] of c.dishes) {
    assert.ok(/^[가-힣 ]{2,8}$/.test(ko), 'plain Korean dish name ' + ko);
    assert.ok(/^[a-z ]{4,30}$/.test(enT), 'plain lowercase English ' + enT);
    assert.ok(/\p{Extended_Pictographic}/u.test(icon), 'icon ' + icon);
    assert.equal(en[ko], enT, 'en.json ' + ko);
    assert.ok(!/(점|집|식당|상회|본점|원조|㈜|주식회사)$/.test(ko), 'no shop names ' + ko);
    allDish.push(ko);
  }
}
assert.equal(new Set(allDish).size, allDish.length, 'each dish once');
// 장소 이름에 들어 있는 요리는 그 장소의 요리, 나머지는 차례대로(고정)
const daegu = FOOD_DATA.cities.find(c => c.id === '대구'), di = daegu.spots.findIndex(s => s[0].includes('찜갈비'));
assert.equal(dishOf(daegu, di)[0], '찜갈비');
const busan = FOOD_DATA.cities.find(c => c.id === '부산');
assert.deepEqual(busan.spots.map((_, i) => dishOf(busan, i)[0]), busan.spots.map((_, i) => busan.dishes[i % busan.dishes.length][0]));
assert.equal(dishOf({ spots: [['x']], dishes: [] }, 0), null);

// 2. 코어: 가까움, 처음 한 번, 도시 모두, 기록 차례, 나쁜 저장
const sv = {}, t = createTasting(sv, FOOD_DATA, toXZ);
assert.equal(t.spots.length, FOOD_DATA.cities.reduce((n, c) => n + c.spots.length, 0));
const b0 = t.spots.find(s => s.city === '부산');
assert.equal(t.near(b0.x + TASTE_R - 5, b0.z)?.id, b0.id); assert.equal(t.near(b0.x + TASTE_R + 5, b0.z), null);
let ev = t.taste(b0, 1000); assert.ok(ev.first && ev.got === 1 && !ev.cityDone);
ev = t.taste(b0, 2000); assert.ok(!ev.first && ev.got === 1 && sv.taste[b0.id] === 1000, 'repeat keeps the first time');
const bs = t.ofCity('부산'); bs.slice(1).forEach((s, i) => { ev = t.taste(s, 3000 + i); });
assert.ok(ev.cityDone && ev.got === bs.length);
assert.deepEqual(t.log().map(s => s.id), bs.map(s => s.id), 'log in tasting order');
assert.equal(createTasting({ taste: [1] }, FOOD_DATA, toXZ).progress().got, 0, 'bad saved');

// 3. 게임
const toasts = [], rewards = [], timers = [], kds = [];
let poll = null;
globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
globalThis.setTimeout = fn => { timers.push(fn); return 0; }; globalThis.clearTimeout = () => {};
globalThis.addEventListener = (ty, f, cap) => { if (ty === 'keydown' && cap === true) kds.push(f); };
globalThis.removeEventListener = (ty, f) => { const i = kds.indexOf(f); if (i >= 0) kds.splice(i, 1); };
globalThis.document = { createElement: () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {} }), getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const G = { st: { mode: 'walk', pos: { x: 0, z: 0 } }, env: {}, map: { dest: null } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => rewards.push([x, w]) });
assert.ok(poll, 'poll');
const tk = cd.tasting.spots.find(s => s.city === '부산'), far = { x: tk.x + 5000, z: tk.z + 5000 };
const tick = (p, mode = 'walk') => { G.st.mode = mode; G.st.pos.x = p.x; G.st.pos.z = p.z; poll(); };
const runTimers = () => { while (timers.length) timers.shift()(); };
const key = (o = {}) => { let prevented = false, stopped = false; const e = { code: 'KeyT', shiftKey: true, repeat: false, ...o, preventDefault() { prevented = true; }, stopImmediatePropagation() { stopped = true; } }; for (const f of [...kds]) f(e); return { prevented, stopped }; };
tick(far); runTimers(); toasts.length = 0;
assert.equal(kds.filter(f => /KeyT|taste/.test(String(f))).length, 0, 'no taste key away from a spot');
tick({ x: tk.x + 40, z: tk.z }); runTimers();
const tk2 = toasts.find(m => m.includes('Shift+T 로 '));
assert.equal(tk2, `${tk.icon} ${tk.name}: Shift+T 로 ${tk.dish} 맛보기`, 'prompt with the dish');
assert.equal(kds.length, 1, 'one capture listener at the spot');
assert.ok(!key({ shiftKey: false }).prevented, 'plain T stays time of day');
assert.ok(!key({ ctrlKey: true }).prevented);
toasts.length = 0;
const k1 = key(); runTimers();
assert.ok(k1.prevented && k1.stopped);
assert.equal(toasts[0], `${tk.icon} ${tk.dish} 맛봤어요: ${tk.name} (1/${cd.tasting.spots.length}) +${TASTE_REWARD.dish[0]} XP`);
assert.deepEqual(rewards.at(-1), TASTE_REWARD.dish);
assert.ok(JSON.parse(mem.get('koreaCityStamps')).taste[tk.id] > 0, 'saved');
const nR = rewards.length; toasts.length = 0;
key(); assert.equal(toasts[0], `${tk.icon} ${tk.dish} 한 그릇 더 (맛보기 기록은 그대로예요)`); assert.equal(rewards.length, nR, 'no XP the second time');
toasts.length = 0; key({ repeat: true }); assert.equal(toasts.length, 0, 'held key does not repeat');
// 운전 중이면 키를 놓음, 떠나면 놓음
tick({ x: tk.x + 40, z: tk.z }, 'drive'); assert.equal(kds.length, 0, 'driving releases the key');
assert.equal(cd.tasteNow(tk.x, tk.z), null); G.st.mode = 'walk';
tick({ x: tk.x + 40, z: tk.z }); assert.equal(kds.length, 1); tick(far); assert.equal(kds.length, 0, 'leaving releases the key');
// 부산 요리 모두 → 보너스
toasts.length = 0;
for (const s of cd.tasting.ofCity('부산').slice(1)) cd.tasteNow(s.x, s.z);
runTimers();
assert.ok(toasts.some(m => m.startsWith(`🏆 부산 대표 요리 모두 맛봄! +${TASTE_REWARD.city[0]} XP`)), toasts.join(' | '));
assert.deepEqual(rewards.at(-1), [TASTE_REWARD.dish[0] + TASTE_REWARD.city[0], TASTE_REWARD.dish[1] + TASTE_REWARD.city[1]]);
// J 창 카드
const card = cd.tasteCard(far.x, far.z), nb = cd.tasting.ofCity('부산').length;
assert.equal(card.title, `😋 맛보기 기록 (${nb}/${cd.tasting.spots.length})`);
assert.ok(card.desc.startsWith(`${tk.icon} <span>${tk.dish}</span>, <span>${tk.name}</span>`) && card.desc.includes('➡️ <span>') && card.btns.length === 1);
assert.ok(rd('public/quests/quests.js').includes('if (cd.tasteCard) { const v = cd.tasteCard(P.x, P.z); addCard(v.got, v.title, v.desc,'));
// 조용히: 다가갈 때 안내는 숨고(저절로), 누른 대답과 보상은 보임
cd.setToastLevel('quiet'); toasts.length = 0;
const other = cd.tasting.spots.find(s => s.city === '대구');
tick({ x: other.x + 30, z: other.z }); runTimers();
assert.ok(!toasts.some(m => m.includes('Shift+T 로 ')), 'quiet hides the prompt');
key(); assert.ok(toasts.some(m => m.includes(`${other.dish} 맛봤어요`)), 'quiet still shows the tasting reward');
cd.setToastLevel('all');

// Touch has no Shift key. A second visit should remember the plate without
// paying for it twice. Exercise both the first card and the food map itself.
mem.clear();
const dinner = [], prior = { x: 20, z: 70, label: 'home' };
const world = { st: { mode: 'walk', pos: { x: 0, z: 0 } }, map: { dest: prior }, traffic: { riding: null } };
const make = () => createCityDiscovery({ G: world, toXZ, toast: m => toasts.push(m), reward: (xp, w) => dinner.push([xp, w]) });
let tour = make();
const touchSpot = tour.tasting.spots.find(s => s.regional);
assert.match(tour.tasteCard(touchSpot.x, touchSpot.z).desc, /Shift\+T/);
document.body.classList.contains = name => name === 'mb-touch';
const touchMeal = tour.tasteCard(touchSpot.x, touchSpot.z);
assert.ok(touchMeal.desc.includes('여기서 맛보기') && touchMeal.btns.some(([b]) => b === '여기서 맛보기'));
assert.doesNotMatch(touchMeal.desc, /Shift\+T/);
assert.equal(tour.tasteNow(far.x, far.z), null);
assert.equal(toasts.at(-1), '시장이나 골목 가까이에서 걸을 때 맛볼 수 있어요.');
document.body.classList.contains = () => false;
const move = (s, dx = 0) => {
  const p = world.st.pos = { x: s.x + dx, z: s.z };
  tour.tick(p.x, p.z);
  return tour.todayCard(p.x, p.z);
};
const act = (card, label) => {
  const a = card.btns.find(b => b[0] === label);
  assert.ok(a, label + ' in ' + card.title);
  return a[1];
};
const [motgol, dongnae] = tour.tasting.ofCity('부산');
const stale = act(move(motgol), '여기서 맛보기');
move(dongnae);
stale();
assert.equal(tour.tasting.progress().got, 0, 'an old card cannot order here or at the old market');
world.traffic.riding = {};
assert.ok(!move(motgol).btns.some(b => b[0] === '여기서 맛보기'));
world.traffic.riding = null;
const firstMeal = move(motgol);
assert.ok(firstMeal.desc.includes(motgol.dish));
assert.equal(act(firstMeal, '여기서 맛보기')().first, true);
const afterMeal = dinner.length;
delete world.cities;
tour = make(); // reload from the same saved journey
const back = move(motgol);
assert.ok(back.desc.includes(motgol.dish) && back.desc.includes(dongnae.dish));
assert.equal(act(back, '한 그릇 더')().first, false);
assert.equal(dinner.length, afterMeal);
const showNext = act(tour.foodCards(motgol.x, motgol.z).find(c => c.here), '다음 맛 지도에 표시');
showNext();
assert.equal(world.map.dest.label, dongnae.name, 'prefer the next untasted market over a sightseeing spot');
world.st.pos = { x: 0, z: 0 }; poll(); // in Seoul the regional HUD no longer calls tick
assert.equal(tour.current, null);
assert.equal(world.map.dest, prior);
showNext();
assert.equal(world.map.dest, prior, 'stale city controls leave the active destination alone');
act(move(motgol), '다음 맛 지도에 표시')();
move(dongnae, 200);
assert.ok(tour.core.saved.food[dongnae.id] && !tour.tasting.saved[dongnae.id]);
assert.equal(world.map.dest.label, dongnae.name);
assert.ok(tour.hint().name.includes(dongnae.name));
world.st.mode = 'drive';
move(dongnae);
assert.equal(world.map.dest.label, dongnae.name, 'wait until on foot');
world.st.mode = 'walk';
const secondMeal = move(dongnae);
assert.equal(world.map.dest, prior, 'return the previous marker');
assert.equal(act(secondMeal, '여기서 맛보기')().first, true);
act(move(dongnae), '다음 맛 지도에 표시')();
const mine = world.map.dest = { x: 42, z: 43, label: 'my destination' };
move(motgol);
assert.equal(world.map.dest, mine, 'never replace a marker set by the player');
for (const city of tour.core.cities.filter(c => c.food.length)) {
  for (const market of city.food) {
    const v = move(market);
    if (!tour.tasting.saved[market.id]) act(v, '여기서 맛보기')();
    const n = dinner.length;
    const revisit = move(market);
    assert.equal(act(revisit, '한 그릇 더')().first, false);
    assert.equal(dinner.length, n);
    const remaining = city.food.filter(s => !tour.tasting.saved[s.id]);
    if (remaining.length) {
      act(revisit, '다음 맛 지도에 표시')();
      assert.ok(remaining.some(s => s.name === world.map.dest.label));
    } else assert.ok(!revisit.btns.some(b => b[0] === '다음 맛 지도에 표시'));
  }
}
assert.equal(tour.tasting.progress().got, allDish.length);

// The national log also accepts touch at markets outside a city arrival circle.
const provincial = tour.tasting.spots.filter(s => s.regional);
const logAt = s => tour.tasteCard(s.x, s.z);
const staleRegional = act(logAt(provincial[0]), '여기서 맛보기');
world.st.pos = provincial[1];
staleRegional();
assert.equal(tour.tasting.progress().got, allDish.length);
let outside = 0;
for (const s of provincial) {
  world.st.pos = { x: s.x, z: s.z };
  if (!tour.core.cityAt(s.x, s.z)) outside++;
  world.st.mode = 'drive';
  assert.ok(!logAt(s).btns.some(([label]) => label === '여기서 맛보기'));
  world.st.mode = 'walk';
  const log = logAt(s);
  const nearby = tour.todayCard(s.x, s.z);
  assert.ok(nearby.desc.includes(s.dish), s.name);
  assert.ok(nearby.btns.some(([label]) => label === '여기서 맛보기'), s.name);
  assert.ok(log.desc.includes(s.dish) && log.desc.includes(s.name));
  const paid = dinner.length;
  act(log, '여기서 맛보기')();
  assert.ok(tour.tasting.saved[s.id]);
  act(logAt(s), '한 그릇 더')();
  assert.equal(dinner.length, paid + 1);
}
assert.ok(outside > 0);
assert.ok(logAt(provincial[0]).got);
assert.equal(make().tasting.progress().got, tour.tasting.spots.length);

// 4. 여정 안내와 키
const { KEYS, keyIs } = await import('../public/journey/guide-core.js');
assert.deepEqual([KEYS.taste.code, KEYS.taste.shift, KEYS.taste.label], ['KeyT', true, 'Shift+T']);
assert.ok(keyIs(KEYS.taste, { code: 'KeyT', shiftKey: true }) && !keyIs(KEYS.taste, { code: 'KeyT' }));
const food = cd.guide().find(s => s.id === 'food').desc;
assert.ok(food.includes(`그곳 ${TASTE_R}m 안에서`) && food.includes(`+${TASTE_REWARD.dish[0]} XP`) && food.includes('<kbd>Shift+T</kbd>'));
const kMap = JSON.parse(rd('public/data/streamer-shaders.json').match(/"kMap":(\[[^\]]*\])/)[1]);
assert.ok(kMap.includes('KeyT'), 'T is the time of day key; Shift+T is taken only at a food spot');

// 5. 영어: 안내, 대답, 카드
for (const k of ['{0} {1}: Shift+T 로 {2} 맛보기', '{0} {1}: Shift+T 로 {2} 한 그릇 더', '{0} {1} 맛봤어요: {2} ({3}/{4}) +{5} XP', '{0} {1} 한 그릇 더 (맛보기 기록은 그대로예요)', '{0} 맛보기 기록 ({1}/{2})', '🏆 {0} 대표 요리 모두 맛봄! +{1} XP, {2}원', '😋 다음 맛보기로', '😋 맛보기는 맛 지도 시장,먹거리 골목 가까이에서 걸을 때 Shift+T'])
  assert.ok(en[k] && !/[가-힣]/.test(en[k]), 'en: ' + k);
for (const f of ['public/journey/taste-core.js', 'public/journey/food-data.js', 'scripts/bake-food-discovery.mjs']) assert.ok(!/[\u00b7\u2013\u2014]/.test(rd(f)), f);

console.log(`[PASS] food tasting: ${allDish.length} generic local dishes in ${FOOD_DATA.cities.length} cities (baked, English), ${cd.tasting.spots.length} food spots, Shift+T within ${TASTE_R} m on foot (+${TASTE_REWARD.dish[0]} XP first time, +${TASTE_REWARD.city[0]} XP all of a city), key held only at a spot, tasting log card, quiet level, guide line`);
