// Both blocks in the terminal's unrotated frame, in metres.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { Ray, Vector3 } from 'three';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const { meta, farShapes } = JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url)));
const terminal = meta.find(m => m.id === 'express-bus-terminal');
const bytes = statSync(new URL('../public/' + terminal.glb, import.meta.url)).size;
assert.ok(bytes < 1.5 * 1024 ** 2, 'terminal GLB exceeds 1.5 MiB');
const meshes = await landmarkMeshes({ ...terminal, ry: 0 });
assert.equal(meshes.length, 6, 'six shared material draws');
const west = [], east = [];
let hotel = -Infinity, station = -Infinity;
for (const { geometry, matrixWorld, material } of meshes) {
  assert.ok(!Array.isArray(material) && !material.map);
  const pos = geometry.attributes.position;
  const points = Array.from({ length: pos.count }, (_, i) =>
    new Vector3().fromBufferAttribute(pos, i).applyMatrix4(matrixWorld));
  const index = geometry.index.array;
  for (let i = 0; i < index.length; i += 3) {
    const a = points[index[i]], b = points[index[i + 1]], c = points[index[i + 2]];
    assert.ok(new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).lengthSq() > 1e-18,
      'triangle collapsed after quantization');
    const top = Math.max(a.y, b.y, c.y);
    // Even an overhang with all three vertices outside the street can span it.
    const side = Math.max(a.x, b.x, c.x) <= -19 ? west : east;
    if (side === east) assert.ok(Math.min(a.x, b.x, c.x) >= 34, 'Central Avenue obstructed');
    if (side === west) hotel = Math.max(hotel, top);
    else station = Math.max(station, top);
    side.push({ a, b, c, material, top, bottom: Math.min(a.y, b.y, c.y) });
  }
}
const triangles = west.length + east.length;
assert.ok(triangles < 50000, 'terminal triangle budget');
assert.ok(Math.abs(hotel - 144.5) < .05 && Math.abs(station - 50.6) < .05, 'roof heights');

// The tower must stay on the south end even when the detailed model unloads.
const tower = farShapes[terminal.id].filter(shape => shape[2] >= 44);
assert.equal(tower.length, 2);
for (const [, x, , z] of tower) {
  const c = Math.cos(terminal.ry), s = Math.sin(terminal.ry);
  assert.ok(Math.hypot(x*c-z*s+52.8, x*s+z*c-65) < .02, 'distant hotel changed ends');
}

// At foot level the old granite skirt used to cover every door up to 2.5 m.
for (const dir of [-1, 1]) {
  const hit = new Vector3();
  const ray = new Ray(new Vector3(63+dir*32, .91, -14.6), new Vector3(-dir, 0, 0));
  let nearest = Infinity, face;
  for (const {a,b,c,material} of east) {
    if (ray.intersectTriangle(a,b,c,true,hit) && hit.distanceTo(ray.origin) < nearest) {
      nearest = hit.distanceTo(ray.origin);
      face = material.name;
    }
  }
  assert.equal(face, 'EBT_Dark_Bronze_Glass', 'entrance blocked by plinth');
}

// Count changes in the nearest visible surface. Subdividing flat panels or
// burying trim behind window glass cannot increase the count.
function scan(side, { y, z, start, end }) {
  // West entry faces Central Avenue, east elevation faces the bus bays.
  const ray = new Ray(new Vector3(side === west ? 0 : 120, y, z), new Vector3(-1, 0, 0));
  const hit = new Vector3();
  const row = y !== undefined ? side.filter(f => f.bottom <= y && f.top >= y)
    : side.filter(({ a, b, c }) => Math.min(a.z, b.z, c.z) <= z && Math.max(a.z, b.z, c.z) >= z);
  let changes = 0, previous, depth;
  for (let i = start * 10; i < end * 10; i++) {
    ray.origin[y === undefined ? 'y' : 'z'] = i / 10 + .037;
    let distance = Infinity, surface;
    for (const { a, b, c, material } of row) {
      if (ray.intersectTriangle(a, b, c, true, hit) && ray.origin.x - hit.x < distance) {
        distance = ray.origin.x - hit.x;
        surface = material;
      }
    }
    assert.ok(surface, `facade gap at y=${ray.origin.y}, z=${ray.origin.z}`);
    if (previous && (previous !== surface || Math.abs(depth - distance) > .025)) changes++;
    previous = surface;
    depth = distance;
  }
  return changes;
}

// Before the detail pass there were at most 28 visible changes across the
// lobby rows, 26 along the original hotel shaft and 18 up the bus terminal.
// The hotel now stands on the southern podium, so scan positive Z there.
for (const [name, side] of [['Central City', west], ['Gyeongbu terminal', east]]) {
  const lobby = [4.8, 6.2, 8.3, 10.9].map(y => scan(side, { y, start: -80, end: 55 }));
  const upper = (side === west ? [45, 55, 68] : [-56, -12, 27]).map(z =>
    scan(side, { z, start: side === west ? 45 : 15, end: side === west ? 116 : 46 }));
  assert.ok(lobby.filter(n => n >= 70).length >= 2, `${name} entrance detail lost: ${lobby}`);
  const minimum = side === west ? 45 : 23;
  assert.ok(upper.filter(n => n >= minimum).length >= 2, `${name} upper facade detail lost: ${upper}`);
}
console.log('[PASS] Express Bus Terminal facades, street clearance and roof heights', { triangles, bytes });
