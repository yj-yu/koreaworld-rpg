// Synthetic overlapping pavements, roads and outlying bridge owners. No network.
import assert from 'node:assert/strict';
import { ChunkCollider, triHitY } from '../src/streamer.js';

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

// Compare both lane queries with an unfiltered triangle scan. Include
// points just outside the mesh that still lie inside triHitY's tolerance.
{
  const col=new ChunkCollider(), mesh=region(x,z,[[0,12],[.09,1,.03],[5,11],[5.06,2],[5.07,13]]);
  col.setRoad(tile,mesh);
  for (const elevation of [0,4.95]) {
    for (let i=0;i<4;i++) mesh.pos[3*i+1]=elevation;
    for (const dx of [-4.01,-4.006,-3,0,2,4.003,4.012]) for (const dz of [-3,.1,4.002]) {
      const px=x+dx, pz=z+dz, hits=[];
      for (let i=0;i<mesh.idx.length;i+=3) {
        const [a,b,c]=mesh.idx.subarray(i,i+3), y=triHitY(mesh.pos,3*a,3*b,3*c,px,pz);
        if (Number.isFinite(y)) hits.push({y,code:mesh.detail[a]});
      }
      for (const h of [0,2,5,9]) {
        const near=hits.filter(t=>Math.abs(t.y-h)<=1.4), visible=near.length?near:hits;
        const kind=visible.some(t=>t.code===1)?2:visible.length?1:0;
        const codes=new Set(near.filter(t=>t.code>=10).map(t=>t.code)), paint={code:0};
        const profile=near.some(t=>t.code===1)||codes.size>1?-1:[...codes][0]??0;
        const top=fn=>Math.max(...near.filter(fn).map(t=>t.y));
        assert.equal(col.kindAt(px,pz,false,h,paint),kind);
        assert.equal(paint.code,profile);
        assert.equal(col.inTrafficLane(px,pz,h),top(t=>t.code===1)<top(t=>t.code>=10)+.05);
      }
    }
  }
  col.setRoad(tile,region(x,z,[[0,1]]));
  assert.equal(col.inTrafficLane(x,z,0),false);
  assert.equal(col.kindAt(x,z,false,0),2);
}

// At a kerb, two end samples and a centre sample are not enough. A
// diagonal can touch the arrows, or cross a clipped seam a few cm wide.
{
  const col = new ChunkCollider(), a = [95,110,2], b = [121,110,2];
  const surface = (gap = 0, bridge = 0) => {
    const pos = [], norm = [], idx = [], detail = [], uv = [];
    function strip(lo,hi,kind,y) {
      const i = detail.length;
      for (const [x,z] of [[lo,108],[hi,108],[hi,116],[lo,116]]) {
        pos.push(x,y,z); norm.push(0,1,0);
        detail.push(kind); uv.push(x-108,z-108);
      }
      idx.push(i,i+1,i+2,i,i+2,i+3);
    }
    strip(94,98,1,2);
    strip(98,113.125,2,1.9);
    strip(113.125+gap,120,2,1.9);
    strip(120,123,1,2);
    if (bridge) strip(112,115,1,bridge);
    return {pos,norm,idx,detail,uv};
  };
  const check = expected => {
    assert.equal(col.crossingPaved(a,b),expected);
    assert.equal(col.crossingPaved(b,a),expected);
  };
  col.setRoad(tile,surface());
  check(true);
  assert.ok(col.crossingPaved([95,109,2],[121,111,2]));
  assert.equal(col.crossingPaved([95,109,2],[121,111,2],true),false,
    'an approach cannot borrow the zebra of another road');
  assert.ok(!col.crossingPaved([95,109,2],[121,112,2]),'paint on the far side is a stop bar');
  assert.ok(!col.crossingPaved([95,113,2],[121,113,2]));
  col.setRoad(tile,surface(.015));
  check(false);
  col.setRoad(tile,surface(.015,8));
  check(false);
  col.setRoad(tile,surface(.015,2));
  check(true);
  const unmarked = surface();
  delete unmarked.uv;
  col.setRoad(tile,unmarked);
  check(false);
  col.setRoad(tile,null);
  check(false);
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
