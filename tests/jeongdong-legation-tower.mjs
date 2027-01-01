// Jeongdong Park. Keep the small generic building inside the surviving tower.
// Query the actual GLB surfaces as well as the world-space collision data.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Box3, BufferAttribute, BufferGeometry, Matrix4, Mesh, Raycaster, Vector3 } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const id = 'jeongdong-legation-tower';
const json = p => JSON.parse(read(p));
const [m,...duplicates] = json('public/data/landmarks-meta.json').meta.filter(e => e.id === id);
assert.ok(m?.inline && m.approxFacade && m.approxDims && !duplicates.length);
assert.ok(!m.far && m.near <= 700);
assert.equal(json('public/i18n/en.json')[m.name], 'Former Russian Legation, Seoul');
const source = json('contributions/assets/' + id + '.json');
assert.deepEqual(source.origin, [m.lon,m.lat]);
assert.deepEqual(source.files, [m.glb]);
const o = json('public/chunks/manifest.json').origin;
const x = (m.lon-o.lon)*o.kx, z = (o.lat-m.lat)*o.kz;
assert.ok(Math.hypot((m.lat-37.5680828)*o.kz, (m.lon-126.9715613)*o.kx) < 2, 'OSM 6072006686');
const c = Math.cos(m.ry), s = Math.sin(m.ry);
const dem = decodeTerrainTile(read('public/chunks/height_-1_-1.bin'), 1);
const ground = (u,v) => sampleTri(dem.heights, dem.n, dem.n, dem.x0, dem.z0, dem.cell,
  x+u*c+v*s, z-u*s+v*c, dem.cover);
const y = json('public/data/world-static.json').landmarkDemY[id];
assert.ok(Math.abs(ground(0,0)-y) < .01);
for (const u of [-2.91,0,2.91]) for (const v of [-2.91,0,2.91]) {
  const depth = ground(u,v)-y-m.yOff;
  assert.ok(depth > 0 && depth < .44, 'foundation meets terrain');
}

const chunk = decodeChunk(read('public/chunks/c_-2_-1.bin'));
const core = chunk.buildings.filter(b => b.pts.every((p,i) => Math.abs(p-(i%2 ? z : x)) < 4));
assert.equal(core.length,1);
assert.equal(core[0].h,3.5);
for (let j=0; j<core[0].pts.length; j+=2) {
  const dx = core[0].pts[j]-x, dz = core[0].pts[j+1]-z;
  assert.ok(Math.max(Math.abs(c*dx-s*dz),Math.abs(s*dx+c*dz)) < 2.56, 'base model inside facade');
}
for (const {w,pts} of chunk.roads) for (let j=2;j<pts.length;j+=2) {
  const u=pts[j-2]-x, v=pts[j-1]-z, a=pts[j]-x-u, b=pts[j+1]-z-v;
  const t=Math.min(1,Math.max(0,-(a*u+b*v)/(a*a+b*b || 1)));
  assert.ok(Math.hypot(u+t*a,v+t*b) > m.r+w/2, 'approach road remains clear');
}

const bytes = read('public/' + m.glb);
const doc = await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(bytes);
const nodes = doc.getRoot().listNodes().filter(n => n.getMesh());
assert.equal(nodes.length,1);
const [p,...others] = nodes[0].getMesh().listPrimitives();
assert.equal(others.length,0);
assert.equal(p.getMaterial().getMetallicFactor(),0, 'lime plaster retains diffuse skylight');
const geometry = new BufferGeometry();
geometry.setAttribute('position',new BufferAttribute(p.getAttribute('POSITION').getArray(),3));
geometry.setIndex(new BufferAttribute(p.getIndices().getArray(),1));
geometry.applyMatrix4(new Matrix4().fromArray(nodes[0].getWorldMatrix()));
const tower = new Mesh(geometry);
const bounds = new Box3().setFromObject(tower);
assert.ok(Math.abs(bounds.max.y+m.yOff-m.h) < .01);
const hit = (point,direction) => new Raycaster(point,direction).intersectObject(tower)[0]?.point;
for (const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]) {
  const at = (u,v) => hit(new Vector3(dx*8+dz*u,v,dz*8-dx*u),new Vector3(-dx,0,-dz));
  const depth = point => point.x*dx+point.z*dz;
  for (const side of [1,-1]) {
    const glass = depth(at(side*1.26,11.42));
    assert.ok(depth(at(side*1.26,11.01)) - glass > .16, 'paired sash set behind the sill');
    assert.ok(depth(at(side*1.035,13.39)) - glass > .10, 'arch above the fanlight');
  }
  assert.ok(depth(at(0,15.07)) > 2.87, 'pediment medallion');
}
for (const [l,r,a,b,top] of m.coll) {
  const y0 = hit(new Vector3((l+r)/2,20,(a+b)/2), new Vector3(0,-1,0)).y;
  assert.ok(Math.abs(y0+m.yOff-top) < .02, 'roof and parapet support a landing');
}
assert.equal(m.coll.length,5);
const triangles = geometry.index.count/3;
assert.ok(bytes.length < 225280 && gzipSync(bytes).length < 65536 && triangles < 4800);
console.log('Jeongdong legation tower', {triangles, bytes:bytes.length, gzip:gzipSync(bytes).length, draws:1});
