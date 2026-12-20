// 자동 생활 의지(public/npc/will.js) 시험: 돈(월급날까지 하루 몫), 하루 다양성, 다음 의무까지 남은 시간
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { createWill } = await import('../public/npc/will.js');
// Opening hours use the weekday. The daily budget also uses the actual
// number of days to payday, including the holiday adjustment on Dec 25.
// Compare the two wallets at the same point in the pay cycle (KST noon).
const lunch = d => Date.UTC(2026, 11, d, 3);
let today = lunch(9);
Date.now = () => today;
globalThis.__game = { weekday: 3 };
const ci = { re: [['food', /식당/, '🍚'], ['cafe', /카페/, '☕'], ['conv', /편의점/, '🏪']], menu: { cafe: [['커피', 4500, 'boost']], conv: [['삼각김밥', 1500, 'eat']] }, meal: { food: ['백반', 9000] }, open: {} };
const signs = [[100, 0, 0, '먼 식당', 1], [20, 0, 0, '가까운 식당', 1], [30, 0, 0, '편의점', 1], [25, 5, 0, '카페', 1], [60, 10, 0, '다른 식당', 1]];
const g = { streamer: { root: { children: [{ children: [{ userData: { signInfo: signs } }] }] } }, heightAt: () => 0 };
const n = { plan: [[12, 13, 'lunch_local', 'home'], [13, 18, 'work_focus', 'work']] };
const ctx = h => ({ b: [12, 13, 'lunch_local', 'home'], h, n, tx: 0, tz: 0, done: false });
const st = won => ({ need: { hun: 30, ene: 80, fun: 70, soc: 80, hyg: 80 }, won, home: null, p: { x: 0, z: 0, y: 0 } });
async function day(won) {
  let conv = 0, varied = 0;
  for (let i = 0; i < 200; i++) {
    const W = await createWill({ g, n: { uuid: 'p' + i }, ci, b5: [0, 0, 0, 0, 0] }), pk = [];
    for (const h of [12.1, 12.2, 12.3]) { const sh = W.choose(ctx(h), st(won))?.do?.shop; pk.push(sh?.name); if (sh) W.seen((sh.x | 0) + ',' + (sh.z | 0), h, sh.k); }
    if (pk[0] === '편의점') conv++; if (new Set(pk).size === 3) varied++;
  }
  return { conv: conv / 200, varied: varied / 200 };
}
// Hold daysToPay constant for both wallets, including on payday itself.
const now = Date.now;
Date.now = () => Date.UTC(2026, 11, 16, 3); // Wednesday noon in Korea
let poor, rich;
try {
  poor = await day(40000);
  rich = await day(400000);
} finally {
  Date.now = now;
}
assert.ok(poor.conv > .7, `thin wallet eats at the convenience store (${poor.conv})`);
assert.ok(rich.conv < .3, `with money, lunch is at a restaurant (${rich.conv})`);
assert.ok(rich.varied > .8, `three picks in a row differ (${rich.varied})`);
today = lunch(23);
const eve = await day(40000);
assert.ok(eve.conv < poor.conv, 'the same wallet stretches further one day before payday');
today = lunch(9);
const W = await createWill({ g, n: { uuid: 'x' }, ci });
assert.equal(W.choose(ctx(12.97), st(400000))?.do?.shop, undefined, 'no shop trip 2 minutes before work');
// The chunk's shop list arrives between picking lunch and the next 8-second decision.
// On the accelerated clock this used to cross a score threshold and turn p4
// around despite having time and money to finish the original lunch.
{
  const signs = [[20, 0, 0, '한식당', 1]];
  const g = { streamer: {
    root: { children: [{ children: [{ userData: { signInfo: signs } }] }] },
    shopsAt: async (x, z) => x === 0 && z === 0 ? [[5, 0, 0, 1, '서울식당']] : [],
  } };
  const w = await createWill({ g, n: { uuid: 'p4' }, ci, secondsPerHour: 90 });
  const state = { ...st(40000), need: { hun: 12 } };
  const first = w.choose(ctx(12), state);
  assert.equal(first.do.shop.name, '한식당');
  w.cur = first;
  const next = ctx(12 + 8 / 90);
  state.p.x = 11.2;
  await Promise.resolve();
  assert.equal(w.choose(next, state).do.shop.name, '한식당', 'a late sign behind does not reverse an ongoing lunch walk');
  signs.push([3, 0, 0, '편의점', 1]);
  assert.ok(w.same(w.choose(next, state), first), 'new cheaper shop does not restart a feasible walk');
  assert.equal(w.choose(next, { ...state, won: 2000 }).do.shop.k, 'conv', 'replan when the original lunch becomes unaffordable');
  assert.equal(w.choose(ctx(12.7), state).do.shop.k, 'conv', 'replan if only a quick snack fits before work');
  w.failed(first);
  assert.notEqual(w.choose(next, state).do.shop.key, first.do.shop.key, 'failed paths release the destination');
}
console.log('will ok', JSON.stringify({ poor, rich }));
// 청소년보호법: 만 19세 미만 시민은 밤 22시 넘어 PC방, 노래방에 가지 않는다 (city-interact.json minor와 같은 규칙)
{
  const ci2 = { ...ci, re: [['pc', /PC방/, '🎮'], ['kara', /노래/, '🎤']], menu: { pc: [['1시간 이용', 1500, 'game']], kara: [['1곡', 500, 'song']] }, minor: { nightKinds: ['pc', 'kara'], night: [22, 9] } };
  const sg = [[20, 0, 0, 'PC방', 1], [25, 0, 0, '노래연습장', 1]], g2 = { streamer: { root: { children: [{ children: [{ userData: { signInfo: sg } }] }] } }, heightAt: () => 0 };
  const night = [[21, 24, 'home_rest', 'home']], cx = h => ({ b: night[0], h, n: { plan: night }, tx: 0, tz: 0, done: false });
  const fun = () => ({ need: { hun: 80, ene: 80, fun: 5, soc: 80, hyg: 80 }, won: 400000, home: null, p: { x: 0, z: 0, y: 0 } });
  let teen = 0, adult = 0;
  for (let i = 0; i < 40; i++) {
    const T = await createWill({ g: g2, n: { uuid: 't' + i, age: 16 }, ci: ci2 }), A = await createWill({ g: g2, n: { uuid: 'a' + i, age: 30 }, ci: ci2 });
    if (T.choose(cx(22.1), fun())?.do?.shop) teen++; if (A.choose(cx(22.1), fun())?.do?.shop) adult++;
  }
  assert.ok(adult > 0, `adults still go (${adult})`);
  assert.equal(teen, 0, 'no PC room or karaoke for a 16-year-old at 22:06');
  console.log('will youth night ok', { teen, adult });
}

