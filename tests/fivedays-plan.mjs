// Five-day markets, the rules: days, holidays, rain, hours of the traders, seasons, what a county is known for, prices, bargains, the closed streets, the rice popper
import assert from 'node:assert/strict';
import { BIRDS_FROM, dateKey, dayOf, hoursOf, isClosed, isGreat, isMarketDay, isShut, phaseAt, turnout } from '../public/fivedays/calendar.js';
import { ROUND, roundAt } from '../public/fivedays/bang.js';
import { GOODS, goodsOf, onSale } from '../public/fivedays/goods.js';
import { ALWAYS, FEW, KINDS } from '../public/fivedays/kinds.js';
import { hasLorry, kindsOf, stateOf, tradersOf } from '../public/fivedays/plan.js';
import { createParked } from '../public/fivedays/parked.js';
import { atSea, fame, fruitOf } from '../public/fivedays/regions.js';
import { cutOf, keep, offers, priceOf } from '../public/fivedays/shop.js';
import { createClosures, shareAlong } from '../public/fivedays/streets.js';
import { createHaggle } from '../public/journey/haggle-core.js';

const kst = (y, mo, d, h = 10) => Date.UTC(y, mo - 1, d, h - 9);
const at = (...a) => dayOf(kst(...a));

// ---- days ----

assert.deepEqual([at(2026, 12, 27, 5).date, at(2026, 12, 27, 5).hour, at(2026, 1, 1, 0).day], [27, 5, 0], 'Korean time, also before nine in the morning');
assert.equal(dateKey(at(2026, 3, 5, 3)), '2026-03-05');
assert(isMarketDay([2, 7], 27) && isMarketDay([5, 0], 30) && !isMarketDay([2, 7], 28));
const days = Array.from({ length: 365 }, (_, i) => dayOf(kst(2027, 1, 1) + i * 864e5));
assert(Math.abs(days.filter(d => isMarketDay([4, 9], d.date)).length - 73) <= 2, 'six times a month');
// Seollal is on 7 February 2027, Chuseok on 15 September 2027
assert(isGreat(at(2027, 2, 2)) && isGreat(at(2027, 2, 6)) && !isGreat(at(2027, 1, 25)) && !isGreat(at(2027, 2, 8)) && isShut(at(2027, 2, 7)) && isShut(at(2027, 9, 15)));
assert.equal(days.filter(isShut).length, 2);
for (const digits of [[1, 6], [2, 7], [3, 8], [4, 9], [5, 0]]) assert(days.some(d => isGreat(d) && isMarketDay(digits, d.date)), 'every market has a great day before a holiday');
assert.equal(turnout(at(2027, 5, 2), 'storm'), 0);
assert.equal(turnout(at(2027, 2, 7), ''), 0);
assert(turnout(at(2027, 2, 2), '') === 1 && turnout(at(2027, 5, 2), 'rain') < turnout(at(2027, 5, 2), 'clear') && turnout(at(2027, 1, 12), '') < turnout(at(2027, 5, 12), ''));

// ---- hours: before dawn with the lorry, by the first bus with a bundle, home in the afternoon ----

for (let seed = 1; seed < 200; seed++) {
  for (const [early, brief] of [[true, false], [false, false], [false, true]]) {
    const h = hoursOf(seed, early, brief);
    assert(h.come < h.open && h.open < h.pack && h.pack < h.leave && h.come >= 4.5 && h.open <= 8.5 && h.leave <= 18, JSON.stringify(h));
    assert(isClosed(h.come) && isClosed(h.leave - .01), 'the street is closed while a stall stands in it');
    const seen = [];
    for (let q = 0; q < 24; q += .25) if (seen.at(-1) !== phaseAt(h, q)) seen.push(phaseAt(h, q));
    assert.deepEqual(seen.filter(p => p !== 'frame' && p !== 'unload' && p !== 'pack'), ['away', 'open', 'away'], 'one day after the other');
    assert.equal(phaseAt(h, 11), 'open');
  }
}
assert(hoursOf(5, true, false).come < 6 && hoursOf(5, false, true).pack < 15);

// ---- who comes ----

