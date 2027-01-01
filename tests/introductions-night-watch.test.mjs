import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { capitalIndex } from '../public/god/introductions/field-metro.js';
import { interchanges } from '../public/god/introductions/platform-hall.js';
import { nightTrip,nightRoutes } from '../public/god/introductions/night-network.js';
import { nightDispatch,rosters } from '../public/god/introductions/night-plan.js';
import { disruptions,delayedBoard,watchOffers,watchPlanner } from '../public/god/introductions/night-watch.js';
import { watchBook,watchCode,reviewWatch } from '../public/god/introductions/night-watch-book.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/'+key+'.json',import.meta.url)));
const routines = data('npc/routines');
const graph = cityGraph(data('npc/seoul-citizens').citizens,routines.rel,[],calendar(routines));
const network = capitalIndex(data('subway-stations'));
const routes = nightRoutes(network,interchanges(network));
const trip = nightTrip(graph,routes[0],0);
const planner = watchPlanner(trip);

test('each incident delays exactly one arrival without modifying the original timetable',() => {
  const before = JSON.stringify(trip);
  for (const board of trip.boards) {
    const events = disruptions(board);
    assert.equal(new Set(events.map(e => e.rider)).size,3);
    for (const [i,event] of events.entries()) {
      const changed = delayedBoard(board,i);
      for (const [j,job] of changed.jobs.entries()) {
        const expected = board.jobs[j].ready+(event.rider === j ? event.ticks : 0);
        assert.deepEqual(job,{...board.jobs[j],ready:expected});
      }
    }
    assert.equal(delayedBoard(board,3),null);
    assert.equal(delayedBoard(board,'0'),null);
  }
  assert.equal(JSON.stringify(trip),before);
});

test('the adaptive recommendation faces all 27 futures without seeing a delay before locking',() => {
  const result = [];
  const prefixes = new Map();
  for (let path = 0; path < 27; path++) {
    let branch = path;
    const moves = [];
    let paid = 0, delay = trip.delay;
    for (let i = 0; i < 3; i++) {
      const actions = planner.choices(moves,true);
      const best = actions[0];
      const prefix = moves.map(([,incident]) => incident).join('');
      if (!prefixes.has(prefix)) prefixes.set(prefix,best.text);
      assert.equal(prefixes.get(prefix),best.text);
      const incident = branch%3;
      branch = Math.floor(branch/3);
      const row = nightDispatch(delayedBoard(trip.boards[i],incident),delay,best.text);
      assert.equal(best.outcomes[incident].hold,row.hold);
      paid += row.hold;
      delay = row.carry;
      moves.push([best.text,incident]);
    }
    const final = planner.replay(moves,true);
    assert.equal(final.hold,paid);
    assert.equal(final.missed,0);
    assert.equal(paid+final.spared,planner.optimum().cap);
    result.push(paid);
  }
  assert.equal(prefixes.size,13);
  const { count,cap,total } = planner.optimum();
  assert.equal(count,result.length);
  assert.equal(cap,Math.max(...result));
  assert.equal(total,result.reduce((s,v) => s+v,0));
});

// Decision version of the game: can one roster keep all possible
// responses within the remaining budget? No scores from the planner
// are used, and every legal roster including empty queues is tried.
test('independent budget search proves the final two stations cannot improve their guarantee',() => {
  const initial = [['02.3',0]];
  const position = planner.replay(initial,true);
  const prices = new Map();
  function can(stage,delay,budget) {
    if (budget < 0) return false;
    if (stage === trip.boards.length) return true;
    const key = stage+'/'+delay;
    if (!prices.has(key)) {
      const variants = [0,1,2].map(i => delayedBoard(trip.boards[stage],i));
      prices.set(key,rosters(false).map(text =>
        variants.map(board => nightDispatch(board,delay,text))));
    }
    return prices.get(key).some(row => row.every(plan =>
      can(stage+1,plan.carry,budget-plan.hold)));
  }
  const actions = planner.choices(initial,true);
  assert.equal(actions.length,120);
  assert.ok(actions.every(a => !a.help));
  assert.ok(can(1,position.delay,actions[0].cap));
  assert.equal(can(1,position.delay,actions[0].cap-1),false);
  assert.ok(watchOffers(actions).every(o => !o.help));
});

