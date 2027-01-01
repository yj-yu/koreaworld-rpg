// The Unreal version gets the mapped lawns, paths and trees of the KAIST campus from the same file and code as the browser.
import assert from 'node:assert/strict';
import { openMap } from '../tools/pc/world/terrain.mjs';
import { surfaceAt } from '../tools/pc/surface.mjs';

assert.equal(globalThis.document,undefined,'the converter has no page');
const map=await openMap(),plain=await map.mesh(34,132),faces=plain.idx.length/3,ground=surfaceAt({pos:plain.pos.slice(),idx:plain.idx.slice()});
const stands=await map.dress(plain);
assert.ok(plain.idx.length/3>faces+5000,'the lawns and paths are cut into the ground');
assert.ok(plain.pos.every(Number.isFinite) && plain.idx.every(i=>i<plain.pos.length/3));
let trees=0;
for (const [kind,m] of stands) {
  assert.ok(['pine','zelk','gink'].includes(kind),kind);
  for (let k=0;k<m.length;k+=16,trees++) {
    assert.ok(m[k+5]>4 && m[k+5]<20,'height '+m[k+5]);
    assert.ok(Math.abs(m[k+13]-ground(m[k+12],m[k+14]))<.02,'a tree stands on the ground');
  }
}
assert.ok(trees>100,trees+' trees');
const other=await map.mesh(30,130),before=other.pos;
assert.deepEqual(await map.dress(other),[]);
assert.equal(other.pos,before,'other places stay as they are');
map.restore();
console.log('pc campus ok: '+(plain.idx.length/3-faces)+' cut triangles, '+trees+' trees');
