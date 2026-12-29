import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { districtOf, districtNotes } from '../public/countryside/harbour/records.js';
import { attempt, questions } from '../public/countryside/harbour/questions.js';
import { createSpots } from '../public/countryside/harbour/spots.js';

const raw = readFileSync('public/data/country/fishing-survey.json');
const data = JSON.parse(raw);
assert(gzipSync(raw).length < 4000);
const spots = createSpots(JSON.parse(readFileSync('public/data/country/harbours.json')));
const all = spots.near(0,0,9e5);
const districts = new Set(all.map(spot => districtOf(spot.county)));
const covered = all.filter(spot => Object.hasOwn(data.districts,districtOf(spot.county)));
assert.equal(covered.length,9624);
assert.equal(covered.filter(spot => spot.port).length,1155);
const entries = Object.keys(data.districts);
assert.equal(entries.length,62);
assert.equal(entries.filter(area => area.endsWith('군')).length,28);
assert.equal(districtOf('경북 포항시 북구'),'경북 포항시');
assert.equal(districtOf('경남 창원시 진해구'),'경남 창원시');
assert.notEqual(districtOf('강원 고성군'),districtOf('경남 고성군'));
assert.equal(districtNotes(data,'인천 연수구',false),null);

for (const english of [false,true]) {
  let records = 0, examples = 0;
  for (const area of entries) {
    assert(districts.has(area));
    const notes = districtNotes(data,area,english);
    records += notes.count;
    examples += notes.examples.reduce((sum,item) => sum+item.n,0);
    for (const item of [...notes.categories,...notes.examples]) {
      assert.equal(/[가-힣]/.test(item.label),!english);
      assert(item.n > 0);
    }
    assert.equal(notes.districts.length,2);
    assert.equal(notes.districts[0].label,area);
    const peer = notes.districts[1];
    const other = districtNotes(data,peer.label,english);
    assert.equal(other.categories.find(row => row.label === notes.categories[0].label).n,peer.n);
    const rounds = questions(notes);
    assert(rounds.length > 0 && rounds.length <= 4);
    const quiz = attempt(rounds);
    let i = 0;
    for (const round of rounds) {
      assert(round.choices[round.answer].n > round.choices[1-round.answer].n);
      assert.equal(quiz.answer(round,2),null);
      assert.equal(quiz.answer(round,round.answer).correct,++i);
      assert.equal(quiz.answer(round,round.answer),null);
    }
    const miss = attempt(rounds).answer(rounds[0],1-rounds[0].answer);
    assert.equal(miss.correct,0);
    assert.equal(miss.ok,false);
  }
  assert.equal(records,14856);
  assert.equal(examples,5505);
}
const area = '전남 완도군';
assert.equal(districtNotes(data,area,true).count,1600);
const bad = change => {
  const copy = structuredClone(data);
  change(copy.districts[area]);
  assert.throws(() => districtNotes(copy,area,false));
};
bad(row => row[0][0] = -1);
bad(row => row[1][0]++);
bad(row => row[2].push(row[2][0]));
bad(row => row[2][0][0] = 99);
bad(row => row[2][0][1] = 20000);
console.log('Fishing notes, district totals, bilingual examples and quiz attempts passed');
