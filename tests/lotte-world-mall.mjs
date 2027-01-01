// Render and walk envelopes of the east wing at Jamsil Station.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { PNG } from 'pngjs';
import { validateBytes } from 'gltf-validator';
import { Raycaster, Vector3 } from 'three';
import { decodeChunk, decodeHLOD, decodeTerrainOverview } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const bytes = path => readFileSync('public/' + path);
const read = path => JSON.parse(bytes(path + '.json'));
const id = 'lotte-world-mall', { meta, farShapes } = read('data/landmarks-meta');
const [m, ...extra] = meta.filter(e => e.id === id);
assert.ok(m.inline && m.far && !m.ry && !m.yOff && m.approxDims && m.approxFacade);
assert.equal(extra.length, 0);
// Preserve the prefetch distance on mobile. At the Seokchon Lake overlook
// the cinema used to be loaded but invisible, leaving only a bare gray block.
assert.ok(m.near*.6+m.pre <= 763.4 && m.near+m.pre <= 1191 && m.pre >= 120);
assert.equal(read('i18n/en')[m.name], 'Lotte World Mall and Lotte Concert Hall');
const { origin, grid, terrain } = read('chunks/manifest'), { landmarkDemY, heroLandmarks } = read('data/world-static');
assert.ok(!heroLandmarks.some(b => b.id === id), 'do not reserve a new parcel');
const x = (m.lon-origin.lon)*origin.kx, z = (origin.lat-m.lat)*origin.kz, y = heightAt(x, z);
assert.ok(Math.abs(y-landmarkDemY[id]) < .01);
assert.ok(Math.hypot(x-10862,z-6374)+15 < m.near*.6, 'east wing hidden across the lake');
const chunk = decodeChunk(bytes('chunks/c_22_11.bin'));
const points = a => Array.from({ length:a.length/2 }, (_, i) => [a[2*i]-x, a[2*i+1]-z]);
const mean = (p, i) => p.reduce((s, q) => s+q[i], 0)/p.length;
function atHost(b) {
  const pts = points(b.pts);
  return Math.hypot(mean(pts, 0), mean(pts, 1)) < .02;
}
const hosts = chunk.buildings.filter(atHost);
assert.equal(hosts.length, 1);
const [body] = hosts, ring = points(body.pts);
assert.ok(ring.length === 36 && body.h === 42);
assert.ok(m.r > Math.max(...ring.map(p => Math.hypot(...p))));
const [color] = read('data/building-colors').buildings.filter(b => b.n === m.name);
assert.ok(color.lat === m.lat && color.lon === m.lon && color.r <= 3 && !color.detail.length);
const far = decodeHLOD(Uint8Array.from(bytes('chunks/hlod.bin')).buffer)
  .filter(a => Math.hypot(a.cx-x, a.cz-z) < .02);
assert.ok(far.length === 1 && far[0].h === body.h);
assert.deepEqual([far[0].r, far[0].g, far[0].b], [1,3,5].map(i =>
  Math.round(.86*parseInt(color.wall.slice(i,i+2),16))));
assert.ok(farShapes[id].some(a => a[0] === 'f' && a[2]+a[8] === m.h));
assert.ok(farShapes[id].some(a => a[0] === 'f' && a[2] > 60 && a[2]+a[8] > 69));

