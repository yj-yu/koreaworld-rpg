import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { SEOUL_ORIGIN, heroLandmarkExclusion, heroLandmarkHitsBuilding } from '../src/districts.js';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';

const id = '63-building';
const old = globalThis.fetch;
globalThis.fetch = async url => new Response(fs.readFileSync('public/' + url));
const { LandmarkAssembler, SEOUL_TOP15_META } = await import('../src/landmarks/index.js');
globalThis.fetch = old;
const far = new LandmarkAssembler();
const meta = SEOUL_TOP15_META.find(m => m.id === id);
assert.ok(meta.far);
const meshes = await landmarkMeshes(meta);
const near = meshes.map(m => {
  const a = m.geometry.attributes.position, index = m.geometry.index;
  const pos = [], p = new Vector3();
  for (let i = 0; i < (index || a).count; i++) {
    p.fromBufferAttribute(a, index ? index.getX(i) : i).applyMatrix4(m.matrixWorld);
    pos.push(p.x, p.y, p.z);
  }
  return pos;
});
assert.deepEqual(meta.coll, [[-27,27,-16.5,16.5,249.6,.669],[-64,-33.5,-77,66,19.3,.669]]);
const shapes = JSON.parse(fs.readFileSync('public/data/landmarks-meta.json')).farShapes[id];
for (const [op, ...args] of shapes) {
  assert.equal(op, 'f');
  far.frustum('glass', ...args);
}

// Inspect the emitted mesh in the collision frame, including the far silhouette.
const angle = meta.coll[0][5], c = Math.cos(angle), s = Math.sin(angle);
function profile(buckets, limit, draws) {
  assert.equal(buckets.length, draws);
  const out = [];
  for (const pos of buckets) {
    assert.ok(pos.every(Number.isFinite));
    for (let i = 0; i < pos.length; i += 3) {
      const [x, y, z] = pos.slice(i, i + 3);
      out.push({x: c*x-s*z, y, z: s*x+c*z});
    }
  }
  assert.ok(out.length / 3 <= limit, 'triangle budget');
  assert.equal(Math.max(...out.map(p => p.y)), 274);
  assert.ok(out.some(p => Math.fround(p.y) === Math.fround(249.6) && p.x < -25), 'roof under mast');
  assert.ok(out.filter(p => p.y > 270).every(p => Math.abs(p.x-21) < 1 && Math.abs(p.z) < 1));
  console.log(id, out.length / 3, 'triangles,', draws, 'buckets');
  return (y, depth) => {
    for (const x of [-26, 26]) for (const z of [-depth, depth]) {
      assert.ok(out.some(p => Math.hypot(p.x-x, p.y-y, p.z-z) < .01), 'missing corner at ' + [x,y,z]);
    }
  };
}
const nearSection = profile(near, 4600, 4);
nearSection(8, 16);
nearSection(104, 12.6 + 3.4 * (1 - 96/152)**1.35);
nearSection(232, 12.6);
const buckets = Object.values(far.b).filter(b => b.pos.length);
for (const { nor, uv, col } of buckets) assert.ok([nor, uv, col].every(a => a.every(Number.isFinite)));
const farSection = profile(buckets.map(b => b.pos), 56, 1);
farSection(-6, 16);
farSection(249.6, 12.6);

// The two doorways face different ground levels. Inspect every tread and
// the shared edge with the terrain, in the same frame as the collision box.
const ox = (meta.lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx;
const oz = (SEOUL_ORIGIN.lat - meta.lat) * SEOUL_ORIGIN.kz;
const anchor = heightAt(ox, oz);
const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 10);
for (const side of [-1, 1]) {
  const north = side < 0;
  for (let x = -6; x <= 6; x += .5) {
    if (x === 0) continue;
    const ground = z => heightAt(ox + c*x + s*z, oz + c*z - s*x) - anchor;
    let y = ground(side * 16.5);
    for (let j = 0; j < (north ? 2 : 8); j++) {
      const z = side * (16.36 - .30*j);
      ray.ray.origin.set(c*x + s*z, 3.5, c*z - s*x);
      const tread = ray.intersectObjects(meshes, false)[0]?.point.y;
      assert.ok(Number.isFinite(tread), 'missing step ' + [x,z]);
      assert.ok(Math.abs(tread - ((north ? .28 : -.08) + .16*j)) < .003);
      const next = Math.max(tread, ground(z));
      assert.ok(Math.abs(next - y) <= .171, 'stair edge above grade ' + [x,z,next-y]);
      y = next;
    }
    assert.ok(Math.abs(y - (north ? .44 : 1.04)) < .003, 'landing above terrain');
  }
}

