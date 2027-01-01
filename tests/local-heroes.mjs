// 동네 영웅(public/journey/hero-core.js): 지역마다 지어낸 흔한 동네 사람 한 명(이름 없음, 실제 인물 아님)이 그 도시 명소를 도는 부탁 세 가지,
// 끝내면 그 도시 동네 영웅 도장. 자리는 이미 있는 자료(명소, 동네 이야기, 맛 지도 시장) 이름으로만, 그 도시 안, 첫 부탁은 영웅 자리에서 떨어져 있음,
// 게임(알림 한 번, Shift+R 은 곁에서만, 운전,비행, 차례대로만, 사람 모양 넣고 치우기), J 카드, 여정 안내, 영어
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const root = new URL('../', import.meta.url), rd = p => readFileSync(new URL(p, root), 'utf8');
const { HEROES, HERO_R, STEP_R, STEPS, HERO_REWARD, THANKS, resolveHeroes, createHeroes } = await import('../public/journey/hero-core.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { LEGEND_DATA } = await import('../public/journey/legend-data.js');
const { FOOD_DATA } = await import('../public/journey/food-data.js');
const { KEYS, keyIs } = await import('../public/journey/guide-core.js');
const { isReward } = await import('../public/journey/toast-level.js');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];

// 1. 자료
const METRO = ['부산', '대구', '인천', '광주', '대전', '울산'];
const REGIONAL = [
  '강원 강릉시', '강원 정선군',
  '경기 수원시', '경기 이천시',
  '경남 김해시', '경남 통영시',
  '경북 안동시', '경북 울릉군',
  '전남 순천시', '전남 구례군',
  '전북 고창군', '전북 남원시',
  '충남 부여군', '충남 공주시',
  '충북 충주시', '충북 보은군',
  '제주 서귀포시', '제주 제주시',
  '강원 고성군', '강원 삼척시', '강원 인제군', '강원 춘천시',
  '강원 평창군', '경기 광명시', '경기 구리시', '경기 군포시',
  '경기 양평군', '경기 오산시', '경남 거창군', '경남 고성군',
  '경남 남해군', '경남 하동군', '경남 함양군', '경북 문경시',
  '경북 영양군', '경북 영천시', '경북 칠곡군', '세종',
  '전남 곡성군', '전남 담양군', '전남 보성군', '전남 여수시',
  '전남 완도군', '전북 군산시', '전북 무주군', '전북 임실군',
  '전북 전주시', '전북 진안군', '충남 금산군', '충남 서천군',
  '충남 아산시', '충남 청양군', '충남 홍성군', '충북 괴산군',
  '충북 옥천군', '충북 제천시', '충북 진천군', '충북 청주시',
];
assert.deepEqual(HEROES.map(h => h[0]), [...METRO, ...REGIONAL]);
const ROLE = /(할머니|할아버지|기사님|아주머니|아저씨)$/, BAD = ['돈', '지갑', '현금', '카드', '바보', '촌', '놈', '년', '해라', '하냐'];
const { SUR } = await import('../public/npc/regional-citizen.js');
for (const [city, icon, who, hello, at, steps, color] of HEROES) {
  assert.ok(ROLE.test(who) && who.split(' ').length >= 2, 'a generic role, not a person name: ' + who);
  assert.ok(!who.split(' ').some(w => w.length === 3 && SUR.includes(w[0]) && !/(시장|포구|기사|택시)/.test(w)), 'no surname+given name: ' + who);
  assert.equal([...new Intl.Segmenter().segment(icon)].length, 1);
  assert.equal(steps.length, STEPS);
  assert.ok(Number.isInteger(color));
  for (const l of [hello, ...steps.map(s => s[2]), THANKS]) {
    assert.ok(!l.includes(','), 'no comma (English splits on ", "): ' + l);
    for (const b of BAD) assert.ok(!l.includes(b), `no money talk or rude word (${b}): ${l}`);
    assert.ok(!/[A-Za-z0-9]/.test(l) && l.length <= 40, l);
  }
  assert.ok(/(요|요\?|래요\?|게요)$/.test(hello) && /(요|요\?|래요\?|게요|요$)/.test(hello), 'polite greeting: ' + hello);
  for (const [kind] of [at, ...steps]) assert.ok(['spot', 'legend', 'food', 'tour'].includes(kind));
}
// 자리는 자료 이름으로만(테스트가 따로 찾아 봄), 모두 그 도시 안
const { ROUTES } = await import('../public/journey/tour-data.js');
const place = (k, n, city) => {
  if (k === 'tour') {
    const row = ROUTES.find(r => r[0] === city);
    if (!row) return null;
    for (let i = 4; i < row.length; i += 4) {
      if (row[i] !== n) continue;
      const [x, z] = toXZ(row[i-3] / 1e6, row[i-2] / 1e6);
      return { x, z, city: row[0] };
    }
    return null;
  }
  if (k === 'spot') for (const c of CITY_DATA.cities) for (const s of c.spots) if (s[0] === n) { const [x, z] = toXZ(s[2], s[3]); return { x, z, city: c.id }; }
  if (k === 'legend') { const p = LEGEND_DATA.pins.find(p => p[3] === n); return p && { x: p[6], z: p[7], city: p[1] }; }
  if (k === 'food') for (const c of FOOD_DATA.cities) for (const s of c.spots) if (s[0] === n) { const [x, z] = toXZ(s[2], s[3]); return { x, z, city: c.id }; }
  return null;
};
const H = resolveHeroes(place);
assert.equal(H.length, HEROES.length, 'every place name resolves');
for (const [i, h] of H.entries()) {
  const [, , , , at, steps] = HEROES[i];
  for (const r of [at, ...steps]) assert.equal(place(r[0], r[1], h.city).city, h.city, `${h.who}: ${r[1]} is in ${h.city}`);
  let p = h, tot = 0;
  for (const s of h.steps) { const d = Math.hypot(s.x - p.x, s.z - p.z); assert.ok(d > STEP_R * 2, `${h.who}: each step is a walk (${d.toFixed(0)} m)`); tot += d; p = s; }
  assert.ok(tot <= 8000, `${h.who}: chain ${tot.toFixed(0)} m`);
}
assert.equal(resolveHeroes((k, n, c) => (n === '서문시장' ? null : place(k, n, c))).length, HEROES.length - 1, 'a missing place drops that hero');
// core: 말 걸기 전엔 부탁 없음, 차례대로만, 끝나면 도장, 잘못 저장된 값
{
  const sv = { hero: [] }, c = createHeroes(sv, H), dg = H.find(h => h.city === '대구');
  assert.equal(c.state('대구'), null);
  assert.deepEqual(c.tick(dg.steps[0].x, dg.steps[0].z), [], 'no errand before talking');
  assert.ok(c.talk(dg).start); assert.equal(c.state('대구'), 0);
  assert.deepEqual(c.tick(dg.steps[1].x, dg.steps[1].z), [], 'out of order does not count');
  const a = c.tick(dg.steps[0].x + STEP_R - 1, dg.steps[0].z); assert.equal(a.length, 1); assert.ok(a[0].k === 1 && a[0].next === dg.steps[1] && !a[0].done);
  assert.ok(c.talk(dg).remind && c.talk(dg).k === 1);
  c.tick(dg.steps[1].x, dg.steps[1].z); const b = c.tick(dg.steps[2].x, dg.steps[2].z);
  assert.ok(b[0].done && b[0].next === null); assert.equal(c.state('대구'), STEPS);
  assert.ok(c.talk(dg).done); assert.deepEqual(c.tick(dg.steps[2].x, dg.steps[2].z), []);
  assert.deepEqual(c.progress(), { got: 1, n: HEROES.length });
  assert.equal(c.near(dg.x + HERO_R - 1, dg.z), dg); assert.equal(c.near(dg.x + HERO_R + 1, dg.z), null);
}

