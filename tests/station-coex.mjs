// Exercise real near and far meshes on the COEX block. The curved
// street display is on the Artium and is tested in station-artium.mjs.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3, Scene, DoubleSide } from 'three';
import { checkGlbStats, inspectGlb, summary } from '../public/contribute/asset-checks.mjs';
import { checkLocalGlb } from '../scripts/validate-assets.mjs';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { ChunkCollider, pointInPoly, sampleTri } from '../src/streamer.js';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta, fpRects, farShapes, skyline } = JSON.parse(read('data/landmarks-meta.json'));
const coex = meta.find(m => m.id === 'coex');
assert.equal(coex.glb, 'models/heroes/coex.glb');
assert.ok(coex.far && farShapes.coex.length);
assert.equal(fpRects.coex, undefined, 'axis-aligned podium cuts into the Artium');
assert.equal(meta.filter(m=>m.id === 'samseong-artium').length, 1, 'one Artium display');
const stats = inspectGlb(read(coex.glb));
assert.deepEqual((await checkLocalGlb(read(coex.glb), fileURLToPath(new URL(`../public/${coex.glb}`, import.meta.url)), 'landmark')).errors, []);
assert.equal(stats.textures.length, 1);
assert.ok(stats.drawCalls <= 4 && stats.tris < 20000 && stats.bytes <= 768 * 1024);
assert.ok(Math.abs(stats.max[1] - 228) < .06 && stats.min[1] <= -5.95);

const meshes = await landmarkMeshes(coex);
const restore = localLandmarkFiles();
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene:new Scene(), coll});
restore();
const {x,y,z,footprints,farMesh} = lm.get('coex');
farMesh.updateMatrixWorld(true);
const c=Math.cos(.382), s=Math.sin(.382);
const point=(u,h,v) => new Vector3(c*u+s*v,h,c*v-s*u);
const anchor = new Vector3(x,y,z);
const near = (p,d,max) => new Raycaster(p,d,0,max).intersectObjects(meshes)[0];
const far = (p,d,max) => new Raycaster(p.clone().add(anchor),d,0,max).intersectObject(farMesh)[0];
const inside = p => footprints.some(b=>pointInPoly(p.x+x,p.z+z,b.pts));
const up = new Vector3(0,1,0), down = up.clone().negate();

// The 54 storeys over the lobby should stay in registration all the way
// through the stepped part of the tower. Check the sampled texture, not
// just the declarations in the Blender generator.
{
  const bytes = read(coex.glb), size = bytes.readUInt32LE(12);
  const head = JSON.parse(bytes.subarray(20,20+size));
  const view = head.bufferViews[head.images[0].bufferView];
  const start = 28 + size + (view.byteOffset || 0);
  const image = PNG.sync.read(bytes.subarray(start,start+view.byteLength));
  assert.deepEqual([image.width,image.height],[1024,1024]);
  const glass = meshes.find(m => /curtain/i.test(m.material.name));
  const map = glass.material.emissiveMap;
  assert.equal(map.channel,1);
  map.updateMatrix();
  glass.material.side = DoubleSide;
  const masks=[];
  for (const side of [1,-1]) {
    const occupied=[];
    const dir = point(0,0,-side);
    for(let col=0;col<10;col++) {
      let last;
      for(let floor=0;floor<54;floor++) {
        const pos=point(18.6+1.85*(col+.5),224-(floor+1.5/9)*4,98+20*side);
        const [hit]=new Raycaster(pos,dir,0,2).intersectObject(glass);
        assert.ok(hit,'missing trade tower window '+[side,col,floor]);
        const uv=map.transformUv(hit.uv1);
        const x=uv.x*image.width, y=uv.y*image.height;
        if (last) {
          assert.ok(Math.abs(x-last.x)<.08 && Math.abs(y-last.y-9)<.08,
            'office light slipped at '+[side,col,floor]);
        }
        last={x,y};
        const i=(Math.floor(y)*image.width+Math.floor(x))*4;
        occupied.push(Math.max(...image.data.subarray(i,i+3))>160);
      }
    }
    const count=occupied.filter(Boolean).length;
    assert.ok(count>45 && count<260,'sparse office strips '+count);
    masks.push(occupied);
  }
  assert.ok(masks[0].filter((v,i)=>v!==masks[1][i]).length>75,
    'north and south offices should not be mirror images');
}

