import './local-meals-kitchen.mjs';
import { playThrough } from './local-meals-club.mjs';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { areas } from '../public/journey/meals/areas.js';
import { directory, menu, pageUrl, filter } from '../public/journey/meals/menu.js';
import { challenge } from '../public/journey/meals/budget.js';

const files = [], names = new Set();
let companies = 0, quotes = 0, counties = 0, rural = 0;
let largest = 0, zipped = 0;
const read = key => JSON.parse(readFileSync(pageUrl(key),'utf8'));
assert.equal(areas.length,15);
assert.equal(directory('seoul'),undefined);
assert.throws(() => pageUrl('../../private'));
assert.throws(() => pageUrl('jg01'));
for (const [slug,ko,en,locations] of areas) {
  assert.deepEqual(directory(slug),locations);
  assert(!ko.startsWith('서울'));
  assert.match(en,/^[a-z ]+$/i);
  for (const [key,location,total,hash] of locations) {
    files.push(hash+'.json');
    assert.match(key,/^[a-z]{2}[1-9]\d?$/);
    assert(key.startsWith(slug));
    names.add(ko+'/'+location);
    const raw = readFileSync(pageUrl(key));
    assert.equal(createHash('sha256').update(raw).digest('hex').slice(0,16),hash);
    largest = Math.max(raw.length,largest);
    zipped = Math.max(gzipSync(raw,{ level:9 }).length,zipped);
    assert(!/\d{3}[- ]?\d{3,4}[- ]?\d{4}/.test(raw.toString()));
    const data = JSON.parse(raw);
    assert.deepEqual(Object.keys(data),['edition','key','district','listings']);
    assert.equal(data.district,location);
    assert.equal(data.listings.length,total);
    assert.equal(new Set(data.listings.map(row => JSON.stringify(row))).size,total);
    companies += total;
    if (location.endsWith('군')) { counties++; rural += total; }
    const items = menu(data,key);
    quotes += items.length;
    assert(items.every((item,n) => !n || items[n-1].price <= item.price));
    assert.deepEqual(filter(items,'','',0),items);
    for (const r of [0,0.49,0.99999]) {
      const round = challenge(items,() => r);
      assert(round.options.length >= 4 && round.options.length <= 6);
      assert.equal(new Set(round.options).size,round.options.length);
      assert(round.options.every(item => items.includes(item)));
      assert(!round.toggle(-1));
      round.hint();
      const [i] = round.selected;
      const j = round.options.findIndex((item,n) => n !== i && item.price + round.total() === round.goal);
      assert(j >= 0);
      assert(round.toggle(j));
      assert(round.won);
      assert.equal(round.total(),round.goal);
      assert.equal(round.attempts,1);
      assert(!round.toggle(j));
      round.hint();
      assert.equal(round.selected.size,2);
    }
  }
}
assert.deepEqual(files.sort(),readdirSync('public/data/local-meals').sort());
assert.deepEqual([names.size,companies,quotes,counties,rural],[205,7920,16653,82,1611]);
assert(largest < 22000 && zipped < 8000);

const data = read('jg1');
const all = menu(data,'jg1');
assert.equal(filter(all,' 팥 죽 ','0','7000')[0].name,'강진칼국수');
assert.equal(filter(all,'강진칼국수','','7000').length,1);
assert.equal(filter(all,'강진칼국수','1','7000').length,0);
assert.equal(filter(all,'팥죽','','5000').length,0);
assert.equal(filter(all,'[.?','','').length,0);
assert.throws(() => menu(data,'jg2'));
for (const change of [
  d => { d.edition = '2027Q2'; },
  d => { d.district = ''; },
  d => { d.listings.pop(); },
  d => { d.listings[0][2] = []; },
  d => { d.listings[0][2][0][1] = 6; },
  d => { d.listings[0][2][0][1] = 7000.1; },
  d => { d.listings[0][2][0][0] = '<script>'; },
  d => { d.listings[0][1] = 6; },
]) {
  const copy = structuredClone(data);
  change(copy);
  assert.throws(() => menu(copy,'jg1'));
}

// Alternative pairs, unchecking, wrong totals and automatic next attempt.
const rows = [500,500,600,600,700,700].map(price => ({price}));
const round = challenge(rows,() => 0);
const matches = [], misses = [];
for (const [i,item] of round.options.entries()) {
  for (const [j,other] of round.options.entries()) {
    if (j <= i) continue;
    (item.price + other.price === round.goal ? matches : misses).push([i,j]);
  }
}
assert(matches.length > 1);
round.toggle(0);
round.toggle(0);
assert.equal(round.total(),0);
misses[0].forEach(n => round.toggle(n));
assert(!round.won && round.attempts === 1);
const next = matches.find(pair => pair.some(n => !round.selected.has(n)));
const start = next.find(n => !round.selected.has(n));
round.toggle(start);
assert.deepEqual([...round.selected],[start]);
round.toggle(next.find(n => n !== start));
assert(round.won && round.attempts === 2);
console.log('Menus and playable budgets passed', { companies, quotes, counties, rural, largest, zipped });
playThrough(all);
playThrough(menu(read('gb11'),'gb11'));
