// Offline only. Add --ring to check every shared edge in the 17 inspection
// neighbourhoods. No region export, editor, network or saved state needed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { Document } from '@gltf-transform/core';
import { LC,LN,readLand,seaTone } from '../public/nature/sea.js';
import { buildTerrainTileMesh } from '../src/streamer.js';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { shoreChannels } from '../tools/pc/surface.mjs';
import { encodeMesh } from '../tools/pc/ue-mesh.mjs';
import { coastChannels,coastField,coastReader,sharedCoast } from '../tools/pc/world/coast.mjs';
import { protectedVertices,simplifyTerrain } from '../tools/pc/world/landscape.mjs';
import { openMap,manifest } from '../tools/pc/world/terrain.mjs';
import { tileGeometry } from '../tools/pc/world/tile-geometry.mjs';
import { places } from '../tools/pc/world/visits.mjs';

const {origin}=manifest;
const atlas=JSON.parse(readFileSync(new URL('../public/data/korea-atlas.json',import.meta.url)));
const allSea=()=>1,never=()=>assert.fail('unexpected coastal lookup');
const tone=(x,z)=>Math.fround(1+seaTone(origin.lat-z/origin.kz,origin.lon+x/origin.kx).milk);
let edges=0;
function adjacent(a,b,east) {
  const side=Math.sqrt(a.pos.length/3);
  for (let i=0;i<side;i++) {
    const v=east ? i*side+side-1 : (side-1)*side+i,w=east ? i*side : i;
    const x=a.pos[v*3],z=a.pos[v*3+2];
    assert.equal(x,b.pos[w*3]);
    assert.equal(z,b.pos[w*3+2]);
    // Dry tiles omit the channel. The shader clamps negative distances
    // to zero, and zero is the default sea bit in a mesh without UV1.
    assert.equal(a.coast?.[2*v]??-15,b.coast?.[2*w]??-15,`distance at ${x},${z}`);
    assert.equal(a.coast?.[2*v+1]??0,b.coast?.[2*w+1]??0,`sea at ${x},${z}`);
    edges++;
  }
}

// Two independent halos crossing a sloping shore, including the corner.
const side=7,n=side+4;
function synthetic(tx,tz,wet) {
  const pos=new Float32Array(3*side*side),cover=new Uint8Array(n*n),heights=new Float32Array(n*n);
  for (let j=-2;j<side+2;j++) for (let i=-2;i<side+2;i++) {
    const x=(side-1)*tx+i,z=(side-1)*tz+j;
    cover[(j+2)*n+i+2]=wet(x,z)?3:0;
    if (i>=0 && i<side && j>=0 && j<side) pos.set([10*x,0,10*z],3*(j*side+i));
  }
  const grid={cell:10,n,halo:2,heights,cover},tile={pos,grid};
  tile.coast=coastChannels(tile,grid,allSea,origin);
  return tile;
}
{
  const slope=(x,z)=>x>=z;
  const a=synthetic(0,0,slope),b=synthetic(1,0,slope),c=synthetic(0,1,slope);
  adjacent(a,b,true);
  adjacent(a,c,false);
  assert.equal(a.coast[0],5);
  assert.equal(a.coast[2*side],-5);
  assert.equal(a.coast[2*side*4],-15);
  assert.equal(a.coast[8],15);
  const dry=synthetic(0,0,()=>false);
  assert.equal(await sharedCoast(dry,coastField(dry.grid),never,origin,never),undefined);
  const full=synthetic(0,0,()=>true);
  full.pos[3*(side+1)+1]=4.1;
  const tags=coastChannels(full,full.grid,(x,z)=>x===0?0:x===60?1:-1,origin);
  assert.equal(tags[1],0);
  assert.equal(tags[3],tone(10,0)); // 50 m from sea, no explicit fresh water
  assert.equal(tags[2*(side+1)+1],0);
  // A shared point with conflicting cover has one raw owner. Only the
  // diagonal can supply the last corner. A dry owner must clear the bit.
  const owners=[null,b,c,synthetic(1,1,()=>false)];
  const seen=[];
  full.coast=await sharedCoast(full,coastField(full.grid),allSea,origin,async (i,j)=>{
    seen.push(i+2*j);
    return coastField(owners[i+2*j].grid)??null;
  });
  assert.deepEqual(seen.sort(),[1,2,3]);
  assert.deepEqual([...full.coast.slice(-2)],[-15,0]);
  for (let i=0;i<side-1;i++) {
    const row=i*side+side-1,col=(side-1)*side+i;
    assert.equal(full.coast[row*2],b.coast[2*i*side]);
    assert.equal(full.coast[col*2],c.coast[2*i]);
    assert.equal(full.coast[col*2+1],c.coast[2*i+1]);
  }
  const fallback=coastReader({},x=>x<0?3:0);
  assert.equal(fallback(-1,0),1);
  assert.equal(fallback(1,0),-1);
}