test('computer targets the largest suffix cost and reports the exact cost of suboptimal play',() => {
  const book = watchBook(planner,false);
  assert.equal(watchCode(trip,book.view()),null);
  assert.equal(book.advice(-1),false);
  assert.ok(book.advice(0));
  assert.equal(book.advice(book.view().revision),false);
  for (let i = 0; i < 3; i++) {
    const before = book.view();
    assert.equal(before.phase,'plan');
    assert.equal(book.select(before.revision,'012.'),false);
    assert.ok(book.select(before.revision,'0123.'));
    assert.equal(book.lock(before.revision),false);
    assert.ok(book.lock(book.view().revision));
    const receipt = book.view();
    assert.equal(receipt.phase,'receipt');
    assert.equal(book.respond(receipt.revision,0),false);
    assert.ok(book.next(receipt.revision));
  }
  const end = book.view();
  assert.equal(end.phase,'end');
  assert.equal(end.record.spared,0);
  assert.equal(end.record.hold,end.target+end.record.missed);
  assert.equal(end.hints,1);
  for (const row of end.record.history) {
    assert.equal(row.card.outcomes[row.incident].cost,Math.max(...row.card.outcomes.map(x => x.cost)));
  }
  end.moves.length = 0;
  assert.equal(book.view().moves.length,3);
  assert.equal(book.next(end.revision),false);
});

test('pass-and-play does not expose forecasts at handoff and a stale click cannot select an incident',() => {
  const book = watchBook(planner,true);
  assert.equal(book.advice(0),false);
  assert.equal(book.reveal(0),false);
  assert.ok(book.select(0,'02.3'));
  for (let i = 0; i < 3; i++) {
    const turn = book.view();
    if (i) {
      assert.equal(turn.available,false);
      assert.equal(book.select(turn.revision,'02.3'),false);
    }
    assert.ok(book.lock(turn.revision));
    const pass = book.view();
    assert.deepEqual(Object.keys(pass).sort(),['paired','phase','revision','stage']);
    assert.equal(book.respond(pass.revision,0),false);
    assert.ok(book.reveal(pass.revision));
    const call = book.view();
    assert.equal(call.forecast,undefined);
    assert.equal(call.hint,undefined);
    assert.equal(book.cover(),true);
    assert.equal(book.cover(),false);
    assert.ok(book.reveal(book.view().revision));
    assert.equal(book.respond(call.revision,i),false);
    for (const bad of [-1,3,'0',null]) assert.equal(book.respond(book.view().revision,bad),false);
    assert.ok(book.respond(book.view().revision,i));
    assert.equal(book.view().incident,i);
    assert.ok(book.next(book.view().revision));
  }
  const v = book.view();
  assert.equal(v.record.hold,v.target+v.record.missed-v.record.spared);
  assert.deepEqual(reviewWatch(trip,planner,watchCode(trip,v)).record,v.record);
});

test('a checksum cannot turn a non-maximizing choice into a valid computer replay',() => {
  const book = watchBook(planner,false);
  for (let i = 0; i < 3; i++) {
    book.lock(book.view().revision);
    book.next(book.view().revision);
  }
  const v = book.view();
  const code = watchCode(trip,v);
  const read = text => reviewWatch(trip,planner,text);
  assert.deepEqual(read(code).record,v.record);
  function edit(i,value) {
    const parts = code.split('/').slice(0,6);
    parts[i] = value;
    const body = parts.join('/');
    return body+'/'+fingerprint(body).toString(36);
  }
  const [text,incident] = v.moves[0];
  for (const bad of [false,{},code+'!',edit(0,'WATCH2'),edit(1,'01'),edit(2,'true'),edit(3,'0.123:7'),
    edit(3,text+':'+((incident+1)%3)),edit(4,'0.113:0'),edit(5,'...:1')]) assert.equal(read(bad),null);
  assert.equal(planner.replay([['02.3',1],['20.3',1]],true),null);
  assert.equal(planner.replay([['0123.',2],null],true),null);
  assert.equal(planner.replay([],null),null);
});

test('cancelled computation is resumable and publishes no partial guarantee',async () => {
  const short = { ...trip,boards:trip.boards.slice(1) };
  const p = watchPlanner(short);
  let pauses = 0;
  assert.equal(await p.prepare(() => false),false);
  assert.equal(await p.prepare(() => !pauses,async () => { pauses++; }),false);
  assert.equal(pauses,1);
  assert.equal(await p.prepare(() => true,async () => {}),true);
  assert.deepEqual(p.optimum(),watchPlanner(short).optimum());
})
