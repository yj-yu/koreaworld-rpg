import test from 'node:test';
import assert from 'node:assert/strict';
import {book,slot,heard,levels,puzzles,activities,summary,nextTrip} from '../../public/journey/thirty/book.js';
import {workshop} from '../../public/journey/thirty/platform/session.js';

function device(raw=null) {
  const writes = [];
  return {
    get raw() { return raw; },
    get count() { return writes.length; },
    open:()=>book(()=>raw,s=>{raw=s;writes.push(s);})
  };
}
const result = {moves:3,seconds:59};

test('every activity has isolated storage except for the departure choice inside a story',()=>{
  const slots = new Set();
  for (const level of levels) {
    assert.equal(slot(level,'people',false),slot(level,'people',true));
    slots.add(slot(level,'people'));
    for (const key of puzzles) {
      for (const hold of [false,true]) slots.add(slot(level,key,hold));
    }
  }
  assert.equal(slots.size,levels.length*(1+puzzles.length*2));
  assert.equal(activities.length,puzzles.length+1);
  assert.throws(()=>slot(8,'people'),RangeError);
  assert.throws(()=>slot(-1,'people'),RangeError);
  assert.throws(()=>slot('0','platform'),RangeError);
  assert.throws(()=>slot(0,'__proto__'),RangeError);
  assert.throws(()=>slot(0,'people',0),RangeError);
});

test('opening and exploring an empty journal does not write a save',()=>{
  const disk = device();
  const log = disk.open();
  assert.deepEqual(nextTrip(log),{level:0,game:'people',hold:false});
  assert.deepEqual(log.recent(),[]);
  assert.equal(log.story(0),null);
  assert.equal(summary(log,0).complete,false);
  assert.equal(log.open(0,'people').data,null);
  assert.equal(disk.count,0);
});

test('a personal ending records the departure and viewpoint without grading it',()=>{
  const disk = device();
  let n = 0;
  for (const hold of [true,false]) for (const focus of [0,2,1]) {
    const log = disk.open();
    const story = log.open(1,'people');
    story.save({v:1,focus});
    assert.ok(story.finish({focus,hold}));
    assert.equal(story.data,null);
    const restored = disk.open();
    assert.equal(restored.story(1).focus,focus);
    assert.equal(restored.story(1).hold,hold);
    assert.equal(summary(restored,1).voices,++n);
    assert.ok(heard(restored.story(1),hold,focus));
    assert.equal(restored.record(1,'people'),null);
  }
  disk.open().open(1,'people').finish({hold:false,focus:1});
  assert.equal(summary(disk.open(),1).voices,6);
  assert.equal(disk.open().story(1).seen,63);
  assert.equal(disk.open().story(0),null);
});

test('clock-specific best records compare seconds, then moves, and survive worse replays',()=>{
  const disk = device();
  const log = disk.open();
  const a = log.open(4,'platform',true);
  const b = log.open(4,'platform',false);
  a.finish(result);
  b.finish({moves:0,seconds:90});
  a.save({v:1});
  a.finish({moves:2,seconds:60});
  assert.equal(a.data,null);
  assert.deepEqual(log.record(4,'platform',true),result);
  a.finish({moves:2,seconds:59});
  assert.deepEqual(log.record(4,'platform',true),{moves:2,seconds:59});
  a.finish({moves:9,seconds:58});
  const next = disk.open();
  assert.deepEqual(next.record(4,'platform',false),{moves:0,seconds:90});
  assert.deepEqual(next.record(4,'platform',true),{moves:9,seconds:58});
});

test('mutating a draft, a result or a returned object cannot change saved state',()=>{
  const disk = device();
  const log = disk.open();
  const slot = log.open(0,'transfer',true);
  const draft = {v:1,steps:['bus']};
  slot.save(draft);
  draft.steps.push('other');
  slot.data.steps.pop();
  assert.deepEqual(slot.data.steps,['bus']);
  const value = {...result};
  slot.finish(value);
  value.seconds++;
  log.record(0,'transfer',true).moves++;
  assert.deepEqual(log.record(0,'transfer',true),result);
  log.open(0,'people').finish({hold:false,focus:2});
  log.story(0).seen = 0;
  assert.ok(heard(log.story(0),false,2));
});

test('invalid completions leave the working draft available',()=>{
  const disk = device();
  const log = disk.open();
  const story = log.open(2,'people');
  const puzzle = log.open(2,'dispatch');
  story.save({v:1});
  puzzle.save({v:1});
  for (const v of [null,{},result,{hold:1,focus:2},{hold:true,focus:3}]) {
    assert.equal(story.finish(v),false);
  }
  for (const n of [-1,Infinity,NaN,1.2,'0',1e7]) {
    assert.equal(puzzle.finish({moves:n,seconds:0}),false);
    assert.equal(puzzle.finish({moves:0,seconds:n}),false);
  }
  assert.equal(disk.count,2);
  assert.deepEqual(puzzle.data,{v:1});
  assert.deepEqual(story.data,{v:1});
});

