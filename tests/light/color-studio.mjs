import test from 'node:test';
import assert from 'node:assert/strict';
import { decode, encode, example, historyLimit, record, restoreBook, edit, project, start } from '../../public/journey/light/color/studio.js';
import { nextCell } from '../../public/journey/light/color/maker.js';

test('all pose digits, high bits and last pixel survive a short code round trip',()=>{
  for(let i=0;i<100;i++) {
    const frame=example(i%3);
    frame.poses=Array(3).fill([Math.floor(i/25),Math.floor(i%25/5)-2,i%5-2]).flat();
    frame.grid=frame.grid.map((_,j)=>(i+j)%8);
    const code=encode(frame);
    assert.ok(code.length<=42);
    assert.deepEqual(decode(code),frame);
  }
});

test('reject transcription errors, trailing data, malformed history and invalid poses',()=>{
  const code=encode(example(0));
  for(const invalid of [null,2,[],{},code+'\n',code.slice(1),code.replace('LP1','LP2'),
    code.replace('.0.','.1.'),code.replace('121212','121211'),'<script>']) {
    assert.equal(decode(invalid),null);
  }
  assert.throws(()=>encode({...example(0),poses:Array(9).fill(4)}),TypeError);
  assert.throws(()=>encode({...example(0),grid:Array(49).fill(8)}),TypeError);
  const book=start();
  for(const invalid of [{cursor:-1},{cursor:1},{codes:Array(5)},{codes:[code,'invalid']},{v:2}]) {
    assert.equal(restoreBook({...book,...invalid}),null);
  }
});

test('centred projection, shifting, baking, mirror and inverse preserve inactive slides',()=>{
  const a=example(1);
  assert.deepEqual(project(a),a.grid);
  const b=edit(edit(a,1,'move-3+'),1,'move-4-');
  assert.notDeepEqual(project(b),a.grid);
  const flat=edit(b,1,'flatten');
  assert.deepEqual(flat.grid,project(b));
  assert.deepEqual(project(flat),project(b));
  assert.deepEqual(edit(b,1,'centre'),a);
  for(const tool of ['mirror','invert','pixel-48']) {
    const edited=edit(a,1,tool);
    assert.deepEqual(edit(edited,1,tool),a);
    assert.ok(edited.grid.every((n,i)=>(n & 5)===(a.grid[i] & 5)));
  }
  const empty=edit(a,0,'blank');
  const lit=[0,1,2].reduce((frame,i)=>edit(frame,i,'pixel-24'),empty);
  assert.equal(project(lit)[24],7);
  assert.equal(project(edit(lit,0,'clear'))[24],6);
});

test('history saves only effective actions, branches and stays under the shelf budget',()=>{
  let book=start();
  assert.equal(record(book,example(0)),book);
  let frame=example(0);
  for(let i=0;i<100;i++) {
    frame=edit(frame,i%3,'pixel-'+(i%49));
    book=record(book,frame);
  }
  assert.equal(book.codes.length,historyLimit);
  const text=JSON.stringify(book);
  assert.ok(Buffer.byteLength(text)<16384);
  assert.deepEqual(restoreBook(JSON.parse(text)),book);
  const fork=record({...book,cursor:4},example(2));
  assert.equal(fork.cursor,5);
  assert.equal(fork.codes.length,6);
});

test('keyboard navigation stays within each row and column',()=>{
  assert.equal(nextCell(6,'ArrowRight'),6);
  assert.equal(nextCell(7,'ArrowLeft'),7);
  assert.equal(nextCell(30,'ArrowUp'),23);
  assert.equal(nextCell(48,'ArrowDown'),48);
  assert.equal(nextCell(30,'Home'),28);
  assert.equal(nextCell(30,'End'),34);
});
