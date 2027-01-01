// Check the delivered mesh against the real occupied building and street.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { PNG } from 'pngjs';
import { validateBytes } from 'gltf-validator';
import { Raycaster, Vector3 } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const bytes = path => readFileSync('public/' + path);
const read = path => JSON.parse(bytes(path + '.json'));
const id = 'kt-gwanghwamun-west', name = 'KT광화문빌딩 West';
const rows = read('data/landmarks-meta').meta.filter(e => e.id === id);
assert.equal(rows.length, 1);
const [m] = rows;
assert.equal(m.name, name);
assert.ok(m.inline && m.approxDims && m.approxFacade && !m.far);
assert.deepEqual(m.coll, [], 'retain the occupied building and its collision');
assert.ok(m.near <= 900 && m.pre <= 200 && !m.yOff);
const { landmarkDemY, heroLandmarks } = read('data/world-static');
assert.ok(!heroLandmarks.some(e => e.id === id));
assert.equal(read('i18n/en')[name], 'KT Gwanghwamun Building West');
const names = read('data/tower-names').map(row => row[7]);
assert.ok(!names.includes(name), 'no four-sided rooftop name');

const west = decodeChunk(bytes('chunks/c_-1_-2.bin'));
const east = decodeChunk(bytes('chunks/c_0_-2.bin'));
const { origin } = read('chunks/manifest');
const x = (m.lon-origin.lon)*origin.kx, z = (origin.lat-m.lat)*origin.kz;
const ground = heightAt(x, z);
assert.ok(Math.abs(ground-landmarkDemY[id]) < .01);
const points = a => Array.from({ length: a.length/2 }, (_, i) => [a[2*i], a[2*i+1]]);
const mean = (p, i) => p.reduce((s, v) => s+v[i], 0)/p.length;
const matches = west.buildings.filter(b => {
  const p = points(b.pts);
  return Math.hypot(mean(p, 0)-x, mean(p, 1)-z) < .01;
});
assert.equal(matches.length, 1);
const [tower] = matches, outline = points(tower.pts);
assert.equal(tower.h, m.h);
const edges = outline.map((p, i) => [p, outline[(i+1)%outline.length]]);
function distance(u, v, [a, b], [c, d]) {
  const dx = c-a, dz = d-b;
  const k = Math.min(1, Math.max(0, ((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz || 1)));
  return Math.hypot(u-a-k*dx, v-b-k*dz);
}
const roadSegments = [];
for (const r of [...west.roads, ...east.roads]) {
  const ps = points(r.pts);
  for (let i = 1; i < ps.length; i++) {
    if (distance(x, z, ps[i-1], ps[i]) < m.r+r.w/2+5) roadSegments.push([ps[i-1], ps[i], r.w/2]);
  }
}
assert.ok(roadSegments.length);

const glb = bytes(m.glb);
const { issues } = await validateBytes(glb);
assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues));
// This file is decoded by the landmark loader. The validator cannot
// inspect Meshopt buffers, so check the actual decompressed mesh below.
const meshes = await landmarkMeshes(m);
assert.equal(meshes.length, 1);
const [{ geometry: g, matrixWorld, material }] = meshes;
assert.ok(!Array.isArray(material) && !material.transparent && material.emissiveMap);
const verts = Array.from({ length:g.attributes.position.count }, (_, i) =>
  new Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(matrixWorld));
let gap = Infinity, high = 0, projection = 0;
function check(p) {
  const u = x+p.x, v = z+p.z;
  let inside = false;
  for (const [[ax,az],[bx,bz]] of edges) {
    if ((az>v) !== (bz>v) && u < ax+(bx-ax)*(v-az)/(bz-az)) inside = !inside;
  }
  const offset = Math.min(...edges.map(([a,b]) => distance(u, v, a, b)));
  assert.ok(!inside || offset < .004, 'facade folds into the building');
  assert.ok(offset <= .65 && p.y <= tower.h+1.36 && p.y > 0, 'outside shell or above crown');
  if (p.y < 4.9) {
    assert.ok(u < -30, 'preserve the shop windows on both ends');
    // A 28 cm half-width avatar pressed against the 35 cm movement radius.
    assert.ok(offset + .28 < .35, 'street fittings intrude into the walking corridor');
    projection = Math.max(projection, offset);
  }
  high = Math.max(high, p.y);
  for (const [a,b,w] of roadSegments) gap = Math.min(gap, distance(u,v,a,b)-w);
}
for (const pt of verts) check(pt);
// Edge samples catch a diagonal shortcut across a corner or an opening.
for (let i=0; i<g.index.count; i++) {
  const a = verts[g.index.getX(i)], b = verts[g.index.getX(i%3 === 2 ? i-2 : i+1)];
  const count = Math.ceil(Math.hypot(a.x-b.x,a.z-b.z));
  for (let k = 1; k < count; k++) check(a.clone().lerp(b, k/count));
}
assert.ok(gap > 2.5 && high > tower.h+1.32);
// The coping must bridge the air gap back to the existing parapet.
for (const [[ax,az],[bx,bz]] of edges) {
  const normal = new Vector3(bz-az, 0, ax-bx).normalize();
  const at = new Vector3((ax+bx)/2-x, tower.h+2, (az+bz)/2-z);
  const ray = new Raycaster(at.addScaledVector(normal, .08), new Vector3(0,-1,0));
  const cap = ray.intersectObjects(meshes)[0];
  assert.ok(cap && Math.abs(cap.point.y-high) < .01, 'open coping over an occupied roof');
}

