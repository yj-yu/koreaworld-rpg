// Render and walk envelopes of the west wing at Jamsil Station.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { PNG } from 'pngjs';
import { validateBytes } from 'gltf-validator';
import { Raycaster, Vector3 } from 'three';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const bytes = path => readFileSync('public/' + path);
const read = path => JSON.parse(bytes(path + '.json'));
const id = 'lotte-world-mall-west', { meta, farShapes, radMap } = read('data/landmarks-meta');
const [m, ...extra] = meta.filter(e => e.id === id);
assert.ok(m.inline && m.far && !m.ry && !m.yOff && m.approxDims && m.approxFacade);
assert.equal(extra.length, 0);
assert.ok(m.near <= 1000 && m.pre <= 200);
assert.equal(read('i18n/en')[m.name], 'Lotte World Mall, West Wing');
const { origin } = read('chunks/manifest'), { landmarkDemY, heroLandmarks } = read('data/world-static');
assert.ok(!heroLandmarks.some(b => b.id === id), 'do not reserve a new parcel');
const x = (m.lon-origin.lon)*origin.kx, z = (origin.lat-m.lat)*origin.kz, y = heightAt(x, z);
assert.ok(Math.abs(y-landmarkDemY[id]) < .01);
const chunk = decodeChunk(bytes('chunks/c_21_11.bin'));
const points = a => Array.from({ length:a.length/2 }, (_, i) => [a[2*i]-x, a[2*i+1]-z]);
const mean = (p, i) => p.reduce((s, q) => s+q[i], 0)/p.length;
function atHost(b) {
  const pts = points(b.pts);
  return Math.hypot(mean(pts, 0), mean(pts, 1)) < .02;
}
const hosts = chunk.buildings.filter(atHost);
assert.equal(hosts.length, 1);
const [body] = hosts, ring = points(body.pts);
assert.ok(ring.length === 21 && body.h === 35);
assert.ok(m.r > Math.max(...ring.map(p => Math.hypot(...p))));
const [color] = read('data/building-colors').buildings.filter(b => b.n === m.name);
assert.ok(color.lat === m.lat && color.lon === m.lon && color.r <= 3 && !color.detail.length);
const far = decodeHLOD(Uint8Array.from(bytes('chunks/hlod.bin')).buffer)
  .filter(a => Math.hypot(a.cx-x, a.cz-z) < .02);
assert.equal(far.length, 0, 'the old 35 m block has no HLOD entry');
const tower = heroLandmarks.find(a => a.id === 'lotte-tower');
const tx = (tower.lon-m.lon)*origin.kx, tz = (m.lat-tower.lat)*origin.kz;
const [rx,rz] = radMap[tower.id];
const separation = (u,v) => Math.max(Math.abs(u-tx)-rx, Math.abs(v-tz)-rz);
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
// The old south return entered the tower box. The new pieces, including
// the simplified distant ones, must stay on the mall side of that join.
function inset(pts) {
  for (const [[a,b],[c,d]] of loop(pts)) {
    for (let k = 0; k <= 32; k++) {
      const u = a+(c-a)*k/32, v = b+(d-b)*k/32;
      assert.ok(inside(u,v) && separation(u,v) > 1, 'roof crosses the walk or tower');
    }
  }
}
assert.ok(m.walkableRoof);
assert.deepEqual(m.coll.map(c => c.h), [49.6,60.08]);
const world = new ChunkCollider();
world.addExtra(m.coll.map(c => {
  inset(c.pts);
  const pts = Float32Array.from(c.pts.flatMap(([u,v]) => [u+x,v+z]));
  return { pts, x0:x-m.r, x1:x+m.r, z0:z-m.r, z1:z+m.r, top:y+c.h, walkableRoof:true };
}));
assert.equal(farShapes[id].length, 3);
for (const [box,u,base,v,w,h,d,yaw] of farShapes[id]) {
  assert.ok(box === 'b' && base+h > 60 && base+h <= m.h);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  inset([[w,d],[-w,d],[-w,-d],[w,-d]].map(([a,b]) => [u+(a*c+b*s)/2,v+(b*c-a*s)/2]));
}
const glb = bytes(m.glb), { issues } = await validateBytes(glb);
assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues));
const meshes = await landmarkMeshes(m);
assert.equal(meshes.length, 1, 'keep street glazing and roof on one draw');
const [{ geometry:g, matrixWorld, material }] = meshes;
assert.ok(!material.transparent && material.map && material.emissiveMap);
const verts = Array.from({ length:g.attributes.position.count }, (_, i) =>
  new Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(matrixWorld));