// Compare the actual KWM1 bytes with the same primitive without UV1.
// This catches a lost UV0 or colour component as well as changed geometry.
function packed(mesh,group,uv) {
  const doc=new Document(),scene=doc.createScene(),anchor=[mesh.pos[0],0,mesh.pos[2]];
  tileGeometry(doc,doc.createBuffer(),scene,anchor,true)('tile',group,mesh,uv);
  const [node]=scene.listChildren(),[prim]=node.getMesh().listPrimitives();
  const tags=group==='terrain'?mesh.coast:undefined;
  assert.equal(prim.getAttribute('TEXCOORD_1')?.getArray(),tags);
  assert.equal(prim.getAttribute('TEXCOORD_0')?.getArray(),uv);
  return encodeMesh(node,prim);
}
let vertices=0;
function checkPack(mesh,uv,group='terrain') {
  const result=packed(mesh,group,uv),base=packed({...mesh,coast:undefined},group,uv);
  assert.equal(result.readUInt32LE(12),14);
  for (let k=0;k<mesh.pos.length/3;k++) {
    const p=16+k*56;
    for (let a=0;a<2;a++) {
      assert.equal(result.readFloatLE(p+24+a*4),uv?.[2*k+a]??0);
      assert.equal(result.readFloatLE(p+32+a*4),group==='terrain'?mesh.coast?.[2*k+a]??0:0);
    }
    result.fill(0,p+32,p+40);
    vertices++;
  }
  assert.ok(result.equals(base),'only the second terrain UV may change');
}

async function checkMesh(tile,raw,seoul) {
  const original=await buildTerrainTileMesh(raw,true,seoul);
  for (const name of ['pos','idx','norm','col']) assert.deepEqual(tile[name],original[name],name);
  const {land,stream}=shoreChannels(tile);
  checkPack(tile,land);
  if (stream) checkPack({...tile.lake,coast:new Float32Array(stream.length).fill(1)},stream,'water');
  const mid=await simplifyTerrain(tile,land),locks=protectedVertices(tile,land);
  checkPack(mid,mid.shore);
  const grid=decodeTerrainTile(raw,1),width=grid.n-2*grid.halo;
  const seen=new Uint8Array(locks.length);
  for (let k=0;k<mid.pos.length/3;k++) {
    const i=(mid.pos[3*k]-tile.pos[0])/grid.cell,j=(mid.pos[3*k+2]-tile.pos[2])/grid.cell;
    const v=j*width+i;
    seen[v]=1;
    for (let a=0;a<3;a++) assert.equal(mid.col[3*k+a],tile.col[3*v+a]);
    for (let a=0;a<2;a++) {
      assert.equal(mid.coast?.[2*k+a],tile.coast?.[2*v+a]);
      assert.equal(mid.shore?.[2*k+a],land?.[2*v+a]);
    }
  }
  for (let v=0;v<locks.length;v++) {
    if (Math.abs(tile.coast?.[2*v])<15) assert.ok(locks[v]);
    if (locks[v]) assert.ok(seen[v],'mid-distance terrain lost a bank vertex');
  }
  if (seoul) {
    assert.equal(tile.coast,undefined);
    assert.ok(land?.some((v,i)=>i%2 && v===1),'Seoul stream depth retained');
  } else if (!grid.cover.includes(3)) assert.equal(tile.coast,undefined);
  else assert.equal(tile.coast.length,width*width*2);
}