// 봉천동 실제 간판과 게임 메뉴를 각각 한 곳씩 제시한다. 실제 가게별 가격을 뜻하지 않는다.
{
  const data = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
  const rows = data('chunks/s_-5_18.json'), catalog = data('data/city-interact.json');
  catalog.re = catalog.shop.map(([k, re, icon]) => [k, re && new RegExp(re, 'i'), icon]);
  for (const name of ['CU관악한울점', '위드비pc방', '카페이고', '마녀김밥'])
    assert.ok(rows.some(row => row[4] === name), 'expected Bongcheon fixture ' + name);
  const one = async (name, act, need, won, { h = 12, age = 28, weather, uuid = 'player' } = {}) => {
    const [x, z, , cat] = rows.find(r => r[4] === name) || [0, 0, 0, 1];
    const p = { x, z: z + 1, y: 0 }, n = { uuid, age, plan: [[h, h + 4, act]] };
    const signInfo = [[x, z, 0, name, cat]];
    const g = { weather, streamer: { root: { children: [{ children: [{ userData: { signInfo } }] }] } } };
    const w = await createWill({ g, ci: catalog, n, secondsPerHour: 90 });
    const pick = hour => w.choose({ n, b: n.plan[0], h: hour, tx: x, tz: z }, { p, won, need: { [need]: 0 } })?.do.shop;
    const first = pick(h);
    if (first) w.seen(first.key, h, first.k, first.item);
    return [first?.item, pick(h + 1)?.item];
  };
  const lunch = (...args) => one('CU관악한울점', 'lunch_local', 'hun', ...args);
  assert.equal((await lunch(1000))[0], undefined, 'water and ice do not count as lunch');
  assert.deepEqual((await lunch(1500))[0], ['삼각김밥', 1500, 'eat']);
  const [wet, later] = await lunch(80000, { weather: { mode: 'rain' } });
  assert.deepEqual(wet, ['컵라면', 1800, 'eat']);
  assert.notEqual(wet[0], later[0], 'last completed meal affects the next affordable choice');
  assert.deepEqual((await one('위드비pc방', 'home_rest', 'fun', 20000))[0], ['1시간 이용', 1500, 'game']);
  assert.deepEqual((await one('카페이고', 'cafe_break', 'ene', 3500))[0], ['아메리카노', 3500, 'boost']);
  assert.deepEqual((await one('마녀김밥', 'lunch_local', 'hun', 4000))[0]?.slice(1), [4000, 'eat']);
  assert.deepEqual((await one('코인노래방', 'home_rest', 'fun', 500))[0], ['1곡', 500, 'song']);
  assert.equal((await one('사진관', 'home_rest', 'fun', 30000))[0], undefined, 'do not buy a passport photo for fun');
  assert.equal((await one('인생네컷', 'home_rest', 'fun', 4000))[0]?.[2], 'flash');
  assert.equal((await one('영화관', 'home_rest', 'fun', 11000))[0], undefined, 'popcorn alone is not a movie');
  const [early] = await one('영화관', 'home_rest', 'fun', 11000, { h: 9 });
  assert.deepEqual(early.slice(1), [11000, 'fade']);
  const { beginOrder } = await import('../public/npc/npc-life.js');
  const cinema = { k: 'cinema', key: '2,0', x: 2, z: 0, name: '영화관', item: early };
  const moviegoer = { uuid: 'ticket', age: 28 }, home = { n: moviegoer, b: [9, 14, 'home_rest'] };
  const atDoor = { st: { mode: 'walk', pos: { x: 2, y: 0, z: 0 } }, life: { state: { n: {} } } };
  const tickets = await createWill({ g: atDoor, n: moviegoer, ci: catalog });
  const wallet = { state: { won: 11000 }, addWon(v) { this.state.won += v; return true; } };
  const enter = h => beginOrder(atDoor, wallet, tickets, cinema, { ...home, h }, false, () => {});
  assert.equal(enter(10), null, 'lost early discount on the walk, no affordable ticket');
  assert.equal(wallet.state.won, 11000);
  wallet.state.won = 25000;
  const normal = enter(10);
  assert.equal(normal.item[1], 14000);
  normal.release();
  assert.ok(!normal.finish({ ...home, h: 10.1 }));
  assert.equal(wallet.state.won, 25000);
  const onTime = enter(9.99);
  assert.equal(onTime.item[1], 11000);
  assert.ok(onTime.finish({ ...home, h: 10.2 }), 'an early screening keeps the quoted price');
  assert.equal(wallet.state.won, 14000);
  assert.ok(enter(10.3).finish({ ...home, h: 10.5 }));
  assert.equal(wallet.state.won, 0);
  assert.equal((await one('꽃집', 'errand_shop', 'soc', 4000))[0]?.[2], 'gift');
  assert.equal((await one('동네책방', 'errand_shop', 'fun', 16000))[0]?.[2], 'read');
  for (const [temperature, pattern] of [[2, /칼국수|수제비/], [30, /냉면/]]) {
    const [dish] = await one('국수', 'lunch_local', 'hun', 500000, { weather: { feelsC: temperature } });
    assert.match(dish[0], pattern);
  }
  let heights = 0;
  const signInfo = [[5, 0, 0, 'CU', 1], [500, 0, 0, '먼 카페', 0]];
  const crowded = { heightAt() { heights++; return 0; }, streamer: { root: { children: [{ children: [{ userData: { signInfo } }] }] } } };
  const solver = await createWill({ g: crowded, n: { uuid: 'nearby' }, ci: catalog, secondsPerHour: 90 });
  solver.choose(ctx(12), { ...st(50000), need: { hun: 0, fun: 0, ene: 0, hyg: 0 } });
  assert.equal(heights, 1, 'scan each reachable sign once even with four urgent needs and a meal plan');
}
console.log('automatic orders use real menus, weather, prices and one neighborhood scan');

