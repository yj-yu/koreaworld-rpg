import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { regions, records, pageUrl, measurements } from '../public/journey/waterways/catalog.js';
import { createRound, flow, puzzle, turn, neighbor, size } from '../public/journey/waterways/puzzle.js';

assert.equal(neighbor(3,1),-1);
assert.equal(neighbor(4,3),-1);
assert.equal(neighbor(3,0),-1);
assert.equal(neighbor(13,2),-1);
assert.equal(neighbor(7,2),11);
for (let mask=1;mask<16;mask++) assert.equal(turn(turn(turn(turn(mask)))),mask);
assert.equal(turn(8),1);
assert.equal(flow([2,1]).size,1);
assert.equal(flow([2,8]).size,2);

assert.deepEqual(readdirSync('public/data/irrigation').sort(),regions.map(([id]) => id+'.json').sort());
assert.throws(() => pageUrl('../jn'));
assert.equal(regions.length,16);
const all = new Set(), shapes = new Set();
let count = 0, rural = 0, counties = 0, zero = 0, max = 0, bytes = 0;
for (const [id,,,expected] of regions) {
  const raw = readFileSync(pageUrl(id));
  const data = JSON.parse(raw);
  const groups = records(data,id);
  assert.equal(groups.reduce((total,[,rows]) => total+rows.length,0),expected);
  assert(raw.length <= 32*1024);
  max = Math.max(max,gzipSync(raw,{level:9}).length);
  bytes += raw.length;
  for (const [area,rows] of groups) {
    all.add(id+'-'+area);
    if (area.endsWith('군')) { counties++; rural+=rows.length; }
    for (const row of rows) {
      count++;
      if (!row[3]) zero++;
      const stats = measurements(row);
      assert.equal(stats.capacity,row[4]*10);
      assert.equal(stats.benefit,row[3]/100);

      const { target,start } = puzzle(area,row);
      const game = createRound(area,row);
      assert.deepEqual(game.board,start);
      assert.equal(flow(target).size,size);
      assert(game.wet.size<size);
      shapes.add(target.join(','));
      let ends = 0;
      for (let i=0;i<size;i++) {
        let current = start[i], aligned = false;
        for (let d=0;d<4;d++) {
          if (current===target[i]) aligned=true;
          current = turn(current);
          if (!(target[i] & (1<<d))) continue;
          ends++;
          const other=neighbor(i,d);
          assert(other>=0 && target[other] & (1<<(d^2)));
        }
        assert(aligned);
      }
      assert.equal(ends,2*(size-1));
      for (const cell of [-1,0,1.1,size]) assert(!game.rotate(cell));
      assert.equal(game.moves,0);
      const index = start.findIndex((v,i) => i && v!==15);
      assert(game.rotate(index));
      assert.equal(game.moves,1);
      game.reset();
      assert.deepEqual(game.board,start);
      for (let n=0;n<size && game.wet.size<size;n++) assert(game.help());
      assert.equal(game.wet.size,size);
      assert.equal(game.moves,0);
      assert(game.hints>0 && game.hints<size);
      assert(!game.help() && !game.rotate(index));
      game.reset();
      assert.equal(game.hints,0);
      for (let i=1;i<size && game.wet.size<size;i++) {
        for (let j=0;j<3 && game.board[i]!==target[i] && game.wet.size<size;j++) assert(game.rotate(i));
      }
      assert.equal(game.wet.size,size);
    }
  }
}
assert.equal(count,3424);
assert.equal(counties,75);
assert.equal(rural,2125);
assert.equal(all.size,160);
assert.equal(zero,1497);
assert(max<11000);
assert(shapes.size>3000);
const sample = JSON.parse(readFileSync(pageUrl('jn')));
assert.deepEqual(measurements(sample.districts[0][1][0]),{ basin:400,benefit:109.8,capacity:748000 });
for (const corrupt of [
  d => d.region='gb', d => d.version++, d => d.districts.pop(), d => d.districts[0][1][0].push('code'),
  d => d.districts[1][0]=d.districts[0][0], d => d.districts[0][1][0][1]='I',
  d => d.districts[0][1][0][3]=-1, d => d.districts[0][1][0][4]=0,
]) {
  const changed=structuredClone(sample);
  corrupt(changed);
  assert.throws(() => records(changed,'jn'));
}
console.log({count,counties,rural,districts:all.size,layouts:shapes.size,max,bytes});
