import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { capitalIndex } from '../public/god/introductions/field-metro.js';
import { interchanges } from '../public/god/introductions/platform-hall.js';
import { nightRoutes,nightTrip } from '../public/god/introductions/night-network.js';
import { alternatives,nightPlanner,nightDispatch,rankNight,replayNight,roster } from '../public/god/introductions/night-plan.js';
import { editRoster,nightDesk,nightCode,readNight } from '../public/god/introductions/night-desk.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/'+key+'.json',import.meta.url)));
const routines = data('npc/routines');
const graph = cityGraph(data('npc/seoul-citizens').citizens,routines.rel,[],calendar(routines));
const net = capitalIndex(data('subway-stations'));
const hubs = interchanges(net);
const routes = nightRoutes(net,hubs);
const tripAt = (i,v) => nightTrip(graph,routes[i],v);
const decode = code => readNight(graph,routes,code);

test('all 501 services have two directed rides and a distinct team at each interchange',() => {
  const stamps = new Set();
  assert.equal(new Set(routes.map(r => r.stations[0])).size,hubs.length);
  for (const [i,r] of routes.entries()) {
    const [a,b] = r.legs;
    assert.notEqual(a.line,b.line);
    assert.equal(a.to,b.from);
    const path = a.stops.concat(b.stops.slice(1));
    assert.equal(path.length,new Set(path).size);
    for (const leg of r.legs) {
      assert.ok(net.runs.some(run => run.line === leg.line && run.order.some((id,start) =>
        id === leg.from && leg.stops.every((key,j) => run.order[start+j] === key))));
    }
    for (const v of [0,1,2]) {
      const trip = tripAt(i,v);
      stamps.add(trip.stamp);
      const traveller = trip.boards[0].jobs[0].rider;
      const crew = new Set([traveller]);
      for (const [index,board] of trip.boards.entries()) {
        const relay = board.jobs[0];
        assert.equal(relay.rider,traveller);
        assert.equal(relay.stepFree,v === 2);
        assert.notEqual(relay.from,relay.to);
        assert.ok(board.jobs[1].familiar.includes(2));
        for (const id of [...board.volunteers,board.helper,...board.jobs.slice(1).map(j => j.rider)]) {
          assert.ok(!crew.has(id));
          crew.add(id);
        }
        for (const job of board.jobs) {
          for (const g of job.familiar) {
            const id = g === 2 ? board.helper : board.volunteers[g];
            assert.ok(graph.links[job.rider].some(edge => edge.to === id));
          }
        }
        if (index > 0) {
          const previous = trip.boards[index-1], link = r.legs[index-1];
          assert.equal(board.hub.platforms[relay.from].line,link.line);
          assert.equal(relay.origin,link.stops.at(-2));
          assert.equal(previous.jobs[0].dest,link.stops[1]);
          assert.equal(previous.hub.platforms[previous.jobs[0].to].line,link.line);
          assert.equal(board.offset+relay.ready,previous.offset+previous.jobs[0].due+3*(link.stops.length-1));
        }
      }
    }
  }
  assert.equal(stamps.size,501);
  assert.equal(nightTrip({people:[],links:[]},routes[0],0),null);
  assert.equal(tripAt(0,-1),null);
  assert.equal(tripAt(-1,1),null);
});

test('only the through ticket carries delay and the contact cannot be booked twice',() => {
  const trip = tripAt(0,1);
  const plans = ['021.3','2.03','13.02'];
  const run = replayNight(trip,plans);
  assert.ok(run.done);
  assert.ok(run.help);
  assert.equal(run.legs[0].delay,trip.delay);
  assert.equal(run.legs[1].delay,run.legs[0].legs[0].hold);
  assert.equal(run.legs[2].delay,run.legs[1].legs[0].hold);
  assert.equal(run.legs[1].legs[1].guide,2);
  assert.equal(run.legs[1].legs[1].welcome,0);
  assert.equal(replayNight(trip,['2.03','02.3']),null);
  assert.equal(replayNight(trip,['1.2']),null);
  assert.equal(replayNight(trip,plans.concat('01.23')),null);
  assert.equal(nightDispatch(trip.boards[0],-1,'02.31'),null);
  for (const text of [null,'01.203','0.12','12.23','0..123','1234.','0.23 ']) assert.equal(roster(text),null);
});

