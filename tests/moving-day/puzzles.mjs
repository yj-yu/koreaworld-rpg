import test from 'node:test';
import assert from 'node:assert/strict';
import { streets, signs } from '../../public/journey/moving-day/route/streets.js';
import {
  initial, board, restore, solve, step, complete, grade, collected, opensIn
} from '../../public/journey/moving-day/route/planner.js';
import { prints } from '../../public/journey/moving-day/repair/prints.js';
import {
  play, design, runs, inspect, patterns, advice, solved
} from '../../public/journey/moving-day/repair/runs.js';
import { tables, dishes } from '../../public/journey/moving-day/meal/guests.js';
import { check, solutions, supper } from '../../public/journey/moving-day/meal/logic.js';

test('Each family has one route, print and dinner order',()=>{
  for (const list of [streets,prints,tables]) assert.equal(list.length,8);
});

for (const [level,spec] of streets.entries()) {
  test('Drive ' + spec.title[1] + ' with a reload after each minute',()=>{
    const b = board(spec);
    assert.ok(b.map.every(row=>row.length===b.width));
    for (const c of b.cells) assert.ok(signs[c]);
    assert.equal(b.cells.split('S').length,2);
    assert.equal(b.cells.split('H').length,2);
    const plan = solve(b);
    assert.equal(plan.length,[8,12,16,27,15,29,22,31][level]);
    const log = [];
    let state = initial(b);
    for (const cmd of plan) {
      const next = step(b,state,cmd);
      assert.ok(next.state);
      state = next.state;
      log.push(cmd);
      const saved = restore(b,{log});
      assert.deepEqual(saved.states.at(-1),state);
      assert.equal(state.minute,log.length);
      assert.equal(solve(b,state).length,plan.length-log.length);
    }
    assert.equal(complete(b,state),true);
    assert.equal(step(b,state,'wait').error,'done');
    assert.equal(grade(log.length,plan.length),100);
    assert.equal(grade(log.length+100,plan.length),10);
  });
}

test('A direction cannot wrap across a row or through a construction site',()=>{
  const b = board(streets[0]);
  for (const command of ['<','^']) assert.equal(step(b,initial(b),command).error,'wall');
  assert.equal(step(b,{...initial(b),at:2},'>').error,'wall');
  assert.equal(step(b,{...initial(b),at:5},'<').error,'wall');
  assert.equal(step(b,initial(b),'constructor').error,'invalid');
  assert.deepEqual(restore(b,{log:['>','unknown','>']}).log,['>']);
  assert.equal(restore(b,{log:Array(500).fill('wait')}).log.length,150);
});

test('One-way exits do not block waiting',()=>{
  const b = board(streets[1]);
  const start = {...initial(b),at:b.cells.indexOf('>')};
  assert.equal(step(b,start,'<').error,'oneway');
  assert.equal(step(b,start,'wait').state.at,start.at);
  assert.equal(step(b,start,'>').state.at,start.at+1);
});

test('A packing shop cannot be farmed and waiting on a bump costs no extra pad',()=>{
  const b = board(streets[2]);
  const toShop = restore(b,{log:['>','>','v']}).states.at(-1);
  assert.equal(toShop.pads,2);
  assert.equal(collected(toShop,'C'),true);
  const bump = step(b,toShop,'v').state;
  assert.equal(bump.pads,1);
  assert.equal(step(b,bump,'wait').state.pads,1);
  assert.equal(step(b,bump,'^').state.pads,1);
  const noPads = {...toShop,pads:0};
  assert.equal(step(b,noPads,'v').error,'fragile');
});

test('Gate phase uses the arrival minute, not the start of the step',()=>{
  const b = board(streets[3]);
  const here = {...initial(b),at:2};
  assert.equal(step(b,here,'v').error,'closed');
  const wait = opensIn(b,1);
  assert.equal(wait,2);
  const next = step(b,{...here,minute:wait},'v');
  assert.equal(next.state.minute,3);
  assert.equal(b.cells[next.state.at],'G');
});

test('Deadline permits pickup at closing time, but no further delay',()=>{
  const b = board(streets[5]);
  const state = {...initial(b),at:b.cells.indexOf('T')-b.width,minute:b.deadline-1};
  const received = step(b,state,'v').state;
  assert.equal(collected(received,'T'),true);
  assert.ok(step(b,received,'wait').state);
  assert.equal(step(b,{...state,minute:b.deadline},'v').error,'late');
  assert.equal(solve(b,{...state,minute:b.deadline}),null);
});

