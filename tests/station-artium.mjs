// Inspect the shipped Artium, including quantisation, texture transforms and
// the exact mesh-to-chunk placement at the Samseong Station end of COEX.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DoubleSide, Raycaster, Vector3 } from 'three';
import { inspectGlb, checkGlbStats } from '../public/contribute/asset-checks.mjs';
import { decodeChunk, decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly, sampleTri } from '../src/streamer.js';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import { createRealChunkReader } from './helpers/real-chunks.mjs';

const read = p => readFileSync('public/'+p);
const json = p => JSON.parse(read(p+'.json'));
const file = p => Uint8Array.from(read('chunks/'+p+'.bin')).buffer;
const { origin } = json('chunks/manifest');
const { meta } = json('data/landmarks-meta');
const { landmarkDemY } = json('data/world-static');
const id = 'samseong-artium', entries = meta.filter(m => m.id===id || m.glb==='models/heroes/'+id+'.glb');
assert.equal(entries.length, 1);
const [site] = entries;
assert.ok(site.inline && site.approxDims && site.approxFacade && !site.far);
assert.deepEqual(site.coll, [], 'the source building owns collision and landing');
assert.equal(json('i18n/en')[site.name], 'COEX Artium');
const x = (site.lon-origin.lon)*origin.kx, z = (origin.lat-site.lat)*origin.kz;
const c = Math.cos(site.ry), s = Math.sin(site.ry);
const P = (u,y,v) => new Vector3(c*u+s*v, y, c*v-s*u);
const stats = inspectGlb(read(site.glb));
assert.deepEqual(checkGlbStats(stats, 'landmark', site.glb).errors, []);
assert.ok(stats.tris<4100 && stats.drawCalls<=3 && stats.bytes<410*1024);
assert.ok(stats.textures.length===1 && stats.textures[0].w===1024 && stats.textures[0].h===512);
assert.ok(Math.abs(stats.max[1]-site.h)<.06);
const meshes = await landmarkMeshes(site);
const { buildings } = decodeChunk(file('c_14_12'));
const block = buildings[46];
assert.ok(Math.abs(block.h-39.9)<.01 && block.pts.length===36);
const tile = file('height_7_6'), t = decodeTerrainTile(tile);
const ground = (dx,dz) => sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x+dx,z+dz,t.cover);
const datum = ground(0,0) + site.yOff;
assert.ok(Math.abs(landmarkDemY[id]-ground(0,0))<.01);
const overview = decodeTerrainOverview(file('terrain_overview'));
// Same snapshot as station-parnas.mjs. Keep the existing road and shop data.
const nearby = await createRealChunkReader({ init:{overview}, variant:'parnas' });
const chunk = nearby(14,12,{ demBuf:tile, extraDemBufs:['height_6_6','height_7_5','height_6_5'].map(file) });
const lot = chunk.coll.find(b => b.pts[0]===block.pts[0] && b.pts[1]===block.pts[1]);
assert.ok(lot && Math.abs(lot.top-datum-block.h)<.01);
const collider = new ChunkCollider();
collider.setChunk('14,12',chunk.coll);
const ray = new Raycaster();
function hit(from, to, max) {
  ray.set(from,to.clone().sub(from).normalize());
  ray.far = max;
  return ray.intersectObjects(meshes)[0];
}

// Sample both tangents and the full bend. Test authored image coordinates,
// including the texture transform applied by gltfpack, on three scan lines.
const spans = [];
for (let i=0;i<16;i++) spans.push([13+i*1.43,31.6,0,1,13+i*1.43-12.76]);
const south = 35.48-12.76, arc = Math.PI*3.4/2;
for (let i=0;i<=40;i++) {
  const a = Math.PI*i/80, nx = Math.sin(a), nz = Math.cos(a);
  spans.push([35.48+3.4*nx,28.2+3.4*nz,nx,nz,south+3.4*a]);
}
for (let i=0;i<38;i++) spans.push([38.88,27.3-i*1.5,1,0,south+arc+.9+i*1.5]);
for (const y of [12.15,22.53,32.27]) {
  let last = -1;
  for (const [u,v,nx,nz,distance] of spans) {
    const h = hit(P(u+nx*8,y,v+nz*8),P(u,y,v),9);
    assert.ok(h && Math.abs(h.distance-8)<.006, 'broken curved wall at '+[u,v,y]);
    const mat = h.object.material;
    assert.ok(mat.emissiveMap && mat.name.includes('LED'));
    const map = mat.emissiveMap;
    map.updateMatrix();
    const uv = map.transformUv(h.uv.clone());
    assert.ok(uv.x>last, 'mirrored or repeated video');
    const imageX = 8.5+1007*distance/(south+arc+56.95);
    assert.ok(Math.abs(uv.x*1024-imageX)<.14, 'panorama seam in the corner');
    assert.ok(Math.abs(uv.y*512 - (8.5+267*(33.78-y)/22.5))<.14, 'warped panel');
    last = uv.x;
  }
}
// The pedestrian sees the screen above a usable footway on both approaches.
for (const [u,v,x1,z1] of [[24,65,24,31.6],[64,54,37.9,30.61],[71,10,38.88,9],[71,-12,38.88,-16]]) {
  const eye = P(u,0,v);
  eye.y = ground(eye.x,eye.z)-datum+1.65;
  assert.ok(hit(eye,P(x1,22,z1),70)?.object.material.name.includes('LED'));
}
for (const m of meshes) m.material.side = DoubleSide;
// A second wall directly behind the south display can show through it
// at grazing angles under 4x MSAA. Keep the edge returns and parapet.
for (const y of [12.15,22.53,32.27]) {
  const back = u => hit(P(u,y,31.4),P(u,y,29.9),1.5);
  for (const u of [14,24,34]) assert.ok(!back(u),'occluded panel behind LED');
  for (const u of [13.32,34.75]) assert.ok(back(u),'missing return at '+[u,y]);
}
const band = y => hit(P(24,y,31.2),P(24,y,30),1.2)?.distance;
assert.ok(band(35)>.1 && band(40)-band(35)>.42,'missing or vertical band above the south display');
let walks = 0;
function clear(u,v) {
  const p = P(u,0,v);
  const q = {x:x+p.x,z:z+p.z}, y = ground(p.x,p.z);
  assert.ok(!pointInPoly(q.x,q.z,block.pts));
  assert.ok(!collider.push(q,.46,y+.1),'walk blocked at '+[u,v]);
  p.y = y-datum+.29;
  assert.ok(!hit(p,p.clone().setY(p.y+5),4.35),'door or canopy over route '+[u,v]);
  walks++;
}
for (const offset of [.86,2.4,4.6]) {
  for (let i=0;i<=120;i++) clear(38.17+offset,-28+i*.5);
  for (let i=0;i<=60;i++) clear(11+i*.5,30.31+offset);
  for (let i=0;i<=30;i++) clear(35.16+offset,1.88+i*.5);
}
// Retain 2 m of clear headroom below the upper blade, even over the roof.
for (let v=-27;v<=-3;v+=.5) for (let u=26;u<=37.5;u+=.5) {
  const p = P(u,block.h+.02,v);
  assert.ok(!hit(p,P(u,block.h+3,v),2), 'low roof brace '+[u,v]);
}
console.log('COEX Artium', {triangles:stats.tris, calls:stats.drawCalls, bytes:stats.bytes, panorama:spans.length*3, walks});
