// node tests/wolmi-line.mjs
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { surfaces } from '../public/coast/assemble.js';
import { cellOf, inPoly, near, nearRail, segD, xz as project } from '../scripts/lib/korea-cells.mjs';
import { lcAt } from '../scripts/lib/korea-landcover.mjs';
import { way, piers } from '../public/coast/wolmi-way.js';
import { build, samples } from '../public/coast/wolmi-line.js';

const xz = (lat, lon) => project(lon, lat);
const centers = [[37.4769392, 126.6114356, 503], [37.4766217, 126.6018494, 397],
  [37.4722243, 126.5989266, 445], [37.4718970, 126.6047035, 504]];
const path = way.map(([a, b]) => xz((374700000 + a) / 1e7, (1266000000 + b) / 1e7));
const dist = ([x, z], [a, b]) => Math.hypot(x - a, z - b);
assert.equal(way.length, 282);
const length = path.slice(1).reduce((s, p, k) => s + dist(p, path[k]), 0);
assert.ok(Math.abs(length - 6088.9068) < .01);
assert.equal(piers.length, 177);
const stationNodes = [1, 42, 87, 145, 226, 280];
assert.deepEqual(stationNodes.map(i => way[i]), [
  [54554, 165564], [63920, 60778], [73640, -7849], [3400, -26247], [62968, 61090], [54178, 165415]
]);
const stage = xz(37.471793, 126.595781);
const excluded = new Set();
for (const [tx, tz, id, h] of [[-64, 20, 89, 29.5], [-67, 19, 86, 11], [-68, 21, 3, 9.5], [-66, 20, 0, 23.5], [-66, 20, 1, 17.5]]) {
  const c = cellOf(tx, tz);
  assert.equal(c.bm[id][1], h);
  excluded.add(c.b[id]);
}
const existing = cellOf(-66, 20).b[1];
assert.ok(inPoly(...path[42], existing) && inPoly(...path[226], existing));
const water = [];
function checkGround(s) {
  const x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2;
  const radius = Math.max(...s.pts.map(p => dist(p, [x, z])));
  assert.ok(dist([x, z], stage) > 25 || x - radius > stage[0] + 4);
  assert.ok(!nearRail([[x, z]], radius + 2));
  if (lcAt(x, z) === 13) {
    water.push([x, z]);
    assert.ok(x < -33540 && z > 10105 && z < 10530 && s.bottom <= -.9);
  }
  const crosses = near(x, z, c => {
    for (const P of c.b) if (!excluded.has(P)) {
      if (inPoly(x, z, P)) return true;
      for (let j = 0, k = P.length - 2; j < P.length; k = j, j += 2)
        if (segD(x, z, P[k], P[k + 1], P[j], P[j + 1]) <= radius + .35) return true;
    }
    for (const [width, P] of c.r) for (let j = 2; j < P.length; j += 2)
      if (segD(x, z, P[j - 2], P[j - 1], P[j], P[j + 1]) <= width + radius + .35) return true;
    return false;
  });
  assert.equal(crosses, false, 'Ground collision at ' + [x, z]);
}

