// Inspect the deployed Lotte World Tower geometry, including its open crown.
import assert from 'node:assert/strict';
import '../scripts/lib/world-static.mjs';
import { readFileSync as read } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Ray, Vector3 } from 'three';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const id = 'lotte-tower';
const { origin } = JSON.parse(read('public/chunks/manifest.json'));
const { meta, radMap, farShapes, skyline } = JSON.parse(read('public/data/landmarks-meta.json'));
const { heroLandmarks, landmarkDemY } = JSON.parse(read('public/data/world-static.json'));
const site = heroLandmarks.find(e => e.id === id);
const [entry, ...extras] = meta.filter(e => e.id === id);
assert.equal(extras.length, 0);
assert.deepEqual([site.lat, site.lon, site.h], [37.512545, 127.102659, 555]);
assert.equal(entry.glb, 'models/heroes/lotte-tower.glb');
assert.ok(entry.far && !entry.ry && !entry.coll && entry.approxDims && entry.approxFacade);
assert.equal(farShapes[id].at(-1)[2] + farShapes[id].at(-1)[8], site.h);
assert.deepEqual(radMap[id], [36, 36]);

// The footprint crosses four terrain tiles. On approach the engine snaps
// from the coarse landmark DEM fallback to the height at the tower centre.
const startX = (site.lon - origin.lon) * origin.kx;
const startZ = (origin.lat - site.lat) * origin.kz;
const tiles = new Map();
function ground(x, z) {
  x += startX;
  z += startZ;
  const key = Math.floor(x / 1000) + '_' + Math.floor(z / 1000);
  if (!tiles.has(key)) tiles.set(key, decodeTerrainTile(read('public/chunks/height_' + key + '.bin'), 1));
  const t = tiles.get(key);
  return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
}
const y0 = ground(0, 0);
const bytes = read('public/' + entry.glb);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.readBinary(bytes)).getRoot();
assert.equal(root.listAnimations().length, 0);
assert.ok(root.listTextures().every(t => !t.getURI() && Math.max(...t.getSize()) <= 1024));