// 2. 게임: 대구 서문시장 할머니
const timers = [], listeners = new Set();
const el = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '' });
globalThis.document = { createElement: el, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => (timers.push(fn), timers.length); globalThis.clearTimeout = () => {};
globalThis.setInterval = () => ({ unref() {} });
globalThis.addEventListener = (t, f, c) => { if (t === 'keydown' && c === true) listeners.add(f); };
globalThis.removeEventListener = (t, f) => { if (t === 'keydown') listeners.delete(f); };
const runTimers = () => { while (timers.length) timers.shift()(); };
const scene = new THREE.Scene(), toasts = [], paid = [], tps = [];
const G = { st: { pos: { x: 0, z: 0 }, mode: 'walk' }, env: { tod: 'noon' }, THREE, scene, heightAt: () => 40 };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: (x, z, l) => tps.push([x, z, l]) });
const dg = cd.heroes.heroes.find(h => h.city === '대구'), who = dg.who;
assert.equal(cd.heroes.heroes.length, HEROES.length);
assert.ok(Math.hypot(dg.x - H[1].x, dg.z - H[1].z) < 1e-6 && dg.steps.every((s, i) => Math.hypot(s.x - H[1].steps[i].x, s.z - H[1].steps[i].z) < 1e-6), 'game resolves the same places');
// 멀리: 아무것도 없음
cd.checkHero(dg.x + 900, dg.z); assert.equal(toasts.length, 0); assert.equal(scene.getObjectByName('journey-local-hero'), undefined);
// 300 m: 사람 모양(그리기 2번)만
cd.checkHero(dg.x + 300, dg.z);
const fig = scene.getObjectByName('journey-local-hero');
assert.ok(fig && fig.children.length === 2 && fig.position.x === dg.x && fig.position.y === 40); assert.equal(listeners.size, 0);
// 곁(걸어서): 알림 한 번, 키 잡음. 운전 중엔 키 놓음
toasts.length = 0;
cd.checkHero(dg.x + 5, dg.z); cd.checkHero(dg.x + 4, dg.z);
assert.deepEqual(toasts, [`🦸 ${who}: Shift+R 로 말 걸기`]); assert.equal(listeners.size, 1);
G.st.mode = 'drive'; cd.checkHero(dg.x, dg.z); assert.equal(listeners.size, 0); G.st.mode = 'walk'; cd.checkHero(dg.x, dg.z); assert.equal(listeners.size, 1);
const kd = [...listeners][0];
// 키: 평소 R,Ctrl+Shift+R 는 지나감. Shift+R 은 말 걸기
G.st.pos = { x: dg.x + 3, z: dg.z };
const press = o => { const e = { code: 'KeyR', shiftKey: false, prevented: 0, preventDefault() { this.prevented++; }, stopImmediatePropagation() {}, ...o }; kd(e); return e; };
toasts.length = 0;
assert.equal(press({}).prevented, 0); assert.equal(press({ shiftKey: true, ctrlKey: true }).prevented, 0);
assert.equal(press({ shiftKey: true }).prevented, 1);
assert.deepEqual(toasts, [`🗨️ ${who}의 말: ${HEROES[1][3]}`]); runTimers();
assert.equal(toasts[1], `📝 ${who} 부탁 (1/${STEPS}): ${dg.steps[0].task}`);
assert.ok(keyIs(KEYS.hero, { code: 'KeyR', shiftKey: true }) && KEYS.hero.label === 'Shift+R');
// 다시 말 걸면 지금 부탁
toasts.length = 0; cd.heroTalk(dg.x, dg.z); assert.deepEqual(toasts, [`📝 ${who} 부탁 (1/${STEPS}): ${dg.steps[0].task}`]);
// 날면서 부탁 장소: 안 셈. 걸어서: 다음 부탁(+XP)
toasts.length = 0; G.st.mode = 'fly'; cd.checkHero(dg.steps[0].x, dg.steps[0].z); assert.equal(cd.heroes.state('대구'), 0); G.st.mode = 'walk';
cd.checkHero(dg.steps[0].x, dg.steps[0].z); runTimers();
const s1 = `✅ ${who} 부탁 1/${STEPS} 끝: ${dg.steps[0].task} +${HERO_REWARD.step[0]} XP`;
assert.deepEqual(toasts, [s1, `📝 ${who} 부탁 (2/${STEPS}): ${dg.steps[1].task}`]); assert.ok(isReward(s1));
// 운전해서 닿아도 셈
G.st.mode = 'drive'; cd.checkHero(dg.steps[1].x, dg.steps[1].z); G.st.mode = 'walk'; assert.equal(cd.heroes.state('대구'), 2);
// J 카드: 다음 부탁 자리로
const card = cd.heroCard(0, 0);
assert.equal(card.title, '🦸 동네 영웅 (0/64)');
assert.ok(card.desc.includes(`<span>👵 대구</span> <span>${who}</span> <span>부탁 3/${STEPS}</span>`) && card.desc.includes('<span>아직 못 만남</span>'));
// 셋째: 도장
toasts.length = 0; runTimers(); toasts.length = 0;
cd.checkHero(dg.steps[2].x, dg.steps[2].z); runTimers();
const fin = `🦸 대구 동네 영웅 도장: ${who}의 부탁 모두 끝냄! +${HERO_REWARD.done[0]} XP, ${HERO_REWARD.done[1].toLocaleString()}원`;
assert.deepEqual(toasts, [fin, `🗨️ ${who}의 말: ${THANKS}`]); assert.ok(isReward(fin));
assert.deepEqual(paid, [HERO_REWARD.step, HERO_REWARD.step, HERO_REWARD.done]);
assert.equal(JSON.parse(mem.get('koreaCityStamps')).hero.대구, STEPS, 'saved');
toasts.length = 0; cd.heroTalk(dg.x, dg.z); assert.deepEqual(toasts, [`🗨️ ${who}의 말: ${THANKS}`]);
const card2 = cd.heroCard(dg.x, dg.z);
assert.equal(card2.title, '🦸 동네 영웅 (1/64)'); assert.ok(card2.desc.includes(`<span>${who}</span> <span>✅ 도장</span>`));
card2.go(); assert.ok(tps.length === 1 && tps[0][2] !== who, 'goes to the nearest unfinished hero');
// 멀어지면 사람 모양 치움
cd.checkHero(dg.x + 2000, dg.z); assert.equal(scene.getObjectByName('journey-local-hero'), undefined);
assert.ok(rd('public/journey/city-discovery.js').includes('safe.checkScene(G.st.pos.x, G.st.pos.z); safe.checkHero(G.st.pos.x, G.st.pos.z);'), 'polled');
assert.ok(rd('public/quests/quests.js').includes("if (cd.heroCard) { const v = cd.heroCard(P.x, P.z);"));
// 여정 안내
const gsrc = rd('public/journey/guide-core.js');
assert.ok(gsrc.includes("if (f.heroes) add('heroes', '🦸 동네 영웅', [") && gsrc.includes("[[K.hero.label, '동네 영웅에게 말 걸기 (걸을 때 곁에서)']]"));

