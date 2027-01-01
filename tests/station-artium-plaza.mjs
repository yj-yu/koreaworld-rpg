// Compare the real near worker, collision, triangle heights, foot platforms
// and decoded geometry for the walk from Samseong exit 6 to the Artium.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { DoubleSide, FrontSide, Raycaster, Scene, Vector2, Vector3 } from 'three';
import { inspectGlb, checkGlbStats } from '../public/contribute/asset-checks.mjs';
import { decodeChunk, decodeTerrainTile, encodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { setLandmarkDemY } from '../src/districts.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { plazaTiles, paveExitFive } from '../scripts/fit-artium-plaza.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const read = p => readFileSync('public/' + p);
const json = p => JSON.parse(read(p + '.json'));
const bin = key => read('chunks/' + key + '.bin');
const tile = bin('height_7_6'), {before, approach, after} = plazaTiles(tile);
assert.ok(tile.equals(after) && !before.equals(after));
assert.ok(plazaTiles(before).after.equals(after));
const sampler = file => {
  const t = decodeTerrainTile(file);
  return (x,z) => sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
};
assert.ok(plazaTiles(approach).after.equals(after));
assert.ok(!approach.equals(after));
// A tile halfway between the two fits is not an accepted starting point.
const partial=Buffer.from(approach);
const {x0,z0,cell,n}=decodeTerrainTile(approach);
const at=16+2*((6380-z0)/cell*n+(7400-x0)/cell);
assert.notEqual(partial.readInt16LE(at),after.readInt16LE(at));
partial.writeInt16LE(after.readInt16LE(at),at);
assert.throws(()=>plazaTiles(partial),/Review changed terrain/);
const ground = sampler(after), old = sampler(before), prior = sampler(approach);
const raw = bin('c_14_12'), {roads} = decodeChunk(raw);
const {grid,origin} = json('chunks/manifest');
const treeZone = '삼성역 코엑스 타원 광장 조형물';
const circles = json('data/landmark-tree-clear').circles;
assert.equal(circles.filter(p => p[3] === treeZone).length,1);
const disc = ([la,lo,r]) => [(lo-origin.lon)*origin.kx,(origin.lat-la)*origin.kz,r*r];
const [cx,cz,rsq] = disc(circles.find(p => p[3] === treeZone));
assert.equal(rsq,14*14);
let result;
globalThis.self = {postMessage(data) { result = data; }};
await import('../src/chunk-worker.js');
function build(demBuf, keepOval = demBuf === after) {
  const treeClear = circles.filter(p => keepOval || p[3]!==treeZone).map(disc);
  self.onmessage({data:{type:'init',grid,tables:WORKER_TABLES,roofPalette:ROOF_PALETTE,treeClear}});
  self.onmessage({data:{type:'build',lod:'near',buffer:raw,demBuf,
    extraDemBufs:['height_6_6','height_7_5','height_6_5'].map(bin)}});
  assert.equal(result.type,'built',result.message);
  return result;
}
const a = build(before), b = build(after);
// Restore the erroneous forest cell in memory. Clearing it changes the
// colour of the path by the exit, never its geometry or the trees.
{
  const t = decodeTerrainTile(after);
  const k = (6390-z0)/cell*n+(7440-x0)/cell;
  assert.equal(t.cover[k],0,'Exit 5 is on the paved forecourt');
  const cover = t.cover.slice();
  const withCover = v => {
    cover[k] = v;
    return Buffer.from(encodeTerrainTile({...t,cover}));
  };
  const forest = withCover(1);
  assert.ok(paveExitFive(forest).equals(after));
  assert.ok(paveExitFive(after).equals(after));
  assert.throws(()=>paveExitFive(withCover(3)),/land cover/);
  const baseline=build(forest,true);
  for (const key of ['roadSegs','coll','trees0Mats','trees1Mats']) {
    assert.deepEqual(b[key],baseline[key],key);
  }
  for (const field of Object.keys(b.road)) {
    if(field!=='col') assert.deepEqual(b.road[field],baseline.road[field],field);
  }
  let changed=0;
  for (let i=0;i<b.road.col.length;i+=3) {
    if (baseline.road.col[i] === b.road.col[i]) continue;
    assert.ok(baseline.road.col[i]-baseline.road.col[i+2]>.1);
    assert.ok(Math.abs(b.road.col[i]-b.road.col[i+2])<.04);
    const x=b.road.pos[i], z=b.road.pos[i+2];
    assert.ok(x>7189 && x<7512 && z>6325 && z<6497, 'unrelated path '+[x,z]);
    changed++;
  }
  assert.ok(changed>200,'exit path was not recoloured');
}
delete globalThis.self;
assert.ok(b.road.pos.length>44000 && b.roadSegs.length>40);
for (const key of ['road','roadSegs','coll','wall','glass','shop','det']) {
  assert.deepEqual(b[key],a[key],'Changed '+key);
}
for (const [,x,,z] of json('chunks/bake_7_6')) assert.equal(ground(x,z),old(x,z));
// The sculpture and the bronze perimeter used to have trees
// in the paving. Compare all the surviving transforms, including roots.
let cleared = 0;
for (const key of ['trees0Mats','trees1Mats']) {
  let at=0;
  // the worker sends null when a tile has no tree of this kind
  const was = a[key] ?? new Float32Array(), now = b[key] ?? new Float32Array();
  for (let i=0;i<was.length;i+=16) {
    const [x,y,z] = was.subarray(i+12,i+15);
    if ((x-cx)**2+(z-cz)**2<rsq) {
      cleared++;
      continue;
    }
    const row = now.subarray(at,at+16);
    for(let k=0;k<16;k++) if(k!==13) assert.equal(row[k],was[i+k]);
    assert.ok(Math.abs((ground(x,z)-old(x,z)) - (row[13]-y)) < .002,'tree base');
    at+=16;
  }
  assert.equal(now.length,at);
}
// How many would stand there follows the sown density. The loop above checks that all of them go and no other tree does.
assert.ok(cleared>=3,'the oval had trees to remove');

const id='samseong-plaza';
const meta=json('data/landmarks-meta'), sites=meta.meta.filter(e=>e.id===id);
assert.equal(sites.length,1);
const [site]=sites;
assert.ok(site.inline && !site.far && site.walkableRoof && site.approxDims);
setLandmarkDemY(json('data/world-static').landmarkDemY);
const glb=read(site.glb);
const stats=inspectGlb(glb);
assert.deepEqual(checkGlbStats(stats,'landmark',site.glb).errors,[]);
assert.ok(stats.drawCalls===1 && stats.tris<2800 && stats.bytes<208*1024);
assert.ok(stats.textures.length===1 && stats.textures[0].w===256 && stats.textures[0].h===512);
const meshes=await landmarkMeshes(site);
const mat=meshes[0].material;
assert.ok(mat.userData.receiveShadow && mat.emissiveMap.channel===1 && mat.map.channel===0);
// Include the centre of every clipped floor triangle, even between routes.
// In UV1, the left half of the lower atlas holds the nonrepeating night
// pools. The strip on the right is the corresponding low planting layer.
const mesh=meshes[0], g=mesh.geometry, atlas=mat.emissiveMap;
atlas.updateMatrix();
let slabs=0, ivy=0, grates=0;
mat.side=DoubleSide;
const restore=localLandmarkFiles();
globalThis.fetch=async ()=>Response.json({...meta,meta:meta.meta.filter(e=>
  [id,'coex','samseong-parnas','samseong-artium'].includes(e.id))});
const { createLandmarkManager }=await import('../src/landmarks/index.js');
const coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground,nearScale:.5});
restore();
coll.setChunk('14,12',b.coll);
const entry=lm.get(id), {x,y,z,ry}=entry;
assert.ok(Math.abs(y-ground(x,z))<.0001);
for(let i=0;i<g.index.count;i+=3) {
  const p=new Vector3(), uv=new Vector2(), diffuse=new Vector2();
  for(let j=i;j<i+3;j++) {
    const k=g.index.getX(j);
    diffuse.add(new Vector2().fromBufferAttribute(g.attributes.uv,k));
    p.add(new Vector3().fromBufferAttribute(g.attributes.position,k));
    uv.add(new Vector2().fromBufferAttribute(g.attributes.uv1,k));
  }
  atlas.transformUv(uv.multiplyScalar(1/3));
  atlas.transformUv(diffuse.multiplyScalar(1/3));
  const grate=diffuse.x*256>=70 && diffuse.x*256<=92 && diffuse.y*512>220 && diffuse.y*512<244;
  const floor=uv.x*256<136 && uv.y*512>245;
  const grass=uv.x*256>200 && uv.y*512>383 && uv.y*512<470;
  if(!floor && !grass) continue;
  p.multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld);
  const lift=y+p.y-ground(x+p.x,z+p.z);
  assert.ok(Math.abs(lift-(grate ? .065 : floor ? .043 : .153))<.005,'paving spans a terrain fold');
  if(grate) grates++; else if(floor) slabs++; else ivy++;
}
assert.ok(slabs>1100 && ivy>58 && grates>=8);
const contactColour=g.attributes.color;
assert.ok(mat.vertexColors && contactColour?.count===g.attributes.position.count);
let darkest=1, brightest=0;
for(let i=0;i<contactColour.count;i++) {
  const tint=contactColour.getX(i);
  darkest=Math.min(darkest,tint);
  brightest=Math.max(brightest,tint);
}
assert.ok(darkest<.56 && brightest>.98,'mobile contact tint missing');
const c=Math.cos(ry),s=Math.sin(ry);
const pos=(u,v)=>({x:7347+c*u+s*v,z:6286-s*u+c*v});
// The raised arch over the marker reaches above the street camera.
const down=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,55);
function top(p) {
  down.ray.origin.set(p.x-x,entry.h+2,p.z-z);
  const hit=down.intersectObjects(meshes)[0];
  return hit && hit.point.y+y;
}
const feet=p=>Math.max(ground(p.x,p.z),lm.platformAt(p.x,p.z,Infinity,2.8,true));
let checks=0, maxError=0;
function contact(p) {
  const support=feet(p), visible=top(p) ?? ground(p.x,p.z);
  maxError=Math.max(maxError,Math.abs(support-visible));
  assert.ok(Math.abs(support-visible)<.008,'unmatched paving at '+[p.x,p.z,support,visible]);
  checks++;
}
// Square faces the arterial and stops before the sidewalks and hotel loop.
let roadSamples=0;
for (const i of [8,9,40,42,43,44,45,47]) {
  const {pts,w}=roads[i];
  for(let k=2;k<pts.length;k+=2) {
    const dx=pts[k]-pts[k-2],dz=pts[k+1]-pts[k-1],len=Math.hypot(dx,dz);
    for(let n=0;n<=Math.ceil(len);n++) for(const lateral of [-w/2,0,w/2]) {
      const t=n/Math.ceil(len);
      const p={x:pts[k-2]+t*dx+dz*lateral/len,z:pts[k-1]+t*dz-dx*lateral/len};
      if(Math.hypot(p.x-x,p.z-z)>106) continue;
      assert.equal(ground(p.x,p.z),old(p.x,p.z));
      assert.equal(top(p),undefined,'pavers reach road '+i);
      roadSamples++;
    }
  }
}
assert.ok(roadSamples>900);
assert.equal(entry.footprints.length,28,'2 housings, 3 sculpture tiers, 18 narrow uprights 3 sections of the lower mall and marker');
for(const [i,u,v] of [[0,49.34,17.63],[1,51.99,44.42]]) {
  const fp=entry.footprints[i];
  assert.ok(fp.walkableRoof);
  for(const dx of [-2.3,0,2.3]) for(const dz of [-5,0,5]) {
    const p=pos(u+dx,v+dz);
    assert.ok(Math.abs(top(p)-fp.top)<.009,'housing roof');
  }
}
for (const [u,v] of [[66.88,18.11],[67.51,45.16],[70.47,70.95],[54,-21]]) {
  const p=pos(u,v);
  contact(p);
  assert.ok(feet(p)-ground(p.x,p.z)>.12);
}
// The steel centrepiece has its own support. Vertical posts can be
// walked between. Do not replace them with an invisible compound box.
const centre=pos(28.6,98.75);
assert.ok(Math.hypot(centre.x-cx,centre.z-cz)<.03);
assert.ok(top(centre)>feet(centre)+4);
assert.ok(Math.abs(top(centre)-entry.footprints[4].top)<.12,'ovoid crown');
assert.ok(coll.push({...centre},.46,feet(centre)+.03));
for (const [index,fp] of entry.footprints.slice(5,26).entries()) {
  const p={x:(fp.x0+fp.x1)/2,z:(fp.z0+fp.z1)/2};
  assert.ok(Math.abs(top(p)-fp.top)<.01,'top misaligned '+index);
  assert.ok(coll.push({...p},.46,feet(p)+.03),'untracked obstacle '+index);
  if(index<18) {
    assert.ok(fp.x1-fp.x0<.4 && fp.z1-fp.z0<.4);
    assert.ok(fp.top-feet(p)>4);
  }
}
// Probe both sides of the lower mall at the actual six lights. The glass
// recedes behind the pale returns. Test the decoded night atlas through
// geometry UVs so a misplaced spill cannot pass by brightening the texture.
{
  const n=glb.readUInt32LE(12);
  const model=JSON.parse(glb.toString('utf8',20,20+n));
  const view=model.bufferViews[model.images[0].bufferView];
  const start=28+n+(view.byteOffset||0);
  const {data,width,height}=PNG.sync.read(glb.subarray(start,start+view.byteLength));
  const across=new Raycaster(new Vector3(),new Vector3(-c,0,s),0,4);
  function sample(ray,u,v,h) {
    const p=pos(u,v);
    ray.ray.origin.set(p.x-x,h-y,p.z-z);
    const hit=ray.intersectObjects(meshes)[0];
    assert.ok(hit,'missing mall surface '+[u,v,h]);
    const uv=atlas.transformUv(hit.uv1);
    const i=4*(Math.floor(uv.x*width)+width*Math.floor(uv.y*height));
    return {d:hit.distance,l:(data[i]+data[i+1]+data[i+2])/3};
  }
  mat.side=FrontSide;
  const rims=[[37.5,47.75],[51.25,59.5],[63,72.5]];
  for(const [i,[a,b]] of rims.entries()) {
    const h=entry.footprints[23+i].top;
    const light=(u,v)=>sample(down,u,v,h+1).l;
    for(const v of [a*.75+b*.25,a*.25+b*.75]) {
      const pier=sample(across,17,v,h-.72);
      assert.ok(pier.d>=1.65 && pier.d<1.8 && pier.l>223,'unlit or protruding return');
      for(const dv of [-1,1]) {
        const bay=sample(across,17,v+dv,h-.72);
        assert.ok(bay.d-pier.d>.35 && bay.d-pier.d<.56,'flush glazing');
      }
      const peak=light(16.86,v);
      assert.ok(peak>180 && peak<252 && peak>light(23,v)+65,'missing or clipped spill');
      assert.ok(peak>light(16.86,(a+b)/2)+20,'flat light along the walk');
    }
  }
  // A 48 m-long UV island used to stretch the blue inlay to 2.6 texels/m.
  // Floor repeats may restart at tile joints. The light field may not.
  mat.map.updateMatrix();
  const pavingUV=(u,v)=>{
    const p=pos(u,v);
    down.ray.origin.set(p.x-x,entry.h+2,p.z-z);
    const hit=down.intersectObjects(meshes)[0];
    const px=uv=>uv.multiply(new Vector2(width,height));
    return {base:px(mat.map.transformUv(hit.uv)),light:px(atlas.transformUv(hit.uv1))};
  };
  for(const v of [42,54,66,78]) {
    const tile=pavingUV(19.3,v).base;
    for(const [du,dv] of [[1,0],[0,1]]) {
      const step=pavingUV(19.3+du,v+dv).base;
      const end=pavingUV(19.3+2*du,v+2*dv).base;
      assert.ok(tile.distanceTo(step)>6.8,'smeared stone joints');
      assert.ok(step.distanceTo(end.lerp(tile,.5))<.1,'atlas wrap inside paving tile');
    }
  }
  for(const v of [48,60,72]) {
    assert.ok(pavingUV(17.1,v-.02).light.distanceTo(pavingUV(17.1,v+.02).light)<.2,
      'light seam at '+v);
  }
  mat.side=DoubleSide;
}