// The old low block under the real tower has to disappear. Keep the
// neighbouring entrance building and leave a clear passage beside it.
assert.deepEqual([meta.lat,meta.lon],[37.519811,126.940283]);
assert.ok(Math.abs(WORLD_STATIC.landmarkDemY[id]-anchor)<.01);
const bounds = heroLandmarkExclusion(meta, () => ox, () => oz);
const tile = decodeChunk(new Uint8Array(fs.readFileSync('public/chunks/c_-7_10.bin')).buffer);
let nextDoor = false;
for (const {pts,h} of tile.buildings) {
  if (isHiddenFootprint(pts)) continue;
  let x = 0, z = 0;
  for (let i = 0; i < pts.length; i += 2) {
    x += pts[i]; z += pts[i+1];
  }
  x *= 2/pts.length; z *= 2/pts.length;
  assert.ok(!heroLandmarkHitsBuilding(bounds,pts,x,z),'duplicate under landmark');
  if (Math.abs(h-14.4)<.05 && Math.hypot(x-ox,z-oz)<33) {
    const edge = Math.max(...Array.from({length:pts.length/2}, (_,i) =>
      s*(pts[2*i]-ox) + c*(pts[2*i+1]-oz)));
    assert.ok(edge < -18.5 && edge > -20, 'west passage');
    nextDoor = true;
  }
}
assert.ok(nextDoor, 'retained neighbouring storefront');

// A collapsed proxy retains its stable index. The worker must generate
// no collider for it, but the next building still needs a solid wall.
const buried = tile.buildings.find(({pts,h}) => h === 12 && isHiddenFootprint(pts) &&
  heroLandmarkHitsBuilding(bounds,pts,pts[0],pts[1]));
assert.ok(buried, 'missing original tower parcel');
const [px,pz] = buried.pts;
const chunkOf = await createRealChunkReader();
const {coll} = chunkOf(-7,10);
assert.ok(!coll.some(c => c.bx===px && c.bz===pz), 'collision at collapsed point');
assert.ok(coll.some(c => c.bx !== undefined && Math.hypot(c.bx-px,c.bz-pz)<52), 'neighbour collision');

// Exercise the actual conflict report. Keep a second, solid building
// inside the same exclusion. Even a tiny visible footprint must fail.
const tmp = fs.mkdtempSync(join(tmpdir(),'seoul-tower-audit-'));
try {
  const chunks = join(tmp,'public/chunks');
  fs.mkdirSync(chunks,{recursive:true});
  fs.mkdirSync(join(tmp,'public/data'));
  fs.writeFileSync(join(tmp,'public/data/seoul-community-props.json'),'[]');
  const file = 'c_-7_10.bin';
  fs.writeFileSync(join(chunks,'manifest.json'),JSON.stringify({chunks:{'-7,10':{file,tx:-7,tz:10}}}));
  const solid = {h:12,pts:[ox-2,oz-2,ox+2,oz-2,ox+2,oz+2,ox-2,oz+2]};
  fs.writeFileSync(join(chunks,file),new Uint8Array(encodeChunk(-7,10,[buried,solid],[])));
  const probe = spawnSync(process.execPath,[fileURLToPath(new URL('../scripts/audit-conflicts.mjs',import.meta.url))],
    {cwd:tmp,encoding:'utf8'});
  assert.equal(probe.status,1,probe.stderr);
  const report = JSON.parse(fs.readFileSync(join(tmp,'audit/conflicts.json'),'utf8'));
  assert.deepEqual(report.list.lmc.map(b=>[b.building,b.landmark]),[[1,id]]);
} finally {
  fs.rmSync(tmp,{recursive:true,force:true});
}

