// Check the reusable meshes, the actual game registry and streamed surroundings.
import { sharedOnly } from '../scripts/lib/bespoke-sites.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import '../scripts/lib/world-static.mjs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { pointInPoly } from '../src/streamer.js';
import { updateParkRide } from '../src/landmarks/park-motion.js';

const json = p => JSON.parse(fs.readFileSync(p + '.json'));
const catalog = json('scripts/regional-landmarks/reusable/parks');
const world = json('public/data/world-static');
const en = json('public/i18n/en');
const {meta} = json('public/data/landmarks-meta');
const {circles} = json('public/data/landmark-tree-clear');
const manifest = json('public/chunks/manifest'), origin = manifest.origin;
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const models = new Map();
for (const a of catalog.archetypes) {
  const data = fs.readFileSync('public/' + a.glb);
  const root = (await io.readBinary(data)).getRoot();
  const nodes = root.listNodes();
  assert.deepEqual(nodes.map(n => n.getName()).sort(), ['Frame','Glow','Ride']);
  const ride = nodes.find(n => n.getName() === 'Ride');
  assert.deepEqual(ride.getTranslation(), [0,0,0]);
  assert.ok(getBounds(ride).min[1] > 0);
  assert.ok(nodes.find(n => n.getName() === 'Glow').getMesh().listPrimitives()[0].getMaterial().getEmissiveFactor()[0] > 0);
  const prims = nodes.flatMap(n => n.getMesh().listPrimitives());
  assert.equal(prims.length, a.drawCalls);
  assert.equal(prims.length, 3);
  assert.equal(prims.reduce((n,p) => n+p.getIndices().getCount()/3,0), a.triangles);
  assert.equal(root.listTextures().length, 0);
  assert.equal(data.length, a.bytes);
  assert.ok(data.length < 650000);
  assert.ok(Math.abs(getBounds(root.listScenes()[0]).max[1] - a.baseHeight) < .01);
  models.set(a.variant, {...a, radius:getBounds(root.listScenes()[0]).max[0]});
}
assert.equal(models.size, 2);
assert.ok(!meta.some(m => m.id === 'gyeongju-mega-drop'));
// Sites with their own model are checked by tests/leveled-landmarks.mjs.
const own = Object.values(catalog.own || {});
assert.equal(catalog.landmarks.filter(e => e.variant === 'carousel').length + own.filter(v => v === 'carousel').length, 3);
for (const name of ['롯데월드','에버랜드','경주월드','서울랜드']) {
  const pins = world.jumpSpots.filter(p => p[0] === name);
  assert.equal(pins.length, 1, name);
  assert.ok(en[name] && pins[0].slice(2,5).every(Number.isFinite));
}

globalThis.fetch = async url => {
  const file = 'public' + new URL(url, 'https://local.invalid/').pathname;
  return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response(null,{status:404});
};
const kr = createKoreaStreamer({scene:null, manifest, assetUrl:p=>p, seoulOv:null, seoulTilesByNum:new Map()});
await kr.readyP;
function distance(x,z,ax,az,bx,bz) {
  const dx=bx-ax, dz=bz-az;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-ax-t*dx,z-az-t*dz);
}
for (const e of sharedOnly(catalog.landmarks)) {
  const {hero:h,variant} = e, model = models.get(variant);
  assert.deepEqual(world.heroLandmarks.filter(m=>m.id===h.id),[h]);
  assert.deepEqual(meta.filter(m=>m.id===h.id),[e.meta]);
  assert.equal(e.meta.glb,model.glb);
  assert.equal(e.meta.ride,variant);
  assert.ok(Math.abs(h.h-model.baseHeight*e.meta.scale)<.01);
  assert.ok(e.source.startsWith('https://'));
  assert.ok(circles.some(c=>c.every((v,i)=>v===e.treeClear[i])));
  assert.equal(en[h.name],catalog.i18n[h.name]);
  const x=(h.lon-origin.lon)*origin.kx, z=(origin.lat-h.lat)*origin.kz;
  const radius=model.radius*e.meta.scale;
  const tile=v=>Math.floor(v/CHUNK_SIZE);
  for(let i=tile(x-radius);i<=tile(x+radius);i++) for(let j=tile(z-radius);j<=tile(z+radius);j++){
    const chunk=decodeChunk((await kr.buildChunk(i,j)).raw);
    for(const {pts} of chunk.buildings) {
      assert.ok(!pointInPoly(x,z,pts),h.id);
      for(let k=0,p=pts.length-2;k<pts.length;p=k,k+=2)
        assert.ok(distance(x,z,pts[p],pts[p+1],pts[k],pts[k+1])>radius,h.id+' building');
    }
    for(const {pts,w} of chunk.roads) for(let k=2;k<pts.length;k+=2)
      assert.ok(distance(x,z,pts[k-2],pts[k-1],pts[k],pts[k+1])>radius+w/2,h.id+' road');
  }
}

const carriage = {rotation:{y:0}, position:{y:0}};
updateParkRide(carriage,'carousel',5.5);
assert.equal(carriage.rotation.y, Math.PI/2);
updateParkRide(carriage,'carousel',22);
assert.equal(carriage.rotation.y,0);
let top=0, maxSpeed=0, launches=0, prev=0;
for(let i=0;i<=7000;i++){
  updateParkRide(carriage,'shot-drop',i/100);
  const y=carriage.position.y;
  assert.ok(y>=0 && y<=40);
  if(prev===0 && y>0) launches++;
  top=Math.max(top,y);
  maxSpeed=Math.max(maxSpeed,Math.abs(y-prev)*100);
  prev=y;
}
assert.equal(top,40);
assert.equal(launches,3);
assert.equal(prev,0);
assert.ok(maxSpeed>22 && maxSpeed<85/3.6);
console.log('Parks: 2 shared models, 4 placements, approach clearance and ride cycles OK');
