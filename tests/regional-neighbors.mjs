import assert from 'node:assert/strict';
import { createNeighbors } from '../public/npc/neighbors.js';

const region = { id: 'busan', opening: '오늘 장은 어때요?', reply: '바쁘네요.', food: '밀면', errand: '장터 방문' };
const sim = createNeighbors();
const meet = (a, b, day, economy) => sim.meet(a, b, day, region, economy);
assert.equal(meet('a', 'a', 1), null);
assert.deepEqual(meet('a', 'b', 1).lines, [region.opening, region.reply]);
assert.equal(meet('b', 'a', 1), null);
assert.equal(meet('a', 'b', 2).action, 'walk');
assert.equal(meet('b', 'a', 3).action, 'meal');
assert.match(meet('a', 'c', 5, { price: 1 }).lines[0], /올랐/);
const saved = sim.save();
sim.load(JSON.parse(JSON.stringify(saved)));
assert.deepEqual(sim.save(), saved);
const relayed = meet('d', 'c', 5);
assert.match(relayed.lines[1], /물가/);
assert.equal(relayed.otherFirst, true, 'the listener answers after the news');
assert.equal(meet('d', 'e', 5).lines[0], region.opening);
assert.equal(sim.meet('c','f',5,{...region,id:'jeju'}).lines[0], region.opening);
assert.equal(meet('a', 'b', 6).action, null);
let bond = () => sim.save().bonds.find(([k]) => k === '["a","b"]')[1];
assert.equal(bond().conflict, true);
assert.ok(bond().envy > 0);
assert.equal(meet('a', 'b', 7).action, 'walk');
assert.equal(bond().envy, 0);
assert.equal(bond().conflict, false);
assert.equal(meet('c', 'g', 9).lines[0], region.opening);
assert.match(meet('h','i',9,{ jobs:-1 }).lines[0], /일자리/);
assert.match(meet('j','k',9,{ sales:1 }).lines[0], /매상/);
assert.equal(meet('l','m',9,{ price:NaN, sales:0 }).quest, region.errand);
for (let i=0; i<500; i++) meet('x'+i, 'y'+i, 10, { jobs:1 });
assert.equal(sim.save().bonds.length, 256);
assert.equal(sim.save().news.length, 192);
sim.load({version:1, bonds:[null, ['x', {}]], news:[[], null]});
assert.deepEqual(sim.save(), {version:1, bonds:[], news:[]});
// The pair key sorts the IDs. Neither the resident who approached nor
// the order in which the two models loaded tells us whose feelings were hurt.
for (const teller of ['a','b']) for (const left of ['a','b']) for (const next of ['a','b']) {
  const pair = createNeighbors();
  const other = id => id === 'a' ? 'b' : 'a';
  const talk = (lead,day,preview) => {
    const people = [lead,other(lead)];
    const m = pair.meet(...people,day,region,undefined,preview);
    const i = +m.otherFirst;
    return [people[i],m.lines[i],people[1-i],m.lines[1-i]];
  };
  for (const day of [1,2,3]) talk('a',day);
  pair.meet(teller,'c',5,region,{price:1});
  const [hurt,complaint,source,why] = talk(left,6);
  assert.equal(hurt,other(teller));
  assert.equal(source,teller);
  assert.match(complaint,/나만 몰랐/);
  assert.match(why,/못 봐서/);
  const saved = pair.save();
  pair.load(structuredClone(saved));
  const preview = talk(next,7,true);
  assert.equal(preview[0],hurt);
  assert.match(preview[1],/서운한 소리/);
  assert.equal(preview[2],teller);
  assert.match(preview[3],/연락 못/);
  assert.deepEqual(pair.save(),saved,'an interrupted apology must be retriable');
  assert.deepEqual(talk(next,7),preview);
  assert.ok(!pair.save().bonds.some(([,v]) => 'hurtLow' in v));
  for (const bad of [undefined,0,'true']) {
    saved.bonds.find(([,v])=>v.conflict)[1].hurtLow = bad;
    pair.load(saved);
    const lines = talk(next,7);
    assert.match(lines[1],/둘 다/);
    assert.doesNotMatch(lines[3],/연락 못/);
    assert.equal(pair.friendship('a','b',7),'madeUp');
  }
}
console.log('Regional neighbor meetings passed');