// A sightline aligned with the seam should hit glazing below the roof and
// pass clear through the split above, except for the narrow bridge.
const axis = new Vector3(Math.cos(23 * Math.PI / 180), 0, Math.sin(23 * Math.PI / 180));
const probes = [485, 515, 533, 540.78, 548].map(y => {
  const from = axis.clone().multiplyScalar(-80).setY(y);
  return { ray: new Ray(from, axis), hit: false };
});
const belts = new Map([72, 256, 294, 436, 498].map(y => [y, []]));
const tmp = new Vector3();
const lit = new Set(['Jamsil_Curtain', 'Jamsil_Crown']);
let glazing = 0, draws = 0, triangles = 0, top = -Infinity, clearance = Infinity, foundations = 0;
for (const node of root.listNodes()) {
  if (!node.getMesh()) continue;
  const m = new Matrix4().fromArray(node.getWorldMatrix());
  for (const p of node.getMesh().listPrimitives()) {
    draws++;
    const mat = p.getMaterial();
    const positions = p.getAttribute('POSITION'), indices = p.getIndices().getArray();
    triangles += indices.length / 3;
    assert.ok(p.getAttribute('NORMAL') && p.getAttribute('COLOR_0'));
    if (lit.delete(mat.getName())) {
      assert.ok(p.getAttribute('TEXCOORD_0') && mat.getBaseColorTexture() && mat.getEmissiveTexture());
      assert.ok(mat.getEmissiveFactor().some(c => c > 0));
    }
    const points = [];
    for (let i = 0; i < positions.getCount(); i++) {
      const pt = new Vector3().fromArray(positions.getElement(i, [])).applyMatrix4(m);
      const { x, y, z } = pt;
      points.push(pt);
      top = Math.max(top, y);
      assert.ok(Math.hypot(x, z) < site.exclusionRadius, 'Outside existing parcel');
      if (y < -8) {
        assert.ok(y + Math.max(y0, landmarkDemY[id]) < ground(x, z), 'Unseated foundation');
        foundations++;
      }
      if (Math.abs(x) > radMap[id][0] + .05 || Math.abs(z) > radMap[id][1] + .05) {
        clearance = Math.min(clearance, y + y0 - ground(x, z));
      }
    }
    // Individual floor lines disappeared across the lake when an entire
    // half-shell occupied one wide UV strip. Check the decoded triangles on
    // both sides of the fold. A single face must never span that UV seam.
    const map = mat.getName() === 'Jamsil_Curtain' && mat.getEmissiveTexture();
    const uv = p.getAttribute('TEXCOORD_0');
    for (let i = 0; i < indices.length; i += 3) {
      const a = points[indices[i]], b = points[indices[i+1]], c = points[indices[i+2]];
      if (map && Math.min(a.y,b.y,c.y) > 10) {
        const dy = Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y);
        const tex = [0,1,2].map(j => uv.getElement(indices[i+j],[]));
        // The narrow service joint uses a separate bottom strip.
        if (!tex.every(([u,v]) => v > .93 && u > .062 && u < .126)) {
          const span = k => Math.max(...tex.map(t => t[k]))-Math.min(...tex.map(t => t[k]));
          const pitch = span(1)*map.getSize()[1]/dy;
          assert.ok(span(0) < .014 && pitch > 3.3 && pitch < 3.55, 'shaft UV pitch ' + pitch);
          glazing++;
          for (const [y, faces] of belts) {
            if (Math.min(a.y,b.y,c.y) <= y-.04 && Math.max(a.y,b.y,c.y) >= y-.04) faces.push([a,b,c]);
          }
        }
      }
      if (Math.max(a.y, b.y, c.y) < 485) continue;
      for (const probe of probes) {
        if (probe.ray.intersectTriangle(a, b, c, false, tmp)) probe.hit = true;
      }
    }
  }
}
assert.deepEqual(probes.map(p => p.hit), [true, false, false, true, false]);
assert.ok(foundations > 0 && tiles.size === 4);
assert.ok(Number.isFinite(clearance) && clearance > 3.25, 'Canopy over pedestrian path: ' + clearance);
assert.ok(Math.abs(top - site.h) < .05);
assert.equal(lit.size, 0);
assert.equal(glazing, 4352);
// Test the interiors of the segments against actual glazing. Endpoints
// alone miss a chord buried in the facade. Avoid the top deck by 4 cm.
for (const [y, faces] of belts) {
  const lines = skyline.trim.lines[id].filter(line => line[1] === y && line[4] === y);
  assert.equal(lines.length, 16);
  for (const [x, , z, X, , Z] of lines) {
    for (const t of [.03,.125,.25,.375,.5,.625,.75,.875,.97]) {
      const u = x + t*(X-x), v = z + t*(Z-z);
      const dir = new Vector3(-u, 0, -v).normalize();
      const ray = new Ray(new Vector3(u, y-.04, v).addScaledVector(dir, -5), dir);
      let gap = Infinity;
      for (const [a,b,c] of faces) {
        if (ray.intersectTriangle(a, b, c, false, tmp)) gap = Math.min(gap, ray.origin.distanceTo(tmp) - 5);
      }
      assert.ok(gap > -.36 && gap < .40, 'Lighting offset at ' + y + ' m is ' + gap);
    }
  }
}
assert.ok(draws === 3 && triangles <= 36000 && bytes.length <= 460 * 1024);
// The coated pane is a tinted mirror with tilted sheets. The engine turns any
// material whose name contains glass or glazing into a dull dielectric.
const pane = root.listMaterials().find(m => m.getName() === 'Jamsil_Curtain');
assert.ok(pane.getNormalTexture() && pane.getMetallicRoughnessTexture() && !/glass|glazing|curtainwall/i.test(pane.getName()));
// Use the production far assembler. A single taper ending at the right
// height can still lose both wings and narrow the top to a 5 m needle.
const oldFetch = globalThis.fetch;
let far;
try {
  globalThis.fetch = async url => new Response(read('public/' + url));
  const { LandmarkAssembler } = await import('../src/landmarks/index.js');
  far = new LandmarkAssembler();
} finally {
  globalThis.fetch = oldFetch;
}
for (const [op, ...args] of farShapes[id]) {
  assert.ok(op === 'f' || op === 'b');
  far[op === 'f' ? 'frustum' : 'box']('glass', ...args);
}
const verts = far.b.glass.pos;
assert.ok(verts.length / 9 <= 192 && verts.every(Number.isFinite));
const along = new Vector3(-axis.z, 0, axis.x);
function cuts(y, offset = 0) {
  const ray = new Ray(axis.clone().multiplyScalar(-80).setY(y).addScaledVector(along, offset), axis);
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (let i = 0; i < verts.length; i += 9) {
    if (ray.intersectTriangle(a.fromArray(verts, i), b.fromArray(verts, i + 3),
      c.fromArray(verts, i + 6), false, tmp)) return true;
  }
  return false;
}
assert.deepEqual([485, 515, 533, 540.9, 548].map(y => cuts(y)), [true, false, false, true, false]);
assert.ok(cuts(548, -9) && cuts(548, 9) && !cuts(548, 13), 'far crown width');

console.log('[PASS] Jamsil', { draws, triangles, glazing, bytes: bytes.length, top, y0, clearance, far: verts.length / 9 });
