import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../public/journey/local-quiz/expedition/museum.js';
import { provinces } from '../public/journey/local-quiz/load.js';

const base = new URL('../public/journey/local-quiz/',import.meta.url);
const digits = text => Number(text.replace(/\D/g,''));
const exercise = (row,rows,en,v) => build({row,rows,en,random:()=>v});
const stats = {descriptive:0, free:0, paid:0};
for (const {id} of provinces) for (const deck of ['packs','extra']) {
  const rows = JSON.parse(readFileSync(new URL(deck + '/' + id + '.json',base)));
  const before = JSON.stringify(rows);
  for (const row of rows.filter(r => r[1] === 'museum')) {
    const paid = /fees of ([\d,]+) won for adults and ([\d,]+) won for children/.exec(row[5]);
    const free = row[5].includes('free admission');
    stats[paid?'paid':free?'free':'descriptive']++;
    for (const v of [0,.25,.5,.9999]) {
      const ko = exercise(row,rows,false,v);
      const en = exercise(row,rows,true,v);
      assert.equal(en.length,4,row[2]);
      assert.deepEqual(exercise(row,rows,true,v),en);
      assert.doesNotMatch(JSON.stringify(en),/[가-힣]/);
      for (const {correct,wrong,question,why} of [...ko,...en]) {
        assert.ok(question && why && correct);
        assert.equal(wrong.length,2);
        assert.equal(new Set([correct,...wrong]).size,3);
      }
      const adults = 2 + Math.floor(3*v), kids = 9 + Math.floor(10*v);
      const total = adults + kids;
      if (paid || free) {
        const cost = free ? 0 : digits(paid[1])*adults + digits(paid[2])*kids;
        assert.equal(digits(en[0].correct),cost);
        assert.equal(digits(ko[0].correct),cost);
        const [,budget,tickets,workbook] = /budget is ([\d,]+) won.+paying ([\d,]+) won.+at ([\d,]+) won/.exec(en[1].question).map(digits);
        assert.equal(tickets,cost);
        assert.equal(Math.floor((budget-tickets)/workbook),digits(en[1].correct));
      } else {
        const source = rows.find(r => r[1] === 'museum' && r[2] === ko[0].correct && r[3] === en[0].correct);
        assert.ok(source);
        assert.ok(ko[0].question.includes(source[4]));
        assert.ok(en[0].question.includes(source[5]));
        assert.equal(digits(en[1].correct), Math.ceil(total/(2+Math.floor(3*v))));
      }
      const groups = Math.ceil(total/(4+Math.floor(v*5)));
      assert.equal(digits(en[2].correct),groups);
      const clock = new Date(Date.UTC(2027,0,1,9+Math.floor(6*v),45));
      for(let i=0;i<groups;i++) {
        if(i) clock.setUTCMinutes(clock.getUTCMinutes()+5*(1+Math.floor(v*3)));
        clock.setUTCMinutes(clock.getUTCMinutes()+5*(4+Math.floor(v*5)));
      }
      assert.equal(en[3].correct,clock.toISOString().slice(11,16).replace(/^0/,''));
      for(let i=1;i<4;i++) assert.equal(digits(en[i].correct),digits(ko[i].correct));
    }
  }
  assert.equal(JSON.stringify(rows),before);
}
assert.ok(stats.paid >= 30 && stats.free >= 55 && stats.descriptive >= 84);
// A descriptive museum cannot be identified by the visiting museum's
// generic ticket prices. Exercise the combined pack used in the UI.
const combined = ['packs', 'extra'].flatMap(deck => JSON.parse(readFileSync(new URL(deck + '/gw.json', base))));
const host = combined.find(r => r[1] === 'museum');
const guests = combined.filter(r => r[1] === 'museum' && r !== host);
for (const v of [0, .2, .6, .999]) {
  const en = exercise(host, combined, true, v)[0], ko = exercise(host, combined, false, v)[0];
  const guest = guests.find(r => en.question.includes('one guest, ' + r[3] + '.'));
  assert.ok(guest && ko.question.includes(guest[2]));
  assert.doesNotMatch(guest[5], /free admission|fees of/);
  const match = en.question.includes(host[5]) ? host : guest;
  assert.equal(match[3], en.correct);
  assert.equal(match[2], ko.correct);
  assert.ok(en.question.includes(match[5]) && ko.question.includes(match[4]));
}
assert.equal(exercise(host, guests.filter(r => /free admission|fees of/.test(r[5])), true, 0).length, 3);
const item = ['town','museum','박물관','Museum','전시','Exhibition','15017323','id'];
assert.equal(exercise(item,[],true,0).length,3);
for (const other of [item,[...item]]) assert.equal(exercise(item,[other],true,0).length,3);
for (const invalid of [null,[],[...item.slice(0,4),'어른 관람료는 300원, 어린이 관람료는 0원',
  'fees of 200 won for adults and 0 won for children',...item.slice(6)]]) {
  assert.deepEqual(exercise(invalid,[],true,0),[]);
}
console.log('Museum expeditions',stats);