// Independent forward search: insert riders into both queues in every
// position, then keep each exact (delay, helper availability) pair. No
// local dominance rule or backward policy is shared with the planner.
function everyOrder() {
  const texts = [];
  function add(groups,next) {
    if (next === 4) {
      texts.push(groups.map(q => q.join('')).join('.'));
      return;
    }
    if (next === 1) add(groups,next+1);
    for (const list of groups) for (let i = 0; i <= list.length; i++) {
      list.splice(i,0,next);
      add(groups,next+1);
      list.splice(i,1);
    }
  }
  add([[],[]],0);
  return texts;
}
const orders = everyOrder();
function forward(trip) {
  let current = [{ hold:0,late:0,carry:trip.delay,help:false }];
  for (const board of trip.boards) {
    const layer = new Map();
    for (const state of current) for (const text of orders) {
      if (state.help && !text.includes('1')) continue;
      const row = nightDispatch(board,state.carry,text);
      const next = { hold:state.hold+row.hold,late:state.late+row.late,carry:row.carry,help:row.help || state.help };
      const key = next.carry+'/'+next.help;
      if (!layer.has(key) || rankNight(next,layer.get(key)) < 0) layer.set(key,next);
    }
    current = [...layer.values()];
  }
  return current.sort(rankNight)[0];
}

test('planning ahead matches unpruned enumeration; review allocates exactly the lost time',() => {
  assert.equal(new Set(orders).size,144);
  for (const [i,v] of [[0,0],[4,1],[72,2],[routes.length-1,1]]) {
    const trip = tripAt(i,v);
    const planner = nightPlanner(trip);
    const best = planner.inspect([]).best;
    assert.equal(rankNight(best,forward(trip)),0);
    const run = ['0123.','.023','321.0'];
    const summary = replayNight(trip,run);
    const report = planner.review(run);
    assert.equal(report.reduce((sum,turn) => sum+turn.excess,0),summary.hold-best.hold);
    assert.ok(report.every(turn => turn.excess >= 0));
    assert.equal(planner.review(run.slice(1)),null);
    assert.equal(planner.inspect(['02.3','03.2']),null);
    const last = planner.inspect(run);
    assert.equal(last.state.done,true);
    assert.equal(last.choices.length,0);
  }
});

test('the manual editor can reach every legal roster, including either empty queue',() => {
  const todo = ['01.23'], seen = new Set(todo);
  for (const text of todo) {
    for (let id = 0; id < 4; id++) for (let g = 0; g < 3; g++) for (let pos = 0; pos <= 4; pos++) {
      const next = editRoster(text,id,g,pos,true);
      if (!next) continue;
      assert.ok(roster(next));
      if (seen.has(next)) continue;
      seen.add(next);
      todo.push(next);
    }
  }
  assert.deepEqual(seen,new Set(orders));
  assert.equal(editRoster('01.23',1,2,0,false),null);
  assert.equal(editRoster('01.23',2,2,0,true),null);
  assert.equal(editRoster('0.23',1,0,1,true),'01.23');
  assert.equal(editRoster('01.23',0,0,0,true),null);
  const b = tripAt(2,0).boards[0];
  assert.ok(alternatives(b,4,false).every(p => !p.help));
});

test('stale taps and cancelled changes cannot spend a call or replace a later station',() => {
  const desk = nightDesk(tripAt(0,0));
  const v = desk.view();
  v.candidate.text = 'bad';
  assert.notEqual(desk.view().candidate.text,'bad');
  assert.ok(desk.propose(v.revision,'02.3'));
  assert.equal(desk.commit(v.revision),false);
  assert.ok(desk.commit(desk.view().revision));
  assert.equal(desk.propose(desk.view().revision,'03.2'),false);
  assert.ok(desk.seek(desk.view().revision,0));
  assert.ok(desk.hint(desk.view().revision));
  assert.equal(desk.hint(desk.view().revision),false);
  assert.ok(desk.propose(desk.view().revision,'01.23'));
  assert.equal(desk.view().redo,1);
  assert.ok(desk.seek(desk.view().revision,1));
  assert.deepEqual(desk.view().path,['02.3']);
  desk.seek(desk.view().revision,0);
  desk.propose(desk.view().revision,'10.23');
  desk.commit(desk.view().revision);
  assert.equal(desk.view().redo,0);
  assert.ok(desk.view().state.available);
  assert.equal(desk.seek(desk.view().revision,2),false);
});

test('shared shifts replay with the same schedules and reject forged or partial records',() => {
  const trip = tripAt(6,2);
  const path = ['1.023','02.3','13.20'];
  const code = nightCode(trip,path);
  assert.deepEqual(decode(code).orders,path);
  assert.equal(nightCode(trip,path.slice(1)),null);
  assert.equal(readNight({...graph,rosterKey:0},routes,code),null);
  const restored = nightDesk(trip,path);
  assert.ok(restored.view().state.done);
  assert.equal(restored.commit(restored.view().revision),false);
  function change(i,v) {
    const parts = code.split('/').slice(0,7);
    parts[i] = v;
    const body = parts.join('/');
    return body+'/'+fingerprint(body).toString(36);
  }
  for (const value of [false,'',code+'!',change(0,'NIGHT2'),change(1,0),change(2,'02'),change(3,1),
    change(4,'03.2'),change(5,'1.11'),change(6,'021.3!')]) assert.equal(decode(value),null);
})
