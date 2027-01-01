// Yeongdeungpo Times Square shares the original Seoul building. Retain its
// polygon, lowered podium, one HLOD block, clear pavement and distinct roofs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { SEOUL_ORIGIN as origin } from '../src/districts.js';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const read = path => readFileSync('public/' + path);
const json = path => JSON.parse(read(path));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const id = 'yeongdeungpo-times-square';
const { meta, farShapes } = json('data/landmarks-meta.json');
const { heroLandmarks, landmarkDemY } = json('data/world-static.json');
const found = meta.filter(e => e.id === id);
assert.equal(found.length, 1);
const [m] = found;
assert.ok(m.inline && m.approxDims && m.approxFacade && m.far && m.near <= 1000);
assert.equal(m.h, 94.8);
assert.equal(meta.filter(e => e.glb === m.glb).length, 1);
assert.ok(!heroLandmarks.some(e => e.id === id), 'the map podium must not be excluded');
assert.ok(json('i18n/en.json')[m.name]);
const x = (m.lon-origin.lon)*origin.kx, z = (origin.lat-m.lat)*origin.kz;
assert.ok(Math.hypot(x+6544, z-5437) < .01);
assert.ok(Math.abs(landmarkDemY[id] - heightAt(x,z)) < .01);

const chunk = 'c_-14_10.bin';
const buf = read('chunks/' + chunk);
const { buildings } = decodeChunk(buf);
const podium = buildings[137];
assert.equal(podium.h, 27.6);
assert.equal(podium.pts.length, 164);
let pos = 20;
for (let i = 0; i < 137; i++) pos += 6 + 4*buf.readUInt16LE(pos+4);
// Hash only the flags, classification and ring, independent of neighbours.
assert.equal(hash(buf.subarray(pos+2, pos+6+2*podium.pts.length)),
  '1f17ac10ea5cc07eb38bd934bc80a650140a7c6e9ed511f0947b1c5e4c32ea3d');
const footprint = ({pts}) => Array.from({ length: pts.length/2 }, (_,i) =>
  [pts[2*i]-x, pts[2*i+1]-z]);
const ring = footprint(podium);
const entry = footprint(buildings[153]);
const pavilionIds = [138,147,146,148,157];
const kiosks = pavilionIds.map(i => {
  assert.equal(buildings[i].h,3.5);
  return footprint(buildings[i]);
});
assert.equal(buildings[153].h, 7);
assert.deepEqual(entry.slice(0,4), ring.slice(58,62).reverse());
assert.deepEqual(entry.slice(4).map(p => p.map(v => Math.round(v*10)/10)), [[22.3,-28.3],[34.6,-33.3]]);
const arch = json('data/arch-map/index.json').chunks[chunk];
assert.equal(arch.chunkSha256, hash(buf));
assert.equal(arch.count, buildings.length);
const inst = read('data/arch-inst/-14_10.bin');
assert.equal(inst.toString('hex', 16, 48), hash(buf));
for (let i = 48; i < inst.length; i += 28) assert.ok(![137,153,...pavilionIds].includes(inst.readUInt16LE(i+26)));
const { activation, instanceData } = json('data/building-archetypes.json');
assert.equal(activation.combined, instanceData.records);
assert.equal(instanceData.bytes, instanceData.files*48 + instanceData.records*28);
const hlod = read('chunks/hlod.bin');
const heights = [];
for (let i = 12; i < hlod.length; i += 24) {
  if (Math.hypot(hlod.readFloatLE(i)-x, hlod.readFloatLE(i+4)-z) < .5) {
    heights.push(Math.round(hlod.readFloatLE(i+16)*10)/10);
  }
}
assert.deepEqual(heights, [podium.h]);

// Signed distance from the existing map wall. The extra height volumes must
// stay behind it even at the recessed entrances and the chamfered corners.
function clearance(u,v,walls=ring) {
  let inside = false, min = Infinity;
  for (let i = 0; i < walls.length; i++) {
    const [a,b] = walls[i], [c,d] = walls[(i+1)%walls.length];
    const dx = c-a, dz = d-b;
    if ((v < b) !== (v < d) && u < a+(v-b)*dx/dz) inside = !inside;
    const t = Math.max(0,Math.min(1, ((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz)));
    min = Math.min(min, (u-a-t*dx)**2 + (v-b-t*dz)**2);
  }
  return (inside ? 1 : -1) * Math.sqrt(min);
}
function withinPodium(points) {
  for (let i = 0; i < points.length; i++) {
    const [a,b] = points[i], [c,d] = points[(i+1)%points.length];
    // Every point on the edge lies at most 12.5 cm from a sample.
    const steps = Math.ceil(4*Math.hypot(c-a,d-b));
    assert.ok(steps > 0);
    for (let j = 0; j < steps; j++) {
      assert.ok(clearance(a+(c-a)*j/steps, b+(d-b)*j/steps) > .13);
    }
  }
}
assert.equal(m.coll.length, 7);
assert.ok(JSON.stringify(m.coll).length <= 1500);
for (const part of m.coll) {
  assert.ok(!part.ry && part.h > podium.h && part.h <= m.h);
  withinPodium(part.pts);
}
assert.equal(farShapes[id].length, 8);
for (const [op,u,y,v,w,h,d,r] of farShapes[id]) {
  if (op === 'b') {
    assert.ok(y <= 0 && y+h <= m.h+.01);
    const c = Math.cos(r), s = Math.sin(r);
    withinPodium([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) =>
      [u+(i*c*w+j*s*d)/2, v+(-i*s*w+j*c*d)/2]));
  } else {
    assert.equal(op,'f');
    assert.ok(clearance(u,v) > Math.max(w,h,d,r));
  }
}