// Read the browser's 40 m mask independently, including negative tiles
// and mixed sea and fresh water in the same Songdo ground mesh.
const files=new Map(),land=coastReader(atlas,never);
function reference(x,z) {
  const a=Math.floor(x/LC),b=Math.floor(z/LC),id=a+'_'+b;
  if (!files.has(id)) {
    const raw=inflateRawSync(readFileSync(new URL(`../public/korea/lc_${id}.bin`,import.meta.url)));
    files.set(id,readLand(raw));
  }
  const i=Math.floor((x-a*LC)/40),j=Math.floor((z-b*LC)/40);
  return files.get(id)[j*LN+i];
}
function checkMask(tile) {
  let sea=0,fresh=0,blue=0;
  for (let k=0;k<tile.pos.length/3;k++) {
    const x=tile.pos[3*k],z=tile.pos[3*k+2],kind=reference(x,z);
    assert.equal(land(x,z),kind);
    if (!tile.coast) continue;
    const d=tile.coast[2*k],tag=tile.coast[2*k+1];
    assert.ok(Number.isFinite(d) && d>=-15 && d<=15);
    if (kind===0 || d< -10) assert.equal(tag,0);
    if (tag) {
      assert.equal(tag,tone(x,z));
      assert.ok(kind===1 || [reference(x-50,z),reference(x+50,z),
        reference(x,z-50),reference(x,z+50)].includes(1));
    }
    if (d<=0) continue;
    if (kind===0) fresh++;
    if (kind===1 && tile.pos[3*k+1]<=4) {
      assert.ok(tag>=1);
      sea++;
    }
    if (tag) blue++;
  }
  return {sea,fresh,blue};
}

assert.equal(LC/LN,40);
assert.equal(new Set(places.map(p=>p.province)).size,17);
const map=await openMap(),ring=process.argv.includes('--ring'),counts={};
try {
  for (const {key,site} of places) {
    const [tx,tz]=site.tile,area=new Map();
    const tile=await map.mesh(tx,tz);
    await checkMesh(tile,await map.ground(tx,tz),key==='seoul');
    counts[key]=checkMask(tile);
    if (ring || ['ulsan','jeju','jeonnam','incheon'].includes(key)) {
      // Include the two harbour edges that disagree before reconciliation.
      for (let z=tz-1;z<=tz+1;z++) for (let x=tx-1;x<=tx+1;x++) {
        const current=x===tx && z===tz ? tile : await map.mesh(x,z);
        if (x>tx-1) adjacent(area.get([x-1,z].join()),current,true);
        if (z>tz-1) adjacent(area.get([x,z-1].join()),current,false);
        area.set([x,z].join(),current);
        if (key==='incheon' && x===tx-1 && z===tz+1) {
          counts.songdo=checkMask(current);
          await checkMesh(current,await map.ground(x,z),false);
        }
      }
    }
  }
  for (const key of ['ulsan','jeju','songdo']) assert.ok(counts[key].sea>100,key);
  for (const key of ['incheon','daejeon','sejong','songdo']) assert.ok(counts[key].fresh>20,key);
  for (const key of ['incheon','daejeon','sejong']) assert.equal(counts[key].blue,0,key);
  // Revisit after the 32-buffer ground cache and 12-file sea cache turn over.
  const first=places.find(p=>p.key==='ulsan').site.tile;
  assert.deepEqual(checkMask(await map.mesh(...first)),counts.ulsan);
} finally { map.restore(); }
console.log(`[PASS] PC coast, ${places.length} provinces, ${files.size} land cover files, ${vertices} packed vertices, ${edges} shared points`);