// Map registration and tower shoulders. Four retreats in both LODs
// keep one continuous grid of windows on the long south elevation.
const { origin:o } = JSON.parse(read('chunks/manifest.json'));
const source=JSON.parse(readFileSync(new URL('../data/gwanghwamun/overture-coex.json', import.meta.url)));
const tower=source.buildings.find(b=>b.id.startsWith('8fc67162'));
assert.equal(tower.height,228);
const mapped=tower.g.c.map(([lat,lon]) => [(lon-o.lon)*o.kx-x,(o.lat-lat)*o.kz-z]);
const crown = point(40,0,98);
assert.ok(pointInPoly(crown.x,crown.z,mapped.flat()));
assert.ok(skyline.walls.coex.slice(0,5).every(t=>t===-1));
for (const [h,edge] of [[21,23],[72,17.5],[125,12],[172,6.5],[206,1]]) {
  const p=point(85,h,98), d=point(-1,0,0);
  const a=near(p,d,55), b=far(p,d,55);
  assert.ok(a?.object.material.emissiveMap?.channel===1 && a.object.geometry.hasAttribute('uv1'));
  assert.ok(Math.abs(a.distance-(45-edge+1.93))<.06 && Math.abs(b.distance-(45-edge))<.07,
    'east return at '+h);
}
for (const [u,v,h] of [[20,98,224.22],[65,98,8.12],[-43,0,40.05],[46,-63,32.43],[79,-16,30.19]]) {
  const p=point(u,241,v);
  const roof=Math.max(...footprints.filter(b=>pointInPoly(x+p.x,z+p.z,b.pts)).map(b=>b.top-y));
  const mesh=241-near(p,down,250)?.distance;
  const lod=241-far(p,down,250)?.distance;
  assert.ok(Math.abs(roof-h)<.1 && Math.abs(mesh-h)<2.1 && Math.abs(lod-h)<2,
    JSON.stringify({u,v,h,roof,mesh,lod}));
}
// Walls against actual collision, including the convex east entrance.
for (const [u,v,du,dv] of [[40,118.9,0,1],[14.9,98,-1,0],[75.24,98,1,0],
                            [-128,-48,-1,0],[-36,42,0,1],[62.4,-80,1,0],[85.8,-16,1,0]]) {
  const out=point(du,0,dv), p=point(u,2.18,v);
  assert.ok(inside(p.clone().addScaledVector(out,-.35)));
  assert.ok(!inside(p.clone().addScaledVector(out,.45)));
  const h=near(p.addScaledVector(out,4),out.negate(),6);
  assert.ok(h && h.distance>3.12 && h.distance<4.25,'atrium edge '+[u,v]);
}
for(const m of meshes)m.material.side=DoubleSide;
const {buildings,roads}=decodeChunk(read('chunks/c_14_12.bin'));
const artium=buildings[46];
assert.ok(Math.abs(artium.h-39.9)<.1);
const vertices=[];
for(const m of meshes) {
  const pos=m.geometry.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const p=new Vector3().fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);
    if(c*p.z+s*p.x>110)vertices.push(p);
  }
}
assert.ok(vertices.length>100);
for(const p of vertices)assert.ok(!pointInPoly(x+p.x,z+p.z,artium.pts),'tower clips the Artium');
// Walk east-west at head height under and between the two pairs of buildings.
for(const v of [55,125]) {
  assert.ok(!near(point(v===55?-128:0,1.7,v),point(1,0,0),v===55?215:90),'plaza blocked');
}
let samples=0;
for(const i of [34,39,41]) {
  const {pts,w}=roads[i];
  for(let j=2;j<pts.length;j+=2) {
    const dx=pts[j]-pts[j-2], dz=pts[j+1]-pts[j-1], length=Math.hypot(dx,dz);
    if(!length)continue;
    for(let k=0;k<=Math.ceil(length);k++) {
      const t=k/Math.ceil(length);
      for(const shift of [-.5,0,.5]) {
        const p=new Vector3(pts[j-2]+dx*t-dz/length*shift*w-x,-5,pts[j-1]+dz*t+dx/length*shift*w-z);
        assert.ok(!inside(p),'road footprint '+[i,j,k,shift]);
        if(k%5===0)assert.ok(!near(p,up,13),'low overhang '+[i,j,k,shift]);
        samples++;
      }
    }
  }
}
assert.ok(samples>680);
console.log('COEX and Trade Tower',summary(stats),{samples});

