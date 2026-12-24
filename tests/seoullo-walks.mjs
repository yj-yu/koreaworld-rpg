// Recover the original 11 ground ribbons in memory. At Near detail the other
// roads, raised decks, traffic surfaces, sidewalks and building footprints must
// survive byte-for-byte in the same order, even when a path shares an endpoint.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { decodeChunk, decodeTerrainOverview, encodeChunk, ROOF_PALETTE, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { seoulloGroundRoads, seoulloWalks } from '../scripts/fit-seoullo-walks.mjs';

const pub = p => new URL('../public/'+p,import.meta.url);
const ab = p => new Uint8Array(readFileSync(pub(p))).buffer;
const manifest = JSON.parse(readFileSync(pub('chunks/manifest.json')));
const archive = JSON.parse(readFileSync(pub('data/arch-map/index.json'))).chunks;
let result,rawMesh;
globalThis.self = {postMessage:m => { result=m; }};
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({data:{type:'init',grid:manifest.grid,overview:decodeTerrainOverview(ab(manifest.terrain.overview)),
  hanBridges:[],roofPalette:ROOF_PALETTE,tables:WORKER_TABLES,structs:ab('data/road-structures.bin'),
  observePavement:(road,ranges,ht,done)=>{if(!done)rawMesh=structuredClone(road);},
  sm:pub('structs/road-structs.js').href}});
assert.equal(result.type,'ready');
function build(key,buffer) {
  self.onmessage({data:{type:'build',key,lod:'near',id:1,buffer,demBuf:ab('chunks/height_-1_1.bin')}});
  assert.equal(result.type,'built',result.message);
  return {...result,rawMesh};
}

function onOldPath(x,z,{w,pts}) {
  for (let i=2; i<pts.length; i+=2) {
    const a=pts[i-2], b=pts[i-1], u=pts[i]-a, v=pts[i+1]-b;
    const t = Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    if (Math.hypot(x-a-u*t,z-b-v*t)<=w/2+.15) return true;
  }
  return false;
}

// Check all surviving rendered road triangles, not just the sampled paths.
function sameVertex(a,i,b,j) {
  for (const f of ['pos','norm','col','uv','detail']) {
    const count = f==='detail' ? 1 : f==='uv' ? 2 : 3;
    for (let k=0;k<count;k++) if (a[f][count*i+k]!==b[f][count*j+k]) return false;
  }
  return true;
}
function compare(a,b,hidden) {
  let j=0;
  for (let i=0; i<a.idx.length; i+=3) {
    if (j<b.idx.length && [0,1,2].every(k=>sameVertex(a,a.idx[i+k],b,b.idx[j+k]))) {
      j+=3;
      continue;
    }
    for (let k=0;k<3;k++) {
      const pos=3*a.idx[i+k], x=a.pos[pos], z=a.pos[pos+2];
      assert.ok(hidden.some(r=>onOldPath(x,z,r)), 'unexpected removed vertex at '+[x,z]);
    }
  }
  assert.equal(j,b.idx.length, 'changed road outside Seoullo');
  assert.ok(j<a.idx.length);
  return (a.idx.length-j)/3;
}

let drawn=0,rendered=0,kept=0,closed=0, triangles=0, vertices=0;
for (const [key,ids] of [['-1,2',[47,49,50,63,66,78]],['-2,2',[41,43,44,46,50]]]) {
  const meta=manifest.chunks[key], src=ab('chunks/'+meta.file);
  const sha=createHash('sha256').update(new Uint8Array(src)).digest('hex');
  assert.equal(meta.bytes,src.byteLength);
  assert.equal(archive[meta.file].chunkSha256,sha);
  const inst=readFileSync(pub('data/arch-inst/'+meta.file.slice(2)));
  assert.equal(inst.toString('hex',16,48),sha);
  const {tx,tz,buildings,roads} = decodeChunk(src);
  const prior = roads.slice();
  const original = ids.map((i,k)=>{
    const [c,...pts] = seoulloWalks[key][k], r=roads[i];
    assert.deepEqual([r.c,r.flags,r.pts.length],[9,RFLAG_BRIDGE,2]);
    assert.equal(Math.round(r.w*10),c===6?55:26);
    assert.deepEqual(Array.from(r.pts,x=>Math.round(x*10)),pts.slice(0,2));
    return prior[i] = {...r,c,pts:pts.map(x=>x/10)};
  });
  const encode = rows => encodeChunk(tx,tz,buildings,rows);
  const apply = rows => seoulloGroundRoads({tx,tz,roads:rows});
  assert.deepEqual(encode(apply(prior)),src,'unexpected chunk edit');
  assert.deepEqual(encode(apply(roads)),src,'not idempotent');
  assert.throws(()=>apply(prior.concat(original[0])), /duplicate/);
  const changed = prior.slice();
  changed[ids[0]] = {...original[0],c:4};
  assert.throws(()=>apply(changed), /changed/);

  const before=build(key,encode(prior)), after=build(key,src);
  const filtered = before.roadSegs.filter(r=>!original.some(q=>r.bridge && !r.ys &&
    Math.hypot(q.pts[0]-r.pts[0][0],q.pts[1]-r.pts[0][1])<.1));
  assert.equal(before.roadSegs.length-filtered.length,ids.length,'original flat bridge not exercised');
  assert.deepEqual(after.roadSegs,filtered,'other roads or sidewalk surfaces moved');
  assert.equal(after.coll.length,before.coll.length);
  for (const [i,b] of before.coll.entries()) {
    const current = after.coll[i];
    // The small shelter beside the station elevator keeps its front too: data/real-shops.json opens shop
    // buildings away from roads by themselves, so it no longer hangs on the deleted overhead path.
    // A wall that faced nothing but the deleted path has no shop front any more (tops: upper edge of each front).
    for (const w of Object.keys(b.tops||{})) if (!(w in (current.tops||{}))) {
      const p=b.pts, i=w*2, j=(i+2)%p.length, x=(p[i]+p[j])/2, z=(p[i+1]+p[j+1])/2;
      assert.ok(original.some(({pts:q,w:wide})=>q.some((x0,k)=>{
        if (k%2 || k+3>=q.length) return false;
        const z0=q[k+1], dx=q[k+2]-x0, dz=q[k+3]-z0, t=Math.max(0,Math.min(1,((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz)));
        return Math.hypot(x-x0-t*dx,z-z0-t*dz)<wide/2+2+22;
      })),`front ${w} of building ${current.x0},${current.z0} closed away from the path`);
      delete b.tops[w]; closed++;
    }
    if (b.tops && !Object.keys(b.tops).length) b.tops=undefined;
    assert.deepEqual(b,current);
  }
  kept+=filtered.length;
  // Check both sides of the terrain cut. The removed flat paths have
  // extra faces at DEM boundaries, without touching any other vertex.
  // Footways across paved squares have no mesh of their own (besideRoad).
  triangles+=compare(before.rawMesh,after.rawMesh,original);
  vertices+=(before.rawMesh.pos.length-after.rawMesh.pos.length)/3;
  drawn+=compare(before.road,after.road,original);
  rendered+=(before.road.pos.length-after.road.pos.length)/3;
}
assert.equal(triangles,316,'unexpected ground triangle count');
assert.equal(vertices,334,'review the station approaches vertex count');
assert.equal(drawn,446,'unexpected terrain-fitted triangle count');
assert.equal(rendered,428,'unexpected terrain-fitted vertex count');
console.log('[PASS] Seoullo: 11 flat bridge paths removed, '+kept+' other paths unchanged, '+triangles+' fewer ground triangles, '+closed+' shop fronts closed');
