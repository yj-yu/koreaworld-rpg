import assert from 'node:assert/strict';
import {recipes,flavour} from '../public/journey/fair/kitchen/pantry.js';
import {bill,market,meets,menuAdvice} from '../public/journey/fair/kitchen/menu.js';
import {ticketsFor,simulate,schedules,nextStep} from '../public/journey/fair/kitchen/stove.js';
import {requests,handover,bestService} from '../public/journey/fair/kitchen/counter.js';
import {cart,load,plan} from '../public/journey/fair/kitchen/crates.js';

assert.equal(new Set(recipes.flat().map(d=>d.id)).size,40);
for (const card of recipes.flat()) {
  assert.match(card.name[0],/[가-힣]/);
  assert.doesNotMatch(card.name[1],/[가-힣]/);
  assert(card.cost>0 && card.prep>0 && card.heat>0);
}
assert.notEqual(flavour(5,'서울',1),flavour(5,'부산',1));
assert.notEqual(flavour(5,'서울',1),flavour(5,'서울',2));

let checks=0, schedulesTested=0, tripsTested=0, repairs=0;
const menus=new Set();
for (let month=1;month<=12;month++) for (let level=1;level<=3;level++) {
  const seed=flavour(12345*month,'부산',month);
  const plan=market(seed,level,month);
  assert.equal(plan.season,[3,3,0,0,0,1,1,1,2,2,2,3][month-1]);
  assert.deepEqual(plan,market(seed,level,month));
  assert.equal(plan.pairs.length,level+2);
  assert(plan.legal.length);
  for (const pair of plan.pairs) {
    assert.equal(pair.length,2);
    assert.equal(pair.filter(d=>d.special).length,1);
    assert.equal(pair.filter(d=>d.season===plan.season).length,1);
    assert.equal(pair[0].course,pair[1].course);
    assert.notEqual(pair[0].id,pair[1].id);
  }
  // Independent enumeration checks all four constraints, not just the
  // particular menu that generated a shift.
  const cost=[];
  for (let bits=0;bits<2**plan.pairs.length;bits++) {
    const picked=plan.pairs.map((pair,i)=>pair[bits>>i&1]);
    const sum=picked.reduce((n,c)=>n+c.cost,0);
    const legal=sum<=plan.budget && picked.reduce((n,c)=>n+c.prep,0)<=plan.time &&
      picked.filter(c=>c.special).length>=plan.fresh &&
      new Set(picked.map(c=>c.station)).size>=plan.variety;
    assert.equal(legal,meets(plan,picked));
    if (legal) cost.push(sum);
    // A hint must converge even starting with a fully invalid selection.
    for (let step=0;step<picked.length;step++) {
      const advice=menuAdvice(plan,picked);
      if (!advice) break;
      if (advice.replacing) repairs++;
      picked[advice.row]=advice.card;
    }
    assert(meets(plan,picked));
    assert.equal(bill(picked).cost,plan.minimum);
    assert.equal(menuAdvice(plan,picked),null);
    checks++;
  }
  assert.equal(Math.min(...cost),plan.minimum);
  assert.equal(cost.length,plan.legal.length);
  assert(!meets(plan,plan.pairs.map(()=>null)));
  const menu=plan.legal[(month+level)%plan.legal.length];
  menus.add(menu.map(d=>d.id).join());
  const tickets=ticketsFor(seed,level,menu);
  assert.equal(tickets.length,menu.length+2);
  assert.throws(()=>simulate(tickets,[0,0]));
  assert.throws(()=>simulate(tickets,[tickets.length]));
  const answer=schedules(tickets);
  assert(answer.paths.length);

  // Simulate all ticket permutations without using the production scheduler.
  const valid=[];
  const prefix=[];
  function visit() {
    if (prefix.length<tickets.length) {
      for (const {id} of tickets) {
        if (prefix.includes(id)) continue;
        prefix.push(id);
        visit();
        prefix.pop();
      }
      return;
    }
    schedulesTested++;
    const equipment=[0,0,0,0];
    let prep=0;
    for (const i of prefix) {
      const {dish:d,due}=tickets[i];
      prep+=d.prep;
      equipment[d.station]=Math.max(prep,equipment[d.station])+d.heat;
      if (equipment[d.station]>due) return;
    }
    valid.push(Math.max(...equipment));
  }
  visit();
  assert.equal(Math.min(...valid),answer.best);
  const sequence=answer.paths[0];
  const record=simulate(tickets,sequence);
  assert.equal(record.late,0);
  assert.equal(record.finish,answer.best);
  for (let i=0;i<sequence.length;i++) {
    const tip=nextStep(answer.paths,sequence.slice(0,i));
    assert.equal(tip.next,sequence[i]);
  }
  assert.equal(nextStep(answer.paths,sequence),null);
  assert.deepEqual(nextStep([sequence],[99,100]),{undo:2});

  const cooked=sequence.map(i=>tickets[i].dish);
  const rush=requests(seed,level,menu,cooked);
  assert.equal(rush.queue.length,cooked.length);
  assert.equal(rush.inventory.reduce((a,b)=>a+b),cooked.length);
  const match=bestService(rush);
  assert(match.paths.length);
  const serving=handover(rush,match.paths[0]);
  assert(!serving.stuck && !serving.next);
  assert(serving.stock.every(n=>n===0));
  assert.equal(serving.tips,match.best);
  assert.throws(()=>handover(rush,[99]));
  // Verify optimum with an independent inventory state search.
  function value(i,stock) {
    if (i===rush.queue.length) return 0;
    const options=rush.queue[i].options;
    return Math.max(...options.map((id,rank)=>{
      if (!stock[id]) return -Infinity;
      const next=stock.slice();
      next[id]--;
      return options.length-rank+value(i+1,next);
    }));
  }
  assert.equal(value(0,rush.inventory),match.best);

  const trip=cart(seed,level,menu,serving.receipts);
  assert.equal(trip.goods.length,cooked.length+level-1);
  assert.throws(()=>load(trip,[2]));
  testTrip(trip);
}

function testTrip(trip) {
  const optimum=plan(trip);
  let cost=Infinity;
  for (let bits=0;bits<2**trip.goods.length;bits++) {
    const sides=trip.sides.slice();
    let total=0;
    let blocked=false;
    const actions=[];
    for (const [i,item] of trip.goods.entries()) {
      const side=bits>>i&1;
      actions.push(side);
      sides[side]+=item.weight;
      const gap=Math.abs(sides[0]-sides[1]);
      if (gap>trip.limit || Math.max(...sides)>trip.capacity) blocked=true;
      total+=gap;
    }
    const actual=load(trip,actions);
    assert.equal(actual.complete,!blocked);
    assert.equal(actual.effort,total);
    if (!blocked) cost=Math.min(cost,total);
    tripsTested++;
  }
  assert(Number.isFinite(cost));
  assert.equal(cost,optimum.best);
  assert(load(trip,optimum.paths[0]).complete);
}

assert(menus.size>=24);
assert(repairs>0);
const two={inventory:[1,1],menu:['A','B'],queue:[{options:[0,1]},{options:[0]}]};
assert(handover(two,[0]).stuck);
assert.deepEqual(bestService(two).paths,[[1,0]]);
assert.throws(()=>handover(two,[0,0]));
assert.deepEqual(nextStep([[2,1,0],[0,1,2]],[0,2,1]),{undo:2});
assert.equal(load({goods:[{weight:4},{weight:4}],sides:[1,1],capacity:6,limit:3},[0,1]).complete,false);
console.log({checks,repairs,schedulesTested,tripsTested});
