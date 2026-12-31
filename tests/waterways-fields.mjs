import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { records, regions, pageUrl } from '../public/journey/waterways/catalog.js';
import { stages } from '../public/journey/waterways/fields.js';
import { createRound, flow, neighbor, puzzle, size, turn } from '../public/journey/waterways/puzzle.js';

const variants = Array.from({length:stages},() => new Set());
let facilities = 0;
for (const [key] of regions) {
  for (const [area,rows] of records(JSON.parse(readFileSync(pageUrl(key))),key)) {
    for (const row of rows) {
      facilities++;
      const starts = new Set();
      for (let stage=0; stage<stages; stage++) {
        const { start,target } = puzzle(area,row,stage);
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
