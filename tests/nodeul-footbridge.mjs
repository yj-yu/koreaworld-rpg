// Actual worker geometry, collision wall and deck picking at the Nodeul Island footbridge.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fit } from '../scripts/fit-nodeul.mjs';
import { Ray, Vector3 } from 'three';
import { decodeTerrainOverview, decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { setHanBridgePacked, nodeulOffset, getWorkerBridges, bridgeCeilAt } from '../src/han-geo.js';
import { ChunkCollider, createDeckSampler, initTerrainOverview, pickY, sampleTri, pointInPoly } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
const read = name => fs.readFileSync(new URL('../public/' + name, import.meta.url));
const ab = name => new Uint8Array(read(name)).buffer;
const m = JSON.parse(read('chunks/manifest.json'));
const river = JSON.parse(read('data/han-river.json'));
setHanBridgePacked(river.packed,river.rail);
const [,w,x1,z1,ux,uz,,,D,sA,,,,sB,yB] = river.packed[river.bridges.findIndex(b => b[0] === '한강대교')];
const at = (s,l) => ({ x:x1+ux*s-uz*l, z:z1+uz*s+ux*l });
const ov = ab(m.terrain.overview);
initTerrainOverview(m.grid, ov);
let res;
globalThis.self = {postMessage:r => {res=r;}};
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({data:{type:'init', grid:m.grid, overview:decodeTerrainOverview(ov), hanBridges:getWorkerBridges(), roofPalette:ROOF_PALETTE, tables:WORKER_TABLES, structs:ab('data/road-structures.bin'), sm:new URL('../public/structs/road-structs.js', import.meta.url).href}});
assert.equal(res.type, 'ready');
const coll = new ChunkCollider(), loaded = new Map();
for (const [tx,tz] of [[-4,11],[-4,9],[-3,9],[-3,10],[-4,10]]) {
  const key = tx + ',' + tz;
  await self.onmessage({data:{type:'build',id:1,key,lod:'near',buffer:ab('chunks/c_'+tx+'_'+tz+'.bin'),
    demBuf:ab('chunks/height_'+Math.floor(tx/2)+'_'+Math.floor(tz/2)+'.bin')}});
  assert.equal(res.type, 'built');
  loaded.set(key,{tx,tz,lod:'near',rs:res.roadSegs});
  coll.setRoad(key,res.road);
  coll.setChunk(key,res.coll);
}
// No support face or stair intrudes into the curved carriageway. The collision
// grid ignores some low-detail triangles, so also check the actual vertices.
const pos = res.road.pos;
for (let i = 0; i < pos.length; i += 3) {
  const x = pos[i] - x1, z = pos[i+2] - z1, y = pos[i+1];
  if (Math.abs(x*ux + z*uz - 498) > 8 || Math.abs(z*ux - x*uz - nodeulOffset(x*ux + z*uz)) > w/2) continue;
  assert.ok(y < D - 2.2 || y >= D + 5, 'clear bridge envelope');
}
// Walk the actual path on the north bank. The old elevation tile lifted
// one end of a 5.7 m segment by 7.5 m, over the tops of the retaining walls.
{
  const tile = decodeTerrainTile(ab('chunks/height_-2_5.bin'));
  const { heights, n, x0, z0, cell, cover } = tile;
  const ground = (x,z) => sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
  assert.deepEqual(fit(tile), heights, 'terrain correction is repeatable');
  const lane = res.roadSegs.find(r => r.pts.some(([x,z]) => Math.hypot(x+1555.54,z-5404.42) < .35));
  assert.ok(lane && lane.w > 5);
  let length = 0;
  for (let i = 1; i < lane.pts.length; i++) {
    const [x,z] = lane.pts[i-1], [u,v] = lane.pts[i];
    if (Math.min(x,u) < -1595 || Math.max(x,u) > -1510) continue;
    const metres = Math.hypot(u-x,v-z);
    if (metres < .1) continue;
    length += metres;
    const steps = Math.ceil(metres*5);
    let h = ground(x,z);
    for (let j = 1; j <= steps; j++) {
      const y = ground(x+(u-x)*j/steps,z+(v-z)*j/steps);
      assert.ok(Math.abs(y-h) < .1*metres/steps, 'abrupt step on north walk');
      h = y;
    }
  }
  assert.ok(length > 75, 'cover both ends of the rise');
  for (let u = -105; u <= -52; u++) for (let v = 8; v <= 47; v++) {
    const c = Math.cos(.4593), s = Math.sin(.4593);
    const y = ground(-1761.571067 + u*c - v*s,5365.43105 + u*s + v*c);
    assert.ok(Math.abs(y - 8.7) < .03,'lawn and stand below the gate paving');
  }
}
const walk = res.roadSegs.filter(r => r.c===7 && r.ys);
const path = walk.find(r => r.pts.some(([x,z]) => Math.hypot(x-at(498,0).x,z-at(498,0).z)<1));
assert.ok(path && path.ys.every(h => h>=D+6.38), 'footbridge above the road slab and vehicle envelope');
// At each end the public stairs lead to terrain and the 3F path leads to
// a real roof in the scene. Coincident start points alone miss dead ends.
const stairs = [], links = [];
for (const [x,z] of [path.pts[0],path.pts.at(-1)]) {
  const join = walk.filter(r => r !== path && Math.hypot(x-r.pts[0][0],z-r.pts[0][1]) < .01);
  const stair = join.find(r => r.ys.at(-1)<D), link = join.find(r => r.ys.at(-1)>D);
  assert.ok(stair && stair.ys[0]===path.ys[0], 'connected stairs');
  assert.ok(link && link.ys[0]===path.ys[0], 'missing 3F roof link at '+x+','+z);
  assert.ok(Math.abs(stair.ys.at(-1)-heightAt(...stair.pts.at(-1)))<.1,'stairs meet ground');
  stairs.push(stair);
  links.push(link);
}
const [west,east] = links;
// Walk 6 m beyond each last tread. A single toe on a roof corner is not a landing.
function beyond(r, d) {
  const [x,z] = r.pts.at(-1), [u,v] = r.pts.at(-2), f = d/Math.hypot(x-u,z-v);
  return [x+(x-u)*f,z+(z-v)*f];
}

const meta = JSON.parse(read('data/landmarks-meta.json'));
const spec = meta.specs.NODEUL_SPEC;
const [terrace] = meta.meta.find(e=>e.id==='nodeul-island').plat;
const site = JSON.parse(read('data/world-static.json')).heroLandmarks.find(e=>e.id==='nodeul-island');
const cx = (site.lon-m.origin.lon)*m.origin.kx, cz = (m.origin.lat-site.lat)*m.origin.kz;
const base = heightAt(cx,cz), cs = Math.cos(spec.ry), sn = Math.sin(spec.ry);
for (let d=0; d<=6; d+=.2) {
  const [x,z] = beyond(west,d);
  assert.ok(pointInPoly(x-cx,z-cz,terrace.pts.flat()),'bookstore terrace landing');
  assert.ok(Math.abs(east.ys.at(-1)-coll.roofAt(...beyond(east,d),Infinity))<.1,'forest roof landing');
}
assert.equal(terrace.h,10.95,'bookstore terrace slab');
assert.equal(spec.west.h,terrace.h,'bookstore collision ends at the walkable slab');
assert.ok(Math.abs(base+terrace.h-west.ys.at(-1))<.12,'bookstore roof height');
for (const {x0,x1,z0,z1,h} of [spec.east,spec.west]) {
  const pts = [[x0,z0],[x1,z0],[x1,z1],[x0,z1]].flatMap(([x,z])=>[cx+x*cs+z*sn,cz-x*sn+z*cs]);
  coll.addExtra([{pts,x0:cx-50,x1:cx+50,z0:cz-50,z1:cz+50,top:base+h}]);
}
// Deck picking uses path metadata. Also check the worker actually draws a
// tread underfoot, even if the collision walls and metadata remain intact.
const ray = new Ray(new Vector3(),new Vector3(0,-1,0)), hit = new Vector3();
const faces = [], walls = [], idx = res.road.idx;
const routes = [path,...stairs,...links];
const points = routes.flatMap(r=>r.pts), xs = points.map(p=>p[0]), zs = points.map(p=>p[1]);
const xmin = Math.min(...xs)-1, xmax = Math.max(...xs)+1;
const zmin = Math.min(...zs)-1, zmax = Math.max(...zs)+1;
for (let i=0; i<idx.length; i+=3) {
  const ny = res.road.norm[idx[i]*3+1];
  if (ny < .7 && Math.abs(ny) > .2) continue;
  // Limit repeated ray tests to triangles overlapping these five paths.
  const a = idx[i]*3, b = idx[i+1]*3, c = idx[i+2]*3;
  if (Math.max(pos[a],pos[b],pos[c]) < xmin || Math.min(pos[a],pos[b],pos[c]) > xmax ||
      Math.max(pos[a+2],pos[b+2],pos[c+2]) < zmin || Math.min(pos[a+2],pos[b+2],pos[c+2]) > zmax) continue;
  (ny >= .7 ? faces : walls).push([a,b,c].map(k=>new Vector3().fromArray(pos,k)));
}
// The collision grid can miss a rendered railing across a T junction.
// Trace every path at waist height,
// including the outside of a pedestrian on either side of the centreline.
const forward = new Ray();
for (const r of routes) {
  assert.ok(r.pts.length > 1, 'missing stair flight');
  let distance = 0;
  for (let i=1; i<r.pts.length; i++) {
    const [x,z] = r.pts[i-1], [u,v] = r.pts[i];
    const len = Math.hypot(u-x,v-z);
    forward.direction.set(u-x,r.ys[i]-r.ys[i-1],v-z);
    const reach = forward.direction.length();
    forward.direction.normalize();
    for (const side of [-.55,-.35,0,.35,.55]) {
      forward.origin.set(x+(v-z)*side/len,r.ys[i-1]+.85,z-(u-x)*side/len);
      assert.ok(!walls.some(([a,b,c])=>forward.intersectTriangle(a,b,c,false,hit)
        && forward.origin.distanceTo(hit)<=reach),'blocked pedestrian route at '+[x,z,side]);
    }
    distance += len;
  }
  assert.ok(distance>=4,'missing stair entrance');
}
let surfaces = 0;
for (const r of routes) {
  const start = surfaces;
  for (let i=1; i<r.pts.length; i++) {
    const [x,z] = r.pts[i-1], [u,v] = r.pts[i], y = (r.ys[i-1]+r.ys[i])/2;
    const len = Math.hypot(u-x,v-z);
    for (const side of [-.55,0,.55]) {
      ray.origin.set((x+u)/2+(v-z)*side/len,y+.2,(z+v)/2-(u-x)*side/len);
      // The last tread merges into terrain. Stair treads are spaced 30 cm
      // apart, so their horizontal tops can differ from the ramp reference.
      if (y-heightAt(ray.origin.x,ray.origin.z)<.3) continue;
      assert.ok(faces.some(([a,b,c])=>ray.intersectTriangle(a,b,c,true,hit) && Math.abs(hit.y-y)<.13),
        'missing rendered walking surface at '+[ray.origin.x,y,ray.origin.z]);
      surfaces++;
    }
  }
  assert.ok(surfaces>start,'missing above-ground link');
}
const deckAt = createDeckSampler(loaded,()=>loaded.size);
let steps = 0, seams = 0;
for (const r of routes) for (const dir of [1,-1]) {
  let i = dir>0 ? 0 : r.pts.length-1;
  let prev = r.ys[i];
  for (; r.pts[i+dir]; i+=dir) {
    const [x,z] = r.pts[i], [u,v] = r.pts[i+dir];
    const len = Math.hypot(u-x,v-z), dy = r.ys[i+dir]-r.ys[i];
    assert.ok(Math.abs(dy) <= len*.62, 'walkable grade');
    const n = Math.ceil(len/.025);
    for (let j=1; j<=n; j++) {
      const y = r.ys[i]+dy*j/n;
      for (const offset of [-.55,0,.55]) {
        const p = {x:x+(u-x)*j/n+offset*(v-z)/len,z:z+(v-z)*j/n-offset*(u-x)/len};
        assert.ok(!coll.push(p,.35,prev+.5),'pedestrian blocked at '+p.x+','+p.z);
        const terrain = heightAt(p.x,p.z), roof = coll.roofAt(p.x,p.z,prev);
        assert.ok(terrain<y+.1,'terrain over walkway');
        const standing = Math.max(roof,coll.surfaceAt(p.x,p.z,prev,1.2),deckAt(p.x,p.z,prev,1.2));
        assert.ok(Math.abs(standing-y)<.18,'lost deck at '+[p.x,y,p.z]);
        // A turn can leave a wedge between adjacent tread corners even
        // when all midpoint probes pass. Allow a step of height variation
        // and stop where the last tread overlaps ground or roof.
        if (dir===1 && Math.max(terrain,roof)<y-.18) {
          ray.origin.set(p.x,y+.3,p.z);
          assert.ok(faces.some(([a,b,c])=>ray.intersectTriangle(a,b,c,true,hit) && Math.abs(hit.y-y)<.18),
            'open tread seam at '+[p.x,y,p.z]);
          seams++;
        }
        steps++;
      }
      prev = y;
    }
  }
}
// At the outer corner of the forest terrace, consecutive path normals
// fan apart. Sweep across the first descending tread and back onto the
// landing to cover the triangle between offset walking paths as well.
const drop = east.ys.findIndex(h => h < east.ys[0]);
assert.ok(drop>0 && drop<east.pts.length-1, 'forest landing must lead to stairs');
const [ax,az] = east.pts[drop], [bx,bz] = east.pts[drop+1];
const len = Math.hypot(bx-ax,bz-az), dx = (bx-ax)/len, dz = (bz-az)/len;
for (let d=-.5; d<=.1; d+=.025) for (let side=0; side<east.w/2-.08; side+=.05) {
  ray.origin.set(ax+dx*d+dz*side,east.ys[0]+.3,az+dz*d-dx*side);
  assert.ok(faces.some(([a,b,c])=>ray.intersectTriangle(a,b,c,true,hit) && Math.abs(hit.y-east.ys[0])<.18),
    'open forest landing corner at '+[d,side]);
  seams++;
}
let count = 0;
for (let s=487; s<=509; s+=.5) for (let l=-w/2+2; l<=w/2-2; l+=.5) {
  const p = at(s,l+nodeulOffset(s));
  const y = coll.roadAt(p.x,p.z,D+2.8,D);
  assert.ok(Math.abs(y-D)<.05, 'road level unchanged');
  assert.ok(coll.roadCeilAt(p.x,p.z,D,D+5) >= D+5, '5 m overhead clearance');
  // Keep the existing centre divider. Only drive outside its collision radius.
  if (Math.abs(l) > 2) assert.ok(!coll.push(p,1.7,D+.6), 'car clear at '+s+','+l);
  count++;
}
// Match fleet drive step tolerances, using the full terrain tiles for picking.
for (const l of [-18,-14,-10,-6,6,10,14,18]) {
  const dir = Math.sign(l);
  let y = dir > 0 ? 17.5 : yB;
  for (let s=dir>0?sA:sB; s>=sA && s<=sB; s+=dir) {
    const p = at(s,l+nodeulOffset(s)), h = heightAt(p.x,p.z);
    const road = coll.roadAt(p.x,p.z,y+3.2,y);
    const point = ' at '+s+','+l;
    assert.ok(Number.isFinite(road), 'road gap'+point);
    assert.ok(coll.roadCeilAt(p.x,p.z,y,y+1.45) >= y+1.45, 'low deck'+point);
    assert.ok(!coll.push(p,1.7,y+.6), 'car blocked'+point);
    const next = pickY(h,road,y);
    assert.ok(Math.abs(next-y)<=1, 'grade discontinuity'+point);
    y = next + (next>h+.35 ? .02 : .09);
    count++;
  }
}
// The Hangang approach overlaps a ground ribbon on the west shoulder.
// Retain both surfaces and the actual overhead slab at the same point.
{
  const {x,z}=at(-7,-32), ground=heightAt(x,z);
  const low=coll.roadAt(x,z,ground+.4,ground), floor=coll.roadAt(x,z,ground+2.8,ground);
  const ceiling=coll.roadCeilAt(x,z,low,low+9), upper=coll.roadAt(x,z,28,25);
  assert.ok(Number.isFinite(low) && floor>=low && floor<ground+1,'missing approach surface');
  assert.ok(Number.isFinite(upper) && ceiling>=floor+5 && ceiling<upper,'missing Nodeul-ro slab');
  const bottom=coll.roadCeilAt(x,z,floor-3,floor);
  assert.ok(bottom>floor-3 && bottom<floor-2,'approach underside lost');
  assert.equal(bridgeCeilAt(x,z,floor-1,floor+3),bottom,'embedded pole support');
}
// Nodeul-ro passes above the main junction on the south bank.
let under = 0;
for (let s=-29;s<=-7;s++) for (let l=-38;l<=40;l+=2) {
  const p = at(s,l), h = heightAt(p.x,p.z);
  const y = coll.roadAt(p.x,p.z,h+.4,h);
  if (!Number.isFinite(y)) continue;
  const ceil = coll.roadCeilAt(p.x,p.z,y,y+9);
  if (!Number.isFinite(ceil)) continue;
  assert.ok(ceil-y >= 5, 'Nodeul-ro underpass headroom at '+s+','+l);
  assert.ok(!coll.push(p,1.7,y+.6), 'junction blocked at '+s+','+l);
  under++;
}
assert.ok(under>100,'Nodeul-ro deck over junction');
console.log('[PASS] Nodeul Island footbridge and roofs, ' + surfaces + ' rendered surfaces, '+seams+' seam probes, '+steps+' pedestrian steps, '+count+' road samples and '+under+' underpass samples');