// From the temple, the old office-looking mass in front of Trade Tower is
// the other end of the same gallery. The street and original worker retain
// building 135, including both short service returns and the north forecourt.
const northId = 'coex-north';
const sites = meta.filter(m => m.id===northId || m.glb==='models/heroes/coex-north.glb');
assert.equal(sites.length, 1);
const [site] = sites;
assert.ok(site.inline && !site.far && site.walkableRoof && site.approxDims && site.approxFacade);
assert.equal(JSON.parse(read('i18n/en.json'))[site.name], 'COEX North Entrance');
const bytes = read(site.glb);
const budget = inspectGlb(bytes);
assert.deepEqual(checkGlbStats(budget, 'landmark', site.glb).errors, []);
assert.ok(budget.tris<5600 && budget.drawCalls===1 && bytes.length<=384*1024);
assert.ok(budget.textures.length===1 && budget.textures[0].w===1024 && budget.textures[0].h===512);
const north = lm.get(northId), faces = await landmarkMeshes(site);
assert.ok(faces.length===1 && !north.farMesh && !farShapes[northId]);
assert.equal(north.ry,.382);
const coat = faces[0].material;
assert.ok(coat.userData.receiveShadow && coat.emissiveMap.channel===1 && coat.map.channel===0);
assert.ok([site,coex].every(m=>JSON.stringify(m.coll).length<1500),'avoid a second collision download');
assert.ok(coat.vertexColors && faces[0].geometry.hasAttribute('uv1'));
const origin = new Vector3(north.x,north.y+north.yOff,north.z);
assert.ok(origin.distanceTo(anchor.clone().add(point(-43,0,-204)))<.002,'north block alignment');
const world = (u,v) => point(u,0,v).add(origin);
const bin = path => read('chunks/'+path+'.bin');
const tile = bin('height_7_5'), t = decodeTerrainTile(tile);
const ground = p => sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,p.x,p.z,t.cover);
assert.ok(Math.abs(ground(origin)-north.y)<.001);
const chunkBytes = bin('c_14_11'), map = decodeChunk(chunkBytes);
const hall = map.buildings[135];
assert.ok(hall.pts.length===24 && hall.k===7 && hall.h===33 && hall.hEst===1);
assert.equal(map.buildings[136].h,171.3,'ASEM Tower');
const digest = createHash('sha256').update(chunkBytes).digest('hex');
assert.equal(read('data/arch-inst/14_11.bin').toString('hex',16,48),digest);
assert.equal(JSON.parse(read('data/arch-map/index.json')).chunks['c_14_11.bin'].chunkSha256,digest);
const overview = decodeTerrainOverview(bin('terrain_overview'));
const worker = await createRealChunkReader({init:{overview},variant:'coex-north'});
const baked = worker(14,11,{ demBuf:tile, extraDemBufs:['height_6_5','height_7_6','height_6_6'].map(bin) });
coll.setChunk('14,11',baked.coll);
const slab = baked.coll.find(b=>b.k===7 && b.pts[0]===hall.pts[0]);
assert.ok(slab && Math.abs(slab.top-origin.y-32.7)<.01);
const coarse = decodeHLOD(Uint8Array.from(bin('hlod')).buffer).filter(b=>b.kind===7 && Math.hypot(b.cx-north.x,b.cz-north.z)<15);
assert.equal(coarse.length,1);
const [proxy] = coarse;
for (const a of [-proxy.w/2,proxy.w/2]) for (const b of [-proxy.d/2,proxy.d/2]) {
  const u = proxy.cx+Math.cos(proxy.yaw)*a-Math.sin(proxy.yaw)*b;
  const v = proxy.cz+Math.sin(proxy.yaw)*a+Math.cos(proxy.yaw)*b;
  assert.ok(pointInPoly(u,v,hall.pts),'old square projection sticks out of the hall');
}
const ray = new Raycaster();
const cast = (p,dir,range) => {
  ray.set(p,dir);
  ray.far = range;
  return ray.intersectObjects(faces)[0];
};
const sample = (u,v) => cast(point(u,46,v),down,18)?.point.y ?? -Infinity;
// The pressed cap must close the 0.4 m gap at the top, without making an
// invisible wall between the two existing polygons underneath.
for (let u=-56;u<=56;u+=4) {
  const h = 34.84+5.21*(1-(u/59)**2);
  for (const v of [87.31,87.55,87.59,87.62,87.95]) {
    const above = near(point(u-43,46,v-204),down,18)?.point.y ?? -Infinity;
    assert.ok(Math.abs(Math.max(above,sample(u,v))-h)<.26,'vault joint '+[u,v]);
  }
  const p = world(u,87.59);
  assert.ok(!coll.push({x:p.x,z:p.z},.35,27),'ground joint '+u);
  assert.equal(lm.platformAt(p.x,p.z,27,1.2),-Infinity,'walk underneath the seam');
  assert.ok(Math.abs(lm.platformAt(p.x,p.z,origin.y+h,1.2)-origin.y-h)<.17,'walk over the seam');
}
// Sweep both directions. The old seven bands had abrupt changes near
// the gutters even though a path across the centre looked continuous.
let maxStep=0;
for (let j=-112;j<112;j++) for(const direction of [-1,1]) {
  const u=j*.5+.21;
  const start=world(u,87.57-1.1*direction);
  let height=coll.roofAt(start.x,start.z,Infinity);
  for(let i=-10;i<=10;i++) {
    const p=world(u,87.57+i*.1*direction);
    assert.ok(!coll.push({x:p.x,z:p.z},.35,height+.5),'upper seam blocked '+[u,i]);
    const step=Math.max(lm.platformAt(p.x,p.z,height,1.2),coll.roofAt(p.x,p.z,height));
    maxStep=Math.max(maxStep,Math.abs(step-height));
    assert.ok(Math.abs(step-height)<.5,'drop between halls '+[u,i,height,step]);
    height=step;
  }
}
let drift=0;
for (let u=-57;u<=57;u+=1.5) for (const v of [-91,-80,-18,50,82]) {
  if (v===-91 && (u<39.5 || u>49.4)) continue;
  const p = world(u,v), top = sample(u,v);
  const contact = coll.roofAt(p.x,p.z,Infinity);
  const error = Math.abs(origin.y+top-contact);
  assert.ok(error < .34, 'roof mismatch '+[u,v,top,contact]);
  assert.ok(!coll.push({x:p.x,z:p.z},.35,contact+.5),'roof obstacle '+[u,v]);
  drift = Math.max(drift,error);
}
const view = point(0,0,1);
let prev = -1;
coat.emissiveMap.updateMatrix();
for (const u of [2.3,1,0,-1,-2.3]) {
  const hit = cast(point(u,7.32,-131),view,42);
  assert.ok(hit, 'missing portal at '+u);
  const uv = coat.emissiveMap.transformUv(hit.uv1.clone());
  assert.ok(uv.x*1024>876 && uv.y*512>350 && uv.y*512<425 && uv.x>prev,'north lettering mirrored');
  prev = uv.x;
}
coat.side = DoubleSide;
let clear=0;
// Check walking at the threshold and beneath the full width of the canopy.
for (let u=-36;u<=36;u+=1.2) for (const v of [-88.2,-91.8,-94.15]) {
  const p=world(u,v), elev=ground(p);
  assert.ok(!coll.push({x:p.x,z:p.z},.35,elev+.1),'entrance blocked '+[u,v]);
  assert.ok(!cast(point(u,elev-origin.y+.02,v),up,3.8),'low soffit '+[u,v]);
  clear++;
}
// Road 21 is the curved drop-off. Include both edges, both directions,
// and the route that passes behind the drop-off.
for (const index of [0,21]) {
  const {pts,w}=map.roads[index];
  assert.equal(w,5.2);
  for (let j=2;j<pts.length;j+=2) {
    const a=pts[j-2], b=pts[j-1], dx=pts[j]-a, dz=pts[j+1]-b;
    const length=Math.hypot(dx,dz), n=Math.ceil(length);
    for (let i=0;i<=n;i++) for (const shift of [-w/2,-1.2,0,1.2,w/2]) {
      const p={x:a+dx*i/n-dz*shift/length,z:b+dz*i/n+dx*shift/length};
      const h=ground(p);
      assert.ok(!coll.push({...p},Math.abs(shift)>2 ? .01 : 1,h+.1),'drop-off '+[index,j,i,shift]);
      assert.ok(!cast(new Vector3(p.x-origin.x,h-origin.y+.1,p.z-origin.z),up,5),'vehicle clearance');
      clear++;
    }
  }
}
assert.ok(clear>1200);
console.log('COEX North Entrance',summary(budget),{clear,drift,maxStep});
