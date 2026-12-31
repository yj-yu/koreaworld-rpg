import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { records, regions, pageUrl } from '../public/journey/waterways/catalog.js';
import { fieldPuzzle, firstCourse, stages } from '../public/journey/waterways/fields.js';
import { createRound, flow, neighbor, puzzle, size, turn } from '../public/journey/waterways/puzzle.js';

// Solve backwards from the bottom right. Constrain east and south exits
// against already oriented cells. The source is fixed and only an actual
// win counts. This does not consult the generator's ambiguity filter.
function solutions(start) {
  const board = start.slice(), wins = [];
  function place(i,moves) {
    if (i<0) {
      if (flow(board).size===16) wins.push(moves);
      return;
    }
    const south = i<12 && !!(board[i+4]&1);
    const east = i%4!==3 && !!(board[i+1]&8);
    let mask = start[i], cost = 0;
    do {
      board[i] = mask;
      if (!!(mask&4)===south && !!(mask&2)===east &&
          (i>=4 || !(mask&1)) && (i%4 || !(mask&8))) {
        place(i-1,moves+cost);
      }
      if (i===0) break;
      mask = turn(mask);
      cost++;
    } while (mask!==start[i]);
  }
  place(15,0);
  return wins;
}

assert.equal(firstCourse,9);
assert.equal(stages,25);
for (let stage=firstCourse;stage<stages;stage++) {
  // First choices also form the bounded fallback for an unlucky seed.
  const {start} = fieldPuzzle(stage,()=>0,turn);
  assert.deepEqual(solutions(start),[20+stage-firstCourse]);
}

const variants = Array.from({length:stages},() => new Set());
let facilities = 0;
for (const [key] of regions) {
  for (const [area,rows] of records(JSON.parse(readFileSync(pageUrl(key))),key)) {
    for (const row of rows) {
      facilities++;
      const starts = new Set();
      for (let stage=0; stage<stages; stage++) {
        const { start,target } = puzzle(area,row,stage);
        if (stage>=firstCourse) assert.deepEqual(solutions(start),[20+stage-firstCourse]);
        starts.add(start.join(','));
        variants[stage].add(target.join(','));
        if (!stage) continue;
        assert.equal(flow(target).size,size);
        assert.equal(target[0],start[0]);
        let ends = 0, leaves = 0;
        for (const [i,mask] of target.entries()) {
          if (!(mask & (mask-1))) leaves++;
          for (let d=0; d<4; d++) if (mask & (1<<d)) {
            ends++;
            assert(target[neighbor(i,d)] & (1<<(d^2)));
          }
        }
        assert.equal(ends,30);
        if (stage === 4) assert.equal(leaves,2);
        const round = createRound(area,row.slice(),stage);
        assert.deepEqual(round.board,start);
        assert(round.wet.size<size);
        for (let i=1;i<size && round.wet.size<size;i++) {
          let mask = start[i];
          for (let n=0; n<3 && mask!==target[i] && round.wet.size<size; n++) {
            assert(round.rotate(i));
            mask = turn(mask);
            assert.equal(round.board[i],mask);
          }
        }
        assert.equal(round.wet.size,size);
        round.reset();
        assert.deepEqual(round.board,start);
        for (let i=1;i<size && round.wet.size<size;i++) assert(round.help());
        assert.equal(round.wet.size,size);
        assert(!round.help());
      }
      assert.equal(starts.size,stages);
    }
  }
}
assert.equal(facilities,3424);
assert(variants.every(layouts => layouts.size>=20));
console.log({facilities,layouts:variants.map(v => v.size)});

// Check the shape of the new fields separately from solvability. A
// connected but unrelated random tree should not pass as a slope or bank.
function checkParcel(board, first, width, height) {
  if (width === 1 && height === 1) return true;
  for (let left=1; left<width; left++) {
    let crossings = 0;
    for (let y=0; y<height; y++) if (board[first+4*y+left-1] & 2) crossings++;
    if (crossings === 1 && checkParcel(board,first,left,height) &&
        checkParcel(board,first+left,width-left,height)) return true;
  }
  for (let top=1; top<height; top++) {
    let crossings = 0;
    for (let x=0; x<width; x++) if (board[first+4*(top-1)+x] & 4) crossings++;
    if (crossings === 1 && checkParcel(board,first,width,top) &&
        checkParcel(board,first+4*top,width,height-top)) return true;
  }
  return false;
}

for (const key of variants[5]) {
  const board = key.split(',').map(Number);
  for (const mask of board.slice(1)) assert([1,8].includes(mask & 9));
}
for (const key of variants[6]) {
  const board = key.split(',').map(Number);
  const vertical = [1,2,5,6,9,10].every(i => board[i] & 4);
  const horizontal = [4,5,6,8,9,10].every(i => board[i] & 2);
  assert.notEqual(vertical,horizontal);
  const gates = vertical ? [1,5,9,13] : [4,5,6,7];
  assert.equal(gates.filter(i => board[i] & (vertical ? 2 : 4)).length,1);
}
for (const key of variants[7]) {
  const board = key.split(',').map(Number);
  assert.deepEqual([board[0],board[3],board[12],board[15]],[6,12,3,9]);
  assert.equal(board.filter(mask => !(mask & (mask-1))).length,4);
}
for (const key of variants[8]) assert(checkParcel(key.split(',').map(Number),0,4,4));

// Check the hint independently by trying all legal single-tile repairs.
// A gate must attach to the solved supply line and maximise its growth.
function supplied(board,target) {
  return flow(board.map((mask,i)=>mask===target[i] ? mask : 0)).size;
}
const sample = ['강정','M',40000,10980,74800];
for (let stage=firstCourse;stage<stages;stage++) {
  const round = createRound('강진군',sample,stage);
  const {target} = puzzle('강진군',sample,stage);
  for (let i=1;i<16;i+=2) round.rotate(i);
  let previous = supplied(round.board,target);
  while (round.wet.size<16) {
    let best = previous;
    for (let i=1;i<16;i++) {
      const candidate = round.board.slice();
      candidate[i] = target[i];
      best = Math.max(best,supplied(candidate,target));
    }
    assert(best>previous);
    assert(round.help());
    assert.equal(supplied(round.board,target),best);
    previous = best;
  }
  assert.equal(previous,16);
}
