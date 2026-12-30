import assert from 'node:assert/strict';
import { planChunkSigns } from '../src/signs.js';

// One shopfront with fixed panels. The points coincide on purpose.
// Walls run along +x and face +z. Posts are adjacent obstructions.
function boards({ shares = [], posts = [], xs, plain = true, bays = 4 }) {
  const w = 18;
  const host = { pts: [0,0,w,0,w,10,0,10], x0: 0, x1: w, z0: 0, z1: 10, top: 28, k: 3 };
  const shop = {
    pos: new Float32Array([0,0,10,w,0,10,w,4.2,10,0,4.2,10]),
    norm: new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]),
    uv: new Float32Array([0,0,bays,0,bays,1,0,1])
  };
  const signFaces = shares.map(([at, size], i) => [w/2,9,'핀'+i,1,0,1,size/w,.8,1,null,at/w]);
  const shops = [...signFaces.map(([x,z,n]) => [x,z,0,0,n]), ...xs.map((x,i) => [x,9,0,0,'점포'+i])];
  const blds = [host, ...posts.map(([a,b])=>({pts:[a,10.01,b,10.01,b,12,a,12],x0:a,x1:b,z0:10.01,z1:12,top:15,k:3}))];
  const pip = (x,z,a) => x > a[0] && x < a[2] && z > a[1] && z < a[5];
  return planChunkSigns(shops, { shop, blds, heightAt:()=>0, pip, signFaces, plain:()=>plain })
    .filter(r => r[0][7] === 1 && r[6] === 1)
    .map(r => [r[8],r[1],r[2],r[14]]);
}

// A 3 m fixed sign at the centre leaves two equally near legal centres.
// With the left one obstructed, the right one must still be tried.
const tie = {xs:[9], plain:false, shares:[[9,3]]};
assert.deepEqual(boards(tie).map(r => r[1]), [9,6]);
assert.deepEqual(boards({...tie, posts:[[5.95,6.05]]}).map(r => r[1]), [9,12]);

// Two reservations entered from right to left split the same window.
// The two shops have to share the largest free interval, keeping their order.
const spread = boards({xs:[8,8], shares:[[14,2.4],[3,2.4]], bays:1});
assert.deepEqual(spread.map(r => r[0]), ['핀0','핀1','점포0','점포1']);
assert.deepEqual(spread.slice(0,2).map(r => r.slice(1,3)), [[14,1.2],[3,1.2]]);
assert.ok(4.55 <= spread[2][1] - spread[2][2]);
assert.ok(spread[2][1] + spread[2][2] + .35 <= spread[3][1] - spread[3][2]);
assert.ok(spread[3][1] + spread[3][2] <= 12.45);

// A neighbour clipping just the far end of a wider, centred board must
// leave the original panel in place, even with only one sign on the wall.
const [[, , , widened]] = boards({xs:[2]});
assert.equal(widened, 1);
const [[, center, radius, blocked]] = boards({xs:[2], posts:[[3.95,4.5]]});
assert.ok(!blocked && center + radius < 3.95);
