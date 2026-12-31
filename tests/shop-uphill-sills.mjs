// The same 4.2 m wall can hide its uphill glass leaf without drawing
// any steps. Replay real shop edges and the oblique end of the footway.
import assert from 'node:assert/strict';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { recessedSill } from '../public/props-ext/low-glass.js';
import { doorOf } from '../public/props-ext/storefront-kit.js';

const coll = new ChunkCollider();
// c_2_7, four near-worker sidewalk vertices to the nearest millimetre.
coll.setRoad('2,7', {
  pos: [1219.866,59.492,3518.133, 1221.653,59.487,3517.919,
    1219.519,59.902,3515.227, 1221.306,59.901,3515.013],
  idx: [0,3,2,0,1,3], norm: Array(4).fill([0,1,0]).flat(), detail: [1,1,1,1],
});
for (const [x,z,rx,rz,y,w,first,i,split] of [
  [1220.200,3525,-.15349585,-.98814929,59.527,5.211788,1,1,true], // Itaewon
  [1206.100,-102.5,.47165978,.88178062,32.824215,4.8765,5,0,false], // Euljiro
]) {
  const nx = -rz, nz = rx, f = [x,z,rx,rz,nx,nz,y,4.2,w,first,-1];
  const [l,r] = doorOf(w, first-i), m = (l+r)/2;
  const at = (a,d) => [x+rx*(w*i+a)+nx*d, z+rz*(w*i+a)+nz*d];
  const grade = (a,d) => {
    const [u,v] = at(a,d);
    return Math.max(heightAt(u,v),coll.roadAt(u,v,y+.5,y))-y;
  };
  const boxes = [], draw = { box(...args) { boxes.push(args); } };
  const fit = (o = {}, can = () => true) => recessedSill(draw,f,i,o,grade,can,heightAt);
  assert.ok(!fit({threshold:'walk'}) && !fit({out:['deck']}) && !fit({more:['step']}));
  assert.ok(!fit({},(_,d) => d < .7));
  assert.ok(!recessedSill(draw,f,i,{},()=>0,()=>true,()=>y));
  assert.equal(boxes.length,0);
  const leaf = fit();
  assert.ok(leaf, 'uphill leaf must clear the ground at its own jamb');
  assert.equal(boxes.length, split ? 2 : 1);
  assert.ok(leaf.h >= 1.9 && leaf.y + leaf.h < y + 2.4);
  const [u,v] = at(m,0);
  assert.ok(Math.hypot(leaf.x-u,leaf.z-v) < .001);
  for (const [a,b,,,d,e] of boxes) assert.ok(a===l && b===r && d>=0 && e<=.32);
  if (split) {
    const tread = boxes[0][3];
    for (const a of [l,m,r]) assert.ok(tread > grade(a,.32) && tread-grade(a,.32) <= .18);
    assert.ok(leaf.y-y-tread <= .18);
  }
  // The kerb is under the free corner part-way through a swing.
  for (let j=0;j<=60;j++) for (const depth of [.001,.05,.09]) {
    const t=1.45*j/60, c=Math.cos(t), s=Math.sin(t);
    for (let k=0;k<=8;k++) {
      const a=.95*k/8-.475-.43;
      const ground=grade(m+.43+a*c+(depth-.03)*s,.03-a*s+(depth-.03)*c);
      assert.ok(leaf.y-y-ground>.004,'sweep at '+[j,k,depth]);
    }
  }
}
console.log('[PASS] uphill glass leaves, headroom, kerb and adjacent tread');
