// The Samseong Station office, hotel, and Parnas Mall share one street polygon.
// Exercise both streaming representations and the actual motor court.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { createHash } from 'node:crypto';
import { Box3, DoubleSide, Raycaster, Scene, Vector3 } from 'three';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { ChunkCollider, sampleTri, pointInPoly } from '../src/streamer.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const bytes = name => fs.readFileSync('public/' + name);
const json = name => JSON.parse(bytes(name));
const file = name => Uint8Array.from(bytes('chunks/' + name + '.bin')).buffer;
const id = 'samseong-parnas';
const meta = json('data/landmarks-meta.json');
assert.deepEqual(meta.skyline.walls[id], [1,2,0,11,9,0],
  'Keep office, hotel, concourse and lobby windows off the new outdoor screen');
assert.equal(meta.farShapes[id].at(-1)[4], 1.62, 'Last solid must be the screen');
const matches = meta.meta.filter(m => m.id === id || m.glb === 'models/heroes/' + id + '.glb');
assert.equal(matches.length, 1);
const [site] = matches;
assert.ok(site.inline && site.approxDims && site.approxFacade && site.walkableRoof);
const meshes = await landmarkMeshes(site);
const restore = localLandmarkFiles();
globalThis.fetch = async () => Response.json({...meta, meta:matches});
const coll = new ChunkCollider();
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const lm = createLandmarkManager({ scene: new Scene(), coll });
restore();
const office = lm.get(id), {x, y, z, ry} = office;
const c = Math.cos(ry), s = Math.sin(ry);
const world = (u,v) => ({ x:x+c*u+s*v, z:z+c*v-s*u });
const tris = meshes.reduce((n, m) => n+m.geometry.index.count/3, 0);
const bb = new Box3();
for(const m of meshes) {
  m.material.side = DoubleSide;
  bb.expandByObject(m,true);
}

