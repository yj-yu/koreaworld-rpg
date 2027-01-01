import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { validate } from '../public/countryside/town/yard-records.js';
import { dispatchDeck, checkDispatch, jobs } from '../public/countryside/town/yard-dispatch.js';
import { practice } from '../public/countryside/town/yard-practice.js';

// Compute every legal order from the quantities, dates and distances
// displayed on the cards, independently of the game's scoring functions.
function reference({cards,columns,minimum,size,task}) {
  const results = [];
  for (let mask=1; mask<16; mask++) {
    const ids = [0,1,2,3].filter(i=>mask & (1<<i));
    if (ids.length!==size) continue;
    const selected = ids.map(i=>cards[i]);
    const surplus = minimum.map((n,i)=>selected.reduce((a,row)=>a+row.stock[columns[i]],-n));
    let cost;
    switch (task) {
      case 'near': cost=selected.reduce((a,row)=>a+row.metres,0); break;
      case 'spare': cost=surplus.reduce((a,b)=>a+b,0); break;
      case 'reserve': cost=-Math.min(...surplus); break;
      case 'recent': cost=-Math.min(...selected.map(row=>Date.parse(row.date))); break;
      default: assert.fail(task);
    }
    results.push({ids,feasible:surplus.every(n=>n>=0),cost});
  }
  const valid = results.filter(r=>r.feasible);
  assert.ok(new Set(valid.map(r=>r.cost)).size>1);
  const best = Math.min(...valid.map(r=>r.cost));
  return results.map(r=>({...r,correct:r.feasible && r.cost===best}));
}

function checkOrders(rows, place, random) {
  const deck = dispatchDeck(rows,place,random);
  assert.equal(deck.length,12);
  for (const [n,order] of deck.entries()) {
    const {cards,columns,size,task,minimum} = order;
    assert.deepEqual([task,columns.length,size],jobs[n]);
    assert.ok(minimum.every(v=>Number.isInteger(v) && v>0));
    assert.equal(new Set(columns).size,columns.length);
    assert.equal(new Set(cards.map(c=>c.x+','+c.z)).size,4);
    for (const card of cards) {
      assert.ok(card.x!==place.x || card.z!==place.z);
      const record=rows.find(([x,z])=>x===card.x && z===card.z);
      assert.equal(card.date,record[3]);
      assert.equal(card.area,record[2]);
      assert.equal(card.metres,Math.round(Math.hypot(record[0]-place.x,record[1]-place.z)));
      for (const i of columns) {
        assert.ok(Number.isInteger(card.stock[i]));
        assert.equal(card.stock[i],record[4][i]);
      }
    }
    for (const {ids,correct,feasible} of reference(order)) {
      const result=checkDispatch(order,ids.slice().reverse());
      assert.equal(result.correct,correct);
      assert.equal(result.complete,feasible);
    }
    for (const ids of [null,[],[0,0],[0,4],[-1],[4],[1.5],['0']]) {
      assert.equal(checkDispatch(order,ids),null);
    }
  }
}

export function testPractice(rows, place) {
  const run = practice(rows,place,()=>0);
  const missed = [];
  assert.ok(!run.next() && !run.retry());
  assert.ok(!run.pick(-1) && !run.pick('1') && !run.pick(4));
  assert.ok(!run.submit());
  for (let i=0;i<12;i++) {
    const {order,index} = run.current();
    assert.equal(index,i);
    assert.ok(!run.current().reply);
    assert.ok(run.pick(1));
    assert.ok(run.pick(1));
    assert.deepEqual(run.current().selected,[]);
    const want = i%2===0;
    const choice = reference(order).find(row=>row.correct===want);
    for (const id of choice.ids) assert.ok(run.pick(id));
    if (!want) missed.push(order);
    if (order.size===2) assert.ok(!run.pick([0,1,2,3].find(id=>!choice.ids.includes(id))));
    assert.ok(run.submit());
    assert.equal(run.current().reply.correct,want);
    assert.ok(!run.submit() && !run.pick(1) && !run.retry());
    assert.ok(run.next());
  }
  assert.equal(run.current().firstPass,6);
  assert.equal(run.current().missed,6);
  assert.ok(!run.submit() && !run.pick(0));
  assert.ok(run.retry());
  for (const original of missed) {
    const state = run.current();
    assert.ok(state.review);
    assert.equal(state.order,original);
    for (const id of original.answers[0]) run.pick(id);
    assert.ok(run.submit());
    assert.ok(run.current().reply.correct);
    assert.ok(run.next());
  }
  assert.equal(run.current().firstPass,6);
  assert.equal(run.current().missed,6);
  assert.ok(!run.retry());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const records = validate(JSON.parse(readFileSync('public/data/country/yard-records.json')));
  let seed = 5;
  const random = () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
  for (const [x,z] of records) {
    for (const draw of [()=>0,()=>.99999,random]) checkOrders(records,{x,z},draw);
    testPractice(records,{x,z});
  }
  assert.deepEqual(dispatchDeck([],{x:0,z:0}),[]);
  const split = records.map(([x,z,a,d])=>[x,z,a,d,['32+1',null,null,null,0,0,0,0]]);
  assert.deepEqual(dispatchDeck(split,{x:0,z:0}),[]);
  console.log('Checked 12 allocation challenges at all 210 yards with three draws per sign');
}
