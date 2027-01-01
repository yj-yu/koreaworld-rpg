// Hyperion is one GLB. Check all three buildings in their original
// rotated collision frames, including the DEM skirts and rooftop aerials.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { SEOUL_ORIGIN } from '../src/districts.js';
import { heightAt } from '../scripts/bake-props.mjs';

const { HYPERION_TOWERS } = JSON.parse(readFileSync('public/data/landmarks-meta.json')).specs;
const bytes = readFileSync('public/models/heroes/hyperion.glb');
const { scene, animations, parser } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
scene.updateMatrixWorld(true);
assert.ok(bytes.length < 500000);
assert.ok(parser.json.extensionsUsed.includes('EXT_meshopt_compression'));
assert.ok(!animations.length && !parser.json.textures?.length);
assert.equal(HYPERION_TOWERS.length, 3);

const frames = HYPERION_TOWERS.map(([x, z, w, d, h, dy, ry]) => {
  const c = Math.cos(ry), s = Math.sin(ry);
  return {
    world: (u, y, v) => new Vector3(x + c*u + s*v, y + dy, z - s*u + c*v),
    local: p => [(p.x-x)*c - (p.z-z)*s, p.y-dy, (p.x-x)*s + (p.z-z)*c],
    right: w/2 + 2.5, front: d/2 + 2.5, h,
    bottom: Infinity, top: -Infinity, homes: 0,
  };
});
// The store façade has its own envelope. Only the narrow top return
// crosses into the roof of the streamed seven-storey building.
const world = JSON.parse(readFileSync('public/data/world-static.json'));
const site = world.heroLandmarks.find(b => b.id === 'hyperion');
const ox = (site.lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx;
const oz = (SEOUL_ORIGIN.lat - site.lat) * SEOUL_ORIGIN.kz;
const { buildings: [store] } = decodeChunk(readFileSync('public/chunks/c_-19_8.bin'));
assert.equal(store.h, 35);
assert.equal(store.hEst, 1);
assert.equal(store.pts.length, 22);
const verts = Array.from({ length: 11 }, (_, i) => [store.pts[2*i], store.pts[2*i+1]]);
const mean = f => verts.reduce((sum, p) => sum + f(...p), 0) / verts.length;
const cx = mean(a => a), cz = mean((a, b) => b);
const far = decodeHLOD(new Uint8Array(readFileSync('public/chunks/hlod.bin')).buffer);
assert.deepEqual(far.filter(b => Math.hypot(b.cx-cx, b.cz-cz) < 1).map(b => b.h), [store.h]);
const corners = [0, 1, 6, 8, 9].map(i => [verts[i][0]-ox, verts[i][1]-oz]);
const sides = corners.map(([x, z], i) => {
  const [u, v] = corners[(i + 1) % corners.length];
  const len = Math.hypot(u - x, v - z);
  return { x, z, u, v, nx: (v - z) / len, nz: (x - u) / len };
});
// As in chunk-worker, these walls meet the roof of the actual map body.
const roof = store.h + Math.min(mean(heightAt), heightAt(cx, cz)) - world.landmarkDemY.hyperion;
let triangles = 0, calls = 0;
const eps = .02, point = new Vector3();
scene.traverse(obj => {
  if (!obj.isMesh) return;
  assert.ok(obj.geometry.attributes.color);
  calls++;
  triangles += obj.geometry.index.count/3;
  const positions = obj.geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i).applyMatrix4(obj.matrixWorld);
    const offset = Math.max(...sides.map(({ x, z, nx, nz }) =>
      (point.x - x) * nx + (point.z - z) * nz));
    if (offset >= -1.4 && offset <= 1.01) {
      assert.ok(point.y >= -1.2 - eps && point.y <= roof + .57 + eps, 'store elevation');
      assert.ok(point.y >= roof - eps || offset >= .35, 'outside the map building');
      continue;
    }
    const inside = frames.some(f => {
      const [u, y, v] = f.local(point);
      if (Math.abs(u) > f.right + eps || Math.abs(v) > f.front + eps) return false;
      f.bottom = Math.min(f.bottom, y);
      f.top = Math.max(f.top, y);
      if (y > 20 && y < f.h-10 && obj.material.emissive.r > 0) f.homes++;
      return true;
    });
    assert.ok(inside, 'geometry outside the three collision rectangles');
  }
});
assert.ok(calls <= 6 && triangles <= 35000);

for (const [index, f] of frames.entries()) {
  assert.ok(Math.abs(f.bottom + 5) < eps && Math.abs(f.top - f.h - 3) < eps);
  assert.ok(f.homes > 300, 'night windows in each tower');
  const first = (u, y, v, dx, dy, dz) => {
    const from = f.world(u, y, v);
    const direction = f.world(u+dx, y+dy, v+dz).sub(from).normalize();
    const hit = new Raycaster(from, direction, 0, 40).intersectObject(scene, true)[0];
    assert.ok(hit, 'expected a front-facing surface in tower ' + (index+1));
    return hit.distance;
  };
  for (const sign of [-1, 1]) {
    // The entire foot of the podium must match the existing rotated rectangle.
    assert.ok(Math.abs(first(sign*(f.right+3), -3, 0, -sign, 0, 0)-3) < eps);
    assert.ok(Math.abs(first(0, -3, sign*(f.front+3), 0, 0, -sign)-3) < eps);
    const front = u => first(u, 73, sign*33, 0, 0, -sign);
    assert.ok(front(.6) - front((f.right-2.5)*.53) > 2, 'folded residential bays');
  }
  assert.ok(Math.abs(first(1, f.h+6, 1, 0, -1, 0)-6) < eps, 'roof datum');
  const side = index === 0 ? -1 : 1;
  const depth = first(.35, 2.6, side*(f.front+4), 0, 0, -side);
  assert.ok(depth > 6 && depth < 6.5, 'door behind the canopy, no wall blocking it');
}
// Probe all five faces from outside and the narrow coping from above.
for (const { x, z, u, v, nx, nz } of sides) {
  for (const fraction of [.2, .5, .8]) {
    const a = x + fraction * (u - x), b = z + fraction * (v - z);
    const wall = new Raycaster(new Vector3(a + 3*nx, 6, b + 3*nz), new Vector3(-nx, 0, -nz), 0, 3);
    const hit = wall.intersectObject(scene, true)[0];
    assert.ok(hit && hit.distance >= 1.99 && hit.distance < 2.66, 'external store façade');
    const lip = new Raycaster(new Vector3(a + .37*nx, roof + 1, b + .37*nz), new Vector3(0, -1, 0), 0, 1);
    assert.ok(Math.abs(lip.intersectObject(scene, true)[0]?.distance - .43) < eps, 'roof coping');
  }
}
const { x, z, u, v, nx, nz } = sides[1];
const sign = new Raycaster(new Vector3((x+u)/2 + nx*3, 22.96, (z+v)/2 + nz*3),
  new Vector3(-nx, 0, -nz), 0, 3);
assert.equal(sign.intersectObject(scene, true)[0]?.object.material.name, 'Night_Glow_Home');
const clear = new Raycaster(new Vector3(31, roof + 2, 51), new Vector3(0, -1, 0), 0, 38);
assert.equal(clear.intersectObject(scene, true).length, 0, 'leave original map roof uncovered');
console.log('[PASS] Hyperion', { towers: frames.length, calls, triangles, bytes: bytes.length });
