// 제기차기(public/journey/jegi-core.js, city-discovery.js checkJegi,jegiNow,jegiCard, quests.js J 카드): 지방 도시 명소,공원,번화가 120 m 안에서
// Shift+Space(또는 단추)로 한 판, 제기가 아래 칸에 닿을 때 Space. 두 키는 그때만 '맡은 키'(src/key-claims.js)라 본 게임 Space(뛰기)는 건너뜀.
// window 는 Node EventTarget(등록 순서로 부름: main.js 처리기가 먼저인 나쁜 순서)
// Run: node tests/jegi-kicking.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = await import('../public/journey/jegi-core.js');
const { createJegi, jegiSites, period, JEGI_R, P0, P_MIN, WIN, LATE, REC_XP, GOAL, GOAL_XP } = J;
const { claimed, keyClaims } = await import('../src/key-claims.js');

// 1. 규칙
assert.equal(period(0), P0); assert.ok(period(5) < P0 && period(5) > P_MIN); assert.equal(period(100), P_MIN);
{
  const sv = {}, j = createJegi(sv);
  assert.equal(j.start(null, 0), null);
  const r = j.start('대구', 0); assert.ok(r && j.start('대구', 0) === null, 'one round at a time');
  assert.equal(j.pos(P0 * 500), .5);
  // 아래 칸 안에서 차면 한 번 더, 다음 제기는 조금 빨리
  let t = P0 * 1000 * (1 - WIN / 2); let k = j.kick(t); assert.deepEqual([k.ok, k.n], [true, 1]); assert.equal(k.P, period(1));
  t += period(1) * 1000 * (1 + LATE / 2); k = j.kick(t); assert.ok(k.ok, 'a little late is still a kick');
  // 너무 일찍
  t += 100; k = j.kick(t); assert.deepEqual([k.end, k.why, k.n, k.rec, k.prev], [true, 'early', 2, true, 0]);
  assert.equal(j.round, null); assert.equal(sv.jegi.best['대구'], 2); assert.equal(sv.jegi.rounds, 1);
  // 놓침(폴): 기록보다 못하면 rec 아님
  j.start('대구', 1e5); assert.equal(j.tick(1e5 + P0 * 1000), null); const d = j.tick(1e5 + P0 * 1000 * (1 + LATE) + 1);
  assert.deepEqual([d.why, d.n, d.rec], ['drop', 0, false]);
  // 늦게 찬 것도 놓침
  j.start('부산', 2e5); assert.equal(j.kick(2e5 + P0 * 1000 * (1 + LATE) + 5).why, 'drop');
  // GOAL 번 넘기면 goal 한 번
  const play = (city, n, t0) => { j.start(city, t0); let tt = t0, P = P0; for (let i = 0; i < n; i++) { tt += P * 1000 * .95; P = j.kick(tt).P; } return j.kick(tt + 10); };
  const g1 = play('광주', GOAL, 3e5); assert.deepEqual([g1.n, g1.rec, g1.goal], [GOAL, true, true]);
  const g2 = play('울산', GOAL + 2, 4e5); assert.deepEqual([g2.n, g2.goal], [GOAL + 2, false], 'goal bonus only once');
  assert.deepEqual(j.places(), [['울산', 12], ['광주', 10], ['대구', 2]]);
  const bad = { jegi: { best: [1], rounds: -3 } }; createJegi(bad); assert.deepEqual(bad.jegi, { best: {}, rounds: 0 });
}
// 자리: 공항,터미널,산 정상,시장 빼고, 광역시 6곳 모두
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { CITY_DATA } = await import('../public/journey/city-data.js');
const sites = jegiSites(CITY_DATA, toXZ);
assert.ok(sites.length >= 40, 'sites ' + sites.length);
assert.ok(sites.every(s => !/공항|터미널|산$|시장/.test(s.name)));
for (const c of ['부산', '대구', '인천', '광주', '대전', '울산']) assert.ok(sites.some(s => s.city === c), c);
const dsn = sites.find(s => s.name === '대구 동성로'); assert.ok(dsn);