const mark = pos(21.1,121.25);
const crown=top(mark);
const cap=entry.footprints[27].top;
assert.ok(cap>feet(mark)+12 && crown>cap+2.5 && crown<cap+3.1,'marker ring');
assert.ok(down.intersectObjects(meshes).some(hit => Math.abs(hit.point.y+y-cap)<.006),'stone marker cap');
assert.ok(coll.push({...mark},.46,feet(mark)+.05));
function open(u,v) {
  const p=pos(u,v);
  contact(p);
  assert.ok(!coll.push({...p},.46,feet(p)+.03),'obstruction at '+[u,v]);
}
for(const v of [49.5,61.25,74.2]) for(let i=0;i<=60;i++) open(14+i*.49,v);
for(const u of [26.5,29.8,32.7]) for(let i=0;i<45;i++) open(u,103.2+i*.31);
for(const [u,v] of [[21.2,101.24],[24.62,99.03],[35.6,101.5],[36.1,96.32],
                  [16,97],[14,101],[44.14,97.52]]) open(u,v);

// Follow the storefront lane, the outer row of stone blocks and all four
// radial crossings. Probe both sides of the fine channel at the road edge.
for (let i=0;i<=108;i++) {
  open(16.85,38+i*.33);
  const v=-28+i*1.07;
  for(const d of [.36,1.22]) open(73.86+.0468*v-d,v);
}
for (let i=0;i<=96;i++) {
  const t=2*Math.PI*i/96;
  open(29.32+15.12*Math.cos(t),100.65+12.08*Math.sin(t));
}
for(const [u,v] of [[21.1,117.9],[24.5,121.25],[42.44,124.1],[17.78,121]]) open(u,v);
// Actual retained tree roots and the near-flush surrounds must agree.
for(const [u,v] of [[45.8002,70.2354],[56.9117,98.5950],[50.6474,85.6884],[33.1035,77.2165]]) {
  const p=pos(u,v);
  contact(p);
  assert.ok(Math.abs(top(p)-ground(p.x,p.z)-.065)<.004);
  assert.ok(['trees0Mats','trees1Mats'].some(key => {
    for(let i=12;i<(b[key]?.length ?? 0);i+=16) if(Math.hypot(b[key][i]-p.x,b[key][i+2]-p.z)<.002) return true;
  }),'empty surround');
}
// The square now covers the former forest cell. There is ordinary stone
// where its tree used to grow, with no leftover lip underfoot.
const paved = pos(25.9743,79.5771);
contact(paved);
assert.ok(Math.abs(top(paved)-ground(paved.x,paved.z)-.043)<.004,'old grate on paving');
const start=pos(77.36,98.76),end=pos(24,32);
function profile(h) {
  let lo=1e3,hi=-1e3,prev=null,rise=0,fall=0,d=0,first;
  const steps=500,step=Math.hypot(start.x-end.x,start.z-end.z)/steps;
  for(let i=0;i<=steps;i++) {
    const t=i/steps;
    const p={x:start.x+t*(end.x-start.x),z:start.z+t*(end.z-start.z)};
    const y=h(p.x,p.z);
    if (h===ground) {
      contact(p);
      assert.ok(!coll.push({...p},.48,y+.05),'blocked on station approach');
    }
    if(i) {
      rise=Math.max(rise,(y-prev)/step);
      fall=Math.min(fall,(y-prev)/step);
      d+=Math.abs(y-prev);
    } else first=y;
    lo=Math.min(lo,y); hi=Math.max(hi,y); prev=y;
  }
  return {lo,hi,rise,fall,extra:d-Math.abs(prev-first)};
}
const was=profile(old),now=profile(ground);
// Exit 5 and the direct western lane beside both mapped housings.
for (let i=0;i<=200;i++) {
  const t=i/200, p=pos(48.96-24.96*t,130.56-98.56*t);
  contact(p);
  assert.ok(!coll.push({...p},.48,feet(p)+.05),'blocked on exit 5 approach');
}
const south=h=>{
  const elevations=Array.from({length:201},(_,i)=>{
    const p=pos(48.96-24.96*i/200,130.56-98.56*i/200);
    return h(p.x,p.z);
  });
  let extra=0, grade=0;
  for(let i=1;i<elevations.length;i++) {
    const dy=Math.abs(elevations[i]-elevations[i-1]);
    extra+=dy;
    grade=Math.max(grade,dy*200/Math.hypot(24.96,98.56));
  }
  return {extra:extra-Math.abs(elevations.at(-1)-elevations[0]),grade};
};
const exit5={before:south(prior),after:south(ground)};
assert.ok(exit5.before.extra>3.8 && exit5.after.extra<1.1 && exit5.after.grade<.2);
assert.deepEqual(profile(prior),now,'Do not disrupt exit 6');
assert.ok(was.extra>10 && was.lo<15.4 && was.rise>.36 && was.fall<-.38);
assert.ok(now.extra<2.4 && now.lo>18.6 && now.rise<.19 && now.fall>-.11);
for (let i=0;i<=120;i++) for(const u of [40.35,43.42,58.5,62.4,71]) {
  const p=pos(u,-29+i*.87);
  contact(p);
  assert.ok(!coll.push({...p},.46,feet(p)+.03),'blocked promenade '+[u,i]);
}
console.log('Artium plaza',{roadSamples,checks,slabs,ivy,grates,cleared,maxError,was,now,exit5,bytes:stats.bytes,triangles:stats.tris});
lm.dispose();