// A distant tile can be skipped only when it cannot win. Do not lose an ongoing journey or reuse an old position.
{
  const signs = [];
  let farReads = 0;
  const farRow = [530, 0, 0, 0, '먼 식당'];
  Object.defineProperty(farRow, 0, { get() { farReads++; return 530; } });
  const g = { streamer: {
    root: { children: [{ children: [{ userData: { signInfo: signs } }] }] },
    shopsAt: async (x, z) => z !== 0 ? [] : x === 0 ? [[5, 0, 0, 0, '옆 식당']] : x === 1 ? [farRow] : [],
  } };
  const w = await createWill({ g, n: { uuid: 'distance' }, ci, secondsPerHour: 3600 });
  const state = st(400000), c = { ...ctx(12), b: [12, 16, 'lunch_local'], n: { plan: [] } };
  const choose = () => w.choose(c, state);
  choose(); await Promise.resolve();
  const near = choose();
  assert.equal(near.do.shop.name, '옆 식당');
  assert.equal(farReads, 0, 'do not even index the far side of a busy district for a settled choice');
  w.failed(near);
  const distant = choose();
  assert.equal(distant.do.shop.name, '먼 식당', 'search farther if the nearby entrance cannot be reached');
  assert.ok(farReads > 0);
  signs.push([12, 0, 0, '새 식당', 0]);
  w.cur = distant;
  assert.equal(choose().do.shop.name, '먼 식당', 'keep the previously chosen far destination while still feasible');
  state.p.x = -150;
  assert.equal(choose().do.shop.name, '새 식당', 'move the search area with the player');
  state.p.x = 1400;
  assert.ok(!choose()?.do.shop, 'loaded data does not start an order from a past location');
}
