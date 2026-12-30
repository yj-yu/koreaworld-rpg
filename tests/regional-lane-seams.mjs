// Crossings and seam ownership on the national 500 m grid. The input is
// synthetic, in the same projected coordinates and Float32 storage as MVT.
import assert from 'node:assert/strict';
import { tileWays } from '../public/structs/regional-lanes.js';
import { minorRoadsFill } from '../src/korea-stream.js';
import { CHUNK_SIZE, encodeChunk, decodeChunk, RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-format.js';

const lane = (pts, c=5, fl=0, w=4) => ({ c,w,fl,pts:Float32Array.from(pts) });
const ways = (r,x=0,z=0) => tileWays([{r}],x,z,CHUNK_SIZE);
const west = lane([20,225,430,225]), north = lane([225,20,225,430]);
const reverse = lane([430,225,20,225]);
const over = lane([20,225,430,225],5,RFLAG_BRIDGE);
const dual = [west,north,reverse,over];
assert.deepEqual(ways(dual).map(r=>r.pts),[west,north,over].map(r=>Array.from(r.pts)));
assert.equal(minorRoadsFill([], [{r:dual},{r:dual}],0,0).length,3);
assert.equal(ways([lane([500,0,500,500])]).length,0);
assert.equal(ways([lane([500,0,500,500])],1).length,1);
assert.equal(ways([lane([-20,20,20,-20])]).length,0,'corner touch');
assert.equal(ways([lane([120,10,120,10])]).length,0);
const returning=ways([lane([300,45,600,45,600,72,340,72])]);
assert.deepEqual(returning.map(r=>r.pts),[[300,45,500,45],[500,72,340,72]],'no chord after leaving the tile');

// Long access roads no longer vanish when their midpoint is not resident.
// Include negative indices, diagonal clips, one-way order and short tails.
for (const [tx,tz] of [[-23,535],[379,648],[-108,-320],[0,0]]) {
  const x=tx*500,z=tz*500;
  const source=lane([x+1002,z+408,x-2,z+92],5,RFLAG_ONEWAY);
  const parts=[];
  for (let i=2;i>=-1;i--) {
    const [r]=minorRoadsFill([], [{r:[source]}],tx+i,tz);
    assert.ok(r);
    assert.equal(r.flags,RFLAG_ONEWAY);
    const [encoded]=decodeChunk(encodeChunk(tx+i,tz,[],[r])).roads;
    const p=encoded.pts;
    assert.ok(p[0]>p.at(-2));
    if(parts.length)assert.deepEqual(Array.from(p.slice(0,2)),parts.at(-1));
    parts.push(Array.from(p.slice(-2)));
  }
  assert.deepEqual(parts.at(-1),[x-2,z+92]);
}

const official=[{ c:3,w:10,flags:0,pts:[0,100,500,100] }];
for (const c of [4,5,6,7]) {
  const source=lane([125,30,125,210],c);
  const a=minorRoadsFill(official,[{r:[source]}],0,0);
  assert.equal(a.length,2);
  assert.ok(a[0].pts.at(-1)>=95 && a[1].pts[1]<=105,'both mouths touch the road');
  assert.equal(minorRoadsFill(official,[{r:[lane([0,102,400,102],c)]}],0,0).length,0);
  const elevated=[{...official[0],flags:RFLAG_BRIDGE}];
  assert.deepEqual(minorRoadsFill(elevated,[{r:[source]}],0,0)[0].pts,Array.from(source.pts));
}
// Duplicate map buffers cannot satisfy the arterial threshold by themselves.
const buffered = {r:[lane([0,260,480,260],2),lane([0,320,480,320],2)]};
assert.equal(minorRoadsFill(official,[buffered,buffered],0,0).length,0);
console.log('PASS regional lane seams, crossings, approaches, buffers and grade separation');
