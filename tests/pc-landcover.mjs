// KWR1 stays the same size. A painted terrain may only differ from the
// untagged version in COLOR_0.a. --country also checks every inspection
// centre, fitted campus grounds and the full 20 km inspection transition.
import assert from 'node:assert/strict';
import { Document } from '@gltf-transform/core';
import { COVER_COL,decodeTerrainTile } from '../src/chunk-format.js';
import { decodeSurfaceTile,getTerrainOverview } from '../src/streamer.js';
import { encodeMesh } from '../tools/pc/ue-mesh.mjs';
import { shoreChannels } from '../tools/pc/surface.mjs';
import { coverByte,landcover,sharedLandcover,terrainColours } from '../tools/pc/world/landcover.mjs';
import { tileGeometry } from '../tools/pc/world/tile-geometry.mjs';
import { manifest } from '../tools/pc/world/terrain.mjs';
import { openLandscape,simplifyTerrain } from '../tools/pc/world/landscape.mjs';
import { horizonRelief } from '../tools/pc/world/horizon-relief.mjs';
import { distantMesh } from '../tools/pc/world/horizon-distant.mjs';
import { horizonRing } from '../tools/pc/world/horizon-ring.mjs';
import { bundle } from '../tools/pc/world/region.mjs';
import { places } from '../tools/pc/world/visits.mjs';

const all=process.argv.includes('--country');
const expected=c=>c===1?32:c===11?224:128;
const tag=(data,k)=>Math.round(data.readFloatLE(16+56*k+52)*255);
for(let c=0;c<256;c++) assert.equal(coverByte(c),expected(c));
assert.deepEqual(COVER_COL[1],[.25,.36,.2]);
assert.deepEqual(COVER_COL[11],[.24,.28,.12]);
assert.throws(()=>terrainColours(new Float32Array(6),[128]),/Unmatched/);
assert.throws(()=>terrainColours(new Float32Array(3),[1]),/Unexpected/);

function grid(c) {return {cover:new Uint8Array(25).fill(c),n:5,halo:1,cell:10};}
const source=grid(1),east=grid(11),south=grid(3),corner=grid(15);
const edge=(x,z)=>x && z?corner:x?east:south;
const seam=await sharedLandcover(source,edge);
assert.deepEqual([...seam],[32,32,224,32,32,224,128,128,128]);
assert.deepEqual(source,grid(1));
assert.deepEqual(await sharedLandcover(source,()=>null),landcover(source));
await assert.rejects(sharedLandcover(source,()=>{throw Error('cancel');}),/cancel/);
assert.deepEqual(await sharedLandcover(source,edge),seam);

let checked=0;
function packed(mesh,shore,anchor,group='terrain',national=true) {
  const doc=new Document(),scene=doc.createScene();
  tileGeometry(doc,doc.createBuffer(),scene,anchor,national)('test',group,mesh,shore);
  const [node]=scene.listChildren();
  return encodeMesh(node,node.getMesh().listPrimitives()[0]);
}
function compare(mesh,shore,anchor) {
  const original=packed({...mesh,landcover:undefined},shore,anchor);
  const current=packed(mesh,shore,anchor),copy=Buffer.from(current);
  assert.equal(current.readUInt32LE(12),14);
  assert.equal(mesh.landcover.length,current.readUInt32LE(4));
  for(let k=0;k<mesh.landcover.length;k++) {
    assert.equal(tag(original,k),255);
    assert.equal(tag(current,k),mesh.landcover[k]);
    copy.writeFloatLE(1,16+56*k+52);
    checked++;
  }
  assert(copy.equals(original),'terrain geometry, colour or UV changed');
  return current;
}

const dry={pos:new Float32Array([0,0,0,0,0,1,1,0,0]),norm:new Float32Array([0,1,0,0,1,0,0,1,0]),
  col:new Float32Array([0,.25,.5,1,1.1,-.2,.05,.11,.9]),idx:new Uint32Array([0,1,2]),
  landcover:Uint8Array.of(32,128,224),coast:Float32Array.of(-11,1.4,2,0,4,1.3)};
