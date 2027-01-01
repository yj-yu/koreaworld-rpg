import test from 'node:test';
import assert from 'node:assert/strict';
import {book,puzzles,levels} from '../../public/journey/thirty/book.js';
import {line,overview,measures,selectLines,nextCell,chapterOrder} from '../../public/journey/thirty/review.js';
import {clocks,labels} from '../../public/journey/thirty/hub.js';
import {names} from '../../public/journey/thirty/people/names.js';

function log() {
  let text = null;
  return book(()=>text,value=>{text=value;});
}

function solve(journal,level,key,hold,seconds) {
  return journal.open(level,key,hold).finish({moves:1,seconds});
}

test('each lab has a bilingual name and an explicit measure',()=>{
  assert.deepEqual(Object.keys(measures).sort(),puzzles.slice().sort());
  assert.equal(clocks.length,2);
  for (const key of puzzles) {
    assert.match(labels[key][0],/[가-힣]/);
    assert.match(labels[key][1],/[A-Za-z]/);
    assert.match(measures[key][0],/[가-힣]/);
    assert.match(measures[key][1],/[A-Za-z]/);
  }
  for (const level of levels) {
    assert.equal(names(level).length,3);
    for (const n of names(level)) assert.ok(n.length===2 && n.every(Boolean));
  }
});

test('signed differences always mean wait minus immediate, even when zero',()=>{
  const j = log();
  for (const [i,n] of [10,15,20].entries()) {
    const key = puzzles[i];
    assert.equal(line(j,0,key).difference,null);
    solve(j,0,key,true,n);
    assert.equal(line(j,0,key).difference,null);
    solve(j,0,key,false,15);
    const row = line(j,0,key);
    assert.ok(row.paired);
    assert.equal(row.difference,n-15);
  }
  assert.throws(()=>line(j,0,'people'),RangeError);
});

test('a best result of zero is a completed timetable',()=>{
  const j = log();
  solve(j,7,'letters',true,0);
  solve(j,7,'letters',false,0);
  const {rows,paired,solved} = overview(j);
  assert.equal(paired,1);
  assert.equal(solved,2);
  const [saved] = selectLines(rows,'paired');
  assert.equal(saved.level,7);
  assert.equal(saved.difference,0);
  assert.equal(nextCell([saved]),null);
});

test('pending replays stay visible without erasing either completed time',()=>{
  const j = log();
  solve(j,2,'dispatch',false,72);
  solve(j,2,'dispatch',true,90);
  j.open(2,'dispatch',true).save({v:1,commands:[]});
  const {rows} = overview(j);
  const active = selectLines(rows,'active');
  assert.equal(active.length,1);
  assert.equal(active[0].difference,18);
  assert.equal(selectLines(active,'open').length,0);
  assert.deepEqual(nextCell(rows),{level:2,game:'dispatch',hold:true});
});

test('filters distinguish missing clocks from entirely new exercises',()=>{
  const j = log();
  solve(j,5,'transfer',true,31);
  solve(j,1,'transfer',false,6);
  solve(j,1,'transfer',true,7);
  solve(j,6,'depot',false,15);
  const {rows} = overview(j);
  assert.equal(selectLines(rows,'all').length,levels.length*puzzles.length);
  assert.equal(selectLines(rows,'open','transfer').length,7);
  assert.equal(selectLines(rows,'single').length,2);
  const transfer = selectLines(rows,'single','transfer');
  assert.deepEqual(nextCell(transfer),{level:5,game:'transfer',hold:false});
  assert.deepEqual(nextCell(selectLines(rows,'single','depot')),{level:6,game:'depot',hold:true});
  assert.equal(selectLines(rows,'paired','transfer').length,1);
  assert.equal(selectLines(rows,'active').length,0);
  assert.throws(()=>selectLines(rows,'missing'),RangeError);
});

test('recommendations stay within the selected lab',()=>{
  const j = log();
  j.open(1,'timing').save({v:1});
  const {rows} = overview(j);
  const choice = nextCell(selectLines(rows,'open','platform'));
  assert.deepEqual(choice,{level:0,game:'platform',hold:false});
  assert.equal(nextCell([]),null);
});

test('replay of the same viewpoint does not inflate passenger count',()=>{
  const j = log();
  for (const hold of [false,true]) {
    for (const focus of [0,1,0]) j.open(2,'people').finish({focus,hold});
  }
  const stats = overview(j);
  assert.equal(stats.voiceCount,4);
  assert.equal(stats.complete,0);
  assert.equal(stats.solved,0);
  assert.equal(stats.paired,0);
});

test('opening comparison from an evening puts that evening first without changing campaign order',()=>{
  const original = levels.slice();
  for (const i of levels) {
    const order = chapterOrder(i);
    assert.equal(order[0],i);
    assert.equal(new Set(order).size,levels.length);
    assert.deepEqual(order.slice(1),original.filter(x=>x!==i));
  }
  assert.throws(()=>chapterOrder(9),RangeError);
  assert.deepEqual(chapterOrder(null),original);
  assert.deepEqual(levels,original);
});
