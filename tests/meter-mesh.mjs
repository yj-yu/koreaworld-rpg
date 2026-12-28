// Mobile render indices must cover the same ground, including detailed patch seams.
import assert from 'node:assert/strict';
import { refineMeter } from '../src/meter-mesh.js';

const base = {
  pos: new Float32Array(36*3), col: new Float32Array(36*3), idx: new Uint32Array(5*5*6),
};
const tile = h => refineMeter(base, new Map([[0,h]]), 0, 0, 5, true);
const h = new Int16Array(2601+326);
for (let i = 0; i < 2601; i++) h[i] = i%51 + Math.floor(i/51)*2;
assert.equal(tile(h).idx.length / 3, 25*25*2 + 4*25, 'flat slope plus the metre perimeter');
h[21*51+11] += 3; // 3 cm ridge
const paint = 29*51+29;
h[2601+(paint>>3)] = 2 << ((paint&7)*2);
const before = h.slice();
const compact = tile(h);
const full = refineMeter(base, new Map([[0,h]]), 0, 0, 5);
assert.equal(full.idx.length, 15000);
assert.deepEqual(h,before);
for (const part of ['pos','norm','col']) assert.deepEqual(compact[part],full[part]);
assert.ok(compact.idx.length < full.idx.length * .3);
assert.equal(compact.idx.byteLength,compact.idx.buffer.byteLength);
const edges = new Set(), used = new Set();
let area = 0;
function edge(a,b) {
  if (edges.delete(b*2601+a)) return;
  assert.ok(!edges.has(a*2601+b));
  edges.add(a*2601+b);
}
for (let i=0; i<compact.idx.length; i+=3) {
  const a = compact.idx[i]-36, b = compact.idx[i+1]-36, c = compact.idx[i+2]-36;
  for (const n of [a,b,c]) { assert.ok(n>=0 && n<2601); used.add(n); }
  const twice = (b-a - (b%51-a%51))/51 * (c%51-a%51) - (c-a - (c%51-a%51))/51 * (b%51-a%51);
  assert.ok(twice>0,'upward winding');
  area += twice;
  edge(a,b); edge(b,c); edge(c,a);
}
assert.equal(area,5000);
for (let i=0; i<50; i++) {
  edge(i,i+1); edge(2551+i,2550+i);
  edge((i+1)*51,i*51); edge(i*51+50,(i+1)*51+50);
}
assert.equal(edges.size,0,'no holes or T junctions');
for (const n of [21*51+11,paint]) assert.ok(used.has(n),'preserve ridges and surface marks');
console.log('[PASS] Mobile survey mesh, unchanged samples, paving, winding and all metre seams');
