// 윷놀이(public/journey/yut-core.js, city-discovery.js checkYut,yutAct,yutCard, quests.js J 카드): 지방 도시 명소,공원 자리에서 낮에 동네 어르신과 말 둘씩 한 판
// 규칙(윷가락 확률, 29 자리 판과 지름길, 빽도, 업기, 잡기와 한 번 더, 나기), 어르신 수, 저장, 게임 칸과 판(DOM 가짜), 영어
// Run: node tests/yut-nori.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { createYut, throwSticks, odds, stepPath, NODES, NAMES, LABEL, FLAT_P, PIECES, YUT_XP, YUT_R } = await import('../public/journey/yut-core.js');
const seq = a => { let i = 0; return () => a[i++ % a.length]; };
// 평평 수로 던지기 값: 0 ~ 0.59 평평, 0.6 ~ 등
const T = { do: [.1, .9, .9, .9], back: [.1, .9, .9, .9], do2: [.9, .1, .9, .9], gae: [.1, .1, .9, .9], geol: [.1, .1, .1, .9], yut: [.1, .1, .1, .1], mo: [.9, .9, .9, .9] };

// 1. 규칙
{
  assert.equal(NODES.length, 29, '29 points');
  assert.deepEqual([throwSticks(seq(T.mo)).n, throwSticks(seq(T.yut)).n, throwSticks(seq(T.geol)).n, throwSticks(seq(T.gae)).n, throwSticks(seq(T.do2)).n, throwSticks(seq(T.back)).n], [5, 4, 3, 2, 1, -1]);
  const o = odds(); assert.ok(Math.abs(Object.values(o).reduce((a, b) => a + b) - 1) < 1e-12);
  assert.ok(o[2] > o[1] && o[3] > o[4] && o[4] > o[5] && Math.abs(o[-1] - FLAT_P * (1 - FLAT_P) ** 3) < 1e-12, JSON.stringify(o));
  let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647, c = {}; for (let i = 0; i < 60000; i++) { const n = throwSticks(r).n; c[n] = (c[n] || 0) + 1; }
  for (const k of Object.keys(o)) assert.ok(Math.abs(c[k] / 60000 - o[k]) < .01, `${NAMES[k]} ${c[k] / 60000} vs ${o[k]}`);
  // 길: 바깥, 모서리에서 대각선, 방에 서면 참먹이 쪽, 방을 지나면 곧장 찌모로, 참먹이에 닿거나 지나면 남
  const to = (p, n, pr) => stepPath(p, n, pr)?.to;
  assert.equal(to(null, 3), 'O3'); assert.equal(to('O3', 4), 'O7', 'passing a corner stays outside');
  assert.deepEqual([to('O5', 1), to('O5', 3), to('O5', 5), to('O5', 6)], ['A1', 'C', 'E2', 'O15'], 'mo corner diagonal straight through the centre');
  assert.deepEqual([to('O10', 3), to('O10', 5), to('O10', 6)], ['C', 'B2', 'OUT'], 'back corner diagonal to home');
  assert.deepEqual([to('C', 2), to('C', 3), to('A2', 1), to('A2', 2)], ['B2', 'OUT', 'C', 'E1'], 'stop at the centre turns home, passing goes straight');
  assert.deepEqual([to('O18', 2), to('O17', 5), to('E2', 1)], ['OUT', 'OUT', 'O15']);
  assert.deepEqual([to('O1', -1), to('A1', -1), to('C', -1, 'D2'), to('O0', -1), to('O0', 1), to(null, -1)], ['O0', 'O5', 'D2', 'O19', 'OUT', undefined], 'back-do');
  // 한 판: 업기, 잡기와 한 번 더, 빽도 버림, 나기와 이김, 저장
  const sv = {}, Y = createYut(sv), g = Y.newGame('부산', seq([...T.geol]));
  assert.equal(sv.yut.games, 1); assert.equal(g.pieces[0].length, PIECES);
  const t1 = Y.throwOnce(g); assert.equal(t1.n, 3); assert.equal(g.canThrow, false);
  assert.equal(Y.choices(g).length, 1, 'two pieces at home: one choice');
  let e = Y.move(g, 0, 0); assert.equal(e.to, 'O3'); assert.equal(g.turn, 1, 'turn passes');
  g.rnd = seq(T.geol); Y.throwOnce(g); e = Y.move(g, 0, 0); assert.ok(e.caught === 1 && e.again && g.pieces[0][0].pos === null && g.turn === 1 && g.canThrow, 'caught, throw again');
  g.rnd = seq(T.do2); Y.throwOnce(g); e = Y.move(g, 0, 1); assert.equal(e.to, 'O1'); assert.equal(g.turn, 0);
  // 업기: 내 말 둘을 같은 자리로, 같이 감
  g.pieces[0][0].pos = 'O4'; g.pieces[0][1].pos = 'O2'; g.rnd = seq(T.gae); Y.throwOnce(g); e = Y.move(g, 0, 1); assert.equal(e.stacked, 1);
  g.pieces[1][0].pos = g.pieces[1][1].pos = null; g.turn = 0; g.canThrow = true; g.queue = []; g.rnd = seq(T.yut); Y.throwOnce(g); assert.ok(g.canThrow, 'yut throws again'); g.rnd = seq(T.do2); Y.throwOnce(g);
  assert.deepEqual(g.queue, [4, 1]); e = Y.move(g, 0, 0); assert.equal(e.moved, 2, 'stacked pieces move together'); assert.ok(g.pieces[0].every(p => p.pos === 'O8'));
  // 빽도인데 판 위 말이 없으면 버림
  const g2 = Y.newGame('부산', seq(T.back)); const tb = Y.throwOnce(g2); assert.ok(tb.lost && g2.turn === 1 && !g2.queue.length);
  // 나기와 이김: 처음 이기면 goal
  const g3 = Y.newGame('부산', seq(T.gae)); g3.pieces[0][0].pos = 'OUT'; g3.pieces[0][1].pos = 'O18';
  Y.throwOnce(g3); e = Y.move(g3, 0, 1); assert.ok(e.win && g3.winner === 0 && e.goal?.first && e.goal.n === 1); assert.equal(Y.move(g3, 0, 1), null, 'game over');
  assert.deepEqual([sv.yut.cities['부산'].w, sv.yut.cities['부산'].p], [1, 1]);
  const g4 = Y.newGame('부산', seq(T.gae)); g4.pieces[0][0].pos = 'OUT'; g4.pieces[0][1].pos = 'O18'; Y.throwOnce(g4); assert.ok(!Y.move(g4, 0, 1).goal, 'goal once');
  // 어르신 수: 잡을 수 있으면 잡음, 차례 끝까지, 끝없이 돌지 않음
  const g5 = Y.newGame('부산', seq(T.geol)); g5.turn = 1; g5.pieces[0][0].pos = 'O7'; g5.pieces[1][0].pos = 'O4'; g5.pieces[1][1].pos = 'O1';
  const ev5 = Y.aiTurn(g5); assert.ok(ev5.some(x => x.type === 'move' && x.caught), JSON.stringify(ev5)); assert.equal(g5.pieces[0][0].pos, null);
  // 1000 판(어르신끼리 아님: 나는 아무 수): 다 끝남, 어르신이 더 이김
  let s2 = 11; const r2 = () => (s2 = s2 * 16807 % 2147483647) / 2147483647, W = [0, 0];
  for (let k = 0; k < 1000; k++) {
    const q = Y.newGame('대구', r2);
    for (let it = 0; it < 3000 && q.winner < 0; it++) {
      if (q.turn === 1) { Y.aiTurn(q); continue; }
      if (q.canThrow) { Y.throwOnce(q); continue; }
      const cs = Y.choices(q); assert.ok(cs.length, 'never stuck'); const c = cs[Math.floor(r2() * cs.length)]; assert.ok(Y.move(q, c.qi, c.i));
    }
    assert.ok(q.winner >= 0, 'game ends'); W[q.winner]++;
  }
  assert.ok(W[1] > W[0] && W[0] > 150, 'elder plays better than random, still beatable ' + W);
  // 그만둠(기록: 진 판), 잘못된 저장 고침
  const g6 = Y.newGame('광주'); Y.forfeit(g6); assert.deepEqual(sv.yut.cities['광주'], { w: 0, p: 1, t: 0 });
  const bad = { yut: { cities: { a: null, b: { w: 3, p: 1 }, c: { w: -1, p: 'x' } }, games: -2 } }; createYut(bad);
  assert.deepEqual(bad.yut.cities, { b: { w: 3, p: 3, t: 0 }, c: { w: 0, p: 0, t: 0 } }); assert.equal(bad.yut.games, 0);
}

