import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../public/journey/local-quiz/expedition/library.js';
import { provinces } from '../public/journey/local-quiz/load.js';

const base = new URL('../public/journey/local-quiz/',import.meta.url);
const n = text => Number(text.replace(/\D/g,''));
const simulate = (row, values, en) => {
  let i = 0;
  return build({row, en, random: () => values[i++] ?? 0});
};
const sample = (books,seats) => ['town','library','자료실','Room',
  `도서 ${books}권과 열람 좌석 ${seats}석`,
  `With ${books} books and ${seats} reading seats.`, '15013109','id'];
let total = 0;
for (const {id} of provinces) for (const deck of ['packs','extra']) {
  const rows = JSON.parse(readFileSync(new URL(deck + '/' + id + '.json',base)));
  for (const row of rows.filter(r => r[1] === 'library')) {
    const [,books,seats] = / ([\d,]+) books and ([\d,]+) reading seats/.exec(row[5]).map(n);
    const frozen = Object.freeze(row);
    for (const v of [0,.25,.7,.9999]) {
      const sequence = Array(6).fill(v);
      const ko = simulate(frozen,sequence,false);
      const en = simulate(frozen,sequence,true);
      assert.equal(en.length,4,row[2]);
      assert.deepEqual(en.map(s => n(s.correct)),ko.map(s => n(s.correct)));
      assert.doesNotMatch(JSON.stringify(en),/[가-힣]/);
      for (const {question,correct,wrong,why} of [...ko,...en]) {
        assert.ok(question && why);
        assert.equal(wrong.length,2);
        assert.equal(new Set([correct,...wrong]).size,3);
      }
      const [teams,items,loads,last] = en.map(s => n(s.correct));
      const group = 3 + Math.floor(v*4);
      const available = seats - 1 - Math.floor(v*Math.floor(seats/3));
      assert.ok(teams*group <= available && (teams+1)*group > available);
      if (v < .5) {
        const size = 2 + Math.floor(v*4);
        const capacity = 6 + Math.floor(v*7);
        assert.equal(items,Math.min(teams*size,books));
        assert.ok(loads*capacity >= items && (loads-1)*capacity < items);
        const display = 1 + Math.floor(v*(size-1));
        assert.equal(items-last,display*Math.floor(items/size));
      } else {
        const size = [10,20,25][Math.floor(v*3)];
        assert.equal(items*size + books%size,books);
        assert.ok(loads*teams >= items && (loads-1)*teams < items);
        const pause = 2 + Math.floor(v*3);
        const perRound = 2 + Math.floor(v*4);
        let elapsed = 0;
        for (let i=1;i<=loads;i++) {
          elapsed += perRound;
          if (i < loads && i%pause === 0) elapsed += 5;
        }
        assert.equal(last,elapsed);
      }
    }
    total++;
  }
}
assert.ok(total >= 153);
// A short collection leaves one loose book after 33 three-book sets.
assert.deepEqual(simulate(sample(100,300),[0,0,0,.25,0,0],true).map(s=>n(s.correct)),[99,100,17,67]);
// Four rounds, two minutes each. No break after the final round.
assert.deepEqual(simulate(sample(200,16),[.9,0,0,0,0,0],true).map(s=>n(s.correct)),[5,20,4,13]);
for (const row of [sample('1,,000',100),sample(0,30),sample(100,0),sample(100,15),null]) {
  assert.deepEqual(simulate(row,[],true),[]);
}
const inconsistent = sample(100,100);
inconsistent[4] = '도서 101권과 열람 좌석 100석';
assert.deepEqual(simulate(inconsistent,[],true),[]);
console.log('Book clubs and inventory checks',total);