// The screen recess has a lower terrace. A flight descent must stop at
// the visible tier, not at the existing 35 m roof behind the shopfronts.
for (const [u,v,top] of [[-44,-3,49.6], [-34,-3,60.08], [-5,45,60.08], [25,-42,60.08]]) {
  const probe = new Raycaster(new Vector3(u,90,v), new Vector3(0,-1,0));
  const h = world.roofAt(x+u,z+v,Infinity)-y;
  const hit = probe.intersectObjects(meshes)[0];
  assert.ok(Math.abs(h-top) < .01 && Math.abs(hit?.point.y-h) < .02, [u,v,h,hit?.point.y]);
}
assert.equal(world.roofAt(x+25,z+10,Infinity), -Infinity, 'plaza remains open');
const paths = chunk.roads.flatMap(r => loop(points(r.pts)).slice(0,-1).map(e => [...e,r.w/2]))
  .filter(([a,b,w]) => distance(0,0,a,b) < m.r+w+6);
let high = 0, projection = 0, clearance = Infinity, gap = Infinity, towerGap = Infinity;
function check({ x:u, y:h, z:v }) {
  high = Math.max(high, h);
  towerGap = Math.min(towerGap, separation(u,v));
  if (inside(u,v)) return;
  const offset = Math.min(...edges.map(([a,b]) => distance(u,v,a,b)));
  assert.ok(offset < 2.01, 'outside parcel');
  if (offset > .07) {
    clearance = Math.min(clearance, h+y-heightAt(x+u,z+v));
  } else if (h < 5.2) {
    for (const [a,b,w] of paths) gap = Math.min(gap, distance(u,v,a,b)-w);
    projection = Math.max(projection, offset);
  }
}
for (const p of verts) check(p);
for (let i = 0; i < g.index.count; i++) {
  const a = verts[g.index.getX(i)], b = verts[g.index.getX(i%3 === 2 ? i-2 : i+1)];
  if (Math.min(a.y,b.y) > 7 && a.x < tx-rx-4 && b.x < tx-rx-4) continue;
  const n = Math.ceil(Math.hypot(a.x-b.x, a.z-b.z));
  for (let k = 1; k < n; k++) check(a.clone().lerp(b, k/n));
}
assert.ok(projection + .28 < .35 && gap > 2 && towerGap > 1);
assert.ok(clearance > 3.25 && clearance < 6, 'canopy and cladding clearance ' + clearance);
assert.ok(Math.abs(high-m.h) < .02);

