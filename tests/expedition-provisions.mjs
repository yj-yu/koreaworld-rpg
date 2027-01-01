import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build as harvest} from '../public/journey/local-quiz/expedition/harvest.js';
import {build as canteen} from '../public/journey/local-quiz/expedition/canteen.js';
import {provinces} from '../public/journey/local-quiz/load.js';
import {townName} from '../public/journey/local-quiz/towns.js';
import {CROPS, cropsOf, onSale} from '../public/countryside/roadside/crops.js';
import {date, openHour} from '../public/countryside/roadside/calendar.js';
import {BROTH, MENUS} from '../public/fivedays/meals-data.js';

const base = new URL('../public/journey/local-quiz/', import.meta.url);
const values = s => s.replaceAll(',', '').match(/[0-9]+/g).map(Number);
const drawn = new Set(), outcomes = new Set();
function play(build, rows, cityId, seed, en) {
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  return build({rows, cityId, row: null, random, en});
}
function inspect(build, rows, cityId, seed) {
  const ko = play(build, rows, cityId, seed, false);
  const en = play(build, rows, cityId, seed, true);
  assert.equal(ko.length, 4);
  assert.equal(en.length, 4);
  assert.doesNotMatch(JSON.stringify(en), /[가-힣]/);
  for (const [i, part] of ko.entries()) {
    assert.match(part.question, /[가-힣]/);
    assert.match(part.why, /[가-힣]/);
    for (const card of [part, en[i]]) {
      assert.equal(new Set([card.correct, ...card.wrong]).size, 3);
      assert.doesNotMatch(JSON.stringify(card), /undefined|NaN|null/);
    }
    assert.deepEqual(part.correct.match(/\d+/g), en[i].correct.match(/\d+/g));
  }
  return {ko, en};
}

function checkHarvest(towns, city, {ko, en}) {
  const [season, pickup, packing, transport] = en;
  const id = towns.find(t => ko[0].question.startsWith('수령지 ' + townName(city) + ' / 공급지 ' + townName(t) + '\n'));
  assert.ok(id && season.question.startsWith('Host ' + townName(city, true) + ' / Supplier ' + townName(id, true) + '\n'));
  const [sido, county] = id.split(' '), region = {sido, county};
  const local = cropsOf(region);
  const crop = local.find(key => ko[0].question.includes(' ' + CROPS[key].name + ' 판매'));
  assert.ok(crop);
  drawn.add(crop);
  const [m, d, n, e, gap, count] = values(season.question);
  const start = date(m, d), last = date(n, e);
  const sold = day => local.some((_, i) => onSale(region, (day + 365) % 365, i / local.length) === crop);
  assert.ok(sold(start) && sold(last) && !sold(start - 1) && !sold(last + 1));
  const first = date(...values(season.correct));
  for (let i = 0; i < count; i++) assert.ok(sold(first + gap * i));
  assert.equal((first + (count - 1) * gap) % 365, last);

  const [h, min, drive, load] = values(pickup.question);
  const [a, b] = values(pickup.correct);
  assert.equal(a * 60 + b + drive + load, h * 60 + min);
  assert.ok(!openHour(h + min / 60) && openHour(h + (min - 1) / 60));

  // Independent brute force over combinations, then load the carts.
  const [packs, big, small] = values(packing.question);
  const valid = [];
  for (let x = 0; x * big <= packs; x++) {
    const y = (packs - big * x) / small;
    if (Number.isInteger(y)) valid.push([x, y]);
  }
  valid.sort(([a,b], [c,d]) => a + b - c - d);
  assert.deepEqual(values(packing.correct), valid[0]);
  assert.ok(valid.length > 1);
  let [x, y, capacity] = values(transport.question);
  assert.deepEqual([x, y], valid[0]);
  let loads = 0;
  while (x + y) {
    let space = capacity;
    while (space >= 2 && x) { x--; space -= 2; }
    y = Math.max(0, y - space);
    loads++;
  }
  assert.equal(Number(transport.correct), loads);
}

function checkCanteen(towns, city, {ko, en}) {
  const [receipt, kitchen, next, till] = en;
  const id = towns.find(t => ko[0].question.startsWith('모의 식당은 ' + townName(city) + '에서 열어요. ' + townName(t) + ' 장터'));
  assert.ok(id && receipt.question.startsWith('Host ' + townName(city, true) + ' / Estimated market menu from ' + townName(id, true) + '.'));
  const [, a, b] = /A (\S+) [\d,]+원 \/ B (\S+) /.exec(ko[0].question);
  const [x, y, bowls, total] = values(receipt.question);
  const menu = MENUS[id];
  assert.equal(menu[menu.indexOf(a) + 1], x);
  assert.equal(menu[menu.indexOf(b) + 1], y);
  assert.notEqual(BROTH[a], BROTH[b]);
  const possible = Array.from({length: bowls + 1}, (_, i) => i)
    .filter(i => i * y + (bowls - i) * x === total);
  assert.deepEqual(possible, [Number(receipt.correct)]);
  const [qtyA, qtyB, trays] = values(kitchen.question);
  assert.equal(qtyA + qtyB, bowls);
  assert.equal(qtyB, possible[0]);
  assert.deepEqual(values(kitchen.correct), [qtyA - trays, qtyB - 2 * trays]);
  const [left, right, ta, tb, big, small] = values(next.question);
  assert.deepEqual([left, right], [qtyA, qtyB]);
  function simulate(pa, pb) {
    let a = left, b = right, t = 0;
    while (a > 0 || b > 0) {
      if (++t % ta === 0) a -= pa;
      if (t % tb === 0) b -= pb;
    }
    return t;
  }
  const delta = simulate(big, small) - simulate(small, big);
  const decision = delta < 0 ? 'Large pot for A' : delta > 0 ? 'Large pot for B' : 'Same finish time';
  assert.equal(next.correct, decision);
  outcomes.add(decision);
  const [p, l, q, r, bill, voucher, count] = values(till.question);
  assert.deepEqual([p, l, q, r, bill], [x, qtyA, y, qtyB, total]);
  const payments = [];
  for (let i = 0; i <= count; i++) {
    if (i <= l && count - i <= r) payments.push(bill - i * Math.min(p, voucher) - (count - i) * Math.min(q, voucher));
  }
  assert.equal(values(till.correct)[0], Math.min(...payments));
}

let hosts = 0;
for (const {id} of provinces) {
  const rows = ['packs', 'extra'].flatMap(deck => JSON.parse(readFileSync(new URL(deck + '/' + id + '.json', base))));
  const towns = [...new Set(rows.map(row => row[0]))];
  for (const city of towns) {
    hosts++;
    for (let n = 1; n <= 16; n++) {
      const seed = n * 7549;
      checkHarvest(towns, city, inspect(harvest, rows, city, seed));
      checkCanteen(towns, city, inspect(canteen, rows, city, seed));
    }
  }
}
assert.equal(hosts, 153);
assert.equal(outcomes.size, 3);
assert.ok(drawn.has('tangerine') && drawn.has('strawberry') && drawn.has('corn'));
for (const build of [harvest, canteen]) {
  for (const rows of [[], null, [null], [['강원 고성군']], [Array(8).fill('경남 고성군')]]) {
    assert.deepEqual(play(build, rows, '강원 고성군', 42, false), []);
  }
}
console.log('Provision shifts checked across', hosts, 'hosts and', drawn.size, 'crops.');
