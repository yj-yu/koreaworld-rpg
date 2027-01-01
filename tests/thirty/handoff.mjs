// Exercise the boundary between the independent lab journals, the book,
// custom itineraries, and the paired-clock comparison. All drafts here
// come from live controllers rather than hand-built save fixtures.
import assert from 'node:assert/strict';
import test from 'node:test';
import {book,levels,nextTrip,summary} from '../../public/journey/thirty/book.js';
import {encode,parseCode,progress} from '../../public/journey/thirty/itinerary.js';
import {overview,selectLines,nextCell} from '../../public/journey/thirty/review.js';
import {session} from '../../public/journey/thirty/people/session.js';
import {experiment} from '../../public/journey/thirty/timing/window.js';
import {scenario} from '../../public/journey/thirty/dispatch/scenarios.js';
import {solve as planDispatch} from '../../public/journey/thirty/dispatch/planner.js';
import {result as dispatchResult} from '../../public/journey/thirty/dispatch/engine.js';
import * as dispatch from '../../public/journey/thirty/dispatch/journal.js';
import {shift} from '../../public/journey/thirty/depot/shifts.js';
import {solve as planCharging} from '../../public/journey/thirty/depot/solver.js';
import {result as chargingResult} from '../../public/journey/thirty/depot/engine.js';
import * as depot from '../../public/journey/thirty/depot/journal.js';
import {sceneAt} from '../../public/journey/thirty/cabin/scenes.js';
import {fastest} from '../../public/journey/thirty/cabin/solver.js';
import {result as cabinResult} from '../../public/journey/thirty/cabin/engine.js';
import * as cabin from '../../public/journey/thirty/cabin/progress.js';

const rooms = {
  dispatch:{
    setup:scenario,
    solve:planDispatch,
    change:dispatch.edit,
    restore:dispatch.restore,
    shift:(scene,record,n)=>dispatch.edit(scene,record,n===1?'redo':'undo'),
    result:(scene,record)=>dispatchResult(scene,dispatch.history(scene,record).state)
  },
  depot:{
    setup:shift,
    solve:planCharging,
    change:depot.assign,
    restore:depot.restore,
    shift:(_,record,n)=>depot.seek(record,record.cursor+n),
    result:(scene,record)=>chargingResult(scene,depot.read(scene,record).state)
  },
  cabin:{
    setup:sceneAt,
    solve:fastest,
    change:cabin.edit,
    restore:cabin.restore,
    shift:(scene,record,n)=>cabin.edit(scene,record,n===1?'redo':'undo'),
    result:(scene,record)=>cabinResult(scene,cabin.read(scene,record).state)
  }
};

function device() {
  let previous = null;
  function reload() {
    const log = book(()=>previous,s=>{previous=s;});
    assert.equal(log.issue,'');
    return log;
  }
  return {reload,raw:()=>previous};
}

function station(device,level,game,hold) {
  const room = rooms[game];
  const scene = room.setup(level,hold);
  const commands = room.solve(scene).commands;
  const input = ()=>device.reload().open(level,game,hold);
  function resume() {
    const record = room.restore(scene,input().data);
    assert.ok(record);
    assert.equal(record.level,level);
    assert.equal(record.hold,hold);
    return record;
  }
  function apply(n) {
    const record = resume();
    assert.equal(record.cursor,n);
    const next = room.change(scene,record,commands[n]);
    assert.equal(next.cursor,n+1);
    assert.ok(input().save(next));
  }
  function shiftBy(n) {
    const record = resume();
    const next = room.shift(scene,record,n);
    assert.equal(next.cursor,record.cursor+n);
    assert.ok(input().save(next));
  }
  return {
    game,level,hold,apply,resume,shiftBy,
    size:commands.length,
    get result() { return room.result(scene,resume()); },
    submit() {
      const score = room.result(scene,resume());
      assert.ok(score);
      assert.ok(input().finish(score));
      return score;
    }
  };
}

test('interleaved operational shifts recover independently at the last departure',()=>{
  const disk = device();
  const tasks = Object.keys(rooms).flatMap(game=>
    [false,true].map(hold=>station(disk,7,game,hold)));
  const code = encode(tasks);
  disk.reload().setItinerary(code);
  const longest = Math.max(...tasks.map(t=>t.size));
  for (let n=0;n<longest;n++) {
    for (const task of tasks) {
      if (n>=task.size) continue;
      task.apply(n);
      const log = disk.reload();
      assert.deepEqual(nextTrip(log),{level:7,game:task.game,hold:task.hold});
      assert.equal(log.itinerary(),code);
      assert.equal(log.record(7,task.game,task.hold),null);
    }
  }
  assert.equal(disk.reload().recent().length,tasks.length);
  const draft = progress(disk.reload(),parseCode(code));
  assert.equal(draft.done,0);
  assert.ok(draft.rows.every(r=>r.draft));
  for (const task of tasks) {
    const expected = task.result;
    task.shiftBy(-1);
    assert.ok(!task.result);
    task.shiftBy(1);
    assert.deepEqual(task.submit(),expected);
    const log = disk.reload();
    assert.deepEqual(log.record(7,task.game,task.hold),expected);
    assert.ok(!log.inProgress(7,task.game,task.hold));
  }
  const finished = disk.reload();
  const rows = selectLines(overview(finished).rows,'paired');
  assert.equal(rows.length,3);
  assert.equal(nextCell(rows),null);
  assert.ok(progress(finished,parseCode(code)).complete);
  assert.deepEqual(finished.recent(),[]);
  assert.equal(summary(finished,7).complete,false);
});

