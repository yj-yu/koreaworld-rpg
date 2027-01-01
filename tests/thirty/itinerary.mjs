import assert from 'node:assert/strict';
import test from 'node:test';
import {book,levels,puzzles,nextTrip} from '../../public/journey/thirty/book.js';
import {
  encode,parseCode,editor,progress,maximum,suggested
} from '../../public/journey/thirty/itinerary.js';

const all = levels.flatMap(level=>puzzles.flatMap(game=>
  [false,true].map(hold=>({level,game,hold}))));
const one = all[0];
const pair = all.slice(0,2);
const sample = 'BUS1-T1A-T1B';
const result = {moves:1,seconds:12};

function device(raw=null) {
  return {
    open:()=>book(()=>raw,value=>{raw=value;}),
    text:()=>raw
  };
}

test('every lab, evening and departure round-trips without token collisions',()=>{
  const ids = new Set();
  for (const item of all) {
    const code = encode([item]);
    ids.add(code);
    assert.deepEqual(parseCode(code),[item]);
  }
  assert.equal(ids.size,levels.length*puzzles.length*2);
  assert.equal(encode(pair),sample);
});

test('lowercase or surrounding whitespace is accepted, but extra data is rejected',()=>{
  assert.deepEqual(parseCode('  bus1-t1a-t1b\n'),pair);
  for (const invalid of [
    null,{},5,[],true,'','BUS1','BUS1-',sample+'-','BUS1-T1A-T1A','BUS1-t1a-T1A',
    'BUS2-T1B','BUS1-XXB','BUS1-T0A','BUS1-T9A','BUS1-T1C','BUS1-T11A','BUS1-T 1B',
    'BUS1-T1B/#','BUS1-T1B\n-T1A','BUS1-<script>','BUS1-T1B?value=1234',
    ' '.repeat(100)+sample,'BUS1-T1A-T1B-T2A-T2B-T3A-T3B-T4A-T4B-T5A-T5B-T6A-T6B-T7A'
  ]) assert.equal(parseCode(invalid),null);
});

test('only recognized activities and explicit clock booleans can be encoded',()=>{
  for (const value of [
    {},null,[],[one,one],all.slice(0,maximum+1),[null],
    [{...one,game:'people'}],[{...one,game:'toString'}],
    [{...one,level:8}],[{...one,level:0.5}],[{...one,hold:1}]
  ]) assert.throws(()=>encode(value),RangeError);
});

test('only exercise selection is shared, never results or arbitrary player data',()=>{
  const enriched = {...one,progress:result,name:'guest',draft:['hidden']};
  const code = encode([enriched]);
  assert.equal(code,'BUS1-T1A');
  const edit = editor('');
  edit.add(enriched);
  assert.deepEqual(edit.items,[one]);
  assert.deepEqual(parseCode(code),[one]);
});

test('presets span different themes, keep both clocks distinct and wrap at the last evening',()=>{
  const visited = new Set();
  for (const level of levels) {
    const choices = suggested(level);
    assert.ok(choices.length>=4);
    for (const choice of choices) {
      assert.equal(choice.name.length,2);
      assert.equal(choice.note.length,2);
      assert.deepEqual(parseCode(encode(choice.items)),choice.items);
      for (const item of choice.items) {
        visited.add(item.game);
        assert.ok([level,(level+1)%8].includes(item.level));
      }
    }
  }
  assert.deepEqual([...visited].sort(),puzzles.slice().sort());
});

test('adding both clocks leaves a pre-existing one in place',()=>{
  const edit = editor('');
  const [a,b] = pair;
  assert.equal(edit.add(b),'added');
  assert.equal(edit.add(a,true),'added');
  assert.deepEqual(edit.items,[b,a]);
  assert.equal(edit.add(a,true),'duplicate');
  assert.equal(edit.add(a),'duplicate');
  assert.ok(edit.undo(-1));
  assert.deepEqual(edit.items,[b]);
  assert.ok(edit.undo(-1));
  assert.equal(edit.changed,false);
});

test('adding a pair is atomic when one slot is free',()=>{
  const items = all.slice(0,maximum-1);
  const edit = editor(encode(items));
  assert.equal(edit.add(all[maximum+1],true),'full');
  assert.deepEqual(edit.items,items);
  assert.equal(edit.previous,false);
  assert.equal(edit.add(all[maximum-1],true),'added');
  assert.equal(edit.items.length,maximum);
  assert.equal(edit.add(all[maximum]),'full');
});

