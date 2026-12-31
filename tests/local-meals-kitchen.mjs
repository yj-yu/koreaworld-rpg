import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { menu, pageUrl } from '../public/journey/meals/menu.js';
import { shifts } from '../public/journey/meals/kitchen/shifts.js';
import { tariffs, recipes, bill } from '../public/journey/meals/kitchen/recipes.js';
import {
  openShift, step, restriction, report, busyUntil, marketOpen
} from '../public/journey/meals/kitchen/service.js';

const wait = { type:'wait' };
const cook = (id,count=1) => ({ type:'cook',id,count });
function buy(state,...items) {
  const index = state.market.findIndex(b => b.items.join() === items.join());
  assert(index >= 0,items.join());
  return { type:'buy',index };
}
const menuRows = menu(JSON.parse(readFileSync(pageUrl('jg1'),'utf8')),'jg1');
const prices = tariffs(menuRows);
const testShift = (orders,extra) => openShift({
  orders: orders.map(([arrive,due,...meals]) => ({ arrive,due,meals })),
  ...extra
},prices);

assert.equal(prices.reference,(menuRows[13].price + menuRows[14].price)/2);
assert.deepEqual(prices,tariffs([...menuRows].reverse()));
assert.equal(tariffs([{price:8000}]).selling.roll,recipes.roll.price);
for (const bad of [[],[{price:0}],[{price:NaN}],[{price:'500'}],[{price:999999}]]) {
  assert.throws(() => tariffs(bad));
}

// Every scenario has at least one full-service schedule with no food waste,
// no excess ingredients, and enough remaining cash. The checks replay commands
// rather than setting the kitchen clock or injecting prepared dishes.
const paths = [
  'soup2 roll roll',
  'roll noodle2 roll noodle wait',
  'pancake2 soup bibim omelet roll',
  'omelet roll omelet roll roll roll soup bibim',
  'egg+egg omelet soup2 omelet roll bibim',
  'omelet soup pancake roll noodle bibim',
  'rice+greens+stock soup roll pancake bibim noodle2 roll',
  'soup2 pancake2 roll noodle omelet bibim',
  'noodles+dough roll egg+egg soup bibim pancake noodle roll omelet2 wait',
  'greens+greens soup2 pancake roll bibim rice+egg+noodles omelet2 noodle2 roll bibim'
];

function checkSchedule(shift,plan,rate) {
  const root = openShift(shift,rate);
  let current = root;
  for (const move of plan.split(' ')) {
    const command = move === 'wait' ? wait : move.includes('+') ? buy(current,...move.split('+')) :
      cook(move.replace(/2$/,''),move.endsWith('2') ? 2 : 1);
    const before = structuredClone(current);
    assert.equal(restriction(current,command),undefined,shift.title+' '+move);
    const next = step(current,command);
    assert.deepEqual(current,before,'undo must restore the entire state');
    assert.equal(next.time,current.time+1);
    assert.equal(next.journal.length,next.time);
    assert.ok(next.cash >= 0 && Object.values(next.stock).every(n => n >= 0));
    assert.equal(next.pending.length + next.served.length + next.missed.length, shift.orders.length);
    current = next;
  }

  assert.equal(report(current).perfect,true,shift.title);
  assert.equal(current.served.length,shift.orders.length);
  for (const { order, at } of current.served) {
    assert.ok(order.arrive <= at && at <= order.due);
  }
  const dishes = shift.orders.flatMap(o => o.meals);
  const foodCost = bill(dishes.flatMap(id => recipes[id].uses));
  const deliveries = current.journal.filter(t => t.command.type === 'buy').length;
  assert.equal(current.spent,foodCost+deliveries*500);
  assert.equal(current.income,dishes.reduce((sum,id) => sum+rate.selling[id],0));
  assert.equal(report(current).margin,current.income-current.spent);
  assert.strictEqual(step(current,wait),current);
  const actions = JSON.parse(JSON.stringify(current.journal.map(t => t.command)));
  assert.deepEqual(actions.reduce(step,root),current);
}

assert.equal(shifts.length,paths.length);
for (const [i,shift] of shifts.entries()) {
  for (const rate of [prices,tariffs([{price:500}]),tariffs([{price:160000}])]) {
    checkSchedule(shift,paths[i],rate);
  }
}

// A busy station is exclusive, not a global lock. Invalid commands never
// consume the customer's patience, stock, or the caller's undo history.
const opening = openShift(shifts[0],prices);
const simmer = step(opening,cook('soup'));
assert.equal(busyUntil(simmer,'pot'),2);
assert.equal(restriction(simmer,cook('soup')),'busy');
assert.equal(restriction(simmer,cook('roll')),undefined);
for (const bad of [null,{},cook('roll',2),cook('roll',0),cook('roll',0.5),cook('constructor'),
  cook('noodle'),cook('soup'),{ type:'buy',index:-1 },{ type:'buy',index:0 }]) {
  assert.strictEqual(step(simmer,bad),simmer);
}
const almost = [wait,wait,wait].reduce(step,opening);
assert.equal(restriction(almost,cook('soup')),'late');
const missed = step(almost,wait);
assert.equal(missed.missed.length,2);
assert.equal(missed.income,0);
assert.equal(report(missed).complete,false);

// A complete later table can take the first serving. If both are ready, use
// the earlier deadline even if the ticket number is larger.
const partial = testShift([[1,2,'roll','soup'],[1,3,'roll']]);
const skipped = step(partial,cook('roll'));
assert.equal(skipped.served[0].order.index,1);
assert.equal(skipped.pending.length,1);
const urgent = testShift([[1,4,'roll'],[1,2,'roll']]);
assert.equal(step(urgent,cook('roll')).served[0].order.index,1);
const tie = testShift([[1,2,'roll'],[1,2,'roll']]);
assert.equal(step(tie,cook('roll')).served[0].order.index,0);

// Food that reaches its last bell is valid for service that same bell.
for (const id of Object.keys(recipes)) {
  const { time, hold } = recipes[id];
  const last = time+hold;
  const advance = arrival => {
    let s = step(testShift([[arrival,arrival,id]]),cook(id));
    while (!s.closed) s = step(s,wait);
    return s;
  };
  assert.ok(report(advance(last)).perfect);
  const late = advance(last+1);
  assert.equal(late.expired.length,1);
  assert.equal(late.missed.length,1);
}

// Shopping is charged in advance. A sale does not refill the delivery purse.
const shortage = openShift(shifts[4],prices);
const basket = buy(shortage,'egg','egg');
assert.equal(restriction(step(shortage,cook('omelet',2)),cook('soup',2)),'short');
const restocked = step(shortage,basket);
assert.equal(restocked.cash,500);
assert.equal(restocked.stock.egg,shortage.stock.egg+2);
assert.equal(restriction(restocked,basket),'cash');
const blocked = [wait,wait].reduce(step,openShift(shifts[6],prices));
assert.equal(marketOpen(blocked),false);
assert.equal(restriction(blocked,buy(blocked,'rice')),'market');
assert.equal(marketOpen([wait,wait,wait,wait].reduce(step,blocked)),true);
const excess = testShift([[2,2,'roll']],{cash:1500});
const leftovers = step(step(excess,buy(excess,'rice')),cook('roll'));
assert.ok(report(leftovers).complete);
assert.equal(report(leftovers).unused,1);
assert.equal(report(leftovers).perfect,false);
assert.throws(() => testShift([[1,1,'roll']],{short:{rice:2}}));
