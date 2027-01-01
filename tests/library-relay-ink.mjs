import assert from 'node:assert/strict';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { chapters } from '../public/journey/library-relay/editions.js';
import { pressOrder } from '../public/journey/library-relay/press.js';
import { createJournal } from '../public/journey/library-relay/journal.js';
import { candidates, engraving } from '../public/journey/library-relay/ink.js';
import { postcards } from '../public/journey/library-relay/postcards.js';
import { sideLength, validImpression } from '../public/journey/library-relay/impressions.js';

// Place whole ink runs with a mandatory gap, independently of the
// game's masks. Prune a row if no permitted column starts with that prefix.
function patterns(size,clue) {
  const widths = clue==='0' ? [] : clue.split(' ').map(Number);
  const list = [];
  function place(prefix,index) {
    if (index===widths.length) {
      list.push(prefix.padEnd(size,'0'));
      return;
    }
    const run = '1'.repeat(widths[index]);
    const gap = index ? 1 : 0;
    for (let i=gap;i+prefix.length+run.length<=size;i++)
      place(prefix+'0'.repeat(i)+run,index+1);
  }
  place('',0);
  return list;
}
function answers(puzzle) {
  const {size,lines} = puzzle;
  const choices = lines.map(({clue})=>patterns(size,clue));
  const solutions = [];
  const columns = choices.slice(size).map(values=>{
    const prefixes = new Set();
    for (const v of values) for (let i=1;i<=size;i++) prefixes.add(v.slice(0,i));
    return prefixes;
  });
  function visit(rows,prefixes) {
    if (rows.length===size) return solutions.push(rows.join(''));
    for (const bits of choices[rows.length]) {
      const next = prefixes.map((v,i)=>v+bits[i]);
      if (next.every((v,i)=>columns[i].has(v))) visit([...rows,bits],next);
      if (solutions.length>1) return;
    }
  }
  visit([],Array(size).fill(''));
  return solutions;
}

const drawings = new Set();
let hints = 0;
for (const [region] of libraryAreas) {
  const pair = postcards[region];
  assert.equal(pair.length,2);
  for (const [side,card] of pair.entries()) {
    for (const field of [card.title,card.text]) {
      assert.match(field[0],/[가-힣]/);
      assert.match(field[1],/[a-z]/);
      assert.doesNotMatch(field[1],/[가-힣]/);
    }
    const puzzle = card.puzzle;
    assert.equal(puzzle.size,sideLength(side));
    const solutions = answers(puzzle);
    assert.equal(solutions.length,1,card.title[1]);
    const [goal] = solutions;
    assert.ok(!drawings.has(goal));
    drawings.add(goal);
    let board = puzzle.blank;
    while (!puzzle.inspect(board).done) {
      const hint = puzzle.hint(board);
      assert.ok(hint?.forced.length,card.title[1]);
      const values = hint.cells.map(i=>board[i]).join('');
      const available = patterns(puzzle.size,hint.clue).filter(bits=>
        [...bits].every((bit,i)=>values[i]==='?' || bit===values[i]));
      assert.equal(hint.possible,available.length);
      for (const {index,ink} of hint.forced) {
        assert.ok(available.every(bits=>bits[hint.cells.indexOf(index)]===ink));
        assert.equal(board[index],'?');
        assert.equal(ink,goal[index]);
      }
      const next = puzzle.apply(board);
      assert.notEqual(board,next);
      board=next;
      hints++;
    }
    assert.equal(board.replaceAll('?','0'),goal);
    assert.equal(puzzle.hint(board),null);
    assert.equal(puzzle.apply(board),null);
    for (let i=0;i<goal.length;i++) {
      const error = puzzle.mark(goal,i,goal[i]==='0' ? '1' : '0');
      assert.equal(puzzle.inspect(error).done,false);
      assert.equal(puzzle.hint(error).erase,i);
      assert.equal(puzzle.apply(error),puzzle.mark(goal,i,'?'));
    }
  }
}
assert.equal(drawings.size,30);
assert.deepEqual(candidates('???','0'),['000']);
assert.deepEqual(candidates('1??1','2'),[]);
assert.deepEqual(candidates('0?1','1'),['001']);
assert.deepEqual(candidates('?'.repeat(9),'3'),[]);
for (const bad of [null,[],'',Array(6),Array(6).fill('..1...')]) assert.equal(engraving(bad),null);
const puzzle = postcards['대전'][0].puzzle;
for (const i of [-1,0.5,'2',NaN,36]) assert.equal(puzzle.mark(puzzle.blank,i,'1'),null);
for (const bad of [null,'',[],1,'X'.repeat(36),'1'.repeat(64)]) {
  assert.equal(validImpression(0,bad),false);
  assert.equal(puzzle.inspect(bad),null);
}
let slot = {v:1,editions:{'대전':{found:15,edited:0}}};
let fail = false;
const open = ()=>createJournal(()=>slot,value=>{
  if (fail) return false;
  slot = value;
});
let journal = open();
const region = '대전';
const sheet = puzzle.mark(puzzle.blank,0,'0');
assert.equal(journal.stamp(region,0,sheet),false);
assert.equal(journal.card(region,0),null);
function bind(mode) {
  const job = pressOrder(region,mode);
  let hint;
  while ((hint=job.hint(journal.binding(region,mode).log)))
    assert.ok(journal.bind(region,mode,hint.depth));
}
bind('exchange');
assert.equal(journal.card(region,0),'');
assert.equal(journal.card(region,1),null);
assert.equal(journal.stamp(region,1,'0'.repeat(64)),false);
for (const bad of [null,-1,'0',2]) assert.equal(journal.stamp(region,bad,sheet),false);
const sleeping = open();
assert.ok(journal.stamp(region,0,sheet));
assert.equal(sleeping.stamp(region,0,puzzle.blank),false);
fail = true;
assert.equal(journal.stamp(region,0,puzzle.blank),false);
assert.equal(journal.card(region,0),sheet);
fail = false;
journal = open();
for (const mode of chapters.slice(1)) bind(mode);
assert.ok(journal.stamp(region,1,'0'.repeat(64)));
assert.equal(open().card(region,0),sheet);
assert.equal(open().card('강원',0),null);
assert.equal(open().card('__proto__',0),null);
slot.cards.boards[region][1] = 42;
assert.equal(open().card(region,1),'');
assert.equal(open().card(region,0),sheet);
slot.cards.caption = 'future print';
slot.cards.boards.extra = ['opaque'];
slot.cards.boards[region].push({ plate:'future' });
assert.equal(open().card(region,2),null);
assert.ok(open().stamp(region,0,sheet));
assert.equal(slot.cards.caption,'future print');
assert.deepEqual(slot.cards.boards.extra,['opaque']);
assert.deepEqual(slot.cards.boards[region],[sheet,null,{ plate:'future' }]);
slot.cards.boards[region] = [null,null,'later'];
assert.ok(open().stamp(region,0,sheet));
assert.deepEqual(slot.cards.boards[region],[sheet,null,'later']);
slot.cards.v = 2;
assert.equal(open().stamp(region,0,puzzle.blank),false);
assert.equal(slot.cards.v,2);
console.log('Unique postcard engravings, forced line hints and saved albums passed',drawings.size,hints);
