// Synthetic overlapping pavements, roads and outlying bridge owners. No network.
import assert from 'node:assert/strict';
import { ChunkCollider } from '../src/streamer.js';

function region(x, z, layers) {
  const pos = [], norm = [], idx = [], detail = [];
  for (const [y, kind, rise = 0] of layers) {
    const i = detail.length;
    for (const [u,v] of [[-4,-4],[4,-4],[4,4],[-4,4]]) {
      pos.push(x + u, y + u * rise, z + v);
      norm.push(0,1,0);
      detail.push(kind);
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  return { pos: Float32Array.from(pos), norm: Float32Array.from(norm),
    idx: Uint16Array.from(idx), detail: Int8Array.from(detail) };
}

const c = new ChunkCollider();
const x = 110, z = 110, tile = '0,0';
assert.equal(c.sidewalkAt(x,z), -Infinity);
const road = region(x,z,[[0,0],[.125,1],[9,10],[9.25,1,.125],[12,2],[16,3]]);
c.setRoad(tile, road);
for (const dx of [0,.25,-.25,2,-2,0]) {
  const u = x + dx;
  assert.equal(c.sidewalkAt(u,z,2), 12);
  assert.equal(c.sidewalkAt(u,z), 9.25 + dx * .125);
  assert.equal(c.sidewalkAt(u,z,10), 12);
  assert.equal(c.roadAt(u,z,2,.125), .125);
  assert.equal(c.roadAt(u,z,10,9), 9.25 + dx * .125);
  assert.equal(c.kindAt(u,z), 2);
}
// Overlapping heights at the same coordinates must be tested again.
for (const i of [12,13,14,15]) road.pos[i*3+1] -= 1;
assert.equal(c.sidewalkAt(x,z), 8.25);
c.setRoad(tile, region(x,z,[[4,2],[15,10]]));
assert.equal(c.sidewalkAt(x,z), -Infinity);
assert.equal(c.sidewalkAt(x,z,2), 4);
assert.equal(c.sidewalkAt(x,z,10), 15);
assert.equal(c.kindAt(x,z), 1);
c.setRoad(tile,null);
assert.equal(c.sidewalkAt(x,z,2), -Infinity);
assert.equal(c.kindAt(x,z), 0);

// Read one carriageway at its own level. A second surface with a
// different width at the same height does not identify a divider.
{
  const road = region(x,z,[[0,0],[6,0]]);
  road.detail = Float32Array.of(1120,1120,1120,1120,1408,1408,1408,1408);
  c.setRoad(tile,road);
  for (const [level,expected] of [[0,1120],[6,1408]]) {
    const paint = {code:0};
    assert.equal(c.kindAt(x,z,false,level,paint),1);
    assert.equal(paint.code,expected);
  }
  for (let i=4;i<8;i++) road.pos[i*3+1] = 0;
  const paint = {code:0};
  assert.equal(c.kindAt(x,z,false,0,paint),1);
  assert.equal(paint.code,-1);
  road.detail.fill(1,4);
  paint.code=0;
  assert.equal(c.kindAt(x,z,false,0,paint),2);
  assert.equal(paint.code,-1);
  c.setRoad(tile,null);
}

// A remote ramp comes and goes while the observer is stationary.
c.setRoad(tile,region(x,z,[[2,1]]));
assert.equal(c.sidewalkAt(x,z),2);
const outer = [{ys:[7,7],c:1,w:4,pts:[[x-1,z],[x+1,z]]}];
c.setRoad('4,4',region(x,z,[[7,1]]),outer);
assert.equal(c.sidewalkAt(x,z),7);
c.setRoad('4,4',null);
assert.equal(c.sidewalkAt(x,z),2);

// Alternate between two pedestrians. Revisiting a cell should not rescan
// unrelated road triangles, and a crossing must not hide the sloped walk.
const walkers = new ChunkCollider();
const mixed = region(x,z,[[17,10],[3,1],[5,2],[11,10],[7,1,.25],[9,2]]);
let roadReads = 0;
mixed.detail = Array.from(mixed.detail);
Object.defineProperty(mixed.detail, 0, { get() { roadReads++; return 10; } });
walkers.setRoad(tile,mixed);
walkers.setRoad('2,0',region(x+1000,z,[[4,2]]));
assert.equal(walkers.sidewalkAt(x,z),7);
const firstReads = roadReads;
for (const dx of [-1,1,0]) {
  assert.equal(walkers.sidewalkAt(x+1000,z),-Infinity);
  assert.equal(walkers.sidewalkAt(x+1000,z,2),4);
  assert.equal(walkers.sidewalkAt(x+dx,z,2),9);
  assert.equal(walkers.sidewalkAt(x+dx,z),7 + dx*.25);
}
assert.equal(roadReads,firstReads,'unrelated triangles rescanned after visiting another cell');
assert.equal(walkers.sidewalkAt(x,z,10),17);
walkers.setRoad(tile,region(x,z,[[2,1]]));
assert.equal(walkers.sidewalkAt(x,z,2),2);

// Each pair stays in one 20 m road cell, but the remote owners differ.
for (const [key,bx,bz,direction] of [
  ['15,7',7430,3104,1], ['15,6',7770,3604,1], ['-8,11',-4070,5465,1],
  ['15,7',7450,3070,0], ['-8,11',-4050,5430,0],
]) {
  const layer = new ChunkCollider();
  layer.setRoad(key,region(bx,bz,[[6,1]]));
  for (const step of [-.25,.25,-.25,.25]) {
    const u = bx + step * direction, v = bz + step * (1-direction);
    assert.equal(layer.sidewalkAt(u,v),step>0 ? 6 : -Infinity,key+' at '+[u,v]);
  }
}
console.log('Sidewalk levels, crossing pads, replacements and outlying owners passed.');
