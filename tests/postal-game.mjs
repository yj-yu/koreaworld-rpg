import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { regions, postalGroups } from '../public/countryside/town/postal-pages.js';
import { deal } from '../public/countryside/town/postal-order.js';
import { towns } from '../scripts/postal-game/towns.mjs';

const sites = towns();
assert.equal(sites.length,255);
assert.equal(sites.filter(([,district]) => district.endsWith('군')).length,143);
assert.deepEqual(sites.find(([,county]) => county === '울릉군'),['경북','울릉군','북면']);
const expected = new Set(sites.map(([province,county]) => province+'|'+county));
const files = regions.map(([,url]) => url.pathname.split('/').at(-1));
assert.deepEqual(readdirSync('public/data/parcel-codes').sort(),files.sort());
let offices = 0, rural = 0, packed = 0, raw = 0;
const keys = new Set();
for (const [province,url] of regions) {
  const file = readFileSync(url);
  packed = Math.max(packed,gzipSync(file,{ level:9 }).length);
  raw = Math.max(raw,file.length);
  const data = JSON.parse(file);
  const groups = postalGroups(data,province);
  assert.deepEqual(Object.keys(data),['version','province','groups']);
  for (const [district,records] of groups) {
    const key = province+'|'+district;
    assert(!keys.has(key));
    keys.add(key);
    offices += records.length;
    if (district.endsWith('군')) rural += records.length;
    assert.equal(new Set(records.map(row => row.join('|'))).size,records.length);
    for (const [office] of records) {
      assert.match(office,/^[가-힣A-Za-z0-9]+(?:우체국|취급국)$/);
      assert.doesNotMatch(office,/중지|사령부|군사|출장소|교도소/);
    }
    for (const n of [0,.42,.9999]) {
      const round = deal(records,() => n);
      assert(round.cards.length >= 2 && round.cards.length <= 5);
      const codes = round.cards.map(row => row[1]);
      assert.equal(new Set(codes).size,codes.length);
      assert.notDeepEqual(codes,[...codes].sort());
      assert.equal(round.pick(-1),undefined);
      const maximum = codes.indexOf([...codes].sort().at(-1));
      assert.equal(round.pick(maximum),false);
      assert.equal(round.misses,1);
      assert.equal(round.count,0);
      for (const code of [...codes].sort()) {
        const i = codes.indexOf(code);
        assert.equal(round.hint(),i);
        assert.equal(round.pick(i),true);
        assert.equal(round.pick(i),undefined);
      }
      assert(round.done);
      assert.equal(round.hint(),undefined);
    }
  }
}
assert.deepEqual(keys,expected);
assert.deepEqual([keys.size,offices,rural],[121,1751,723]);
assert(raw < 11000 && packed < 3000);
const valid = { version:1, province:'강원', groups:[['고성군',[['A','00001'],['B','12345']]]] };
assert.equal(postalGroups(valid,'강원')[0][1][0][1],'00001');
assert.throws(() => postalGroups(valid,'경남'));
assert.throws(() => postalGroups({ ...valid, version:2 },'강원'));
assert.throws(() => postalGroups({ ...valid, groups:[...valid.groups,...valid.groups] },'강원'));
for (const code of ['00001',10000,'3333','333332','0000x']) {
  const broken = structuredClone(valid);
  broken.groups[0][1][1][1] = code;
  assert.throws(() => postalGroups(broken,'강원'));
}
assert.throws(() => deal([['A','00001'],['B','00001']]));
console.log('Postal sorting and town layouts verified', { offices, rural, raw, packed });

import { drills, startShift, tickets } from '../public/countryside/town/postal-shift.js';

// Reconstruct the answer from the labels and the clue alone. Do not
// use the hint generator as the oracle for the current move.
function solve(shift, preview, previous) {
  const codes = preview.filter((_,i) => !shift.seen(i)).sort();
  const first = by => codes.slice().sort((a,b) => by(a)-by(b) || Number(a)-Number(b))[0];
  switch (shift.mode) {
    case 'ends':
      assert.equal(shift.clue,shift.count%2 ? 'low':'high');
      return shift.count%2 ? codes[0] : codes.at(-1);
    case 'stencil': {
      assert.match(shift.clue,/^[?0-9]{5}$/);
      const fits = codes.filter(code=>[...shift.clue].every((c,j)=>c==='?' || c===code[j]));
      assert.equal(fits.length,1);
      return fits[0];
    }
    case 'tails': return first(code=>Number(code)%100);
    case 'median': return codes[Math.ceil(codes.length/2)-1];
    case 'relay':
      assert.equal(shift.clue,previous);
      return previous === null ? codes[Math.floor(codes.length/2)] : first(code=>Math.abs(code-previous));
    case 'trays': return first(code=>code%2);
    case 'sum': return first(code=>code.split('').map(Number).reduce((a,b)=>a+b));
    case 'recall': return shift.clue;
    default: assert.fail(shift.mode);
  }
}

