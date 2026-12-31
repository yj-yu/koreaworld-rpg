import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../public/journey/local-quiz/expedition/market.js';
import { provinces } from '../public/journey/local-quiz/load.js';

const sample = (n, size) => (n + 0.5) / size;
const run = (row, values, en = true) => {
  let i = 0;
  return build({row, en, random: () => values[i++] ?? 0});
};
const base = new URL('../public/journey/local-quiz/', import.meta.url);
const calendars = [[2027,2], [2028,2], [2027,4], [2027,7]];
const date = new Intl.DateTimeFormat('en-US', {month:'short', day:'numeric', timeZone:'UTC'});
const digit = text => Number(text.replace(/\D/g,''));
const patterns = new Map();
let markets = 0;
for (const {id} of provinces) for (const deck of ['packs', 'extra']) {
  const rows = JSON.parse(readFileSync(new URL(deck + '/' + id + '.json',base)));
  for (const row of rows.filter(r => r[1] === 'market')) {
    const match = /끝자리가 (\d) 또는 (\d)/.exec(row[4]);
    const code = match ? match[1] + match[2] : 'daily';
    patterns.set(code,row);
    const en = run(row, [.25,.9,.33,.5,.25,.1,.7]);
    const ko = run(row, [.25,.9,.33,.5,.25,.1,.7], false);
    assert.equal(en.length,4,row[2]);
    assert.equal(ko.length,4,row[2]);
    assert.doesNotMatch(JSON.stringify(en),/[가-힣]/);
    for (const [i,item] of ko.entries()) {
      assert.match(item.question,/[가-힣]/);
      assert.match(item.why,/[가-힣]/);
      assert.equal(new Set([item.correct,...item.wrong]).size,3);
      if (i) assert.equal(digit(item.correct),digit(en[i].correct));
    }
    markets++;
  }
}
assert.equal(patterns.size,6);
assert.ok(markets >= 203);

// UTC oracle uses real month lengths rather than the chapter's paper calendar.
let checks = 0;
for (const [pattern,row] of patterns) {
  for (const [index,[year,month]] of calendars.entries()) {
    for (let lead = 1; lead <= 4; ++lead) for (const parity of [0,1]) {
      for (let tail = 3; tail <= 7; ++tail) {
        const times = [sample(index,4),sample(parity,2),sample(lead-1,4),sample(tail-3,5),.99,.99,.99];
        const cards = run(row,times);
        const dates = [];
        const current = new Date(Date.UTC(year,month,-lead));
        let stop;
        for (let i = 0; i < 30; i++, current.setUTCDate(current.getUTCDate()+1)) {
          const d = current.getUTCDate();
          if (pattern === 'daily' ? d % 2 === parity : pattern.includes(d % 10)) {
            dates.push(date.format(current));
            if (dates.length === 2) stop = i + tail;
          }
          if (i === stop) break;
        }
        const stock = dates.length * 9 - 8;
        assert.deepEqual(cards.map(c => c.correct),[dates[0],String(dates.length),String(stock),String(Math.ceil(stock/6))]);
        for (const {correct,wrong} of cards) assert.equal(new Set([correct,...wrong]).size,3);
        checks++;
      }
    }
  }
}
const bad = [...patterns.get('27')];
bad[5] = bad[5].replace('2 or 7','3 or 8');
assert.deepEqual(run(bad,[]),[]);
bad[4] = bad[4].replace('2 또는 7','2 또는 9');
bad[5] = bad[5].replace('3 or 8','2 or 9');
assert.deepEqual(run(bad,[]),[]);
assert.deepEqual(run(null,[]),[]);
console.log('Market calendars', {markets,checks});