function run(section, terrain) {
  const [lat, lon, r] = centers[section], [x, z] = xz(lat, lon);
  const coords = samples({ section, xz });
  assert.ok(coords.length <= 90);
  assert.ok(coords.every(p => dist([x, z], p) < r + 35));
  let index = 0;
  function height(a, b) {
    assert.deepEqual([a, b], coords[index++], 'Unexpected request outside the terrain samples');
    return terrain(a, b);
  }
  const { mesh, solids } = build({ THREE, x, z, section, xz, height });
  assert.equal(index, coords.length);
  const g = mesh.geometry, a = g.attributes;
  assert.equal(mesh.children.length, 0);
  assert.ok(!mesh.material.map && !Array.isArray(mesh.material) && mesh.material.vertexColors);
  assert.ok(a.position.array instanceof Float32Array && a.normal.array instanceof Int8Array && a.normal.normalized);
  assert.ok(a.color.array instanceof Uint8Array && a.color.normalized && g.index.array instanceof Uint16Array);
  assert.ok(g.boundingSphere.radius < r + 35 && g.index.count / 3 < 6800);
  const bytes = g.index.array.byteLength + Object.values(a).reduce((s, q) => s + q.array.byteLength, 0);
  assert.ok(bytes < 285000);
  for (const q of g.index.array) assert.ok(q < a.position.count);
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let j = 0; j < g.index.count; j += 3) {
    for (let i = 0; i < 3; i++) v[i].fromBufferAttribute(a.position, g.index.getX(j + i));
    assert.ok(v[1].sub(v[0]).cross(v[2].sub(v[0])).lengthSq() > 1e-12, 'collapsed guideway face');
  }
  const seams = new Map();
  for (let j = 0; j < a.position.count; j++) {
    const wx = x + a.position.getX(j), wz = z + a.position.getZ(j), y = a.position.getY(j);
    assert.ok(Number.isFinite(y) && Math.hypot(wx - x, wz - z) < Math.min(r + 35, 514));
    assert.ok(Math.abs(Math.hypot(a.normal.getX(j), a.normal.getY(j), a.normal.getZ(j)) - 1) < .01);
    for (const k of [42, 109, 162, 226]) if (dist([wx, wz], path[k]) < 1.26) {
      if (!seams.has(k)) seams.set(k, []);
      seams.get(k).push([wx, y, wz]);
    }
  }
  for (const s of solids) {
    assert.ok(s.bottom < s.top && s.x0 < s.x1 && s.z0 < s.z1);
    for (const [u, v] of s.pts) assert.ok(u >= s.x0 && u <= s.x1 && v >= s.z0 && v <= s.z1);
  }
  mesh.material.dispose();
  g.dispose();
  return { bytes, triangles: g.index.count / 3, solids, seams };
}
const flat = centers.map((_, k) => run(k, () => 0));
const posts = flat.flatMap(q => q.solids.filter(s => s.bottom < 0));
// The brick station replaces the ground footprint underneath both tracks.
const halls = posts.filter(p => inPoly(...path[42], p.pts.flat()));
assert.equal(halls.length, 1);
const [hall] = halls;
assert.ok(inPoly(...path[226], hall.pts.flat()));
assert.ok(hall.top < 10 && hall.top > 9);
for (const [x, z] of hall.pts) {
  let d = Infinity;
  for (let j = 0, k = existing.length - 2; j < existing.length; k = j, j += 2)
    d = Math.min(d, segD(x, z, existing[k], existing[k+1], existing[j], existing[j+1]));
  assert.ok(d < .5 || inPoly(x, z, existing), 'station wall outside the original footprint ' + d);
}
const stairs = posts.filter(p => p !== hall && p.x1 - p.x0 > 2.5 && p.z1 - p.z0 > 2.5);
assert.equal(stairs.length, 3);
const terminal = stairs.find(p => p.x0 > path[1][0]);
assert.ok(terminal && terminal.top > 20);
const wing = cellOf(-64, 20).b[89];
assert.ok(terminal.pts.every(p => inPoly(...p, wing)));
assert.ok(!nearRail(terminal.pts, 2), 'terminal wing touches the railway');
// The player can pass just outside each entrance, even at the supporting corner.
const collider = new ChunkCollider();
for (const {solids} of flat) collider.addExtra(surfaces({x:0,z:0}, solids).walls);
for (const p of stairs) {
  const j = p === terminal ? 0 : 2;
  const [a, b] = p.pts[j], [u, v] = p.pts[j+1], n = Math.hypot(u-a, v-b);
  for (let i = 0; i <= 80; ++i) {
    const x = a + (u-a)*i/80 + .44*(v-b)/n, z = b + (v-b)*i/80 - .44*(u-a)/n;
    const pos = {x, z};
    collider.push(pos, .42, .74);
    assert.deepEqual(pos, {x, z}, 'blocked station entrance ' + [x,z]);
  }
}
// Sample entire edges. A long wall can pinch a road between otherwise clear corners.
for (const q of [hall, ...stairs]) {
  const [x, z] = q.pts[0];
  const edge = q.pts.flatMap(([a, b], i) => {
    const [u, v] = q.pts[(i + 1) % q.pts.length];
    const n = Math.ceil(Math.hypot(u - a, v - b) * 4);
    return Array.from({ length: n }, (_, k) => [a + k * (u - a) / n, b + k * (v - b) / n]);
  });
  near(x, z, c => {
    for (const [w, P] of c.r) for (let j = 2; j < P.length; j += 2) for (const [u, v] of edge)
      assert.ok(segD(u, v, P[j-2], P[j-1], P[j], P[j+1]) > w + .52, 'road next to station ' + [u,v]);
    for (const P of c.b) if (!excluded.has(P)) for (const [u, v] of edge)
      assert.ok(!inPoly(u, v, P), 'building at station ' + [u,v]);
    return false;
  });
}
const columns = posts.filter(p => p !== hall && !stairs.includes(p));
assert.equal(columns.length, piers.length + 15);
for (const p of columns) {
  checkGround(p);
  for (const q of stairs) for (const [x, z] of p.pts)
    assert.ok(!inPoly(x, z, q.pts.flat()), 'column in stairwell ' + [x,z]);
}
assert.equal(water.length, 6);
const total = flat.reduce((s, q) => s + q.triangles, 0);
assert.ok(total < 20000 && flat.reduce((s, q) => s + q.bytes, 0) < 850000);
const varied = centers.map((_, k) => run(k, (x, z) => 3 + 1.8 * Math.sin(x / 250) + .9 * Math.cos(z / 110)));
for (const set of [flat, varied]) for (const k of [42, 109, 162, 226]) {
  const ends = set.map(q => q.seams.get(k)).filter(Boolean);
  assert.equal(ends.length, 2, 'Expected two sections meeting at ' + k);
  const [a, b] = ends;
  const common = a.filter(p => b.some(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < .0002));
  assert.ok(common.length >= 20, 'Broken guideway seam at ' + k);
}
console.log('Wolmi guideway OK', length.toFixed(2), 'm,', posts.length, 'ground supports,', total, 'triangles');