// The only texture is a small, embedded lighting atlas. Decode real vertex
// buffers with the game loader, including all meshopt quantization transforms.
const b = read(m.glb);
assert.ok(b.length < 600000);
const end = 20+b.readUInt32LE(12);
const doc = JSON.parse(b.toString('utf8',20,end));
assert.ok(doc.extensionsUsed.includes('EXT_meshopt_compression'));
assert.equal(doc.images.length, 1);
assert.equal(doc.textures.length, 1);
const [image] = doc.images;
assert.equal(image.mimeType, 'image/png');
assert.ok(!image.uri);
const view = doc.bufferViews[image.bufferView];
assert.equal(view.buffer, 0);
const png = end+8+(view.byteOffset || 0);
assert.equal(b.toString('ascii',png+1,png+4),'PNG');
assert.deepEqual([b.readUInt32BE(png+16),b.readUInt32BE(png+20)], [256,256]);
const meshes = await landmarkMeshes(m);
assert.equal(meshes.length, 4);
assert.equal(meshes.filter(o => o.material.emissiveMap).length, 1);
let tris = 0, top = 0, low = 0, projection = 0, paving = 0, shade = 0;
let highestTile = 0, lenses = 0;
const floor = (u,v) => heightAt(u+x,v+z)-landmarkDemY[id];
function onPaving(p) {
  if (p.x < -56.01 || p.x > -.99 || p.z < -52.01 || p.z > -6.99) return false;
  const dy = p.y - floor(p.x,p.z);
  return dy > .017 && dy < .066;
}
function kiosk(p) {
  if (p.x < -15 || p.x > 4.4 || p.z < -36.4 || p.z > -17.2 || p.y > 4.84 || p.y < -.19) return -1;
  return kiosks.findIndex(poly=>clearance(p.x,p.z,poly) > -.13);
}
const point = new Vector3();
for (const mesh of meshes) {
  const { geometry:g, material } = mesh;
  assert.ok(g.index && g.attributes.color && !Array.isArray(material) && !material.transparent);
  tris += g.index.count/3;
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (let j = 0; j < g.index.count; j += 3) {
    a.fromBufferAttribute(g.attributes.position,g.index.getX(j));
    b.fromBufferAttribute(g.attributes.position,g.index.getX(j+1));
    c.fromBufferAttribute(g.attributes.position,g.index.getX(j+2));
    a.applyMatrix4(mesh.matrixWorld);
    b.applyMatrix4(mesh.matrixWorld);
    c.applyMatrix4(mesh.matrixWorld);
    const normal = b.clone().sub(a).cross(c.clone().sub(a));
    assert.ok(normal.lengthSq() > 0, 'collapsed triangle after packing');
    if (onPaving(a) && onPaving(b) && onPaving(c)) {
      const centre = new Vector3().add(a).add(b).add(c).multiplyScalar(1/3);
      // Tiles must follow the exact terrain triangle, including the sloping
      // north edge. No step, no floating skirts, no new vertical collision.
      assert.ok(onPaving(centre));
      assert.ok(normal.y/normal.length() > .95);
      if (material.emissiveMap && normal.length() < .1) lenses++;
      for (const v of [a,b,c,centre]) {
        highestTile = Math.max(highestTile, v.y-floor(v.x,v.z));
      }
      paving++;
    } else if (Math.min(a.y,b.y,c.y) < 4.85) {
      // Cladding cannot bridge the pedestrian space between buildings.
      assert.equal(kiosk(a),kiosk(b));
      assert.equal(kiosk(b),kiosk(c));
    }
  }
  if (material.emissiveMap) assert.ok(g.attributes.uv && material.emissive.getHex() && m.emissiveNight > 0);
  for (let i = 0; i < g.attributes.position.count; i++) {
    point.fromBufferAttribute(g.attributes.position,i).applyMatrix4(mesh.matrixWorld);
    top = Math.max(top, point.y);
    if (point.y < 4.85) {
      if (onPaving(point)) continue;
      if (kiosk(point) >= 0) { shade++; continue; }
      projection = Math.max(projection, Math.min(Math.abs(clearance(point.x,point.z)),
        Math.abs(clearance(point.x,point.z,entry))));
      low++;
    }
  }
}
assert.ok(tris < 36000);
assert.ok(Math.abs(top-m.h) < .02);
assert.ok(low > 0 && projection < .5, 'pavement must stay clear');

