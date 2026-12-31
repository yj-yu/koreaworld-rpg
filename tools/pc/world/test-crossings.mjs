// Compare the near road input to the same published regional macro. Avoid
// introducing a second copy of the map coordinates in PC fixtures.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { decodeCrossingSlot } from '../../../scripts/lib/korea-crossings.mjs';
import { decodeSeoulCrossings } from '../../../src/crossing-data.js';
import { crossingMarks } from './markings.mjs';
import { openMap } from './terrain.mjs';

const map=await openMap();
try {
  let count=0;
  for (const [x,z] of [[367,535],[385,533]]) {
    const key=(x>>5)+'_'+(z>>5);
    const raw=inflateRawSync(readFileSync(new URL('../../../public/korea/xw_'+key+'.bin',import.meta.url)));
    const expected=Float32Array.from(decodeCrossingSlot(raw,x,z));
    assert.ok(expected.length>0);
    const near=await map.cell(x,z,'near');
    assert.deepEqual(near.xw,expected);
    count+=expected.length/6;
    const mid=await map.cell(x,z,'mid');
    assert.equal(mid.xw,undefined);
  }
  console.log('[PASS] Busan mid-block crossings',count,'in two close cells, absent at middle distance');
  const bytes=readFileSync(new URL('../../../public/data/seoul-crossings.bin',import.meta.url));
  const rows=decodeSeoulCrossings(Uint8Array.from(bytes).buffer);
  let total=0;
  for (const [key,items] of rows) {
    const [x,z]=key.split(',').map(Number);
    assert.deepEqual(crossingMarks(x,z),Float32Array.from(items));
    total+=items.length/6;
  }
  for (const [x,z] of [[18,-8],[36,1]]) {
    const expected=Float32Array.from(rows.get(x+','+z));
    const regional=[123,456,1,0,4,2];
    assert.deepEqual(crossingMarks(x,z,regional),Float32Array.from([...expected,...regional]));
    const near=await map.cell(x,z);
    assert.deepEqual(near.xw.subarray(0,expected.length),expected);
    // A near cell needs all three inputs together. The ordinary table
    // must not displace surveyed paint or neighbouring road surfaces.
    assert.ok(near.hd?.crossings?.length && near.hd?.stops?.length && near.hd?.lanes?.length);
    assert.equal(near.nbBufs.length,8);
    const mid=await map.cell(x,z,'mid');
    assert.equal(mid.xw,undefined);
    assert.ok(!mid.hd?.crossings);
    // Only a near cell reads its neighbours. Farther out the road input holds none at all.
    assert.equal(mid.nbBufs,undefined);
  }
  console.log('[PASS] Seoul crossing inputs',total,'across',rows.size,'cells including the atlas boundary');
} finally {map.restore();}
