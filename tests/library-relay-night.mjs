import assert from 'node:assert/strict';
import { dispatch,shifts } from '../public/journey/library-relay/dispatch.js';
import { handoff,packRun,planner,startRun,terminal } from '../public/journey/library-relay/run.js';
import { earliest,nightDesk,nightLog,service,timetable } from '../public/journey/library-relay/night.js';

// Independent event simulation. Try all book selections with the live
// counter and wait one minute at a time. Never consult the desk's choices.
function checkTime(table,state,at,take,time,after) {
  let now = time+table[state.at].travel[at];
  while (now%table[at].period!==table[at].offset) now++;
  const books = ((state.bag ^ after.bag) | take).toString(2).replaceAll('0','').length;
  return now+books+1;
}
function oracle(route,table) {
  const events = [[{state:startRun()}]];
  const seen = new Set();
  for (let t=0;t<events.length;t++) {
    for (const {state} of events[t] || []) {
      if (terminal(route,state)) return t;
      const key = [state.at,state.bag,state.delivered].join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      for (const [at,stop] of route.stops.entries()) {
        if (!state.log.length && at!==0) continue;
        const outgoing = route.orders.filter(o=>o.from===at);
        for (let i=0;i<(1<<outgoing.length);i++) {
          let take = 0;
          for (const [bit,o] of outgoing.entries()) if (i & (1<<bit)) take |= (1<<o.index);
          const next = handoff(route,state,stop,at,take);
          if (next.error) continue;
          const time = checkTime(table,state,at,take,t,next);
          (events[time] ??= []).push({state:next});
        }
      }
    }
  }
  assert.fail('Missing home counter');
}

let wins = 0, routes = 0;
for (let seed=0;seed<7;seed++) {
  const rows = Array.from({length:5},(_,i)=>({
    name:'branch '+i, x:120*i-300+seed*27, z:((i+1)*379*(seed+1))%1000
  }));
  for (const mode of Object.keys(shifts)) {
    const route = dispatch(rows,rows[0],mode);
    const table = timetable(route);
    for (const [i,row] of table.entries()) {
      assert.equal(row.travel[i],0);
      assert.equal(table[0].period,1);
      assert.ok(row.travel.every(n=>Number.isInteger(n) && n>=0 && n<=12));
      for (let t=0;t<2*row.period;t++) {
        const {finish,wait} = service(table,i,i,t,1);
        assert.equal((t+wait)%row.period,row.offset);
        assert.ok(wait>=0 && wait<row.period);
        assert.equal(finish,t+wait+2);
      }
    }
    const origin = packRun(route,startRun());
    const desk = nightDesk(route,origin);
    assert.equal(desk.target,oracle(route,table));
    const fastest = earliest(route,origin);
    const shortest = planner(route);
    let state = startRun();
    while (!terminal(route,state)) {
      const {at,take} = shortest(state).move;
      state = handoff(route,state,route.stops[at],at,take);
    }
    const byDistance = nightLog(route,packRun(route,state));
    assert.ok(fastest.time<=byDistance.time);
    if (fastest.time<byDistance.time) wins++;
    assert.equal(desk.move(1,0),false);
    assert.equal(desk.plan(),null);
    assert.equal(desk.undo(),false);
    assert.equal(nightDesk(route,{...origin,key:'obsolete'}),null);
    assert.equal(nightLog(route,{...origin,log:[[0,0]]}),null);
    assert.equal(nightLog(route,{...origin,log:[[1,1<<route.orders.find(o=>o.from===1).index]]}),null);
    for (const [i,leg] of fastest.stops.entries()) {
      const {at,take} = leg;
      assert.ok(desk.options().some(move=>move.at===at && move.take===take));
      assert.ok(desk.move(at,take));
      assert.equal(desk.inspect().time,leg.finish);
      if (!i) {
        const replay = nightDesk(route,packRun(route,desk.inspect().state));
        assert.equal(replay.hint().time,fastest.time);
        assert.equal(replay.undo(),false);
      }
    }
    assert.equal(desk.hint(),null);
    assert.deepEqual(desk.options(),[]);
    assert.deepEqual(desk.inspect(),fastest);
    assert.equal(fastest.waiting,fastest.stops.reduce((sum,s)=>sum+s.wait,0));
    const copy = desk.plan();
    copy.log[0][0] = 99;
    assert.deepEqual(desk.inspect(),fastest);
    assert.ok(desk.undo());
    assert.equal(desk.plan(),null);
    desk.reset();
    assert.deepEqual(desk.inspect().state,startRun());
    routes++;
  }
}
assert.ok(wins>0);
console.log('Night counters checked',routes,'earlier returns than shortest paths',wins);