// Read back the actual night UVs through the two glass curtain walls. A single
// full-width mask gave the facing streets mirror-image office lights and
// erased most of the vertical spacing on the first small mip levels.
{
  const glb = bytes(site.glb), n = glb.readUInt32LE(12);
  const header = JSON.parse(glb.subarray(20,20+n));
  assert.equal(header.images.length,1,'one RGB atlas');
  const view = header.bufferViews[header.images[0].bufferView], start=28+n+(view.byteOffset||0);
  const {width,height,data} = PNG.sync.read(glb.subarray(start,start+view.byteLength));
  assert.equal(width,1024);
  assert.equal(height,1024);
  const glass = meshes.find(m => m.material.name.toLowerCase().includes('low iron'));
  assert.ok(glass && glass.material.emissiveMap?.channel===1);
  const map=glass.material.emissiveMap;
  map.updateMatrix();
  const wall = new Raycaster();
  function windowLight(east,col,floor,row) {
    const u = ((col+.25)/32-.5) * (east ? 51.3 : 50.06);
    const p = east ? world(70,-16.53-u) : world(33.88+u,20);
    wall.ray.origin.set(p.x-x,183-(floor+row/12)*169.6/36,p.z-z);
    wall.ray.direction.set(east?-c:-s,0,east?s:-c);
    const [hit]=wall.intersectObject(glass);
    const depth = hit?.distance - (east ? 9.73 : 9.52);
    const t = (floor+row/12)*169.6/36/65.5;
    const inset = east && t < 1 && u > -14.7+1.3*t && u < 4.2-5.4*t;
    assert.ok(Math.abs(depth - (inset ? 3.1-2.65*t : 0)) < .06,
      'office glass depth '+[east,col,floor,u,depth]);
    const uv=map.transformUv(hit.uv1);
    const i=(Math.floor(uv.y*height)*width+Math.floor(uv.x*width))*4;
    return Math.max(data[i],data[i+1],data[i+2]);
  }
  const profile=[];
  for(const east of [false,true]) {
    let lit=0, shaded=0, quiet=0, dark=0;
    const windows=[];
    // Straight strips to the right of both recessed sections.
    for (let j=3;j<34;j++) for (let i=26;i<32;i++) {
      const value=windowLight(east,i,j,2.5);
      if(value>165){
        lit++;
        if(windowLight(east,i,j,7.5)<85) shaded++;
      }
      if(value<55) dark++;
      windows.push(value>165);
    }
    for (let i=0;i<32;i++) if(windowLight(east,i,1,5.5)<75) quiet++;
    assert.ok(quiet>28,'mechanical band behind the letters');
    assert.ok(lit>14 && dark>70 && shaded>lit*.65,'ceiling and desk contrast '+[east,lit,dark,shaded]);
    profile.push(windows);
  }
  assert.ok(profile[0].filter((b,i)=>profile[1][i]!==b).length>18,'matching tenants on adjacent facades');
}
const raw = bytes('chunks/c_14_12.bin');
const { buildings, roads } = decodeChunk(raw);
const block = buildings[51];
const overview = decodeTerrainOverview(file('terrain_overview'));
const read = await createRealChunkReader({init:{overview}, variant:'parnas'});
const tile = file('height_7_6'), t = decodeTerrainTile(tile);
const ground = (a,b) => sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,a,b,t.cover);
const chunk = read(14, 12, { demBuf:tile, extraDemBufs:['height_6_6','height_7_5','height_6_5'].map(file) });
coll.setChunk('14,12',chunk.coll);
const ray = new Raycaster(new Vector3(),new Vector3(0,-1,0));
office.farMesh.updateMatrixWorld();
const tops = (u,v) => {
  const p = world(u,v);
  ray.ray.origin.set(p.x-x,205,p.z-z);
  const visible = ray.intersectObjects(meshes)[0]?.point.y ?? -Infinity;
  ray.ray.origin.set(p.x,y+205,p.z);
  const distant = (ray.intersectObject(office.farMesh)[0]?.point.y ?? -Infinity)-y;
  return [visible, coll.roofAt(p.x,p.z,Infinity)-y, distant];
};
function* samples(index, step=.5) {
  const {pts,w} = roads[index];
  for(let j=2; j<pts.length; j+=2) {
    const a=pts[j-2], b=pts[j-1], dx=pts[j]-a, dz=pts[j+1]-b;
    const len=Math.hypot(dx,dz), n=Math.ceil(len/step);
    for(let i=0;i<=n;++i) {
      for(const lateral of [-w/2,-1.2,0,1.2,w/2]) {
        yield {x:a+dx*i/n-dz*lateral/len, z:b+dz*i/n+dx*lateral/len, lateral};
      }
    }
  }
}
assert.ok(Math.hypot(x-7308,z-6353)<.01 && Math.abs(y-ground(x,z))<.07);
assert.ok(tris>0 && tris<18000 && meshes.length<=3 && bytes('models/heroes/'+id+'.glb').length<960*1024);
assert.ok(Math.abs(bb.max.y-183)<.15 && bb.min.y < -1.5);
assert.ok(meshes.filter(m=>m.material.emissiveMap).length>=2, 'hotel rooms and office bays light separately');
assert.ok(block.hEst && Math.abs(block.h-8.8)<.01 && block.pts.length===80);
assert.equal(bytes('data/arch-inst/14_12.bin').toString('hex',16,48),createHash('sha256').update(raw).digest('hex'));
const hlod = decodeHLOD(file('hlod'));
const proxies = hlod.filter(b=>Math.hypot(b.cx-7314.067,b.cz-6366.46)<.01);
assert.ok(proxies.length===1 && Math.abs(proxies[0].h-block.h)<.01, 'remove the old common 111 m roof at distance');
assert.ok(!json('data/tower-names.json').some(([a,b,,,,,,name]) =>
   Math.hypot(x-a,z-b)<15 && name==='파르나스타워'), 'no inherited rooftop label over the hotel');