const loop = line => line.map((p, i) => [p, line[(i+1)%line.length]]);
const edges = loop(ring);
function inside(u, v) {
  let inRing = false;
  for (const [[a,b],[c,d]] of edges) {
    if ((b>v) !== (d>v) && u < a+(c-a)*(v-b)/(d-b)) inRing = !inRing;
  }
  return inRing;
}
function distance(u, v, [a,b], [c,d]) {
  const dx = c-a, dz = d-b;
  const f = Math.max(0, Math.min(1, ((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz || 1)));
  return Math.hypot(u-a-f*dx, v-b-f*dz);
}
// Upper roof collision is a refinement of the old building, including in
// the concave court. Check the segments between corners as well.
assert.equal(m.coll.length, 5);
for (const { pts, h } of m.coll) {
  assert.ok(h > body.h && h <= m.h);
  for (const [[a,b],[c,d]] of loop(pts)) {
    for (let k = 0; k <= 32; k++) {
      assert.ok(inside(a+(c-a)*k/32, b+(d-b)*k/32), 'walkway lost to roof collision');
    }
  }
}
// In this narrow passage the original five-point centreline crossed the
// small outbuilding and the cinema. The middle three coordinates were
// fitted to the in-game walls, retaining both junctions and the 2.6 m width.
// This is a walking clearance correction, not a surveyed route.
const buffer = file => Uint8Array.from(bytes(file)).buffer;
const reader = await createRealChunkReader({
  init:{ grid, overview:decodeTerrainOverview(buffer(terrain.overview)) }, variant:'jamsil-mall',
});
const tile = tx => buffer(terrain.template.replace('{tx}',tx).replace('{tz}',5));
const { roads, coll } = reader(22,11,{ demBuf:tile(11), extraDemBufs:[tile(10)] });
const world = new ChunkCollider();
world.setChunk('22,11', coll);
const same = (u,v) => Math.hypot(u[0]-v[0], u[1]-v[1]) < .01;
const start = [11213.8,5751.4], finish = [11258.7,5869.6];
const link = roads.find(r => r.c === 7 && same(r.pts[0],start));
assert.ok(link && link.w === 2.6 && same(link.pts.at(-1),finish));
for (const junction of [start,finish]) {
  assert.ok(roads.some(r => r.c === 6 && r.pts.some(p => same(p,junction))), 'lost footway join');
}
// The south path against the concert hall and its lake fork both cut
// across the carrier. Keep the same junctions outside this old wall.
const from = at => roads.find(r => r.c === 6 && same(r.pts[0],at));
const frontage = from([11014.7,5900.4]);
assert.ok(frontage?.w === 2.6 && same(frontage.pts.at(-1),finish));
const spur = roads.find(r => r.c === 6 && same(r.pts.at(-1),[11208.1,5954.7])
  && frontage.pts.some(p => same(p,r.pts[0])));
assert.ok(spur?.w === 2.6 && roads.some(r => r !== spur && r.c === 6 &&
  r.pts.some(p => same(p,spur.pts.at(-1)))));
let blocked = 0;
function checkWalk(path) {
  let length = 0;
  for (const [[a,b],[c,d]] of loop(path.pts).slice(0,-1)) {
    const dx = c-a, dz = d-b, span = Math.hypot(dx,dz), count = Math.ceil(span/.1);
    length += span;
    for (let i = 0; i < count; i++) {
      const t = (i+.5)/count;
      for (const side of [-.95,0,.95]) {
        const p = { x:a+t*dx+side*dz/span, z:b+t*dz-side*dx/span };
        if (world.hits(p,.35)) blocked++;
      }
    }
  }
  return length;
}
const length = checkWalk(link), frontLength = checkWalk(frontage), forkLength = checkWalk(spur);
assert.ok(frontLength > 280 && frontLength < 290 && forkLength > 47 && forkLength < 51);
assert.ok(length > 128 && length < 132);
assert.equal(blocked,0,'wall hits along the east walk');
const glb = bytes(m.glb), { issues } = await validateBytes(glb);
assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues));
const meshes = await landmarkMeshes(m);
assert.equal(meshes.length, 1, 'keep street glazing and roof on one draw');
const [{ geometry:g, matrixWorld, material }] = meshes;
assert.ok(!material.transparent && material.map && material.emissiveMap);
const verts = Array.from({ length:g.attributes.position.count }, (_, i) =>
  new Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(matrixWorld));