test('unsubmitted plans do not count even when they are at the last step',()=>{
  const disk = device();
  const task = station(disk,0,'depot',false);
  for (let n=0;n<task.size;n++) task.apply(n);
  assert.ok(task.result);
  assert.equal(overview(disk.reload()).solved,0);
  assert.deepEqual(nextTrip(disk.reload()),{level:0,game:'depot',hold:false});
  task.submit();
  assert.equal(overview(disk.reload()).solved,1);
  assert.equal(nextTrip(disk.reload()).game,'people');
});

test('branching after reload keeps the other clock’s cursor and pending result',()=>{
  const disk = device();
  const now = station(disk,2,'dispatch',false);
  const wait = station(disk,2,'dispatch',true);
  for (let i=0;i<now.size;i++) now.apply(i);
  for (let i=0;i<wait.size;i++) wait.apply(i);
  const original = now.resume();
  const saved = wait.resume();
  const scene = scenario(2,false);
  const fork = dispatch.fork(scene,original,1);
  disk.reload().open(2,'dispatch',false).save(fork);
  assert.equal(now.resume().cursor,1);
  assert.deepEqual(wait.resume(),saved);
  assert.deepEqual(now.resume().commands,original.commands);
  assert.equal(dispatch.restore(scene,saved),null);
  wait.submit();
  assert.equal(now.resume().cursor,1);
  const remaining = selectLines(overview(disk.reload()).rows,'single');
  assert.equal(remaining.length,1);
  assert.deepEqual(nextCell(remaining),{level:2,game:'dispatch',hold:false});
});

test('switching from a slow walk in a story to a timed experiment never mutates the story',()=>{
  const disk = device();
  const first = disk.reload().open(5,'people');
  const narrative = session(5,first.data,first.save);
  narrative.focus(2);
  narrative.ask();
  narrative.decide(true);
  narrative.speed(85);
  const prior = first.data;
  assert.equal(prior.pace,85);
  const lab = disk.reload().open(5,'timing',false);
  const puzzle = experiment(5,false,lab.data,lab.save);
  assert.equal(puzzle.sheet.task.pace,100);
  puzzle.probe(30);
  puzzle.mark('start',9);
  puzzle.mark('end',20);
  puzzle.verify();
  assert.ok(lab.finish(puzzle.result));
  const log = disk.reload();
  assert.deepEqual(nextTrip(log),{level:5,game:'people',hold:false});
  const resumed = log.open(5,'people');
  assert.deepEqual(resumed.data,prior);
  const again = session(5,resumed.data,resumed.save);
  assert.deepEqual(again.result,narrative.result);
  resumed.finish(again.completion);
  assert.equal(disk.reload().story(5).focus,2);
  assert.ok(disk.reload().story(5).hold);
  assert.equal(disk.reload().record(5,'timing',false).seconds,0);
});

test('multiple evenings can resume from a mixture of in-progress stories and lab clocks',()=>{
  const disk = device();
  for (const i of levels) {
    const entry = disk.reload().open(i,'people');
    const game = session(i,entry.data,entry.save);
    game.focus(i%3);
    game.ask();
    game.decide(i%2===1);
    const task = station(disk,i,'cabin',true);
    task.apply(0);
  }
  assert.equal(disk.reload().recent().length,16);
  for (const i of levels.slice().reverse()) {
    const log = disk.reload();
    assert.deepEqual(nextTrip(log),{level:i,game:'cabin',hold:true});
    const task = station(disk,i,'cabin',true);
    for (let n=1;n<task.size;n++) task.apply(n);
    task.submit();
    const current = disk.reload();
    assert.deepEqual(nextTrip(current),{level:i,game:'people',hold:false});
    const slot = current.open(i,'people');
    const game = session(i,slot.data,slot.save);
    assert.deepEqual(game.completion,{focus:i%3,hold:i%2===1});
    assert.ok(slot.finish(game.completion));
  }
  assert.equal(overview(disk.reload()).solved,8);
  assert.equal(overview(disk.reload()).voiceCount,8);
  assert.deepEqual(disk.reload().recent(),[]);
});

test('a late save from an earlier chapter cannot undo a completed shift in a newer tab',()=>{
  const disk = device();
  const task = station(disk,1,'cabin',false);
  task.apply(0);
  const early = disk.reload();
  const stale = early.open(1,'cabin',false);
  const original = stale.data;
  for (let n=1;n<task.size;n++) task.apply(n);
  const expected = task.submit();
  const after = disk.raw();
  stale.save(original);
  assert.equal(early.issue,'changed');
  assert.equal(disk.raw(),after);
  assert.deepEqual(disk.reload().record(1,'cabin',false),expected);
});