const hongseong = { name: '홍성전통시장', sido: '충남', county: '홍성군', town: '홍성읍', days: [1, 6], x: -27449, z: 107118 };
const county = (sido, name) => ({ ...hongseong, sido, county: name });
const count = (m, month, kind, n = 60) => kindsOf(m, n, month).filter(k => k === kind).length;
for (let month = 1; month <= 12; month++) {
  for (const n of [6, 14, 36, 60]) {
    const list = kindsOf(hongseong, n, month);
    assert.equal(list.length, n);
    for (const kind of ALWAYS) if (onSale(kind, month)) assert(list.includes(kind), `${kind} in month ${month} among ${n}`);
    for (const [kind, most] of Object.entries(FEW)) assert(list.filter(k => k === kind).length <= Math.max(most, 1), kind);
  }
}
const sum = (m, kind, month) => { let s = 0; for (let i = 0; i < 40; i++) s += count({ ...m, x: m.x + i * 997 }, month, kind); return s; };
assert(sum(hongseong, 'seedlings', 4) > 3 * sum(hongseong, 'seedlings', 11), 'seedlings in April');
assert(sum(county('경북', '의성군'), 'garlic', 7) > 1.8 * sum(county('강원', '춘천시'), 'garlic', 7), 'garlic in Uiseong');
assert(sum(county('경남', '남해군'), 'fish', 3) > 1.3 * sum(county('강원', '정선군'), 'fish', 3), 'fish at the sea');
assert(fame('herbs', { county: '정선군' }) === 3 && fame('pepper', { county: '영양군' }) === 3 && fame('pots', { county: '강진군' }) === 2 && fame('herbs', { county: '홍성군' }) === 1);
assert(atSea({ sido: '충남', county: '보령시' }) && !atSea({ sido: '충북', county: '괴산군' }) && fruitOf({ sido: '경북', county: '성주군' })[0] === 'chamoe');

// nobody may bring chicks in the months of the measures against bird flu
for (let month = 1; month <= 12; month++) assert.equal(count(hongseong, month, 'chicks') > 0, month >= 4 && month <= 9 && sum(hongseong, 'chicks', month) > 0 && count(hongseong, month, 'chicks') > 0);
assert(![10, 11, 12, 1, 2, 3].some(m => onSale('chicks', m)));
for (let d = 1; d < BIRDS_FROM; d += 5) assert(!tradersOf({ ...hongseong, days: [1, 6] }, 60, at(2027, 4, d), '').some(t => t.kind === 'chicks'), `chicks on ${d} April`);

const fair = tradersOf(hongseong, 60, at(2027, 5, 6), '');
const wet = tradersOf(hongseong, 60, at(2027, 5, 6), 'rain');
assert(fair.length > 45 && wet.length < fair.length && wet.length > 25, `${fair.length} and ${wet.length} traders`);
assert.equal(tradersOf(hongseong, 60, at(2027, 5, 7), '').length, 0, 'no market on the 7th');
assert.equal(tradersOf(hongseong, 60, at(2027, 2, 6), '').length, 60, 'all of them the day before Seollal');
const next = tradersOf(hongseong, 60, at(2027, 5, 11), '');
assert(next.every(t => !fair.find(q => q.no === t.no) || fair.find(q => q.no === t.no).kind === t.kind), 'a trader keeps his place');
assert(next.map(t => t.no).join() !== fair.map(t => t.no).join(), 'but not all of them come every time');
assert.equal(stateOf(fair[0], 2), null);
assert.deepEqual([stateOf(fair[1], 9).goods, stateOf(fair[1], fair[1].hours.pack - .3).goods], [2, 1], 'the table empties in the afternoon');
const lively = { traders: fair, states: fair.map(t => stateOf(t, 11)) };
const night = { traders: fair, states: fair.map(() => null) };
assert(hasLorry(lively, 0) && !hasLorry(night, 0));

// ---- goods and prices ----