// 2. 게임: 대구 동성로
const win = new EventTarget(), jumps = [];
globalThis.addEventListener = (t, fn, o) => win.addEventListener(t, fn, o); globalThis.removeEventListener = (t, fn, o) => win.removeEventListener(t, fn, o);
win.addEventListener('keydown', e => { if (e.repeat) return; if (claimed(e)) return; if (e.code === 'Space') jumps.push(1); });
let T = Date.parse('2026-12-14T15:00:00+09:00'); Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { (o.on ||= {})[t] = f; } }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const timers = []; globalThis.setTimeout = f => (timers.push(f), 0); globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
const G = { st: { pos: { x: dsn.x, z: dsn.z }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: () => 0, traffic: { riding: null, agents: [] } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const fun = [];
G.life = { act: name => fun.push(name) };
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-jegi'); assert.ok(box);
const sp = (o = {}) => win.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { code: 'Space', key: ' ', shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, repeat: false }, o));
const at = (x = dsn.x + 30, z = dsn.z) => cd.checkJegi(x, z, T);
at(); T += 500; at();
assert.ok(box.classList.contains('on') && box.innerHTML.includes('🪶 제기차기') && box.innerHTML.includes('서서 Shift+Space 로 시작') && box.innerHTML.includes('data-jegi'), box.innerHTML);
sp(); assert.equal(jumps.length, 1, 'plain Space still jumps before a round'); assert.equal(cd.jegi.round, null);
// 달리며(Shift) 뛰기: 움직이는 중이면 Shift+Space 는 본 게임 몫
T += 500; at(dsn.x + 34, dsn.z); sp({ shiftKey: true }); assert.equal(cd.jegi.round, null); assert.equal(jumps.length, 2, 'sprint-jump while moving is left alone'); jumps.length = 1;
T += 500; at(dsn.x + 34, dsn.z);
sp({ shiftKey: true }); assert.ok(cd.jegi.round, 'Shift+Space starts'); assert.equal(jumps.length, 1, 'and does not jump');
assert.ok(box.innerHTML.includes('class="lane"') && box.innerHTML.includes(`animation-duration:${P0}s`), box.innerHTML);
// 10번 맞춰 차고, 11번째는 너무 일찍
let P = P0;
for (let i = 0; i < GOAL; i++) { T += Math.round(P * 1000 * .93); sp(); P = cd.jegi.round.P; }
assert.equal(cd.jegi.round.n, GOAL); assert.equal(jumps.length, 1, 'Space kicks instead of jumping during a round');
assert.ok(box.innerHTML.includes(`🪶 제기차기 ${GOAL}번`));
T += 50; sp(); timers.splice(0).forEach(f => f());
assert.equal(cd.jegi.round, null);
assert.deepEqual(all, [`🪶 대구 제기차기 새 기록: ${GOAL}번 +${REC_XP} XP`, `🏅 제기차기 ${GOAL}번 넘김! +${GOAL_XP} XP`]);
assert.deepEqual(paid, [[REC_XP, 0], [GOAL_XP, 0]]);
assert.deepEqual(fun, ['fun'], 'two bonuses in one round');
assert.ok(box.innerHTML.includes(`🪶 ${GOAL}번 찼어요!`), box.innerHTML);
assert.equal(JSON.parse(mem.get([...mem.keys()].find(k => mem.get(k).includes('"jegi"')))).jegi.best['대구'], GOAL);
sp(); assert.equal(jumps.length, 2, 'after the round plain Space jumps again');
// 단추로 시작, 놓치면(폴) 헛발질, 알림 없음
T += 5000; at(); box.on.click({ target: { closest: () => true } }); assert.ok(cd.jegi.round);
T += Math.round(P0 * 1000 * (1 + LATE)) + 100; at();
assert.ok(cd.jegi.round === null && box.innerHTML.includes('🪶 헛발질!')); assert.equal(all.length, 2);
assert.deepEqual(fun, ['fun'], 'no successful kick');
for (const leave of [true, false]) {
  T += 5000; at(); box.on.click({ target: { closest: () => true } });
  T += Math.round(P0 * 930); sp(); assert.equal(cd.jegi.round.n, 1);
  if (leave) G.st.tpFrom = [];
  T += 3000; at(); at();
  assert.equal(cd.jegi.round, null);
  assert.equal(fun.length, leave ? 1 : 2, 'only a finished round earns fun, including a repeat');
  assert.equal(paid.length, 2);
}
// 운전하면 판 접음, 자리를 떠나면 키를 놓음
T += 5000; at(); T += 500; at(); sp({ shiftKey: true }); assert.ok(cd.jegi.round); G.st.mode = 'drive'; at(); assert.equal(cd.jegi.round, null); G.st.mode = 'walk';
at(dsn.x + JEGI_R + 50, dsn.z); assert.ok(!box.classList.contains('on')); assert.equal(keyClaims().size, 0, 'claims released');
sp({ shiftKey: true }); assert.equal(jumps.length, 3, 'away from a site Shift+Space is the game again');
// 글 입력 중이면 맡지 않음
at(); T += 500; at(); document.activeElement = { tagName: 'INPUT' }; sp({ shiftKey: true }); assert.equal(cd.jegi.round, null); document.activeElement = null;
// 서울은 자리 없음
const [sx, sz] = toXZ(37.5665, 126.978); at(sx, sz); assert.ok(!box.classList.contains('on'));
const card = cd.jegiCard();
assert.equal(card.title, `🏅 제기차기 (최고 ${GOAL}번)`); assert.ok(card.got && card.desc.includes(`<span>대구</span> <small>최고 ${GOAL}번</small>`), card.desc);

// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(cdSrc.includes('safe.checkErrand(G.st.pos.x, G.st.pos.z); safe.checkJegi(G.st.pos.x, G.st.pos.z);'));
assert.ok(qs.includes('if (cd.jegiCard) { const v = cd.jegiCard(); addCard(v.got, v.title, v.desc, []); }'));
for (const s of [rd('public/journey/jegi-core.js'), cdSrc, qs]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => w2.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
assert.equal(tr(all[0]), `🪶 Daegu shuttlecock kicking record: ${GOAL} kicks +${REC_XP} XP`);
assert.equal(tr(all[1]), `🏅 ${GOAL} kicks in a row! +${GOAL_XP} XP`);
for (const s of ['🪶 제기차기', '서서 Shift+Space 로 시작', '🪶 시작', '🪶 제기차기 3번', '제기가 아래 칸에 닿을 때 Space', '🪶 3번 찼어요!', '🪶 헛발질!', '제기가 아래 칸에 닿을 때 차 보세요', '제기를 떨어뜨렸어요', '🪶 제기차기 (최고 4번)', '(10번 넘기면 완성)', '지방 도시 명소나 공원에서 Shift+Space 로 한 판: 제기가 아래 칸에 닿을 때 Space']) assert.ok(!/[가-힣]/.test(tr(s)), s + ' => ' + tr(s));

console.log(`[PASS] jegi kicking: ${sites.length} sites (sights, parks, busy streets; no airports, terminals, summits or markets; all 6 metro cities); Shift+Space starts, Space kicks when the shuttlecock is in the bottom ${WIN * 100}% (up to ${LATE * 100}% late), early or dropped ends the round, falls speed up ${P0} to ${P_MIN} s; best per city, +${REC_XP} XP record, +${GOAL_XP} XP once at ${GOAL}; both keys claimed only then so the game's Space jump is skipped even when the main handler runs first; typing, driving, leaving and Seoul; J card; English`);
process.exit(0);
