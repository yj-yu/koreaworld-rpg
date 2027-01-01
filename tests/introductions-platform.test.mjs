import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { capitalIndex } from '../public/god/introductions/field-metro.js';
import { interchanges, platformBoard, escort, walkHall } from '../public/god/introductions/platform-hall.js';
import { shiftPlanner, shiftBook, followShift, betterShift } from '../public/god/introductions/platform-shift.js';
import { guideAt, platformClock, readShift, shiftCode } from '../public/god/introductions/platform-log.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/'+key+'.json',import.meta.url)));
const routines = data('npc/routines');
const graph = cityGraph(data('npc/seoul-citizens').citizens,routines.rel,[],calendar(routines));
const net = capitalIndex(data('subway-stations'));
const hubs = interchanges(net);
const make = (area,level,edition = 0) => platformBoard(graph,hubs[area],level,edition);
const read = code => readShift(graph,hubs,code);

test('180 shifts use actual incoming and outgoing services, known contacts and feasible ticket windows',() => {
  assert.equal(hubs.length,15);
  const stamps = new Set();
  for (const [area,hub] of hubs.entries()) {
    for (let level = 0; level < 3; level++) for (let edition = 0; edition < 4; edition++) {
      const board = make(area,level,edition);
      stamps.add(board.stamp);
      const ids = [...board.volunteers,...board.jobs.map(j => j.rider)];
      assert.equal(new Set(ids).size,ids.length);
      assert.ok(board.jobs.some(j => j.stepFree));
      for (const [g,id] of board.volunteers.entries()) {
        assert.ok(board.jobs.some(j => j.familiar.includes(g)));
        for (const j of board.jobs) {
          assert.equal(j.familiar.includes(g),graph.links[j.rider].some(e => e.to === id));
        }
      }
      const { moves,state } = shiftPlanner(board).complete();
      assert.ok(state.complete && !state.missed);
      assert.equal(read(shiftCode(board,moves)).state.slack,state.slack);
      for (const [g,guide] of state.guides.entries()) {
        for (const leg of guide.legs) {
          const job = board.jobs[leg.id];
          const inbound = hub.platforms[job.from].line;
          const outbound = hub.platforms[job.to].line;
          assert.notEqual(inbound,outbound);
          assert.ok(net.runs.some(r => r.line === inbound &&
            r.order.some((id,i) => id === job.origin && r.order[i+1] === hub.station.id)));
          assert.ok(net.runs.some(r => r.line === outbound &&
            r.order.some((id,i) => id === hub.station.id && r.order[i+1] === job.dest)));
          assert.equal(leg.welcome,job.familiar.includes(g) ? 0 : 1);
          assert.ok(leg.meet >= job.ready && leg.time <= job.due);
          for (const walk of [leg.approach,leg.cross]) {
            for (const step of walk.steps) {
              const link = board.hall.links[step.id];
              if (job.stepFree && walk === leg.cross) assert.ok(link.stepFree);
              if (link.closed) assert.ok(step.leave >= link.closed[1] || step.arrive <= link.closed[0]);
            }
          }
          assert.equal(guideAt(board.starts[g],guide,leg.time).at,job.to);
        }
      }
    }
  }
  assert.equal(stamps.size,180);
});

// Time-expanded reachability with an explicit one-tick wait at every
// node. Independent of the production earliest-arrival label search.
function reachable(hall,from,to,time,accessible) {
  const seen = Array.from({length:60},() => new Set());
  seen[time].add(from);
  for (let t = time; t < seen.length; t++) {
    if (seen[t].has(to)) return t;
    for (const at of seen[t]) {
      seen[t+1]?.add(at);
      for (const link of hall.links) {
        if (accessible && !link.stepFree) continue;
        if (link.a !== at && link.b !== at) continue;
        const [start,end] = link.closed ?? [0,0];
        if (t < end && t+link.ticks > start) continue;
        seen[t+link.ticks]?.add(link.a === at ? link.b : link.a);
      }
    }
  }
  return null;
}

test('earliest walks match an independent time graph at opening and closing boundaries',() => {
  const hall = make(0,2).hall;
  for (let from = 0; from <= hall.n; from++) for (let to = 0; to <= hall.n; to++) {
    for (const t of [0,3,4,5,10,12,13,18,20,21]) for (const free of [true,false]) {
      assert.equal(walkHall(hall,from,to,t,free).time,reachable(hall,from,to,t,free));
    }
  }
  assert.equal(walkHall(hall,-1,0,0),null);
  assert.equal(walkHall(hall,0,0,-1),null);
  assert.equal(walkHall({n:1,links:[]},0,1,0),null);
  assert.equal(platformClock(0),'23:30:00');
  assert.equal(platformClock(61),'00:00:30');
});

