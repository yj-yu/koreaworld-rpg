import assert from 'node:assert/strict';
import test from 'node:test';
import { campaign, chapters, extras, stats, storageKey, improve } from '../../public/journey/moving-day/campaign.js';
import { households } from '../../public/journey/moving-day/households.js';
import { instructions, names } from '../../public/journey/moving-day/chapters.js';

const excellent = {score:100,moves:8};
function fixture(value) {
  let raw = value;
  const open = () => campaign(key=>{
    assert.equal(key,storageKey);
    return raw;
  },(key,data)=>{
    assert.equal(key,storageKey);
    raw = data;
  });
  return { open, raw:()=>raw, replace(v){raw=v;} };
}

test('Unique stable IDs and bilingual dispatch cards for every district',()=>{
  assert.equal(households.length,8);
  assert.equal(new Set(households.map(h=>h.id)).size,8);
  assert.equal(new Set(households.map(h=>h.district)).size,8);
  for (const h of households) {
    assert.match(h.district,/^11\d{3}$/);
    for (const field of ['area','name','wish','call','box','memory','next','old','arrival','return']) {
      assert.match(h[field][0],/[가-힣]/);
      assert.doesNotMatch(h[field][1],/[가-힣]/);
      assert.ok(h[field][1].length);
    }
  }
  for (const key of [...chapters,...extras]) {
    assert.equal(names[key].length,2);
    assert.equal(instructions[key].length,2);
  }
});

test('Each move resumes across reloads and keeps independent local jobs available',()=>{
  const db = fixture();
  for (let level=0;level<households.length;level++) {
    for (const [i,name] of chapters.entries()) {
      const book = db.open();
      assert.equal(book.all()[level].played,i);
      assert.equal(book.stage(level,chapters[i+1]),null);
      assert.ok(book.stage(level,extras[0]));
      assert.equal(book.visit(level,households[level].district),false);
      const draft = {i,trail:['b']};
      const stage = book.stage(level,name);
      assert.ok(stage.save(draft));
      draft.trail.push('mutated');
      assert.deepEqual(stage.data,{i,trail:['b']});
      const loaded = db.open().stage(level,name);
      assert.deepEqual(loaded.data,stage.data);
      loaded.data.trail.push('tamper');
      assert.deepEqual(loaded.data,stage.data);
      assert.ok(loaded.finish(excellent));
      assert.equal(db.open().stage(level,name).data,null);
    }
    const book = db.open();
    assert.deepEqual(book.all()[level],{played:6,total:600,perfect:6,complete:true,visited:false});
    assert.equal(book.visit(level,households[(level+1)%8].district),false);
    assert.equal(book.visit(level,households[level].district),true);
    assert.equal(book.visit(level,households[level].district),false);
    assert.equal(db.open().all()[level].visited,true);
    for (const key of extras.slice().reverse()) {
      assert.ok(db.open().stage(level,key).finish(excellent));
      assert.deepEqual(db.open().progress(level).results[key],excellent);
    }
    assert.equal(db.open().all()[level].total,600);
  }
});

test('Replaying a finished chapter keeps best results, future progress and other drafts',()=>{
  const db = fixture();
  const book = db.open();
  for (const name of chapters) book.stage(2,name).finish(excellent);
  book.stage(2,'truck').save({packed:1});
  book.stage(2,'lift').finish({score:55,moves:2});
  book.stage(2,'lift').finish({score:100,moves:3});
  assert.deepEqual(db.open().progress(2).results.lift,{score:100,moves:3});
  assert.deepEqual(db.open().stage(2,'truck').data,{packed:1});
  assert.equal(stats(book.progress(2)).total,600);
  book.progress(2).results.truck.score = 1;
  assert.equal(book.progress(2).results.truck.score,100);
  assert.equal(book.stage(-1,'lift'),null);
  assert.equal(book.stage(8,'lift'),null);
  assert.equal(book.stage(1,'constructor'),null);
});

test('Invalid scores and failed chapter saves cannot unlock a household',()=>{
  const db = fixture();
  const stage = db.open().stage(0,'lift');
  for (const result of [null,{},[],{score:101,moves:0},{score:1,moves:-1},
    {score:0.5,moves:1},{score:1,moves:Infinity},{score:'99',moves:0}]) {
    assert.equal(improve(excellent,result),excellent);
    assert.equal(stage.finish(result),false);
  }
  assert.equal(stage.save({oversize:'a'.repeat(32768)}),false);
  const circular = {};
  circular.data = circular;
  assert.equal(stage.save(circular),false);
  assert.equal(db.raw(),undefined);
  assert.equal(db.open().stage(0,'truck'),null);
});

test('Noncontiguous records cannot unlock later jobs or fabricate visits',()=>{
  const db = fixture(JSON.stringify({version:1,byId:{
    flour:{results:{meal:excellent,garden:excellent},visited:true,drafts:{truck:{skipped:true}}}
  }}));
  const book = db.open();
  assert.equal(book.all()[0].visited,false);
  assert.equal(book.stage(0,'meal'),null);
  assert.deepEqual(book.progress(0).results.garden,excellent);
  assert.deepEqual(book.progress(0).drafts,{});
});

test('Foreign saves and corrupt JSON survive an entire in-memory playthrough',()=>{
  for (const raw of ['{','true','{"version":2,"byId":{}}','{"version":1,"byId":[]}']) {
    const db = fixture(raw);
    const book = db.open();
    assert.ok(book.problem);
    for (const name of chapters) book.stage(0,name).finish(excellent);
    assert.ok(book.all()[0].complete);
    assert.equal(db.raw(),raw);
  }
});

test('A stale session never overwrites another tab or a cleared slot',()=>{
  const db = fixture();
  const first = db.open(), second = db.open();
  first.stage(3,'lift').save({a:1});
  second.stage(4,'lift').save({b:2});
  assert.equal(second.problem,'changed');
  assert.deepEqual(db.open().stage(3,'lift').data,{a:1});
  assert.equal(db.open().stage(4,'lift').data,null);
  db.replace(null);
  first.stage(3,'lift').finish(excellent);
  assert.equal(first.problem,'changed');
  assert.equal(db.raw(),null);
});

test('Storage denied at read or write time does not trap the player',()=>{
  const deny = ()=>{throw Error('quota');};
  for (const read of [deny,()=>null]) {
    const book = campaign(read,deny);
    assert.ok(book.stage(0,'lift').finish(excellent));
    assert.ok(book.stage(0,'truck'));
    assert.equal(book.problem,'unavailable');
  }
});
