// An inclined plaza, a curved glass corner and separate Namsan roofs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['sowol-gateway',{
    tile:'-1_2',index:312,center:[-386.658,1443.658],floors:24,
    inward:[.602,.798],landing:[-3.42,-2.7,99],
  }],
  ['sowol-station',{
    tile:'-1_2',index:128,center:[-286.041,1398.107],floors:23,
    inward:[.232,-1],landing:[-6,-5,97],
  }],
  ['sowol-west',{
    tile:'-1_2',index:130,center:[-206.736,1390.409],floors:37,
    inward:[0,1],landing:[-4.25,-5.7,120],
  }],
  ['sowol-east',{
    tile:'-1_2',index:129,center:[-185.04,1405.795],floors:37,
    inward:[0,-1],landing:[4.71,4.5,120],
  }],
  ['sowol-centre',{
    tile:'-1_2',index:88,center:[-175.6,1319.275],floors:19,
    inward:[-1,0],landing:[-3.7,1.42,83],
  }],
]);

// The survey and the runtime model describe the same east lot. The
// packed outline has a repeated corner. It must not become a zero-area
// wall or cause one of the two adjacent, short edges to be discarded.
const {buildings}=decodeChunk(readFileSync('public/chunks/c_-1_2.bin'));
const lot=buildings[129];
const ring=JSON.parse(readFileSync('public/data/landmarks-meta.json')).meta.find(q=>q.id==='sowol-east').coll[0].pts;
assert.equal(lot.pts.length,40);
assert.equal(ring.length,19);
for(const [i,[x,z]] of ring.entries()){
  const [u,v]=ring[(i+1)%ring.length];
  assert.ok(Math.hypot(x-u,z-v)>.01);
}

await checkFittedTowers(sites,'-1_1',({site,roof})=>{
  // Check the actual rendered sign slots on each surveyed return. A
  // neighbouring wall can pick up the same tenant and mask a missing row.
  const returns=site.index===312?[6,10,17]:site.index===128?[9,10,11,26,28]:[];
  const P=buildings[site.index].pts;
  for(const i of returns){
    assert.ok(site.signs.some(([f])=>Math.hypot(f[0]-P[i*2],f[1]-P[i*2+1])<.01),
      'no shop sign on setback wall '+site.index+'/'+i);
  }
  if(site.index===312){
    assert.ok(site.signs.some(s=>s[6]===5 && s[8]==='써브웨이'),
      'keep the projecting sign at the lower Gateway corner');
    roof(-24,3,73.41);
    roof(10.63,4.82,87.92);
  }
  if(site.index===128){
    roof(27,7,16.49);
    // The first corner is uphill. Dropping the shop walls across the
    // wide pavement can hide every sign and make the mesh check vacuous.
    const shops=site.signs.filter(s=>s[6]<5);
    assert.ok(new Set(shops.map(s=>s[8])).size>=8,'keep the downhill shops at LG Seoul Station');
  }
});
console.log('[PASS] Sowol-ro: five doors, five roofs, the office setbacks and the east corner');
