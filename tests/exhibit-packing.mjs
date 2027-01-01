import assert from 'node:assert/strict';
import {crate, rotate, check, suggest, footprint} from '../public/journey/exhibit/packing-core.js';

const ids = ['art-1','art-4','art-5'];
const empty = () => [null,null,null];
function verifyShape(angles) {
  const shape = angles[0];
  const seen = new Set([shape[0]]);
  for (const [x,y] of seen) {
    for (const point of shape) if (Math.abs(point[0]-x)+Math.abs(point[1]-y) === 1) seen.add(point);
  }
  assert.equal(seen.size,shape.length);
  assert.equal(new Set(shape.map(String)).size,shape.length);
  for (let i=0;i<4;i++) {
    assert.deepEqual(angles[i][0],[0,0]);
    assert.deepEqual(rotate(angles[i]),angles[(i+1)%4]);
    const [[x,y],...rest] = angles[i];
    const anchor = angles[(i+1)%4].find(([a,b]) =>
      rest.every(([dx,dy]) => angles[(i+1)%4].some(([u,v]) => u-a === y-dy && v-b === dx-x)));
    assert(anchor);
  }
}

// Reference implementation with a rectangular matrix. Test padding,
// row wrapping, occupied squares and both types of separation.
function valid(box,placed) {
  const {width,height,level} = box;
  const grid = Array.from({length:height},(_,y) => box.padding.slice(y*width,y*width+width).map(p => p ? '#' : '.'));
  for (const [i,part] of placed.entries()) {
    if (!part) continue;
    const {anchor,turn} = part;
    for (const [dx,dy] of box.blocks[i][turn]) {
      const x = anchor%width+dx, y = Math.floor(anchor/width)+dy;
      if (grid[y]?.[x] !== '.') return false;
      if (i === 2 && level > 1) {
        for (let u=-1;u<=1;u++) for (let v=-1;v<=1;v++) {
          if (level === 2 && u*v !== 0) continue;
          if (grid[y+v]?.[x+u] === 0) return false;
        }
      }
      grid[y][x] = i;
    }
  }
  return true;
}

let partial = 0, complete = 0, corrections = 0;
const errors = new Set();
for (const level of [1,2,3]) {
  const covered = new Set();
  for (let seed=0;covered.size<6 && seed<100;seed++) {
    const box = crate(seed,level,ids);
    if (covered.has(box.index)) continue;
    covered.add(box.index);
    assert.deepEqual(crate(seed,level,ids),box);
    assert.equal(box.padding.length,box.width*box.height);
    assert.equal(box.padding.filter(v => !v).length,box.blocks.reduce((n,b) => n+b[0].length,0));
    box.blocks.forEach(verifyShape);
    const choices = box.blocks.map((angles,i) => {
      const candidates = [null];
      for (let turn=0;turn<4;turn++) for (let anchor=0;anchor<box.padding.length;anchor++) {
        const placed = empty();
        placed[i] = {turn,anchor};
        const {error} = check(box,placed);
        if (error) errors.add(error);
        assert.equal(!error,valid(box,placed));
        if (!error) candidates.push(placed[i]);
      }
      return candidates;
    });
    const solutions = [], pending = [];
    for (const a of choices[0]) for (const b of choices[1]) for (const c of choices[2]) {
      const placed = [a,b,c];
      const result = check(box,placed);
      assert.equal(!result.error,valid(box,placed));
      if (result.error) { errors.add(result.error); continue; }
      assert.equal(result.solved,placed.every(Boolean));
      if (result.solved) {
        assert.equal(suggest(box,placed),null);
        assert(!result.board.includes(-1));
        solutions.push(result.board);
      } else pending.push(placed);
    }
    assert(solutions.length);
    complete += solutions.length;
    for (const placed of pending) {
      partial++;
      const snapshot = JSON.stringify(placed);
      const hint = suggest(box,placed);
      assert.equal(JSON.stringify(placed),snapshot);
      assert(hint);
      const next = placed.slice();
      const previous = check(box,placed).board;
      const agrees = (i,solution) => previous.every((piece,p) => piece !== i || solution[p] === i);
      const keep = board => placed.reduce((n,v,i) => n + Number(v && agrees(i,board)),0);
      const best = Math.max(...solutions.map(keep));
      if (hint.remove) {
        corrections++;
        assert(placed[hint.piece]);
        assert(solutions.some(board => keep(board) === best && !agrees(hint.piece,board)));
        next[hint.piece] = null;
      } else {
        assert.equal(placed[hint.piece],null);
        next[hint.piece] = {turn:hint.turn,anchor:hint.anchor};
        const cells = footprint(box,hint.piece,hint.turn,hint.anchor);
        assert(solutions.some(board => keep(board) === best && cells.every(p => board[p] === hint.piece)));
      }
      assert(valid(box,next));
    }
    for (const malformed of [{turn:4,anchor:0},{turn:-1,anchor:0},{turn:0,anchor:NaN},
      {turn:0,anchor:box.padding.length}, {turn:'0',anchor:1}, {}, undefined]) {
      assert(check(box,[malformed,null,null]).error);
    }
    assert.equal(footprint(box,3,0,0),null);
    assert.equal(footprint(box,1,1,-1),null);
    assert.equal(suggest(box,[]),null);
  }
  assert.equal(covered.size,6);
}
assert.deepEqual(errors,new Set(['edge','padding','overlap','contact']));
assert(corrections);
assert.throws(() => crate(1,4,ids));
console.log('Shipping cases:', partial, 'partial placements,', corrections, 'corrections and', complete, 'solutions.');