test('resuming always uses the most recent unfinished activity and its original clock',()=>{
  const disk = device();
  const log = disk.open();
  const a = log.open(0,'dispatch',true);
  const b = log.open(0,'dispatch',false);
  const c = log.open(3,'people',true);
  a.save({step:1});
  b.save({step:2});
  c.save({focus:0});
  a.save({step:3});
  assert.equal(log.recent().length,3);
  assert.deepEqual(nextTrip(disk.open()),{level:0,game:'dispatch',hold:true});
  a.finish(result);
  assert.deepEqual(nextTrip(disk.open()),{level:3,game:'people',hold:false});
  c.save(null);
  assert.deepEqual(nextTrip(disk.open()),{level:0,game:'dispatch',hold:false});
  assert.deepEqual(b.data,{step:2});
});

test('the guided path covers evenings first and both versions of every lab afterwards',()=>{
  const disk = device();
  let turns = 0;
  while (turns<200) {
    const log = disk.open();
    const next = nextTrip(log);
    if (!next) break;
    const {level,game,hold} = next;
    const chosen = level%2===1;
    const current = log.open(level,game,hold);
    if (game==='people') {
      assert.equal(level,turns/activities.length);
      current.finish({hold:chosen,focus:1});
    } else {
      assert.equal(hold,turns<levels.length*activities.length ? chosen : !chosen);
      assert.equal(log.record(level,game,hold),null);
      current.finish(result);
    }
    turns++;
  }
  assert.equal(turns,levels.length*(1+2*puzzles.length));
  const log = disk.open();
  for (const i of levels) {
    assert.equal(summary(log,i).complete,true);
    assert.equal(summary(log,i).voices,1);
    assert.deepEqual(summary(log,i).covered,puzzles);
  }
  assert.equal(nextTrip(log),null);
});

test('finishing all labs without a story does not complete the evening',()=>{
  const log = device().open();
  puzzles.forEach((k,i)=>log.open(0,k,i%2===1).finish(result));
  assert.equal(summary(log,0).complete,false);
  assert.equal(nextTrip(log).game,'people');
  log.open(0,'people').finish({hold:true,focus:0});
  assert.equal(summary(log,0).complete,true);
  assert.equal(nextTrip(log).level,1);
});

test('stale tabs keep their own playable session and do not overwrite newer data',()=>{
  const disk = device();
  const first = disk.open();
  const second = disk.open();
  first.open(1,'platform').finish(result);
  const raw = disk.raw;
  second.open(0,'people').finish({hold:false,focus:1});
  assert.equal(second.issue,'changed');
  assert.equal(second.story(0).focus,1);
  assert.equal(disk.raw,raw);
  assert.equal(first.check(),true);
  assert.equal(disk.open().story(0),null);
});

test('corrupt or future-format saves remain byte-identical even after a new solution',()=>{
  const valid = {version:1,stories:{},drafts:{},records:{},recent:[]};
  for (const raw of ['','null','{','[]','x'.repeat(2000001),...[
    {version:3},{extra:true},{drafts:[]},{recent:{}},
    {stories:{0:{hold:false,focus:0,seen:64}}},
    {drafts:{'0/people':{v:2}}},{drafts:{'0/new':{}}},
    {records:{'0/transfer/0':{seconds:-1,moves:1}}}
  ].map(delta=>JSON.stringify({...valid,...delta}))]) {
    const disk = device(raw);
    const log = disk.open();
    assert.equal(log.issue,'unknown');
    log.open(0,'platform').finish(result);
    assert.equal(disk.raw,raw);
    assert.deepEqual(log.record(0,'platform'),result);
  }
});

test('restricted storage and quota exhaustion do not block a result',()=>{
  const fail = ()=>{throw Error('storage');};
  for (const log of [book(fail,fail),book(()=>null,fail)]) {
    const pending = log.open(1,'platform');
    assert.ok(pending.save({step:0}));
    assert.equal(log.issue,'storage');
    assert.ok(pending.finish(result));
    assert.deepEqual(log.record(1,'platform'),result);
  }
});

test('duplicate drafts skip a write and invalid replacements preserve the previous draft',()=>{
  const disk = device();
  const entry = disk.open().open(1,'platform');
  entry.save({step:1});
  entry.save({step:1});
  const cycle = {};
  cycle.self = cycle;
  for (const bad of [1,cycle,{value:'s'.repeat(16384)}]) assert.equal(entry.save(bad),false);
  assert.equal(disk.count,1);
  assert.deepEqual(entry.data,{step:1});
});

test('platform undo history and selection survive a real journal round trip',()=>{
  const disk = device();
  const start = workshop(0,false);
  start.edit(0,1);
  start.edit(1,2);
  start.select(1);
  start.rewind(-1);
  disk.open().open(0,'platform').save(start.draft);
  const log = disk.open();
  const slot = log.open(0,'platform');
  const copy = workshop(0,false,slot.data);
  assert.equal(copy.focus,1);
  assert.equal(copy.result,null);
  assert.ok(copy.rewind(1));
  assert.ok(slot.finish(copy.result));
  assert.equal(log.recent().length,0);
  assert.deepEqual(disk.open().record(0,'platform'),{moves:2,seconds:57});
});