const shops=json('chunks/s_14_12.json').filter(([a,b])=>Math.hypot(a-x,b-z)<85);
assert.ok(shops.some(row=>row.at(-1).includes('파르나스몰')));
for (const [u,v,level,far] of [
  [33.88,-16.53,183,183], [32,6,179.28,183], [16,-10,181.82,183], [11,-40,179.28,183],
  [-27,14,110.12,111.6], [-18,29,110.12,111.6], [-16,-19,15.51,15.51],
  [-18,44,13.02,12.18], [9.2,26,11.86]
]) {
  const [visible, landed, distant] = tops(u,v);
  assert.ok(Math.abs(visible-level)<.02 && Math.abs(visible-landed)<.02, 'roof '+[u,v,visible,landed]);
  if(far!=null)assert.ok(Math.abs(distant-far)<.02, 'silhouette '+[u,v,distant]);
}

// A southern extension used to cross the little road. Check both lanes,
// both edges and the middle. Include the street approaches and east footway.
let n=0, loop=0;
const up = new Raycaster(new Vector3(), new Vector3(0,1,0), 0, 4.6);
for(const idx of [8,9,42,43,44]) {
  assert.equal(roads[idx].w,idx===44?2.6:5.2);
  for(const p of samples(idx)) {
    n++;
    if (idx===42 || idx===43) loop++;
    const elev=ground(p.x,p.z);
    assert.ok(!pointInPoly(p.x,p.z,block.pts), 'street footprint at '+[idx,p.x,p.z]);
    assert.ok(!office.footprints.some(b=>pointInPoly(p.x,p.z,b.pts)));
    const r=Math.abs(p.lateral)===roads[idx].w/2?.01:idx===44?.1:Math.abs(p.lateral)>1?.65:1.3;
    assert.ok(!coll.push({...p},r,elev+.1), 'blocked turn at '+[idx,p.x,p.z]);
    up.ray.origin.set(p.x-x,elev-y+.08,p.z-z);
    assert.equal(up.intersectObjects(meshes).length,0, 'overhang at '+[idx,p.x,p.z]);
  }
}
assert.ok(loop>=940 && n>=2800);
// Walk each side of the four pairs of doors. Ignore buried treads. The
// top of the higher surface, not the block's origin, supports the shoes.
const down = new Raycaster(new Vector3(),new Vector3(0,-1,0),.01,1.8);
let treads=0;
for(const [u,v,nx,nz,base,slot,face] of [
  [33.88,10.48,0,1,.13,50.06/14,-1.342], [60.27,-16.53,1,0,-1.36,51.3/14,-1.342],
  [-19.95,52.4,0,1,2.17,2.56,.092], [20.16,24.58,1,0,1.72,2.56,.092]
]) for(const sign of [-1,1]){
  const at=d=>world(u+nz*slot*sign+nx*d,v-nx*slot*sign+nz*d);
  const door=at(face);
  assert.ok(ground(door.x,door.z) < y+base-.05, 'buried entrance');
  let prev=-Infinity;
  for(let i=0;i<=54;i++) {
    const p=at(face+.37+(54-i)*.071);
    const g=ground(p.x,p.z);
    assert.ok(!coll.push({...p},.33,g+.05), 'reach door '+[u,sign,i]);
    down.ray.origin.set(p.x-x,base+.6,p.z-z);
    const step=down.intersectObjects(meshes)[0];
    const visible=step ? Math.max(g,y+step.point.y):g;
    const top=Math.max(g,lm.platformAt(p.x,p.z,i?prev:g,.38));
    if(visible>g+.02) treads++;
    assert.ok(Math.abs(visible-top)<.018, 'foot height '+[u,sign,i,visible,top]);
    if(i) assert.ok(Math.abs(prev-top)<.27,'high step '+[u,sign,i,prev,top]);
    prev=top;
  }
  assert.ok(Math.abs(prev-y-base)<.018);
}
assert.ok(treads>70);
lm.dispose();
console.log('Samseong Station',{tris,materials:meshes.length,roadSamples:n,loop,treads,shops:shops.length});