test('Every line pattern up to eight cells is generated exactly once from its runs',()=>{
  for (let n=1;n<=8;n++) {
    const byClue = new Map();
    for (let mask=0;mask<2**n;mask++) {
      const row = Array.from({length:n},(_,i)=>(mask>>i)&1 ? 1 : -1);
      const key = JSON.stringify(runs(row));
      if (!byClue.has(key)) byClue.set(key,new Set());
      byClue.get(key).add(row.join('/'));
    }
    for (const [key,expected] of byClue) {
      const found = patterns(n,JSON.parse(key));
      assert.equal(found.length,expected.size);
      assert.deepEqual(new Set(found.map(row=>row.join('/'))),expected);
    }
  }
});

for (const print of prints) {
  test('Restore ' + print.name[1] + ' by forced squares alone',()=>{
    const spec = design(print.rows);
    assert.ok(print.rows.every(row=>row.length===spec.width));
    let game = play(spec);
    while (!game.result) {
      const move = advice(spec,game.cells);
      assert.ok(move);
      assert.equal(move.reason,'shared');
      const k = move.line.indices.indexOf(move.index);
      const {possible} = inspect(move.line,game.cells);
      assert.ok(possible.length);
      assert.ok(possible.every(p=>p[k]===move.value));
      assert.equal(game.mark(move.index,move.value),true);
      game = play(spec,game.snapshot());
      assert.ok(game.moves<=game.cells.length);
    }
    assert.equal(game.result.score,100);
    assert.ok(solved(spec,game.cells));
    assert.ok(spec.lines.every(line=>inspect(line,game.cells).status==='done'));
  });
}

test('Mistakes, blank marks, undo and malformed saves',()=>{
  const spec = design(['##','..']);
  const game = play(spec,{cells:[9,0,'1',null],moves:-2});
  assert.equal(game.moves,0);
  assert.equal(game.mark(4,1),false);
  assert.equal(game.mark(0,-1),true);
  assert.equal(inspect(spec.across[0],game.cells).status,'error');
  assert.deepEqual(advice(spec,game.cells),{index:0,value:0,reason:'mistake'});
  game.undo();
  assert.equal(game.moves,0);
  game.mark(0,1);
  game.mark(1,1);
  assert.equal(game.result.score,100);
  game.mark(3,-1);
  assert.ok(game.result);
  game.mark(3,1);
  assert.equal(game.result,null);
});

for (const [index,table] of tables.entries()) {
  test('Seat all dinner guests at table '+(index+1)+' with a unique order',()=>{
    const n = table.guests.length;
    assert.ok(n<=dishes.length);
    const answers = solutions(table);
    assert.equal(answers.length,1);
    assert.equal(new Set(answers[0]).size,n);
    let game = supper(table);
    for (let i=0;i<n;i++) {
      assert.equal(game.result,null);
      const move = game.hint();
      assert.equal(game.serve(move.index,move.dish),true);
      game = supper(table,game.snapshot());
    }
    assert.deepEqual(game.seats,answers[0]);
    assert.deepEqual(game.result,{score:100,moves:n});
    assert.equal(game.hint(),null);
    assert.equal(game.serve(0,game.seats[1]),true);
    assert.equal(game.result,null);
    game.undo();
    assert.equal(game.result.score,100);
  });
}

test('Dinner rules separate unknown, violated and satisfied clues',()=>{
  assert.equal(check(['seat',0,1],[null,null]),null);
  assert.equal(check(['seat',0,1],[1,null]),false);
  assert.equal(check(['not',0,1],[1,null]),true);
  assert.equal(check(['before',0,1],[1,0]),false);
  assert.equal(check(['gap',0,1],[0,2,1]),true);
  assert.equal(check(['beside',0,1],[0,2,1]),false);
  const game = supper(tables[0],{seats:[2,2,-1]});
  assert.deepEqual(game.seats,[2,null,null]);
  assert.equal(game.serve(2,2),true);
  assert.deepEqual(game.seats,[null,null,2]);
  assert.equal(game.serve(3,0),false);
  assert.equal(game.serve(0,3),false);
});
