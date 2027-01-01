import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { areas } from '../public/journey/meals/areas.js';
import { menu,pageUrl } from '../public/journey/meals/menu.js';
import { bill,lessons,order } from '../public/journey/meals/orders.js';
import { lunchClub } from '../public/journey/meals/lunch-club.js';

const rowsFor = key => menu(JSON.parse(readFileSync(pageUrl(key))), key);

// A separate brute-force oracle uses bit masks, including every alternate
// answer. It knows only the instructions shown to the player.
function solve({options,count,rule,goal,cash}) {
  const choices = [];
  for (let bits=1; bits < 2**options.length; ++bits) {
    const ids = options.map((_,i) => i).filter(i => bits & (1<<i));
    if (ids.length !== count) continue;
    const prices = ids.map(i => options[i].price).sort((a,b)=>a-b);
    const total = prices.reduce((a,b)=>a+b,0);
    const difference = prices.at(-1)-prices[0];
    const shops = new Set(ids.map(i => options[i].name)).size;
    choices.push({ids,total,difference,prices,shops});
  }
  const smallest = Math.min(...choices.map(c => c.difference));
  const nearest = Math.max(...choices.map(c => c.total <= cash ? c.total : 0));
  function accept({prices,total,difference,shops}) {
    switch (rule) {
      case 'exact': case 'table': return total === goal;
      case 'gap': case 'spread': return difference === goal;
      case 'twoShops': return shops === 2 && total === goal;
      case 'envelope': return total === nearest;
      case 'change': return cash-total === cash-goal && cash>total;
      case 'doubleLow': return 2*prices[0]+prices[1] === goal;
      case 'doubleHigh': return prices[0]+2*prices[1] === goal;
      case 'closest': return difference === smallest;
      case 'guest': return prices[0]+prices[1] === goal;
      case 'topUp': return 2*prices[0]+prices[1]+prices[2] === goal;
      default: assert.fail(rule);
    }
  }
  return { choices, answers:choices.filter(accept).map(c => c.ids) };
}

function validateDistrict(rows, random) {
  for (const lesson of lessons) {
    const plan = order(rows,lesson,random);
    assert.ok(plan.options.every(item => rows.includes(item)));
    assert.equal(new Set(plan.options).size,Math.min(6,rows.length));
    assert.equal(plan.count,lessons.indexOf(lesson) < 8 ? 2 : 3);
    const {choices,answers} = solve(plan);
    assert.ok(answers.length > 0 && answers.length < choices.length);
    const key = list => list.map(ids => ids.join(',')).sort();
    assert.deepEqual(key(plan.answers),key(answers));
    for (const choice of choices) {
      const receipt = bill(plan,new Set(choice.ids.slice().reverse()));
      assert.equal(receipt.result === 'won', answers.includes(choice.ids));
    }
  }
}

// Full district sweeps run directly. The ordinary local-meals suite also
// exercises a representative large and small menu without a second sweep.
export function playThrough(rows) {
  const game = lunchClub(rows,()=>0.4);
  const missed = [];
  assert.ok(!game.retry());
  for (let i=0; i<lessons.length; ++i) {
    assert.ok(!game.advance());
    const round = game.snapshot();
    assert.equal(round.position,i+1);
    assert.ok(!round.review);
    const {answers,choices} = solve(round);
    assert.ok(!game.toggle(-1));
    assert.ok(!game.toggle(0.5));
    assert.ok(!game.toggle(round.options.length));
    round.selected.add(0);
    round.result.result = 'won';
    assert.equal(game.snapshot().selected.size,0);
    assert.ok(!game.advance());
    if (i % 3 === 0) {
      missed.push(round);
      const wrong = choices.find(c => !answers.includes(c.ids));
      for (const id of wrong.ids) game.toggle(id);
      assert.equal(game.snapshot().attempts,1);
      assert.ok(!game.snapshot().won);
      for (const id of wrong.ids) game.toggle(id);
    }
    if (i % 3 === 1) {
      missed.push(round);
      game.toggle(answers[0][0]);
      assert.ok(game.canHint());
      assert.ok(game.hint());
      while (game.canHint()) assert.ok(game.hint());
      assert.ok(!game.hint());
      assert.equal(game.snapshot().selected.size,round.count-1);
    }
    const picked = game.snapshot().selected;
    const ids = answers.find(list => [...picked].every(id => list.includes(id)));
    for (const id of ids) if (!picked.has(id)) assert.ok(game.toggle(id));
    assert.ok(game.snapshot().won);
    assert.ok(!game.toggle(0));
    assert.ok(!game.hint());
    assert.ok(game.advance());
  }
  assert.equal(game.snapshot(),null);
  assert.equal(game.summary().clean,4);
  assert.equal(game.summary().solved,12);
  assert.equal(game.summary().attempts,16);
  assert.equal(game.summary().missed,8);
  const result = game.summary();
  assert.ok(game.retry());
  for (const original of missed) {
    const round = game.snapshot();
    assert.ok(round.review);
    assert.deepEqual(round.options,original.options);
    assert.equal(round.goal,original.goal);
    assert.equal(round.rule,original.rule);
    assert.equal(round.attempts,0);
    for (const id of solve(round).answers[0]) game.toggle(id);
    assert.ok(game.advance());
  }
  assert.deepEqual(game.summary(),{...result,review:true});
  assert.ok(!game.advance() && !game.toggle(0) && !game.retry() && !game.hint());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let count = 0;
  let seed = 83;
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/2**32);
  for (const [,,,districts] of areas) for (const [key] of districts) {
    const rows = rowsFor(key);
    for (const draw of [()=>0,()=>0.999999,random]) validateDistrict(rows,draw);
    playThrough(rows);
    count++;
  }
  assert.equal(count,205);
  console.log('Verified lunch club orders, replay and scoring in',count,'districts');
}