assert.equal(lenses,88); // 44 blue inlays
assert.ok(paving >= 360 && highestTile < .066 && shade > 300);
for (const [i,poly] of kiosks.entries()) {
  const avg = axis => poly.reduce((s,p)=>s+p[axis],0)/poly.length;
  const ray = new Raycaster(new Vector3(avg(0),6,avg(1)),new Vector3(0,-1,0));
  const [hit] = ray.intersectObjects(meshes,false);
  assert.ok(hit && hit.point.y > 3.7 && hit.point.y < 4.85, 'pavilion ' + pavilionIds[i]);
}
const signs = json('chunks/s_-14_10.json');
for (const [u,v] of signs) assert.ok(kiosks.every(poly=>clearance(u-x,v-z,poly)<-.25));

// Confirm that the office towers, hotel, cinema, retail block, department
// store and central skylight all have their own silhouettes.
for (const [u,v,roof] of [[-86.9,4.8,94.8],[-40.7,92.1,86.1],[19.6,-3.5,67.2],[-99.8,66.6,43.6],
  [28.6,32.2,36.5],[111,-15,46.3],[-42.5,9.9,39.6]]) {
  const ray = new Raycaster(new Vector3(u,120,v),new Vector3(0,-1,0));
  const [hit] = ray.intersectObjects(meshes,false);
  assert.ok(hit && Math.abs(hit.point.y-roof) < .85, 'roof at ' + [u,v]);
}

// At the hotel, shopping concourse and rounded atrium, cast up from the
// existing DEM beneath the canopy. The original baked canopy at #57 stays.
for (const edge of [11,17,23,45,60,64]) {
  // The 7 m entrance volume shares three walls with #137. Sample from its
  // outer street face, never from the shared seam inside the building.
  const [a,b] = edge === 60 ? entry[4] : ring[edge];
  const [c,d] = edge === 60 ? entry[5] : ring[edge+1];
  const length = Math.hypot(a-c,b-d);
  const center = edge === 11 ? 64.6 : edge === 17 || edge === 23 ? .584*length : length/2;
  for (const offset of [-.7,0,.7]) {
    const u = c+((a-c)*(center+offset)-(b-d)*1.47)/length;
    const v = d+((b-d)*(center+offset)+(a-c)*1.47)/length;
    assert.ok(clearance(u,v) < -1.25 && clearance(u,v,entry) < -1.25);
    const ground = heightAt(x+u,z+v)-landmarkDemY[id];
    const ray = new Raycaster(new Vector3(u,ground,v),new Vector3(0,1,0));
    const [hit] = ray.intersectObjects(meshes,false);
    assert.ok(hit && hit.distance > 4.75 && hit.distance < 6.5, 'canopy at edge ' + edge);
  }
}
const [a,b0] = ring[57], [c,d] = ring[58];
const files = json('data/rooftop-props-meta.json').files;
const props = json('chunks/bake_-7_5.json');
assert.equal(props.filter(([i,u,,v]) => files[i] === 'villa-stair-entry' &&
  Math.hypot(x+(entry[4][0]+entry[5][0])/2-u,z+(entry[4][1]+entry[5][1])/2-v) < .15).length,1);
const canopies = props.filter(([i,u,,v]) =>
  files[i] === 'building-glass-canopy' && Math.hypot(x+(a+c)/2-u,z+(b0+d)/2-v) < .15);
assert.equal(canopies.length, 1);
const [[,cx,cy,cz,yaw]] = canopies;
const base = new Vector3(cx-x+1.5*Math.sin(yaw),cy-landmarkDemY[id],cz-z+1.5*Math.cos(yaw));
assert.ok(clearance(base.x,base.z) < -1.2);
assert.equal(new Raycaster(base,new Vector3(0,1,0),0,8).intersectObjects(meshes,false).length,0,
  'do not duplicate the retained glass canopy');

console.log(id, meshes.length, 'draws,', tris, 'triangles,', b.length, 'bytes, low projection', projection.toFixed(3), 'm,', paving, 'paving triangles, max height', highestTile.toFixed(3), 'm');