// Cover all approaches in the host tile, including pedestrian ways. At
// most one metre between samples, so add half a metre to the half width.
for (const {pts,w} of tile.roads) {
  for (let i = 2; i < pts.length; i += 2) {
    const ax = pts[i-2]-ox, az = pts[i-1]-oz;
    const dx = pts[i]-pts[i-2], dz = pts[i+1]-pts[i-1];
    const n = Math.max(1, Math.ceil(Math.hypot(dx,dz)));
    for (let j = 0; j <= n; j++) {
      const x = ax + dx*j/n, z = az + dz*j/n;
      const u = Math.max(0, Math.abs(c*x-s*z)-27);
      const v = Math.max(0, Math.abs(s*x+c*z)-16.5);
      assert.ok(Math.hypot(u,v) > w/2+.5, 'road inside 63 Building collision');
    }
  }
}
const awning = JSON.parse(fs.readFileSync('public/chunks/bake_-4_5.json'))
  .find(([key,x,,z]) => key===5 && Math.hypot(x-ox,z-oz)<30);
const dx = awning[1]-ox, dz = awning[3]-oz;
assert.ok(Math.abs(c*dx-s*dz-25.8)<.10 && Math.abs(s*dx+c*dz-2.565)<.15, 'awning at the window');

// Exercise the shipped GLB and its two UV sets in the same local frame.
const glb = fs.readFileSync('public/' + meta.glb);
const size = glb.readUInt32LE(12);
const json = JSON.parse(glb.subarray(20, 20 + size));
assert.equal(json.images.length, 1);
assert.ok(glb.length <= 160 * 1024, '63 Building transfer budget');
const image = json.bufferViews[json.images[0].bufferView];
const start = 28 + size + (image.byteOffset || 0);
const {data, width, height} = PNG.sync.read(glb.subarray(start, start + image.byteLength));
assert.ok(width <= 1024 && height <= 1024, 'single 1K atlas');
function sample(uv) {
  const u = Math.floor(uv.x * width), v = Math.floor(uv.y * height);
  const i = (v * width + u) * 4;
  return [...data.subarray(i, i + 3)];
}
function light(hit) {
  assert.equal(hit.object.material.emissiveMap?.channel, 1);
  return sample(hit.uv1);
}
const sight = new Raycaster(new Vector3(), new Vector3(), 0, 32);
function look(x, y, z, dx = 0, dz = 1, objects = meshes) {
  sight.ray.origin.set(c*x+s*z, y, c*z-s*x);
  sight.ray.direction.set(c*dx+s*dz, 0, c*dz-s*dx);
  return sight.intersectObjects(objects, false)[0];
}

// The spine sits between raised jambs. The mast is open even along
// its centre line, but there must still be diagonal braces and a red tip.
for (const side of [-1, 1]) {
  const recess = look(side*29, 151, 0, -side, 0).distance;
  const lips = [-1.66, 1.66].map(z => look(side*29, 151, z, -side, 0).distance);
  assert.ok(lips.every(d => recess - d > .45), 'recessed service core');
}
let bars = 0;
for (let i = 0; i < 100; i++) if (look(21.06, 250 + .185*i, -3)) bars++;
assert.ok(bars > 10 && bars < 60, 'open lattice under the aerial');
const [red,green] = light(look(21,273.8,-3));
assert.ok(red > 150 && red > 2*green, 'red obstruction light');
const flight = [];
for (let j = 0; j < 8; j++) {
  const z = 16.36 - .30*j;
  ray.ray.origin.set(c+s*z, 3.5, c*z-s);
  flight.push(light(ray.intersectObjects(meshes, false)[0])[0]);
}
assert.ok(flight[7] > 90 && flight[7] > 2*flight[0], 'warm spill under the canopy');