test('changing order does not alter a saved copy or accept an invalid move',()=>{
  const edit = editor(sample);
  for (const [pos,delta] of [[0,-1],[1,1],[0,2],[-1,1],[1,0],[0.5,1]]) {
    assert.equal(edit.move(pos,delta),false);
  }
  assert.equal(edit.previous,false);
  assert.equal(edit.remove(-1),false);
  assert.equal(edit.remove(3),false);
  assert.ok(edit.move(1,-1));
  assert.equal(edit.changed,true);
  assert.equal(edit.code,'BUS1-T1B-T1A');
  edit.items[0].level = 7;
  assert.equal(edit.code,'BUS1-T1B-T1A');
  assert.ok(edit.undo(-1));
  assert.equal(edit.changed,false);
  assert.equal(edit.code,sample);
});

test('invalid imports leave both current and redo entries intact',()=>{
  const edit = editor(sample);
  edit.remove(0);
  edit.undo(-1);
  assert.equal(edit.load('unrelated'),false);
  assert.equal(edit.next,true);
  assert.equal(edit.code,sample);
  edit.undo(1);
  assert.deepEqual(edit.items,[pair[1]]);
  assert.ok(edit.load('bus1-e1a'));
  assert.equal(edit.code,'BUS1-E1A');
  assert.equal(edit.undo(-1),true);
  assert.deepEqual(edit.items,[pair[1]]);
  assert.ok(edit.move(0,1)===false);
  edit.add(one);
  assert.equal(edit.next,false);
});

test('bounded undo retains the latest edits after a long design session',()=>{
  const edit = editor(sample);
  for (let i=0;i<150;i++) assert.ok(edit.move(0,1));
  assert.equal(edit.code,sample);
  let count = 0;
  while (edit.undo(-1)) count++;
  assert.equal(count,39);
  assert.equal(edit.undo(-2),false);
  while (edit.undo(1)) count--;
  assert.equal(count,0);
  assert.equal(edit.code,sample);
});

test('saving, reopening and deleting a timetable keep drafts and records',()=>{
  const disk = device();
  const log = disk.open();
  log.open(0,'transfer',true).finish(result);
  log.open(0,'transfer',false).save({v:1,steps:[]});
  const next = nextTrip(log);
  assert.ok(log.setItinerary(sample));
  const reloaded = disk.open();
  assert.equal(reloaded.itinerary(),sample);
  const status = progress(reloaded,parseCode(sample));
  assert.equal(status.next,0);
  assert.equal(status.done,1);
  assert.equal(status.rows[0].draft,true);
  assert.equal(status.complete,false);
  assert.equal(reloaded.setItinerary('broken'),false);
  assert.equal(reloaded.itinerary(),sample);
  assert.ok(reloaded.setItinerary(''));
  assert.equal(disk.open().itinerary(),'');
  assert.deepEqual(disk.open().record(0,'transfer',true),result);
  assert.deepEqual(nextTrip(disk.open()),next);
});

test('personal lists count prior solutions and preserve the order of missing work',()=>{
  const log = device().open();
  assert.equal(progress(log,[]).complete,false);
  const items = parseCode(sample);
  log.open(0,'transfer',false).finish(result);
  assert.equal(progress(log,items).next,1);
  log.open(0,'transfer',true).finish(result);
  log.open(0,'transfer',false).save({v:1});
  const status = progress(log,items);
  assert.equal(status.next,-1);
  assert.ok(status.complete);
  assert.equal(status.rows[0].draft,true);
  assert.equal(status.done,2);
});

test('a future list version keeps the entire previous book unchanged',()=>{
  const disk = device();
  disk.open().setItinerary(sample);
  const future = disk.text().replace('BUS1','BUS2');
  const changed = device(future);
  const log = changed.open();
  assert.equal(log.issue,'unknown');
  log.setItinerary(sample);
  assert.equal(changed.text(),future);
  assert.throws(()=>editor('BUS2-T1A'),RangeError);
});

test('books created without the optional timetable still reopen',()=>{
  const disk = device();
  disk.open().open(0,'transfer').finish(result);
  const obj = JSON.parse(disk.text());
  delete obj.itinerary;
  const old = device(JSON.stringify(obj));
  assert.equal(old.open().itinerary(),'');
  assert.deepEqual(old.open().record(0,'transfer'),result);
  old.open().setItinerary(sample);
  assert.equal(old.open().itinerary(),sample);
});
