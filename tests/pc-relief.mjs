// No downloads. --loaded also checks prepared regional elevation files.
import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { lattice,N,STEP } from '../public/app-ext/far-hills.js';
import { decodeDemPatches,patchHeight,PATCH_FEATHER } from '../src/dem-patches.js';
import { elevationReader,horizonRelief,terrainFile,terrainFolder,terrainKeys,
  terrainSamples } from '../tools/pc/world/horizon-relief.mjs';
import { openLandscape } from '../tools/pc/world/landscape.mjs';
import { manifest } from '../tools/pc/world/terrain.mjs';
import { places } from '../tools/pc/world/visits.mjs';
import { publish } from '../tools/pc/world/protocol.mjs';

const {origin}=manifest,dir=mkdtempSync(join(tmpdir(),'koop-relief-'));
const close=(a,b)=>assert(Math.abs(a-b)<.001,[a,b].join(','));
const gx=879,gy=405,px=256*1024;
const east=x=>((gx*256+x+.5)/px*360-180-origin.lon)*origin.kx;
const south=z=>(origin.lat-Math.atan(Math.sinh(Math.PI*(1-2*(gy*256+z+.5)/px)))*180/Math.PI)*origin.kz;
function flat(h) {
  const data=Buffer.alloc(256**2*4,Buffer.from([128,h,0,255]));
  return PNG.sync.write({width:256,height:256,data});
}

function recovery() {
  const reader=elevationReader(origin,dir);
  const sample=u=>reader.height(east(u),south(100),20);
  const a=terrainFile(dir,gx,gy),b=terrainFile(dir,gx+1,gy);
  reader.begin();
  close(sample(125),20);
  publish(a,flat(100));
  reader.begin();
  close(sample(125),100);
  close(sample(253),60);
  close(sample(255.5),20);
  publish(b,flat(200));
  reader.begin();
  close(sample(255.5),150);
  close(sample(256),200);
  publish(a,flat(50));
  reader.begin();
  close(sample(125),50);
  const torn=flat(80).subarray(0,44);
  assert.throws(()=>terrainSamples(torn));
  publish(a,torn);
  reader.begin();
  close(sample(125),20);
  rmSync(a);rmSync(b);
  reader.begin();
  close(sample(125),20);
  const korea={macroHeightAt:()=>42,macroCoverAt:()=>1};
  const source=horizonRelief(origin,korea,dir);
  const path=new URL('../public/data/dem-patches.bin',import.meta.url);
  const patches=decodeDemPatches(Uint8Array.from(readFileSync(path)).buffer);
  assert(patches.length);
  for (const p of patches) {
    // Source patches include both 3 km hills and 1 km summit surveys.
    // Check both edges, the two feather bands and the actual centre.
    const z=(p.z0+p.z1)/2,mid=(p.x0+p.x1)/2;
    const margin=Math.min(PATCH_FEATHER/2,(p.x1-p.x0)/4);
    assert.equal(p.x1-p.x0,(p.n-1)*p.cell);
    for (const x of [p.x0,p.x0+margin,mid,p.x1-margin,p.x1]) {
      const [h,w]=patchHeight(patches,x,z);
      const own=patchHeight([p],x,z);
      close(own[1],Math.min(1,(x-p.x0)/PATCH_FEATHER,(p.x1-x)/PATCH_FEATHER,(p.z1-z)/PATCH_FEATHER));
      source.begin(Math.floor(x/1000)*1000,Math.floor(z/1000)*1000);
      close(source.point(x,z,1)[0],Math.max(0,42+(h-42)*w-3.2));
    }
  }
  console.log('[PASS] Source arrival, replacement, corruption, removal and',patches.length,'local DEM patches');
}

function compareElevation() {
  const reader=elevationReader(origin);
  let samples=0;
  for (const {site:{tile:[tx,tz]}} of places) {
    reader.begin();
    const x0=(tx-5)*1000,z0=(tz-5)*1000,tiles={};
    for (const [x,z] of terrainKeys(origin,tx,tz,5))
      tiles[x+'_'+z]=terrainSamples(readFileSync(terrainFile(terrainFolder,x,z)));
    // The original web lattice is 125 m. Compare shared 500 m points
    // across each inspection neighbourhood before any visual lowering.
    const reference=lattice(x0,z0,origin,tiles);
    for (let j=0;j<=88;j+=4) for (let i=0;i<=88;i+=4) {
      close(reader.height(x0+i*STEP,z0+j*STEP,-1000),reference[j*N+i]);
      samples++;
    }
  }
  console.log('[PASS] Same heights as the game at',samples,'shared lattice points');
}

async function terrain() {
  const source=await openLandscape();
  let edges=0,sea=0;
  try {
    for (const {site:{tile:[x,z]}} of places) {
      const tile=source.ground(x,z);
      for (const [dx,dz] of [[1,0],[0,1]]) {
        const other=source.ground(x+dx,z+dz);
        for (let k=0;k<=10;k++) {
          const a=dx ? k*11+10 : 110+k,b=dx ? k*11 : k;
          for (const part of ['pos','col','norm'])
            assert.deepEqual(tile[part].slice(3*a,3*a+3),other[part].slice(3*b,3*b+3));
          assert.equal(tile.coast?.[2*a]??-150,other.coast?.[2*b]??-150);
          assert.equal(tile.coast?.[2*a+1]??0,other.coast?.[2*b+1]??0);
          if (tile.coast?.[2*a]>0 && tile.coast?.[2*a+1]>0) {
            assert.equal(tile.pos[a*3+1],0);
            sea++;
          }
          edges++;
        }
      }
    }
  } finally {source.close();}
  assert(sea>0);
  console.log('[PASS] Shared heights, normals, surface colours and coast channels',edges,'samples,',sea,'open sea');
  const live=await openLandscape({terrainFolder:dir});
  try {
    const [x,z]=places.find(p=>p.key==='busan').site.tile;
    const baseline=await live.render(x,z,1);
    const file=terrainFile(dir,gx,gy);
    publish(file,flat(177));
    const enhanced=await live.render(x,z,1);
    assert(!enhanced.bytes.equals(baseline.bytes));
    assert.equal(enhanced.buildings,baseline.buildings);
    rmSync(file);
    const restored=await live.render(x,z,1);
    assert(restored.bytes.equals(baseline.bytes));
  } finally {live.close();}
  console.log('[PASS] Existing Vista loader observes installed and missing optional elevation on revisit');
}

try {
  recovery();
  if (process.argv.includes('--loaded')) compareElevation();
  await terrain();
} finally {rmSync(dir,{recursive:true,force:true});}