// Avoid two surfaces competing for depth on the long river view. The
// opaque shadow caster must not sit just behind the outward face.
const shell = meshes.filter(m => !m.material.emissiveMap);
for (const side of [-1, 1]) for (const y of [24, 56, 120, 152, 200]) {
  const glass = look(4, y, side*20, 0, -side);
  const back = look(4, y, side*20, 0, -side, shell);
  assert.ok(glass.object.material.emissiveMap && (!back || back.distance > glass.distance+1));
}

// Scan real panes, with the spacing derived from the 52 m face and
// 4 m floors. Adjacent bays share a ceiling, other floors stay dark.
const curtain = [look(4,120,-20).object];
let shared = 0, empty = 0;
for (let floor = 0; floor < 56; floor++) {
  let run = 0, longest = 0;
  for (let col = 0; col < 36; col++) {
    const x = (col + .5)*52/36 - 26;
    const hit = look(x, 10.43 + 4*floor, -20, 0, 1, curtain);
    run = Math.max(...light(hit)) > 151 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  if (longest >= 9) shared++;
  if (longest === 0) empty++;
}
assert.ok(shared >= 14 && empty >= 4, 'office bays should read as groups with complete dark floors');

// The passage is open under the link. Sample near the recessed panes,
// beyond both collision limits, so a shorter floating roof cannot pass.
const up = new Raycaster(new Vector3(), new Vector3(0, 1, 0), 0, 10);
function soffit(x, z) {
  up.ray.origin.set(c*x+s*z, 3.5, c*z-s*x);
  return up.intersectObjects(meshes, false)[0];
}
for (const x of [-33.8, -30.25, -25.95]) {
  for (const z of [-4, -2, 0, 2, 4]) {
    assert.ok(Math.abs(soffit(x, z)?.point.y - 6.6) < .01, 'link ends before the glass');
  }
  for (const z of [-4.36, -1.45, 1.45, 4.36]) {
    const strip = soffit(x, z);
    const [red,,blue] = light(strip);
    assert.ok(red > 170 && red > blue+35, 'warm light under the link');
    for (const dz of [-.09, .09]) {
      const v = z+dz;
      const ground = heightAt(ox+c*x+s*v, oz+c*v-s*x)-anchor;
      const edge = soffit(x, v).point.y;
      assert.ok(edge < strip.point.y-.02 && edge-ground > 3.4, 'recess and headroom');
    }
  }
}

// The museum has a softly backlit skin over the shop windows. Probe
// both courses, the physical concavity at the corners and centre, and
// the full 143 m run. The tower must not show through the folded ends.
for (let i = 0; i < 104; i++) {
  const pane = f => look(-67, i%2 ? 10 : 16, -77 + (i+f)*1.375, 1, 0);
  const centre = pane(.5), rim = pane(.01);
  const day = sample(centre.uv), glow = light(centre);
  assert.ok(Math.min(...day) > 170 && Math.max(...day)-Math.min(...day) < 30, 'frosted glass');
  assert.ok(Math.min(...glow) > 60 && Math.max(...glow) < 130, 'diffuse backlight');
  assert.ok(day[0] > sample(rim.uv)[0]+30 && glow[0] > light(rim)[0]+15, 'panel joint');
  if ([0, 1, 50, 51, 52, 53, 102, 103].includes(i)) {
    const sag = .8 - Math.sqrt(.8**2 - (1.375/2)**2);
    assert.ok(Math.abs(centre.distance-rim.distance-sag) < .025, 'concave glass section');
  }
}
for (const [z, sz] of [[-77,-1], [66,1]]) {
  assert.ok(Math.min(...light(look(-62, 12, z+sz*3, 0, -sz))) > 60, 'illuminated return');
  for (const [x, sx] of [[-64,-1], [-33.5,1]]) {
    const corner = look(x+sx*2, 12, z+sz*2, -sx/Math.SQRT2, -sz/Math.SQRT2);
    assert.ok(Math.abs(corner?.distance-1.91*Math.SQRT2) < .01, 'open annex corner');
  }
}
console.log('[PASS] 63 Building facade width, curved sides, roof, mast, distant alignment, museum and covered passage');