function play(shift, assisted) {
  const preview = shift.cards.map(([,code])=>code);
  assert.equal(new Set(preview).size,preview.length);
  if (shift.mode === 'recall') {
    assert(shift.preview);
    assert.equal(shift.pick(0),undefined);
    assert.equal(shift.hint(),undefined);
    assert.equal(shift.clue,undefined);
    assert(shift.hide());
  }
  assert(!shift.hide());
  assert(!shift.next());
  assert(!shift.retry());
  let previous = null;
  for (let i = 0; i < preview.length; i++) {
    assert.equal(shift.count,i);
    const code = solve(shift,preview,previous);
    const index = preview.indexOf(code);
    assert(index >= 0);
    if (assisted && !i) {
      const clue = shift.clue;
      assert.equal(shift.pick((index+1)%preview.length),false);
      assert.equal(shift.misses,1);
      assert.equal(shift.clue,clue);
      assert.equal(shift.hint(),index);
      assert.equal(shift.hint(),index);
      assert.equal(shift.hints,1);
      assert.equal(shift.count,0);
    }
    for (const bad of [null, '0', -1, 0.5, preview.length]) assert.equal(shift.pick(bad),undefined);
    assert(shift.pick(index));
    assert.equal(shift.pick(index),undefined);
    previous = code;
  }
  assert(shift.done);
  assert.equal(shift.clue,undefined);
  assert.equal(shift.hint(),undefined);
  return preview;
}

function runShift(rows, random) {
  const before = structuredClone(rows);
  const shift = startShift(rows,random);
  const assisted = [0,3,7];
  const codes = [];
  for (let stage=0;stage<drills.length;stage++) {
    assert.equal(shift.stage,stage);
    assert.equal(shift.mode,drills[stage]);
    assert(!shift.complete);
    codes.push(...play(shift,assisted.includes(stage)));
    assert.equal(shift.next(),stage+1 < drills.length);
  }
  const batchSize = new Set(rows.map(row=>row[1])).size;
  // Hands appear in random order. Full hands entirely within the first
  // batch must have mutually distinct codes.
  if (batchSize>=5) {
    const end = Math.min(codes.length,Math.floor(batchSize/5)*5);
    assert.equal(new Set(codes.slice(0,end)).size,end);
  }
  assert(shift.complete);
  assert.equal(shift.clean,drills.length-assisted.length);
  assert.deepEqual(shift.review.map(row=>row.stage),assisted);
  assert(shift.retry());
  for (const stage of assisted) {
    assert.equal(shift.stage,stage);
    assert(shift.reviewing);
    play(shift,stage===3);
    assert.equal(shift.next(),stage!==assisted.at(-1));
  }
  assert(shift.complete);
  assert(!shift.retry());
  assert.equal(shift.repaired,2);
  assert.equal(shift.clean,drills.length-assisted.length);
  assert.deepEqual(rows,before);
}

let seed = 7367;
const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
for (const [province,url] of regions) {
  for (const [,rows] of postalGroups(JSON.parse(readFileSync(url)),province)) runShift(rows,random);
}
for (const n of [0,.5,.99999]) {
  runShift([['A','00001'],['B','00001'],['C','10001']],()=>n);
  runShift([['A','00002'],['B','00101'],['C','00110'],['D','00119'],['E','00201']],()=>n);
}
const small = startShift([['A','00001'],['B','00002']]);
do play(small,false); while (small.next());
assert.equal(small.clean,drills.length);
assert(!small.retry());
assert.throws(()=>startShift([['A','00001'],['B','00001']]));
assert.throws(()=>tickets('unknown',[['A','12345']]));
console.log('Sorting shifts, review and label coverage passed',keys.size);