// A six-city save remains complete in those cities. Test every new circuit
// through the live discovery hooks, including a reload midway and a second
// visit to the starting character after collecting the stamp.
{
  const legacy = Object.fromEntries(METRO.map(city => [city, STEPS]));
  const saved = { hero: { ...legacy } };
  const ledger = createHeroes(saved, H);
  assert.deepEqual(ledger.progress(), { got: METRO.length, n: HEROES.length });
  for (const city of REGIONAL) {
    const h = H.find(row => row.city === city);
    const actual = cd.heroes.heroes.find(row => row.city === city);
    assert.deepEqual(actual, { ...h, steps: h.steps.map(({ city, ...stop }) => stop) }, 'same tour stops as the packed city circuit in ' + city);
    const [first, second, home] = h.steps;
    assert.deepEqual([home.x, home.z], [h.x, h.z]);
    assert.ok(ledger.talk(h).start);
    assert.deepEqual(ledger.tick(NaN, first.z), []);
    assert.equal(ledger.tick(first.x, first.z)[0].next, second);
    const resumed = createHeroes(JSON.parse(JSON.stringify(saved)), H);
    assert.equal(resumed.talk(h).step, second);
    assert.deepEqual(resumed.tick(first.x, first.z), []);
    assert.equal(resumed.tick(second.x, second.z)[0].next, home);
    assert.ok(resumed.tick(home.x, home.z)[0].done);
    assert.deepEqual(resumed.tick(home.x, home.z), []);
    assert.ok(resumed.talk(h).done);
    assert.equal(ledger.state(city), 1, 'replay is isolated from the original save');

    const before = paid.length;
    cd.checkHero(h.x, h.z);
    assert.ok(cd.heroTalk(h.x, h.z).start);
    runTimers();
    G.st.mode = 'fly';
    cd.checkHero(first.x, first.z);
    assert.equal(cd.heroes.state(city), 0);
    G.st.mode = 'walk';
    for (const stop of h.steps) {
      const card = cd.heroCard(stop.x, stop.z);
      card.go();
      assert.deepEqual(tps.at(-1), [stop.x, stop.z, h.who]);
      cd.checkHero(stop.x, stop.z);
      runTimers();
    }
    assert.equal(JSON.parse(mem.get('koreaCityStamps')).hero[city], STEPS);
    assert.ok(cd.heroTalk(home.x, home.z).done);
    cd.checkHero(home.x, home.z);
    assert.deepEqual(paid.slice(before), [HERO_REWARD.step, HERO_REWARD.step, HERO_REWARD.done]);
    cd.checkHero(home.x + 900, home.z);
    assert.equal(scene.getObjectByName('journey-local-hero'), undefined);
    assert.equal(listeners.size, 0);
  }
  assert.deepEqual(cd.heroes.progress(), { got: REGIONAL.length + 1, n: HEROES.length });
  for (const city of METRO) assert.equal(saved.hero[city], legacy[city]);
  const missing = resolveHeroes((kind, name, city) =>
    name === '정선교육도서관' ? { x: 0, z: NaN } : place(kind, name, city));
  assert.deepEqual(missing, H.filter(h => h.city !== '강원 정선군'));
}

