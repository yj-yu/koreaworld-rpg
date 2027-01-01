// Samseong Station, across Teheran-ro. The three limestone elevations
// sit over the occupied building. It still owns the roof and the shops.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { validateBytes } from 'gltf-validator';
import { Box3, Raycaster, Vector3 } from 'three';
import { decodeChunk, decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const read = file => readFileSync('public/' + file);
const json = file => JSON.parse(read(file));
const file = key => Uint8Array.from(read('chunks/' + key + '.bin')).buffer;
const id = 'samseong-superior', name = '슈페리어타워';
const matches = json('data/landmarks-meta.json').meta.filter(m=>m.id===id || m.name===name);
assert.equal(matches.length,1);
const [site] = matches;
assert.equal(site.name,name);
assert.equal(json('i18n/en.json')[name],'Superior Tower');
const {origin} = json('chunks/manifest.json');
const x = (site.lon-origin.lon)*origin.kx, z = (origin.lat-site.lat)*origin.kz;
const world = json('data/world-static.json');
const y = world.landmarkDemY[id];
const tile = file('height_7_6'), dem = decodeTerrainTile(tile);
const ground = sampleTri(dem.heights,dem.n,dem.n,dem.x0,dem.z0,dem.cell,x,z,dem.cover);
assert.ok(Math.hypot(x-7410.17778,z-6483.62222)<.002);
assert.ok(Math.abs(y-ground)<.001 && Math.abs(y-28.918)<.01);
assert.ok(site.inline && site.approxDims && site.approxFacade && !site.far && !site.yOff);
assert.deepEqual(site.coll,[]);
assert.ok(!world.heroLandmarks.some(b=>b.id===id));
const lot = decodeChunk(file('c_14_12')).buildings[58];
assert.ok(lot.k===3 && !lot.hEst && Math.abs(lot.h-71.1)<.01);
assert.equal(lot.pts.length,18);
assert.equal(json('data/tower-names.json').filter(s=>s[7]===name && Math.hypot(s[0]-x,s[1]-z)<6).length,1);
const signs = json('chunks/s_14_12.json').filter(s=>Math.abs(s[0]-7412)<16 && Math.abs(s[1]-6482)<20);
assert.equal(signs.length,9);
assert.equal(signs.filter(s=>s[4]===name).length,1);

const glb = read(site.glb), n = glb.readUInt32LE(12);
const {issues} = await validateBytes(Uint8Array.from(glb));
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,3)));
const header = JSON.parse(glb.subarray(20,20+n));
assert.ok(header.extensionsRequired.includes('EXT_meshopt_compression'));
assert.equal(header.images.length,1);
const view = header.bufferViews[header.images[0].bufferView];
const off = 28+n+(view.byteOffset||0);
const atlas = PNG.sync.read(glb.subarray(off,off+view.byteLength));
assert.deepEqual([atlas.width,atlas.height],[256,256]);
const meshes = await landmarkMeshes(site);
assert.equal(meshes.length,1);
const [mesh] = meshes;
const tris = mesh.geometry.index.count/3;
assert.ok(tris<=6800 && glb.length<=130*1024);
const box = new Box3().setFromObject(mesh);
assert.ok(box.min.y>=6.91 && Math.abs(box.max.y-lot.h)<.008,'shop and roof clearance');
assert.ok(mesh.material.userData.receiveShadow && mesh.material.emissiveMap.channel===1);
const channel = (hit,lit=false) => {
  const map = lit ? mesh.material.emissiveMap : mesh.material.map;
  map.updateMatrix();
  return map.transformUv((lit ? hit.uv1 : hit.uv).clone());
};
function rgb(uv) {
  const i = 4*(Math.floor(uv.y*atlas.height)*atlas.width+Math.floor(uv.x*atlas.width));
  return Array.from(atlas.data.subarray(i,i+3));
}

// Cast from the street through the actual compressed vertices. A new
// box around the corner or over the shops would hide the punched windows.
function ray(edge,u,h) {
  const i = edge*2, pts = lot.pts;
  const a = pts[i], b = pts[i+1], dx = pts[i+2]-a, dz = pts[i+3]-b;
  const dir = new Vector3(-dz,0,dx).normalize();
  const p = new Vector3(a+u*dx-x,h,b+u*dz-z).addScaledVector(dir,-1.65);
  return new Raycaster(p,dir,0,1.68).intersectObject(mesh)[0];
}
function front(edge,u,h,depth) {
  const hit = ray(edge,u,h);
  assert.ok(hit && Math.abs(1.65-hit.distance-depth)<.007,
            'elevation ' + [edge,u,h,depth,hit && 1.65-hit.distance]);
  return hit;
}
let amber=0, cool=0, dark=0;
for(const [i,bays] of [5,1,11].entries()) {
  for(let b=0;b<bays;b++) {
    const u=(b+.5)/bays;
    assert.ok(!ray(i,u,5.9));
    for(const row of [1,3,10,11]) {
      const h=6.92+(55.82-6.92)*(row+.56)/12;
      const pane=front(i,u,h,.109);
      const [r,g]=rgb(channel(pane,true));
      if(r>100 && r>g) amber++;
      else if(g>85 && g>r) cool++;
      else dark++;
    }
  }
}
assert.ok(amber>2 && cool>2 && dark>40,'lit and dark office bays');
for(const [edge,count] of [3,1,6].entries()) {
  for(let j=0;j<count;j++) {
    const u=(j+.5)/count;
    front(edge,u,62.3,.116);
    front(edge,u,64.395,.242);
  }
}
const clock=front(1,.52,68.18,.316);
const dial=channel(clock), night=channel(clock,true);
assert.ok(dial.x>.76 && dial.y<.24 && night.y>.36,'clock day and night UVs');
front(1,.5,70.19,.29);
front(0,.5,68.12,.094);
front(2,.5,68.12,.094);

// The curved panel covers the chamfer and just part of the eastern face.
// Check the two ends, the orientation of the UV and the untouched bays.
let last=Infinity;
for(const [edge,u] of [[1,.1],[1,.5],[2,.088],[2,.23],[2,.36]]) {
  const hit=front(edge,u,35,.95);
  const uv=channel(hit);
  assert.ok(uv.distanceTo(channel(hit,true))<.001 && uv.x<last && uv.y<.444,'continuous screen');
  const [r,,b]=rgb(uv);
  assert.ok(b>r+60);
  last=uv.x;
}
front(2,.45,35,.109);
front(0,.5,35,.109);

// Use the same worker input as the hotel across the street.
const overview=decodeTerrainOverview(file('terrain_overview'));
const load=await createRealChunkReader({init:{overview}, variant:'parnas'});
const chunk=load(14,12,{demBuf:tile,extraDemBufs:['height_6_6','height_7_5','height_6_5'].map(file)});
const coll=new ChunkCollider();
coll.setChunk('14,12',chunk.coll);
assert.ok(Math.abs(coll.roofAt(x,z,Infinity)-y-71.1)<.006);
assert.ok(coll.push({x,z},.3,y+2.2));
console.log('Superior Tower',{tris,bytes:glb.length,signs:signs.length,amber,cool,dark});
