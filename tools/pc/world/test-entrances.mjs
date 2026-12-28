import assert from 'node:assert/strict';
import { landmarks,landmarkTerrain,placements } from './landmarks.mjs';

// The two northern wings share an approach south of their owner tile.
// Give it a small sloping triangle. Sampling the centre, using a corner
// height or ignoring the individual vertical offsets all give wrong results.
const ids=['sejong-government-complex-northeast','sejong-government-complex-northwest'];
const empty={pos:[],idx:[]},calls=[];
const owner=await landmarkTerrain(25,117,async (tx,tz)=>{
  calls.push([tx,tz]);
  return tz===117 ? empty : {pos:[25330,19,118110,25346,23,118110,25330,27,118126],idx:[0,1,2]};
});
assert.deepEqual(calls,[[25,117],[25,118]]);
assert.ok(!('entranceHeights' in empty));
const placed=placements(25,117,owner);
const missing=placements(25,117,await landmarkTerrain(25,117,()=>empty));
const adjacent=placements(25,118,empty);
for (const id of ids) {
  const row=landmarks.find(m=>m.id===id);
  const [dx,dz,up]=row.groundOffset;
  const h=19+(row.x+dx-25330)/4+(row.z+dz-118110)/2-up+row.yOff;
  const matches=placed.filter(m=>m.id===id);
  assert.equal(matches.length,1);
  assert.equal(matches[0].datum,'terrain');
  assert.ok(Math.abs(matches[0].location[2]/100-h)<1e-6);
  assert.equal(adjacent.some(m=>m.id===id),false);
  const fallback=missing.find(m=>m.id===id);
  assert.equal(fallback.datum,'source');
  assert.equal(fallback.location[2],(row.y+row.yOff)*100);
  assert.deepEqual(matches[0].location.slice(0,2),fallback.location.slice(0,2));
}
console.log('[PASS] Two entrances across a terrain seam, one adjacent read, one owner per building');