// A player can have errands open in multiple provinces. Keep the old
// twenty-four stamps, start all new circuits and alternate the direction
// of travel after each checkpoint. A shared stop name in a different city
// must never move a second quest or pay a second reward.
{
  const old = H.slice(0, 24);
  const newcomers = H.slice(24);
  assert.equal(newcomers.length, 40);
  const prior = Object.fromEntries(old.map(h => [h.city, STEPS]));
  let saved = { hero: { ...prior } };
  let active = createHeroes(saved, H);
  assert.deepEqual(active.progress(), { got: 24, n: 64 });
  for (const h of newcomers) {
    assert.equal(active.near(h.x, h.z), h);
    assert.ok(active.talk(h).start);
  }
  for (let stage = 0; stage < STEPS; stage++) {
    saved = JSON.parse(JSON.stringify(saved));
    active = createHeroes(saved, H);
    for (const h of newcomers.reverse()) {
      const stop = h.steps[stage];
      assert.equal(active.talk(h).step, stop);
      const events = active.tick(stop.x, stop.z);
      assert.equal(events.length, 1, h.city);
      assert.equal(events[0].h, h);
      assert.equal(events[0].k, stage + 1);
      assert.deepEqual(active.tick(stop.x, stop.z), []);
    }
    for (const h of old) assert.equal(saved.hero[h.city], prior[h.city]);
  }
  assert.deepEqual(active.progress(), { got: 64, n: 64 });
  for (const h of H) assert.ok(active.talk(h).done);
}