const path = points(chunk.roads[8].pts), east = loop(path).slice(0,-1);
let high = 0, projection = 0, clearance = Infinity, gap = Infinity;
function check({ x:u, y:h, z:v }) {
  high = Math.max(high, h);
  if (inside(u,v)) return;
  const offset = Math.min(...edges.map(([a,b]) => distance(u,v,a,b)));
  assert.ok(offset < 1.71, 'outside parcel');
  if (offset > .07) {
    clearance = Math.min(clearance, h+y-heightAt(x+u,z+v));
  } else if (h < 5.8) {
    // The east-side path must stay clear of new entrances and display windows.
    for (const [a,b] of east) gap = Math.min(gap,distance(u,v,a,b)-chunk.roads[8].w/2);
    projection = Math.max(projection, offset);
  }
}
for (const p of verts) check(p);
for (let i = 0; i < g.index.count; i++) {
  const a = verts[g.index.getX(i)], b = verts[g.index.getX(i%3 === 2 ? i-2 : i+1)];
  if (Math.min(a.y,b.y) > 7) continue;
  const n = Math.ceil(Math.hypot(a.x-b.x, a.z-b.z));
  for (let k = 1; k < n; k++) check(a.clone().lerp(b, k/n));
}
assert.ok(projection + .28 < .35 && gap > 1.3);
assert.ok(clearance > 3.25 && clearance < 6, 'canopy and cladding clearance ' + clearance);
assert.ok(Math.abs(high-m.h) < .02);


// Check both rooftop silhouettes on the deployed Meshopt geometry.
const co = Math.cos(.39), si = Math.sin(.39);
function roof(u, v) {
  const p = new Vector3(u*co+v*si-33.842, 96, v*co-u*si+10.103);
  return new Raycaster(p, new Vector3(0,-1,0)).intersectObjects(meshes)[0]?.point.y;
}
const crown = roof(-12, -1.7), theatre = roof(72, 3);
assert.ok(crown > 69.5 && crown < 69.9 && theatre > 74.2 && theatre < m.h);
for (const v of [-31.7,28.3]) {
  const shoulder = roof(-12, v);
  assert.ok(shoulder > 60 && shoulder < 62, 'concert roof lost its arch');
}

// Check UVs on the entrance and on opposite facades, not just the atlas.
const end = 20+glb.readUInt32LE(12), doc = JSON.parse(glb.subarray(20,end));
const pics = doc.images.map(img => {
  const view = doc.bufferViews[img.bufferView], start = end+8+(view.byteOffset || 0);
  return PNG.sync.read(glb.subarray(start,start+view.byteLength));
});
assert.equal(pics.length, 2);
const night = pics[doc.textures[doc.materials[0].emissiveTexture.index].source];
const day = pics.find(p => p !== night);
function face(i,t,h,pic) {
  const [[a,b],[c,d]] = edges[i];
  const dir = new Vector3(b-d,0,c-a).normalize();
  const at = new Vector3(a+t*(c-a),h,b+t*(d-b)).addScaledVector(dir,-2);
  const hit = new Raycaster(at,dir,0,2).intersectObjects(meshes)[0];
  assert.ok(hit, 'uncovered elevation ' + [i,t,h]);
  const j = 4*(Math.floor(hit.uv.y*pic.height)*pic.width + Math.floor(hit.uv.x*pic.width));
  return pic.data.subarray(j,j+3);
}
const amber = ([r,g,b]) => r > 106 && g > b && r > b*1.28;
let lit = 0, glass = 0, bronze = 0;
for (let k = 0; k < 24; k++) {
  const t = (k+.5)/24;
  if (amber(face(33,t,4.25,night))) lit++;
  const [r,,b] = face(29,t,24.9,day);
  if (b > r+14) glass++;
  const [s,,tint] = face(25,t,20.2,day);
  if (s > tint+12) bronze++;
}
assert.ok(lit >= 10 && glass >= 16 && bronze >= 10, JSON.stringify({ lit, glass, bronze }));
const tri = g.index.count/3, gzip = gzipSync(glb).length;
assert.ok(tri < 10000 && glb.length <= 215*1024 && gzip <= 121*1024);
assert.ok(day.width*day.height+night.width*night.height <= 655360);
console.log('[PASS] Jamsil mall', { tri, bytes:glb.length, gzip, crown, theatre, clearance, gap, projection, length, frontLength, forkLength, blocked });
