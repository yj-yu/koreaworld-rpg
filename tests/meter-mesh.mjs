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

// The end points can all be within 2 cm while the middle of a new
// diagonal is 3 cm high. Exercise both turns at each end of the patch.
for (const [i,high,low] of [[0,51,1], [2,1,51], [48*51+48,53,103], [48*51+2,103,53]]) {
  const bend = new Int16Array(2601);
  bend[i+high] = 2;
  bend[i+low] = bend[i+52] = -2;
  assert.ok(tile(bend).idx.includes(36+i+52), 'keep the centre near a split edge');
}

// The renderer may drop unused samples. Compare the attributes of every
// indexed corner in order, including partial tiles and large index offsets.
const size = 40, coarse = (size+1)**2;
const land = {
  pos: new Float32Array(3*coarse), norm: new Float32Array(3*coarse),
  col: new Float32Array(3*coarse), idx: new Uint16Array(size*size*6),
};
for (let i=0; i<land.col.length; i++) land.col[i]=(i%37)/36;
for (let i=0; i<land.idx.length; i++) land.idx[i]=i%coarse;
const patches=new Map();
for (let z=0; z<8; z++) for (let x=0; x<8; x++) {
  if ((x+z)%7===0) continue;
  const patch=h.slice();
  if (x%2) for (let k=0; k<2601; k++) patch[k]+=k%3*7;
  patches.set((x-20)*2048+z+20,patch);
}
const build=mode=>refineMeter(land,patches,-1000,1000,size,mode);
const reference=build(true), packed=build('packed');
assert.ok(packed.pos.length<reference.pos.length*.8,'omit unused survey vertices on mobile');
assert.equal(packed.idx.length,reference.idx.length);
const seen = new Set();
for (const part of ['pos','col','norm','idx'])
  assert.equal(packed[part].byteLength,packed[part].buffer.byteLength,'no unused allocation');
for (let i=0; i<packed.idx.length; i++) {
  const a=packed.idx[i], b=reference.idx[i];
  assert.ok(a>=0 && a<packed.pos.length/3);
  if (a>=coarse) seen.add(a);
  for (const part of ['pos','norm','col']) for (let k=0; k<3; k++)
    assert.equal(packed[part][a*3+k],reference[part][b*3+k]);
}
assert.ok(seen.size>65535);
assert.equal(seen.size,packed.pos.length/3-coarse);
assert.equal(refineMeter(land,null,0,0,size,'packed'),land);
console.log('[PASS] Mobile survey mesh, unchanged samples, paving, winding and all metre seams');