// 3. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
const all = [];
for (const h of cd.heroes.heroes) {
  all.push(h.who, h.hello, h.icon + ' ' + h.city, `🦸 ${h.who}: Shift+R 로 말 걸기`, `🗨️ ${h.who}의 말: ${h.hello}`, `🗨️ ${h.who}의 말: ${THANKS}`,
    `🦸 ${h.city} 동네 영웅 도장: ${h.who}의 부탁 모두 끝냄! +120 XP, 1,500원`);
  h.steps.forEach((s, i) => all.push(s.task, `📝 ${h.who} 부탁 (${i + 1}/${STEPS}): ${s.task}`, `✅ ${h.who} 부탁 ${i + 1}/${STEPS} 끝: ${s.task} +20 XP`));
}
for (const s of [...all, card2.title, '동네 영웅 곁에서 Shift+R 로 말을 걸면 명소를 도는 부탁 3가지', '🦸 동네 영웅은 광역시 곳곳과 지방 명소에 있어요. 걸어서 곁에 가면 Shift+R', '아직 못 만남', `부탁 2/${STEPS}`, '✅ 도장']) assert.ok(!/[가-힣]/.test(tr(s)), s + ' > ' + tr(s));
assert.equal(tr(fin), `🦸 Daegu local hero stamp: all of Seomun Market grandma's errands done! +120 XP, 1,500 won`);
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/hero-core.js')));

console.log(`[PASS] local heroes: ${HEROES.length} fictional locals (roles, no names) across the country, each with ${STEPS} errands through that city's sights (named data places only, ${STEP_R} m to arrive, each leg a walk, chain up to 8 km); talk with Shift+R within ${HERO_R} m (notice once, key held only there, not while driving), in order only, fly does not count, car does; +${HERO_REWARD.step[0]} XP a step and a stamp +${HERO_REWARD.done[0]} XP at the end; figure in and out; J card and next-errand button; guide; English`);