// The remodelling has paired screens with offices in the middle. Shoot
// from the square, including the letters in front of the new lobby wall.
const [a,b] = edges.find(([p,q]) => p[0]<-30 && q[0]<-30);
const dir = new Vector3(a[1]-b[1], 0, b[0]-a[0]).normalize();
function sample(f, y) {
  const at = new Vector3(a[0]*f+b[0]*(1-f)-x, y, a[1]*f+b[1]*(1-f)-z);
  const hit = new Raycaster(at.addScaledVector(dir, -2), dir, 0, 2).intersectObjects(meshes)[0];
  assert.ok(hit, 'uncovered west elevation at ' + [f,y]);
  return { depth:2-hit.distance, uv:hit.uv, face:hit.face };
}
const fascia = [];
for (let j = 0; j < 50; j++) {
  const f = .01+j/50;
  const grade = heightAt(a[0]*f+b[0]*(1-f), a[1]*f+b[1]*(1-f)) - ground;
  for (const h of [grade+.01, 2.2, 8, 16, 28, 39, 63, 70]) sample(f, h);
  for (const h of [4.12, 4.84]) {
    const backing = sample(f, h);
    assert.ok(backing.depth < .065, 'storefront sign obscured');
    fascia.push(backing);
  }
}
const left = sample(.17, 22), right = sample(.83, 22), middle = sample(.49, 22);
assert.ok(left.depth > .5 && right.depth > .5 && middle.depth < .32);
const end = 20+glb.readUInt32LE(12);
const doc = JSON.parse(glb.subarray(20,end));
const pixels = doc.images.map(im => {
  const view = doc.bufferViews[im.bufferView], start = end+8+(view.byteOffset || 0);
  return PNG.sync.read(glb.subarray(start, start+view.byteLength));
});
assert.equal(pixels.length, 2);
const texels = pixels.reduce((s, img) => s+img.width*img.height, 0);
assert.ok(texels <= 65536);
const meshBytes = doc.bufferViews.reduce((n, view, i) =>
  n+(doc.images.some(im => im.bufferView === i) ? 0 : view.byteLength), 0);
const gpuEstimate = meshBytes + Math.ceil(texels*4*4/3); // RGBA with mip levels, excludes driver overhead
assert.ok(gpuEstimate < 600*1024);
function rgb({width, height, data}, {uv}) {
  const offset = 4*(Math.floor(uv.y*height)*width + Math.floor(uv.x*width));
  return data.subarray(offset, offset+3);
}
for (const image of pixels) {
  const [r,,blue] = rgb(image, left), [red,,b2] = rgb(image, right);
  assert.ok(blue > r+25 && red > b2+20, 'different scenes, also illuminated at night');
}
// Test the illuminated facades, not just the packaged atlas. An upside-down
// UV channel or a white default emissive texture can still be a valid glTF.
const light = pixels[doc.textures[doc.materials[0].emissiveTexture.index].source];
const lit = (f,y) => rgb(light, sample(f, y));
// Ten street-level names have white glyphs. Keep them off bright windows.
const colour = g.attributes.color;
const lightness = i => .21*colour.getX(i) + .72*colour.getY(i) + .07*colour.getZ(i);
for (const backing of fascia) {
  const [r, green, blue] = rgb(light, backing);
  const {a, b, c} = backing.face;
  assert.ok([a,b,c].every(i => lightness(i) < .22), 'bright fascia behind daytime lettering');
  assert.ok(.21*r + .72*green + .07*blue < 120, 'lobby lighting washes out a shop name');
}
let warm = 0, lights = 0, dark = 0;
for (let i = 0; i < 24; i++) {
  for (const y of [1.56, 2.36, 3.13, 3.93]) {
    const [r,,b] = lit(.29 + (i+.53)*.42/24, y);
    if (r > 95 && r > 1.35*b) warm++;
  }
  for (const y of [12, 13, 20, 24, 25, 31, 32]) {
    const [r,g,b] = lit(.37 + (i+.53)*.26/24, y);
    if (Math.max(r,g,b) > 90) lights++;
    if (Math.max(r,g,b) < 45) dark++;
  }
}
assert.ok(warm > 20, 'unlit entrance');
assert.ok(lights > 4 && dark > 64, 'offices between display panels lost their variation');
const tris = g.index.count/3, gzip = gzipSync(glb).length;
assert.ok(tris < 5500 && glb.length < 130*1024 && gzip < 62*1024);
console.log('[PASS] KT West', { tris, bytes:glb.length, gzip, gap, projection, high, gpuEstimate });