// Generate every ordered split by permuting all riders and placing a
// divider at each possible position, including empty queues.
function brute(board,prefix) {
  let best = null;
  const todo = board.jobs.map((_,i) => i).filter(i => !prefix.some(m => (m>>1) === i));
  function visit(seq,rest) {
    if (rest.length) {
      for (const id of rest) visit([...seq,id],rest.filter(i => i !== id));
      return;
    }
    for (let cut = 0; cut <= seq.length; cut++) {
      const state = followShift(board,[...prefix,...seq.map((id,i) => id*2+Number(i >= cut))]);
      if (betterShift(state,best)) best = state;
    }
  }
  visit([],todo);
  return best;
}
const score = state => state && [state.slack,state.finish,state.sum];
test('optimal minimum margin, latest finish and total time agree with complete permutations',() => {
  for (const area of [0,2,7,14]) {
    const board = make(area,0), planner = shiftPlanner(board);
    for (const prefix of [[],[0],[1],[2,1]]) {
      assert.deepEqual(score(planner.complete(prefix)?.state ?? null),score(brute(board,prefix)));
    }
  }
});

test('repair preserves the longest feasible prefix, including locally valid dead ends',() => {
  let found = false;
  for (let area = 0; area < hubs.length && !found; area++) {
    const board = make(area,0), planner = shiftPlanner(board);
    for (let move = 0; move < board.jobs.length*2; move++) {
      if (followShift(board,[move]).missed || planner.complete([move])) continue;
      const repair = planner.repair([move]);
      assert.equal(repair.keep,0);
      assert.ok(planner.complete([repair.next]));
      assert.equal(brute(board,[move]),null);
      found = true;
      break;
    }
  }
  assert.ok(found);
});

test('undo, stale controls, hints and branching do not overwrite one another',() => {
  const board = make(3,2);
  const book = shiftBook(board);
  assert.equal(book.append(0,99),false);
  assert.equal(book.append(0,0),true);
  assert.equal(book.append(0,2),false);
  assert.equal(book.append(1,1),false);
  assert.equal(book.seek(1,0),true);
  assert.equal(book.view().redo,1);
  assert.equal(book.seek(2,1),true);
  assert.equal(book.seek(3,0),true);
  assert.equal(book.append(4,3),true);
  assert.equal(book.view().redo,0);
  assert.equal(book.hint(0),null);
  const repair = book.hint(5);
  assert.equal(book.view().hints,1);
  assert.equal(book.append(5,repair.next),false);
  assert.equal(book.seek(6,0),true);
  while (!book.view().state.complete) {
    const v = book.view();
    const h = book.hint(v.version);
    assert.equal(h.keep,v.moves.length);
    assert.ok(book.append(book.view().version,h.next));
  }
  const complete = book.view();
  assert.equal(complete.state.missed,0);
  assert.deepEqual(score(complete.state),score(shiftPlanner(board).complete().state));
  assert.equal(book.hint(complete.version).next,null);
  complete.moves.length = 0;
  assert.equal(book.view().moves.length,8);
});

test('finished cards replay only under a matching roster, with legal on-time assignments',() => {
  const board = make(0,1), { moves } = shiftPlanner(board).complete();
  const valid = shiftCode(board,moves);
  assert.deepEqual(read(valid).moves,moves);
  function rewrite(i,value) {
    const parts = valid.split('/').slice(0,6);
    parts[i] = value;
    const body = parts.join('/');
    return body+'/'+fingerprint(body).toString(36);
  }
  for (const text of [false,'',valid+'!',rewrite(0,'GATE2'),rewrite(1,'unknown'),rewrite(2,'01'),
    rewrite(3,'5'),rewrite(4,'1'),rewrite(5,'0000000'),rewrite(5,'01234zz'),rewrite(5,'123')]) {
    assert.equal(read(text),null);
  }
  assert.equal(readShift({...graph,rosterKey:1},hubs,valid),null);
  assert.equal(shiftCode(board,moves.slice(1)),null);
  assert.equal(shiftCode(board,board.jobs.map((_,i) => 2*i)),null);
  assert.equal(shiftBook(board,[0,1]),null);
  assert.equal(make(0,-1),null);
  assert.equal(make(0,1,4),null);
  assert.equal(platformBoard({people:[],links:[]},hubs[0],0),null);
  const start = board.starts[0];
  const leg = escort(board,0,start,board.jobs[0]);
  assert.equal(guideAt(start,{legs:[leg]},-1),null);
})

test('review scrubber distinguishes a closure, a crossing, a passenger wait and the introduction',() => {
  const start = { at:0,time:0 };
  const board = { hall:{ n:2,links:[
    { a:0,b:1,id:0,ticks:2,closed:[1,4],stepFree:true },
    { a:1,b:2,id:1,ticks:2,stepFree:true },
  ] } };
  const job = { from:1,to:2,ready:7,due:10,familiar:[1],stepFree:true };
  const leg = { ...escort(board,0,start,job),id:3 };
  const at = t => guideAt(start,{ legs:[leg] },t);
  assert.equal(leg.approach.wait,4);
  assert.equal(at(3).phase,'gate');
  assert.equal(at(4).phase,'approach');
  assert.equal(at(5).fraction,.5);
  assert.equal(at(6).phase,'wait');
  assert.equal(at(7).phase,'meet');
  assert.equal(at(8).phase,'escort');
  assert.equal(at(9).id,3);
  assert.deepEqual(at(10),{ at:2,phase:'idle' });
  assert.equal(leg.slack,0);
  assert.equal(escort(board,1,start,job).slack,1);
})
