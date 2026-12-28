// The existing Blender portico, paving and doors have to work on foot.
// The offline overview is reproducible. It does not measure live DEM.
import assert from 'node:assert/strict';
import { checkCameras } from './lib/door-camera.mjs';
import { approach } from './lib/landmark-walk.mjs';
import { offlineGround } from './lib/offline-ground.mjs';

const hall = 'civic-incheon-city-hall', lake = 'civic-suwon-convention';
await checkCameras({
  [hall]: {
    doors: [-5.2,0,5.2].map(x=>[x,41.48,0,1,1.53]),
    posts: [-11.6,-4.1,4.1,11.6].map(x=>[x,52.9,0,1,1.53]),
    distance: 4.75,
  },
  [lake]: {
    doors: [...[-26.5,17.5,49.8].map(x=>[x,54.575,0,1,0]),
      [64.575,37,1,0,0], [64.575,25,1,0,0]],
    posts: [-49.95,-25.65,47.25,63.45].map(x=>[x,54.5,0,1,0]),
    distance: 5,
  },
});

const box = [-24100,12230,7,11];
const grid = await offlineGround(...box);
const a = await approach(hall,...box);
// The live model can move after a tile refresh. The floor and the
// collision faces must follow the entrance at the bottom of the stairs.
for (const [heights,reference] of [[grid,24.97821],[grid.map(h=>h+23),27.27821]]) {
  const stats = a.load(heights,reference);
  for (const u of [-5.6,5.6]) {
    for (const run of [false,true]) {
      a.walk([u,60],[u,42.1,1.53],run);
      a.walk([u,42.1],[u,60,null],run);
    }
    for (const v of [42.1,52.9,54.2,...Array.from({length:10},(_,i)=>54.5+.36*i)]) {
      a.citizen(u,v);
      for (const low of [false,true]) a.probe(u,v,low);
    }
  }
  assert.ok(stats.peak < .18 && stats.gap < .005 && stats.clear > 2.2,JSON.stringify(stats));
  console.log(hall,stats);
}
a.lm.dispose();

// The middle of the third door is a pier. Approach through its right leaf.
// The shared level comes from this tile, so it follows a new terrain datum.
const lakeBox = [7090,31120,15,14];
const paving = await offlineGround(...lakeBox);
const b = await approach(lake,...lakeBox);
const reference = paving[7*15+7]/10; // (7160, 31190)
const stats = b.load(paving,reference);
// At the west end the curved wing extends beyond the first three posts.
// The remaining fifteen open onto the plaza.
for (let i=0; i<18; i++) {
  const u = -74.25+i*8.1, v = 56.5, [x,z] = b.world(u,v);
  const blocked = !!b.coll.push({x,z},.35,b.e.y+.5);
  assert.equal(blocked,i<3,'plaza in front of pier '+i);
  for (const low of [false,true])
    assert.equal(b.ray(u,31,v,0,-1,0,low)<25,i<3,'roof of west wing '+i);
}
for (const [x,z,dx,dz] of [[-26.5,54.575,0,1],[17.5,54.575,0,1],[49.8,54.575,0,1],
  [64.575,37,1,0],[64.575,25,1,0]]) {
  const at = d => [x+dx*d,z+dz*d];
  for (const run of [false,true]) {
    b.walk(at(6),[...at(.55),0],run);
    b.walk(at(.55),[...at(6),0],run);
  }
  b.citizen(...at(.55));
  const [u,v] = b.world(...at(.02));
  assert.ok(b.coll.push({x:u,z:v},.35,b.e.y+1),'door '+[x,z]);
}
assert.ok(stats.peak < .02,JSON.stringify(stats));
console.log(lake,stats.legs,'level approaches');
b.lm.dispose();