compare(dry,Float32Array.of(.2,1,-5,1,0,0),[0,0,0]);
for(const [group,national] of [['water',true],['prop',true],['terrain',false]]) {
  const out=packed(dry,null,[0,0,0],group,national);
  for(let i=0;i<3;i++) assert.equal(tag(out,i),255);
}

const local=new Set(manifest.terrain.tiles);
async function raw(map,x,z) {
  const buf=await map.ground(x,z);
  return local.has(x+','+z)?decodeSurfaceTile(buf):decodeTerrainTile(buf,1);
}
const at=(g,x,z)=>g.cover[(g.halo+z)*g.n+g.halo+x];
let corrected=0,wooded=0,fields=0;
async function near(map,x,z) {
  const mesh=await map.mesh(x,z);
  const owner=await raw(map,x,z),right=await raw(map,x+1,z);
  const below=await raw(map,x,z+1),last=await raw(map,x+1,z+1);
  const width=owner.n-owner.halo*2,end=width-1;
  for(let j=0;j<width;j++) for(let i=0;i<width;i++) {
    const grid=i===end?(j===end?last:right):(j===end?below:owner);
    const c=at(grid,i%end,j%end);
    assert.equal(mesh.landcover[j*width+i],expected(c));
    if(c===1) wooded++;
    if(c===11) fields++;
    if(expected(c)!==expected(at(owner,i,j))) corrected++;
  }
  const {land}=shoreChannels(mesh),origin=[x*1000,0,z*1000];
  const bytes=compare(mesh,land,origin);
  const mid=await simplifyTerrain(mesh,land);
  for(let k=0;k<mid.landcover.length;k++) {
    const i=(mid.pos[3*k]-origin[0])/owner.cell,j=(mid.pos[3*k+2]-origin[2])/owner.cell;
    assert.equal(mid.landcover[k],mesh.landcover[j*width+i]);
  }
  compare(mid,mid.shore,origin);
  return bytes;
}

async function campus(map,x,z) {
  const tile=await map.mesh(x,z),before=tile.coast.slice(),n=tile.pos.length/3;
  await map.dress(tile);
  assert(tile.pos.length/3>n);
  assert.deepEqual(tile.coast.slice(0,before.length),before);
  assert.equal(tile.coast.length,tile.pos.length/3*2);
  for(let i=n;i<tile.pos.length/3;i++) {
    // The original campus palette is multiplied by one tone per point.
    // Its woodland ratio is unique among lawn, rock and planting beds.
    const ratio=tile.col[i*3+1]/tile.col[i*3];
    assert.equal(tile.landcover[i],Math.abs(ratio-.36/.25)<1e-5?32:128);
    const gx=(tile.pos[i*3]-1000*x)/10,gz=(tile.pos[i*3+2]-1000*z)/10;
    const u=Math.min(99,Math.floor(gx)),v=Math.min(99,Math.floor(gz)),a=v*101+u;
    const r=gx-u,s=gz-v;
    for(let k=0;k<2;k++) {
      const val=j=>before[2*(a+j)+k];
      const interpolated=r+s<=1?val(0)*(1-r-s)+val(1)*r+val(101)*s:
        val(102)*(r+s-1)+val(101)*(1-r)+val(1)*(1-s);
      // The rendered world position is a float. Its error at these
      // northings is below 8 mm before the ten-metre cell division.
      assert(Math.abs(tile.coast[2*i+k]-interpolated)<.032);
    }
  }
  compare(tile,shoreChannels(tile).land,[1000*x,0,1000*z]);
}