// 2. 게임: 부산 제기 자리(명소,공원), 가짜 DOM, 시계를 잡아 둠
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { jegiSites } = await import('../public/journey/jegi-core.js');
const site = jegiSites(CITY_DATA, toXZ).find(t => /부산/.test(t.city));
assert.ok(site, 'a Busan site');
let NOW = Date.parse('2026-12-14T11:00:00+09:00'); Date.now = () => NOW;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { (o.on ||= {})[t] = f; } }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const timers = []; globalThis.setTimeout = (f, ms) => (timers.push({ f, ms }), timers.length); globalThis.clearTimeout = id => { if (timers[id - 1]) timers[id - 1].f = () => {}; };
globalThis.setInterval = () => ({ unref() {} }); globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
globalThis.requestAnimationFrame = () => 0; globalThis.cancelAnimationFrame = () => {};
// 던지기 값 줄: 비면 0.5(개 쪽)
const rq = []; Math.random = () => (rq.length ? rq.shift() : .5);
const G = { st: { pos: { x: site.x, z: site.z }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: () => 0, coverAt: () => 2, streamer: { collider: { kindAt: () => 0, roofAt: () => -Infinity } }, traffic: { riding: null } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const fun = [];
G.life = { act: name => fun.push(name) };
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-yut'), panel = els.find(o => o.id === 'journey-yut-board'); assert.ok(box && panel);
const at = (dx = 0, dz = 0) => { G.st.pos = { x: site.x + dx, z: site.z + dz }; NOW += 1000; return cd.checkYut(G.st.pos.x, G.st.pos.z, NOW); };
const click = (o, v) => o.on.click({ target: { dataset: { yut: v } } });
// 안 뜸: 밤, 비, 눈, 자리에서 멂, 차, 서울
G.env.tod = 'night'; assert.equal(at(), false); G.env.tod = 'noon';
G.weather.mode = 'rain'; assert.equal(at(), false); G.weather.mode = 'snow'; assert.equal(at(), false); G.weather.mode = 'clear';
assert.equal(at(YUT_R + 20, 0), false, 'too far from the site');
G.traffic.riding = { id: 1 }; assert.equal(at(), false); G.traffic.riding = null;
G.st.pos = { x: 0, z: 0 }; assert.equal(cd.checkYut(0, 0, NOW), false, 'not in Seoul');
// 뜸(아침도)
G.env.tod = 'morning'; assert.equal(at(), true); G.env.tod = 'noon';
assert.ok(box.classList.contains('on') && box.innerHTML.includes('data-yut="start"') && box.innerHTML.includes('🥢 윷놀이'));
// 판 시작: 가운데 판, 29 점, 던지기 버튼
click(box, 'start'); const g = cd.yutGame; assert.ok(g && g.city === site.city);
assert.ok(panel.classList.contains('on') && (panel.innerHTML.match(/class="yd/g) || []).length === 29 && panel.innerHTML.includes('data-yut="throw"'));
assert.ok(!box.classList.contains('on'), 'offer box hides while playing');
// 내가 걸 -> 새 말 하나만 고름 -> O3, 어르신 차례(0.9초 뒤)
rq.push(...T.geol); click(panel, 'throw');
assert.ok(panel.innerHTML.includes('🔴 나: 걸(3칸)') && panel.innerHTML.includes('data-yut="m0"') && !panel.innerHTML.includes('data-yut="m1"'), panel.innerHTML);
assert.ok(panel.innerHTML.includes('걸(3칸): 새 말'));
click(panel, 'm0'); assert.equal(g.pieces[0][0].pos ?? g.pieces[0][1].pos, 'O3'); assert.equal(g.turn, 1);
assert.ok(panel.innerHTML.includes('어르신 차례')); assert.equal(timers.at(-1).ms, 900);
// 어르신도 걸 -> 내 말을 잡고 한 번 더(도) -> 차례 끝
rq.push(...T.geol, ...T.do2); timers.at(-1).f();
assert.ok(g.pieces[0].every(p => p.pos === null), 'my piece caught');
assert.ok(panel.innerHTML.includes('🔵 어르신: 걸(3칸), 내 말을 잡았어요, 도(1칸)'), panel.innerHTML);
assert.equal(g.turn, 0); assert.ok(panel.innerHTML.includes('data-yut="throw"'));
// 이기는 판으로 바꿔 끝까지: 내 말 하나 남, 하나 O18, 개로 남
g.pieces[0][0].pos = 'OUT'; g.pieces[0][1].pos = 'O18'; rq.push(...T.gae); click(panel, 'throw');
assert.ok(panel.innerHTML.includes('(나기)'), 'button says the piece gets home');
click(panel, 'm0'); assert.equal(g.winner, 0);
assert.ok(panel.innerHTML.includes('🎉 이겼어요!') && panel.innerHTML.includes('data-yut="close"'));
assert.equal(all.length, 1); assert.ok(new RegExp(`^🥢 .+ 윷놀이 첫 승 \\+${YUT_XP} XP$`).test(all[0]), all[0]); assert.deepEqual(paid, [[YUT_XP, 0]]);
click(panel, 'close'); assert.equal(cd.yutGame, null); assert.ok(!panel.classList.contains('on'));
at(); assert.ok(box.innerHTML.includes('🎉 어르신을 이겼어요') && box.innerHTML.includes('1승 0패') && box.innerHTML.includes('🥢 한 판 더'), box.innerHTML);
assert.ok(JSON.parse([...mem.values()].find(v => v.includes('"yut"'))).yut.cities[site.city].w === 1, 'saved');
// 두 번째 판: 떠나면 접음(기록 안 함), 그만두기도 기록 안 함
const p0 = cd.yut.saved.cities[site.city].p;
assert.deepEqual(fun, ['fun']);
click(box, 'start');
G.npc = { life: { n: { uuid: 'other' } } };
click(panel, 'throw');
assert.equal(cd.yutGame, null, 'the next visitor cannot play out the old board');
at();
click(box, 'start'); assert.ok(cd.yutGame); at(YUT_R + 40, 0); assert.equal(cd.yutGame, null, 'left the site'); assert.ok(!panel.classList.contains('on'));
at(); click(box, 'start'); click(panel, 'quit'); assert.equal(cd.yutGame, null);
assert.equal(cd.yut.saved.cities[site.city].p, p0, 'abandoned games not recorded');
// 다시 이겨도 XP 는 한 번
at(); click(box, 'start'); const g2 = cd.yutGame; g2.pieces[0][0].pos = 'OUT'; g2.pieces[0][1].pos = 'O18'; rq.push(...T.gae); click(panel, 'throw'); click(panel, 'm0');
assert.equal(g2.winner, 0);
assert.deepEqual(fun, ['fun', 'fun'], 'one per completed game, none for quitting or leaving');
assert.equal(all.length, 1, 'first win only');
const card = cd.yutCard(); assert.ok(card.title === '🥢 윷놀이 (도시 1곳에서 이김)' && card.desc.includes('2승 0패'), JSON.stringify(card));

click(panel, 'close');
for (const left of [true, false]) {
  at(); click(box, 'start');
  const g = cd.yutGame;
  g.pieces[1][0].pos = 'OUT'; g.pieces[1][1].pos = 'O18';
  rq.push(...T.back); click(panel, 'throw');
  assert.equal(g.turn, 1);
  if (left) G.st.tpFrom = [];
  else rq.push(...T.gae);
  timers.at(-1).f();
  if (left) {
    assert.equal(cd.yutGame, null);
    assert.equal(g.winner, -1);
    assert.equal(fun.length, 2, 'a late AI move cannot play for a departed visitor');
  } else {
    assert.equal(g.winner, 1);
    assert.equal(fun.length, 3, 'a full game can be fun even if the other player wins');
  }
}
assert.equal(all.length, 1);
// The callback limit yields to the browser. It does not give the
// human a turn or leave the board waiting forever. The continuation
// still belongs to this visit and must be cancelled on departure.
click(panel, 'close');
for (const leave of [true, false]) {
  at(); click(box, 'start');
  const match = cd.yutGame;
  match.pieces[1][0].pos = 'OUT';
  match.pieces[1][1].pos = 'O18';
  const before = cd.yut.saved.cities[site.city].p;
  rq.push(...T.back);
  click(panel, 'throw');
  const first = timers.at(-1);
  for (let roll = 0; roll < 60; roll++) rq.push(...T.yut);
  first.f();
  assert.equal(match.queue.length, 60);
  assert.equal(match.turn, 1);
  const resume = timers.at(-1);
  assert.notEqual(resume, first);
  if (leave) at(YUT_R + 40, 0);
  else rq.push(...T.gae);
  resume.f();
  assert.equal(match.winner, leave ? -1 : 1);
  assert.equal(cd.yut.saved.cities[site.city].p, before + Number(!leave));
  assert.equal(all.length, 1);
}
assert.equal(fun.length, 4);
// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(/const iv = setInterval\(\(\) => \{[^\n]*safe\.checkYut\(G\.st\.pos\.x, G\.st\.pos\.z\);/.test(cdSrc), 'yut polled every 500 ms');
assert.ok(/pollChecks = \{[^}]*checkYut/.test(cdSrc));
assert.ok(qs.includes('if (cd.yutCard) { const v = cd.yutCard(); addCard(v.got, v.title, v.desc, []); }'));
for (const s of [rd('public/journey/yut-core.js'), cdSrc, qs]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const vctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => w2.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), vctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
assert.ok(/^🥢 First yut-nori win in .+ \+15 XP$/.test(tr(all[0])) && !/[가-힣]/.test(tr(all[0])), tr(all[0]));
for (const v of Object.values(LABEL)) assert.ok(!/[가-힣]/.test(tr(v)), v + ' -> ' + tr(v));
assert.equal(tr('개(2칸)'), 'dog (2)');
for (const s of ['🔴 나: 걸(3칸)', '🔵 어르신: 걸(3칸), 내 말을 잡았어요, 도(1칸)', '🔴 나: 개(2칸) 말이 났어요', '어르신 차례', '어느 말을 옮길까요', '모은 결과: 윷(4칸)', '🥢 윷 던지기', '🥢 한 판 두기', '🥢 한 판 더', '🥢 윷놀이: 나 대 동네 어르신',
  '🔴 나: 기다림 1, 남 0', '🔵 어르신: 기다림 2, 남 0', '🎉 이겼어요!', '🎉 어르신을 이겼어요', '어르신이 이겼어요', '동네 어르신이 윷판을 폈어요. 말 둘씩 빠른 판', '🥢 윷놀이 (도시 1곳에서 이김)', '지방 도시 명소,공원에서 낮에 동네 어르신과 둬요',
  '(처음 이기면 도시 도장)', '"한 판 더 하겠나?"', '그만두기', '닫기', '새 말', '방(가운데)', '모서리', '나기']) assert.ok(!/[가-힣]/.test(tr(s)), s + ' -> ' + tr(s));

console.log(`[PASS] yut-nori: sticks (flat side up ${FLAT_P}: do/gae/geol/yut/mo/back-do odds match), 29-point board with both diagonals (stop at the centre turns home, passing goes straight), back-do, stacking, capture + extra throw, home;`
  + ` elder AI ends every game and beats random play (${PIECES} pieces each); offered by day at Busan landmark/park sites (not night, rain, snow, far, riding or Seoul); board panel with 29 points, throw and move buttons, elder turn after 0.9 s; first win per city +${YUT_XP} XP once; abandoned games unrecorded; J card; English`);
process.exit(0);