// Sample the warm entrance transoms and the violet station screen via the actual GLB.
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
let doors = 0, glass = 0, light = 0;
for (let k = 0; k < 24; k++) {
  const t = (k+.5)/24;
  if ([4.43,4.55,4.67].some(h => {
    const [r,g,b] = face(3,t,h,night);
    return r > 106 && g > b && r > b*1.28;
  })) doors++;
  const [s,,tint] = face(3,t,33.7,day);
  if (tint > s+14) glass++;
  const [a,m,c] = face(3,t,33.7,night);
  if (c > m+20 && a > m+9) light++;
}
assert.ok(doors >= 16 && glass >= 16 && light >= 16);
// Check both door bays from the pavement. Use the geometric normal even
// with a two-sided material so a reversed soffit or return cannot pass.
for (const i of [3,9,12,14]) {
  const [[a,b],[c,d]] = edges[i];
  const width = Math.hypot(c-a,d-b), bay = width/Math.round(width/4.45);
  const across = new Vector3(c-a,0,d-b).normalize();
  const front = new Vector3(b-d,0,c-a).normalize();
  const up = new Vector3(0,1,0), down = new Vector3(0,-1,0);
  const at = (s,h,depth) => new Vector3(a,h,b).addScaledVector(across,s).addScaledVector(front,-depth);
  function probe(s,h,depth,dir,far = 2) {
    const hit = new Raycaster(at(s,h,depth),dir,0,far).intersectObjects(meshes)[0];
    if (hit) {
      const normal = hit.face.normal.clone().transformDirection(matrixWorld);
      assert.ok(normal.dot(dir) < 0, 'inward face at ' + [i,s,h,depth]);
    }
    return hit;
  }
  function grade(s) {
    const p = at(s,0,.046);
    return heightAt(x+p.x,z+p.z)-y;
  }
  const half = Math.min(.465*width,7.2), lamps = Math.round(2*half/2.2);
  for (const side of [-1,1]) {
    const s = width/2+side*.29*bay, ground = grade(s);
    const step = probe(s,ground+.32,.046,down,.5)?.point.y-ground;
    assert.ok(step > .025 && step < .135, 'threshold at ' + [i,side,step]);
    const door = probe(s,ground+1.15,1,front);
    assert.ok(Math.abs(door?.distance-.96) < .009);
    assert.ok(Math.abs(door.uv.x*day.width-(side < 0 ? 46 : 83)) < 2);
    assert.ok(Math.abs(door.uv.y*day.height-281) < 6);

    const end = width/2+side*half;
    assert.ok(Math.abs(probe(end-side*.11,5.51,2.35,front,.75)?.distance-.47) < .01);
    assert.ok(!probe(end+side*.11,5.51,2.35,front,.75));
    const inward = across.clone().multiplyScalar(-side);
    assert.ok(Math.abs(probe(end+side*.15,5.51,1,inward,.25)?.distance-.15) < .06);

    // Locate the narrow bars on either side of the centre stile. Probe the
    // exposed caps and edges independently of the handle painted on the glass.
    const left = width/2+(side < 0 ? -bay : 0);
    for (const f of [.435,.55]) {
      const bar = [];
      for (let k = -9; k <= 9; k++) {
        const t = left+f*bay+k*.01;
        if (probe(t,grade(t)+1.11,1,front)?.distance < .947) bar.push(t);
      }
      assert.ok(bar.length >= 3 && bar.length <= 7, 'handle at ' + [i,side,f]);
      const t = bar[bar.length>>1], h = grade(t);
      assert.ok(Math.abs(probe(t,h+1.11,1,front)?.distance-.937) < .006);
      assert.ok(Math.abs(probe(t,h+.45,.052,up,1)?.point.y-h-.73) < .064);
      assert.ok(Math.abs(probe(t,h+1.99,.052,down,1)?.point.y-h-1.76) < .064);
      for (const sign of [-1,1]) {
        const dir = across.clone().multiplyScalar(-sign);
        assert.ok(Math.abs(probe(t+sign*.075,h+1.11,.052,dir,.09)?.distance-.049) < .02);
      }
    }
  }
  assert.ok(Math.abs(probe(width/2,3,.12,up,4)?.point.y-5.36) < .012);
  for (let j = 0; j < lamps; j++) {
    const s = width/2+half*((2*j+1)/lamps-1);
    assert.ok(Math.abs(probe(s,3,1.15,up,4)?.point.y-5.305) < .012);
    assert.ok(Math.abs(probe(s,6.5,1.15,down)?.point.y-5.72) < .012);
  }
}
const tri = g.index.count/3, gzip = gzipSync(glb).length;
assert.ok(tri < 3400 && glb.length <= 116*1024 && gzip <= 68*1024);
assert.ok(day.width*day.height+night.width*night.height <= 327680);
console.log('[PASS] Jamsil west', { tri, bytes:glb.length, gzip, projection, clearance, gap, towerGap });
