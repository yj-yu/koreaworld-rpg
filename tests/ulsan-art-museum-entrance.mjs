// The south pavement and all three door leaves at Ulsan Art Museum.
// Use the game collider and the packed triangles at both visible ranges.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { inspectGlb, checkGlbStats } from '../public/contribute/asset-checks.mjs';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { pointInPoly } from '../src/streamer.js';
import { readParts } from './lib/packed-surfaces.mjs';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { id, world as turn, museumMeta } from '../scripts/lib/r7-busan-ulsan/museum-site.mjs';
import { verifyGlbBuffer, parseGlbBuffer } from '../scripts/lib/glb-watermark.mjs';

const glb = readFileSync('public/models/heroes/'+id+'.glb');
const {json} = parseGlbBuffer(glb);
assert.equal(json.meshes.flatMap(m=>m.primitives).length, 1);
const [p] = json.meshes[0].primitives, size = json.accessors[p.indices].count/3;
assert.ok(size <= 3769+6400 && glb.length <= 117420+500000);
assert.equal(json.nodes[0].extras.detailWithin,267);
assert.equal(json.nodes[0].extras.everyDevice,true);
assert.equal(json.materials[0].emissiveTexture.index >= 0, true);
assert.ok(verifyGlbBuffer(glb).passed);
assert.deepEqual(checkGlbStats(inspectGlb(glb),'landmark',id+'.glb').errors,[]);
assert.ok(json.nodes[0].extras.standardCount/3 < 4000);

// The south boundary of the existing exclusion polygon is oblique. Check
// even the handrail returns after rotation, quantization and watermarking.
const {origin} = JSON.parse(readFileSync('public/chunks/manifest.json'));
const hero = WORLD_STATIC.heroLandmarks.find(h=>h.id===id);
const outline = hero.exclusionPoly.flatMap(([lat,lon])=>[(lon-hero.lon)*origin.kx,(hero.lat-lat)*origin.kz]);
for (const {vertices} of await readParts(id)) for (const {x,z} of vertices)
  assert.ok(pointInPoly(x,z,outline),'outside the museum plot '+[x,z]);

const land = await approach(id,206690,222830,5,11);
const {site,coll,e,lm,world,load,walk,citizen,probe,floor,heightAt} = land;
assert.deepEqual(site,museumMeta(site));

// Same 10 m game window in decimetres. Terrain tiles can be replaced in
// either direction while someone waits in front of the main doors.
const live = [
  180,180,178,180,177,
  174,175,173,169,169,
  168,169,167,164,164,
  163,163,161,159,159,
  160,160,158,156,156,
  157,157,155,154,154,
  154,154,153,152,152,
  151,152,151,150,150,
  150,150,150,150,150,
  150,150,150,150,150,
  150,150,150,150,150
];
const fallback = [
  235,234,233,232,231,
  233,232,231,230,229,
  231,230,229,228,227,
  229,228,227,226,225,
  227,226,225,224,223,
  225,224,223,222,221,
  224,222,221,220,219,
  222,220,219,218,217,
  220,218,217,216,215,
  218,216,215,214,213,
  216,214,213,212,211
];
const doors = [-8.8,-5.6,-3.3];
const trials = [[fallback,24.4684],[live,17.85],[fallback,24.4684]];
for (const [values,datum] of trials) {
  const stats = load(values,datum);
  // The toe remains visible across its full width, not just at the datum.
  for(const u of [1.33,1.98,3.7,5.45,6.95]){
    const p=world(...turn(u,45.55));
    const step=floor(...p)-heightAt(...p);
    assert.ok(step>.03 && step<.1, 'street lip '+[u,step]);
  }
  // From the middle of the steps, the camera must see over the low rail,
  // without being pulled in by an oversized boundary around the handrail.
  const [x,z]=world(...turn(5,44.4)), eyeY=floor(x,z)+1.6;
  const head=new Vector3(x,eyeY,z), [dx,dz]=turn(1,0);
  const eye=head.clone().add(new Vector3(dx,.12,dz).setLength(7));
  createWalkCamera(coll)(eye,head,1/30);
  assert.ok(eye.distanceTo(head)>6.99,'unobstructed view over handrail');
  const arm=eye.sub(head).normalize(), [u0,v0]=turn(5,44.4);
  for (const low of [true,false]) assert.ok(land.ray(u0,eyeY-e.y,v0,...arm.toArray(),low)>7);

  for (const [i,u] of doors.entries()) {
    const lane = [4.65,5.45,6.32][i];
    const path = [[lane,58,null],[lane,41,-1.75],[lane,15,-1.75],[lane,4,0],[1,4,0],
      [0,-10,0],[u,-14.6,0],[u,-26.79,0]];
    for (const run of [false,true]) for (const line of [path,[...path].reverse()]) {
      for (let j=1;j<line.length;j++) {
        const [x,z,h]=line[j];
        walk(turn(...line[j-1]),[...turn(x,z),h],run);
      }
    }
    const sample=(x,z)=>{
      const q=turn(x,z);
      citizen(...q);
      for (const low of [true,false]) probe(...q,low);
    };
    for(let j=0;j<6;j++) sample(lane,43.4+.36*(j+.45));
    for(let j=0;j<10;j++) sample(lane,7.5+.55*(j+.45));
    for(const [x,z] of [[lane,34.5],[lane,4.1],[0,-10],[u,-16.3],[u,-22.5],[u,-26.79]]) sample(x,z);
    const [x,z]=world(...turn(u,-27.3));
    assert.ok(coll.push({x,z},.35,e.y+.5),'closed door '+u);
  }
  // Enter on the west half of the street stair, cross the lower landing and
  // rejoin the middle of the upper flight. Its parapet must stop shortcuts.
  for(const run of [false,true]){
    walk(turn(1.97,48),[...turn(1.97,32),-1.75],run);
    walk(turn(1.97,32),[...turn(5.4,15),-1.75],run);
    walk(turn(5.4,15),[...turn(1.97,32),-1.75],run);
    walk(turn(1.97,32),[...turn(1.97,48),null],run);
  }
  for(const [a,b] of [[7.52,34.54],[9.7,34.54],[1.3,21],[7.01,12],[8,45.2]]) {
    const [x,z]=world(...turn(a,b));
    assert.ok(coll.push({x,z},.3,e.y-1.35),'missing obstacle '+[a,b]);
  }
  assert.ok(stats.gap<.024 && stats.clear>2.69,JSON.stringify(stats));
  console.log(id,datum,stats);
}
lm.dispose();
await checkCameras({[id]:{
  doors:doors.map(x=>[...turn(x,-27.38),...turn(0,1),0]),
  posts:[
    [...turn(9.5,34.5),...turn(0,1),-1.75],
    [...turn(7.79,34.5),...turn(0,1),-1.75],
    [...turn(1.3,23),...turn(1,0),-1.75],
    [...turn(10.5,46),...turn(0,1),-2.85],
    [...turn(-7.32,-27.22),...turn(0,1),0],
  ],
  open:{roof:[1.37]},
  distance:.86,
}});
