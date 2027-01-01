// 레벨 하나의 셈, 선물, 일의 연속과 팁과 등급 (public/god/levels.js, public/quests/shift.js). DOM 없음.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { levelOf, levelInfo, xpFor, TITLES, titleOf, GIFTS, MAX_STEPS, unspent, offer, take, giftOf, wishXp } from '../public/god/levels.js';
import { JOB, settle, alive, comboPct, quickTip, limitOf, longer, rankOf, rankInfo, tripScale, taxiFare, windowMs } from '../public/quests/shift.js';
import { opens } from '../public/god/visit.js';
import { spread } from '../public/god/ripple.js';
import { reach, R } from '../public/god/heart.js';

// 메뉴가 쓰던 식 그대로라 아무도 레벨을 잃지 않는다. 다른 파일이 따로 계산하지 않는다
for (let xp = 0; xp < 1e5; xp += 37) assert.equal(levelOf(xp), Math.floor(Math.sqrt(xp / 150)) + 1);
for (let lv = 2; lv < 30; lv++) { assert.equal(levelOf(xpFor(lv)), lv); assert.equal(levelOf(xpFor(lv) - 1), lv - 1); }
assert.deepEqual([levelOf(undefined), levelOf(-5), levelInfo(375).pct], [1, 1, 50]);
for (const f of ['public/ui/menu.js', 'public/ui/exploration.js', 'public/quests/quests.js']) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /sqrt\((?:state\.)?xp|Msq\(state\.xp/, f);
assert.equal(titleOf(7), '전국 유랑자'); assert.equal(titleOf(8), '전국 유랑자'); assert.equal(titleOf(99), TITLES.at(-1)[1]);
assert.equal(new Set(TITLES.map(t => t[1])).size, TITLES.length);

// 선물: 예전 사람도 몫을 그대로 받고, 하나씩 고르면 끝까지 셋(남은 만큼) 가운데서 고른다
const god = globalThis.__god = { s: {}, saved: 0, sv() { this.saved++; } };
assert.equal(unspent(0, undefined), 0); assert.equal(unspent(3700, undefined), 4);
assert.equal(take('wish', 0), false, 'no gift at Lv.1');
const rich = xpFor(60);
for (let i = 0; i < MAX_STEPS; i++) {
  const o = offer(god.s.gf); assert.ok(o.length >= 1 && o.length <= 3 && new Set(o).size === o.length);
  assert.deepEqual(o, offer(god.s.gf), 'the same three after closing the card');
  assert.ok(take(o[i % o.length][0], rich));
}
assert.equal(unspent(rich, god.s.gf), 0); assert.equal(offer(god.s.gf).length, 0); assert.equal(god.saved, MAX_STEPS);
assert.equal(take('wish', rich), false, 'a full gift takes no more');
for (const g of GIFTS) assert.equal(giftOf(g[0]), g[3] * g[4], g[0]);

// 선물마다 정말 달라진다
assert.equal(wishXp(80), 140); assert.equal(reach(), R + 150);
const day = '2026-12-24', rate = more => { let y = 0; for (let i = 0; i < 4000; i++) y += opens('c' + i, day, 'stranger', more); return y / 4000; };
assert.ok(rate(0) < .23 && rate(giftOf('door') / 100) > .6, 'strangers open more often');
assert.equal(opens('c1', day, 'knows', .45), opens('c1', day, 'knows'), 'only strangers change');
{
  const at = { lat: 37.5, lon: 127 }, me = { uuid: 'm', age: 40, anchors: { home: at }, rel: [['f1', 'f']] }, f1 = { uuid: 'f1', displayName: '이영희', age: 40, anchors: { home: { lat: 37.503, lon: 127 } }, rel: [] };
  const n = boost => { let k = 0; for (let i = 0; i < 3000; i++) k += spread(me, { cs: [f1], who: u => u === 'f1' ? f1 : null, day: 'd' + i, boost }).touched.length; return k; };
  assert.ok(n(1.75) > n(1) * 1.6, 'the ripple reaches more people');
}
for (const [f, re] of [['public/god/small-wish.js', /giftOf\('small'\)/], ['public/life/life.js', /giftOf\('body'\)/], ['public/quests/quests.js', /giftOf\('tip'\)[^]*giftOf\('combo'\)/]]) assert.match(fs.readFileSync(f, 'utf8'), re);
globalThis.__god = { s: {} }; assert.equal(wishXp(80), 80); assert.equal(giftOf('body'), 0);

// 일: 요금 규칙, 연속, 순간이동
assert.equal(taxiFare(1000), 4800); assert.equal(taxiFare(2000), 5600); // 시도 요금표와 심야 할증은 tests/taxi-region-fares.mjs
const T0 = 1e12, one = o => settle({ base: 5000, xp: 200, now: T0, ...o });
let r = one({}); assert.deepEqual([r.won, r.xp, r.shift.n, r.pct], [5000, 200, 1, 0]);
r = one({ shift: { n: 1, at: T0 - 6e4 } }); assert.deepEqual([r.won, r.xp, r.shift.n], [5500, 220, 2]);
r = one({ shift: { n: 40, at: T0 - 6e4 } }); assert.deepEqual([r.won, r.xp, r.pct], [7500, 300, 50]);
r = one({ shift: { n: 5, at: T0 - windowMs() } }); assert.equal(r.shift.n, 1, 'the streak runs out');
assert.equal(alive({ n: 5, at: T0 - windowMs() }, T0, 4), 5, 'the gift keeps it alive longer');
r = one({ jumped: true, tip: 3000, drove: true, shift: { n: 4, at: T0 - 6e4 }, done: 80 });
assert.deepEqual([r.won, r.xp, r.shift.n, r.done], [1300, 50, 4, 80], '25% and nothing else, streak and rank stay as they were');
assert.equal(one({ tip: 2000, drove: true }).won, 8000); assert.equal(one({ tip: 2000, drove: true, hurt: true }).won, 6000);
assert.equal(one({ tip: 2000, giftTip: 75 }).tip, 3500);
assert.ok(quickTip(1, 100) > quickTip(90, 100) && quickTip(100, 100) === 0 && quickTip(0, 100) === JOB.tipMax);
assert.equal(JOB.ranks.length, JOB.names.length); assert.ok(one({ done: 4 }).up && !one({ done: 5 }).up);
assert.deepEqual([rankOf(0), rankOf(5), rankOf(1e4), rankInfo(3).left, rankInfo(500).left], [0, 1, 5, 2, 0]);

// 한 시간 일하기: 배달과 택시를 번갈아. 직접 가면 순간이동만 하는 것보다 확실히 낫고, 셈이 터무니없이 커지지 않는다
function hour(jump, done = 0) {
  let t = 0, won = 0, xp = 0, shift, n = 0;
  for (; t < 3600; n++) {
    const taxi = n % 2, route = 950 * tripScale(rankOf(done)), sec = jump ? 0 : taxi ? route * 1.3 / 9 : route / 6; // 시내 주행 약 32 km/h, 스쿠터와 뛰기 섞어 6 m/s
    t += sec + (jump ? 45 : 60); // 받고 태우고 다음 일을 고르는 시간
    const s = settle({ base: taxi ? taxiFare(route) : 4200 + Math.round(route * .011) * 100, xp: (taxi ? 280 : 240) * longer(route), tip: jump ? 0 : quickTip(sec, limitOf(taxi ? 'taxi' : 'delivery', route), route), jumped: jump, drove: !!taxi, shift, done, now: T0 + t * 1e3 });
    won += s.won; xp += s.xp; shift = s.shift; done = s.done;
  }
  return { n, won, xp, lv: levelOf(xp), perJob: Math.round(won / n) };
}
const fair = hour(false), jump = hour(true), vet = hour(false, 120);
console.log('one hour', JSON.stringify({ fair, jump, vet }));
assert.ok(fair.n >= 12 && fair.n <= 30); assert.ok(fair.perJob > jump.perJob * 3 && fair.won > jump.won);
assert.ok(fair.lv >= 5 && fair.lv <= 8, 'a first hour is several level-ups, not dozens'); assert.ok(fair.won < 250000 && vet.won < 300000); 
assert.ok(vet.perJob > fair.perJob * 1.25 && vet.won > fair.won && vet.xp > fair.xp * .9, 'a higher rank never earns less per hour');
assert.ok(fair.xp > jump.xp && fair.won > jump.won * 1.4, 'going there beats jumping per hour too');
// 레벨 카드는 떠 있는 창과 겹치지 않는 자리를 고른다
{
  globalThis.document = {}; const { freeSpot } = await import('../public/god/gift-ui.js');
  const hud = { left: 936, top: 158, right: 1260, bottom: 300 }, keys = { left: 870, top: 680, right: 1255, bottom: 705 };
  const [x, y] = freeSpot(316, 230, 1280, 720, [hud, keys]);
  assert.ok(x > 900 && y >= 300 && y + 230 <= 680, `${x},${y}`);
}
console.log('levels and jobs ok');