const names = new Set();
for (const [kind, list] of Object.entries(GOODS)) {
  assert(KINDS[kind], kind);
  for (const [name, icon, price, source, from = 1, to = 12] of list) {
    assert(!names.has(name), name + ' twice');
    names.add(name);
    assert(icon && /^[a-e]$/.test(source) && price % 100 === 0 && price >= 1000 && price <= 30000 && from >= 1 && to <= 12, name);
  }
}
assert(goodsOf('greens', 1).some(g => g.name === '무 한 개') && !goodsOf('greens', 7).some(g => g.name === '무 한 개'), 'a span over the new year');
assert.equal(priceOf(3000, .07), 2800);
assert.equal(priceOf(3000), 3000);
const trader = { kind: 'fish', seed: 12, no: 3 };
assert.equal(new Set(offers(trader, hongseong, 12).map(g => g.name)).size, goodsOf('fish', 12).length);
// the bargain of the journey takes the same share off here, on the same day and at the same market
const deal = createHaggle({}).haggle('홍성전통시장', '2026-12-26');
const bargain = { market: '홍성전통시장', day: '2026-12-26', share: deal.cut / deal.price };
assert(cutOf(bargain, '홍성전통시장', '2026-12-26') > 0 && !cutOf(bargain, '홍성전통시장', '2026-12-31') && !cutOf(bargain, '광천전통시장', '2026-12-26') && !cutOf(null, 'x', 'y'));
const kept = {};
assert.deepEqual([keep(kept, '호떡 하나', 'a'), keep(kept, '호떡 하나', 'a'), keep(kept, '호떡 하나', 'b')], [1, 1, 2]);
assert.equal(kept.bag['호떡 하나'], 3);

// ---- closed streets ----

const line = [[0, 0, 60, 0]];
assert.equal(shareAlong([0, 1, 60, 1], line), 1);
assert(shareAlong([-60, 1, 60, 1], line) < .6 && shareAlong([30, -30, 30, 30], line) === 0, 'a street that crosses stays open');
const edge = (pts, more) => ({ kr: 1, c: 3, pts, mx: (pts[0] + pts[2]) / 2, mz: (pts[1] + pts[3]) / 2, cf: 0, ...more });
const edges = [edge([0, 0, 60, 0]), edge([30, -30, 30, 30]), edge([0, 0, 60, 0], { c: 2 }), edge([0, 0, 60, 0], { cf: 1 })];
const closures = createClosures(() => ({ edges }));
const market = { no: 4, x: 0, z: 0, closed: line, traders: [1], now: { hour: 10 } };
closures.update(market);
assert.deepEqual(edges.map(e => e.cf), [1, 0, 0, 1]);
closures.update({ ...market, now: { hour: 19 } });
assert.deepEqual(edges.map(e => e.cf), [0, 0, 0, 1], 'only its own marks are taken back');
closures.update(market);
edges.push(edge([0, 0, 58, 0])); // the graph is built anew
closures.update(market);
assert.equal(edges[4].cf, 1);
closures.update(null);
assert.equal(edges[0].cf + edges[4].cf, 0);

// ---- parked cars make room and come back ----

const bays = [{ x: 0, z: 0 }, { x: 2, z: 1 }, { x: 40, z: 0 }];
const scene = { userData: { aptStalls: new Map([['0,0#yards', bays]]), aptStallsV: 1 } };
const parked = createParked(scene);
parked.update([{ x: 1, z: 0 }], 'a');
assert.deepEqual([bays.length, scene.userData.aptStallsV], [1, 2]);
parked.update([{ x: 1, z: 0 }], 'a');
assert.equal(scene.userData.aptStallsV, 2, 'nothing is done twice');
scene.userData.aptStalls.set('1,0#yards', [{ x: 1, z: 2 }]); // the next block is ready
scene.userData.aptStallsV++;
parked.update([{ x: 1, z: 0 }], 'a');
assert.equal(parked.count, 3);
parked.update([], '');
assert.deepEqual([bays.length, scene.userData.aptStalls.get('1,0#yards').length, parked.count], [3, 1, 0]);

// ---- the bang ----

const seen = [];
for (let t = 0; t < ROUND; t += .5) if (seen.at(-1) !== roundAt(t, 0).part) seen.push(roundAt(t, 0).part);
assert.deepEqual(seen, ['turn', 'warn', 'burst', 'empty'], 'he warns before it bangs');
console.log(`[PASS] five-day market rules: days, holidays, rain, hours, ${Object.keys(KINDS).length} kinds of stall, ${names.size} goods with a source for each price, bargain, closed streets, rice popper`);
