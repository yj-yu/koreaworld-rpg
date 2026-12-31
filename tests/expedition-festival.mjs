import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../public/journey/local-quiz/expedition/festival.js';
import { provinces } from '../public/journey/local-quiz/load.js';

const base = new URL('../public/journey/local-quiz/',import.meta.url);
function play(rows,cityId,n,en=true) {
  const random = () => (n = n * 16807 % 2147483647) / 2147483647;
  return build({row:null,rows,cityId,en,random});
}
const orders = ['ABC','ACB','BAC','BCA','CAB','CBA'];
const pairs = ['A + B','A + C','B + C'];
const unique = (list,card) => assert.deepEqual(list,[card.correct],card.question);
function checkOrder(cards) {
  const [,a,b] = /([ABC]) presents immediately before ([ABC])/.exec(cards[1].question);
  const [,c,end] = /([ABC]) cannot (open|close)/.exec(cards[1].question);
  const solutions = orders.filter(s=>s.includes(a+b) && s.at(end==='open' ? 0 : -1)!==c);
  unique(solutions.map(s=>[...s].join(' → ')),cards[1]);
  const [,moving,slot] = /move ([ABC]) to the slot of ([ABC])/.exec(cards[2].question);
  const original = solutions[0];
  assert.ok(cards[2].question.includes(cards[1].correct));
  const shifted = orders.filter(s => s.indexOf(moving) === original.indexOf(slot) &&
    s.replace(moving,'') === original.replace(moving,''));
  unique(shifted.map(s=>[...s].join(' → ')),cards[2]);
}
function checkShifts(card) {
  const times = {};
  for (const [,id,h,m,hh,mm] of card.question.matchAll(/([ABC]) (\d+):(\d+) ~ (\d+):(\d+)/g)) {
    times[id] = [Number(h)*60+Number(m),Number(hh)*60+Number(mm)];
  }
  assert.equal(Object.keys(times).length,3);
  unique(pairs.filter(p => {
    const [a,b] = p.split(' + ').map(l => times[l]);
    return a[1] <= b[0] || b[1] <= a[0];
  }),card);
}
function checkSupplies(card) {
  const budget = Number(/up to (\d+) points/.exec(card.question)[1]);
  const booths = {};
  for (const [,id,cost,seats] of card.question.matchAll(/([ABC]) costs (\d+) for (\d+) seats/g)) {
    booths[id] = {cost:Number(cost),seats:Number(seats)};
  }
  const alternatives = pairs.map(pair => {
    const [a,b] = pair.split(' + ').map(id=>booths[id]);
    return {pair,cost:a.cost+b.cost,seats:a.seats+b.seats};
  });
  const viable = alternatives.filter(p=>p.cost<=budget);
  assert.equal(viable.length,2);
  const best = Math.max(...viable.map(p=>p.seats));
  unique(viable.filter(p=>p.seats===best).map(p=>p.pair),card);
}

const cities = new Set(), openings = new Set(), winners = new Set();
for(const {id} of provinces) {
  const rows = ['packs','extra'].flatMap(deck =>
    JSON.parse(readFileSync(new URL(deck+'/'+id+'.json',base))).map(r=>Object.freeze(r)));
  Object.freeze(rows);
  for(const city of new Set(rows.map(r=>r[0]))) {
    const local = rows.filter(r=>r[0]===city);
    for(const seed of [1,98765,413,792032,153321,2073451,3,7,11,19,43,53,97,199,997,2027]) {
      const cards = play(rows,city,seed);
      assert.equal(cards.length,5,city);
      assert.deepEqual(play(rows,city,seed),cards);
      assert.deepEqual(play(local,city,seed),cards);
      const ko = play(rows,city,seed,false);
      assert.doesNotMatch(JSON.stringify(cards),/[가-힣]/);
      assert.deepEqual(cards.map(c=>c.correct),ko.map(c=>c.correct));
      for(const c of [...cards,...ko]) {
        assert.ok(c.question && c.why);
        assert.equal(c.wrong.length,2);
        assert.equal(new Set([c.correct,...c.wrong]).size,3);
      }
      const at = cards[0].correct;
      const matches = local.filter(r => cards[0].question.includes(at+': '+r[3]) &&
        ko[0].question.includes(at+': '+r[2]) && cards[0].why.includes(r[5]) && ko[0].why.includes(r[4]));
      assert.equal(matches.length,1,city);
      checkOrder(cards);
      checkShifts(cards[3]);
      checkSupplies(cards[4]);
      openings.add(cards[1].correct);
      winners.add(cards[4].correct);
      cities.add(city);
    }
  }
}
assert.equal(openings.size,6);
assert.equal(winners.size,3);
assert.equal(cities.size,153);

const a = ['town','museum','첫 전시','First','전시','Exhibition','15017323','ref'];
const b = ['town','museum','둘째 전시','Second','전시','Exhibition','15017323','ref2'];
for (const invalid of [null,[],[a],[a,a],[a,[...b.slice(0,7),'ref']],[a,['outside',...b.slice(1)]],
  [a,[...b.slice(0,3),' FIRST ',...b.slice(4)]],[a,[...b.slice(0,6),'15012894','ref2']]]) {
  assert.deepEqual(play(invalid,'town',1),[]);
}
const paired = play([a,b],'town',123);
assert.equal(paired.length,5);
assert.match(paired[0].question,/Festival desk/);
assert.ok(paired[0].question.includes('“First”')||paired[0].question.includes('“Second”'));
console.log('Festival planning in',cities.size,'districts');