const scene=await openLandscape(),record=[];
const centre=places.find(p=>p.key==='gyeongbuk').site.tile;
let ring;
try {
  const {map,ground}=scene,ov=getTerrainOverview(),provider=horizonRelief(manifest.origin,map.korea);
  const far=(x,z)=>{
    const tile=ground(x,z);
    provider.begin(x*1000,z*1000);
    for(let i=0;i<tile.pos.length/3;i++) {
      const px=tile.pos[3*i],pz=tile.pos[3*i+2];
      const j=(px-ov.x0)/ov.cell,k=(pz-ov.z0)/ov.cell;
      const c=j>=0 && k>=0 && j<ov.nx && k<ov.nz?ov.cover[k*ov.nx+j]:provider.point(px,pz,1)[1];
      assert.equal(tile.landcover[i],expected(c));
    }
    compare(tile,null,[x*1000,0,z*1000]);
    return tile;
  };
  for(const {key,site:{tile:[tx,tz]}} of places) {
    if(!all && !['seoul','ulsan','sejong','gyeongbuk'].includes(key)) continue;
    await near(map,tx,tz);
    far(tx,tz);
    record.push(key);
  }
  assert(corrected>0 && wooded && fields);
  const [x,z]=centre,states=new Map();
  const distant=await distantMesh((i,j)=>{
    const tile=far(i,j);
    for(let k=0;k<tile.landcover.length;k++)
      states.set([tile.pos[3*k]-1000*x,tile.pos[3*k+2]-1000*z].join(),tile.landcover[k]);
    return tile;
  },x,z,2,5);
  for(let k=0;k<distant.landcover.length;k++)
    assert.equal(distant.landcover[k],states.get([distant.pos[k*3],distant.pos[k*3+2]].join()));
  compare(distant,null,[0,0,0]);
  if(all) {
    for(const cx of [33,34]) for(const cz of [132,133]) await campus(map,cx,cz);
    const parts=[];
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
      const tile=await map.mesh(x+i,z+j);
      const bytes=compare(tile,shoreChannels(tile).land,[x*1000,0,z*1000]);
      parts.push({kind:'terrain',bytes});
    }
    ring=bundle(x,z,parts);
  }
} finally {scene.close();}

if(ring) {
  const {packed:full}=await horizonRing(ring,...centre,5);
  function withoutTags(bytes) {
    const out=Buffer.from(bytes);
    for(let i=0,p=16;i<out.readUInt32LE(12);i++) {
      if(out.readUInt32LE(p)===0) {
        const vertices=out.readUInt32LE(p+12);
        for(let k=0;k<vertices;k++) out.writeFloatLE(1,p+8+16+k*56+52);
      }
      p+=8+out.readUInt32LE(p+4);
    }
    return out;
  }
  const {packed:legacy}=await horizonRing(withoutTags(ring),...centre,5);
  assert(legacy.equals(withoutTags(full)),'legacy ring changed or crossed a mask boundary');
  // The ring appends the two outer levels to the first section. Every
  // duplicate vertex along the 10 m and 100 m joins has the same class.
  const seen=new Map(),hits=new Map();
  for(let i=0,p=16;i<9;i++) {
    const bytes=full.subarray(p+8,p+8+full.readUInt32LE(p+4));
    assert.equal(full.readUInt32LE(p),0);
    for(let k=0;k<bytes.readUInt32LE(4);k++) {
      const q=16+56*k,A=tag(bytes,k);
      assert(A===32 || A===128 || A===224);
      const x=bytes.readFloatLE(q+4),z=-bytes.readFloatLE(q),key=x+','+z;
      const extent=Math.max(Math.abs(x-50000),Math.abs(z-50000));
      if(seen.has(key)) {
        assert.equal(seen.get(key),A);
        hits.set(extent,(hits.get(extent)??0)+1);
      }
      seen.set(key,A);
    }
    p+=8+bytes.length;
  }
  assert(hits.get(150000)>=1200 && hits.get(550000)>=440);
}
console.log('[PASS] Terrain alpha, exact original cover, existing UV channels and stitched distance levels',
  {centres:record.length,wooded,fields,corrected,checked});
