// Jongno Tower, inspect the compressed asset in local coordinates and on its rotated site.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Ray, Vector3 } from 'three';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const id = 'jongno-tower';
const { origin } = JSON.parse(read('public/chunks/manifest.json'));
const { meta, farShapes } = JSON.parse(read('public/data/landmarks-meta.json'));
const { heroLandmarks, landmarkDemY } = JSON.parse(read('public/data/world-static.json'));
const site = heroLandmarks.find(e => e.id === id);
const [entry, ...extras] = meta.filter(e => e.id === id);
assert.equal(extras.length, 0);
assert.deepEqual([site.lat, site.lon, entry.ry, entry.near], [37.570759, 126.983619, -.785, 2800]);
assert.equal(entry.glb, 'models/heroes/jongno-tower.glb');
assert.ok(entry.far && entry.approxDims && entry.approxFacade);
assert.deepEqual(entry.coll, [[-35.4, 35.4, -20.4, 18.2, 133.5]]);
const [west, east, back, front, height] = entry.coll[0];
assert.equal(farShapes[id].at(-1)[2] + farShapes[id].at(-1)[5], height);

const tile = decodeTerrainTile(read('public/chunks/height_0_-1.bin'), 1);
const cx = (site.lon - origin.lon) * origin.kx, cz = (origin.lat - site.lat) * origin.kz;
const c = Math.cos(entry.ry), s = Math.sin(entry.ry);
function ground(x, z) {
  return sampleTri(tile.heights, tile.n, tile.n, tile.x0, tile.z0, tile.cell,
    cx + x*c + z*s, cz - x*s + z*c, tile.cover);
}
const y0 = ground(0, 0);
assert.ok(Math.abs(landmarkDemY[id] - y0) < .1);
const bytes = read('public/' + entry.glb);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.readBinary(bytes)).getRoot();
assert.equal(root.listTextures().length, 2);
assert.ok(root.listTextures().every(t => !t.getURI() && Math.max(...t.getSize()) <= 512));
assert.equal(root.listAnimations().length, 0);

// Sightlines taken from the intersection. Three shafts and two open bays
// should be visible above the office roof. Look up through the roof opening
// from the terrace, then move sideways under the occupied floor.
const across = (x, y) => new Ray(new Vector3(x, y, 50), new Vector3(0, 0, -1));
const above = x => new Ray(new Vector3(x, 95, 0), new Vector3(0, 1, 0));
const rays = [
  across(-29, 103), across(-14, 103), across(0, 103), across(14, 103), across(29, 103),
  across(-14, 82), across(14, 127), above(0), above(18), above(-18),
];
const hits = rays.map(() => false);
const tmp = new Vector3();
const lit = new Set(['Jonggak_Glazing', 'Jonggak_SkyFrame']);
let draws = 0, triangles = 0, top = -Infinity, clearance = Infinity, foundations = 0;
for (const node of root.listNodes()) {
  if (!node.getMesh()) continue;
  const transform = new Matrix4().fromArray(node.getWorldMatrix());
  for (const p of node.getMesh().listPrimitives()) {
    draws++;
    assert.ok(p.getAttribute('NORMAL') && p.getAttribute('COLOR_0'));
    const mat = p.getMaterial();
    if (lit.delete(mat.getName())) assert.ok(mat.getEmissiveFactor().some(v => v > 0));
    if (mat.getName() === 'Jonggak_Glazing') {
      assert.ok(p.getAttribute('TEXCOORD_0') && mat.getBaseColorTexture() && mat.getEmissiveTexture());
    }
    const positions = p.getAttribute('POSITION'), indices = p.getIndices().getArray();
    triangles += indices.length / 3;
    const points = [];
    for (let i = 0; i < positions.getCount(); i++) {
      const pt = new Vector3().fromArray(positions.getElement(i, [])).applyMatrix4(transform);
      const { x, y, z } = pt;
      points.push(pt);
      assert.ok(Math.hypot(x, z) < site.exclusionRadius);
      top = Math.max(top, y);
      if (y < -3) {
        assert.ok(y0 + y < ground(x, z), 'Floating foundation');
        foundations++;
      }
      if (x < west || x > east || z < back || z > front) {
        clearance = Math.min(clearance, y0 + y - ground(x, z));
      }
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = points[indices[i]], b = points[indices[i+1]], c = points[indices[i+2]];
      if (Math.max(a.y, b.y, c.y) < 82) continue;
      for (let j = 0; j < rays.length; j++) {
        if (rays[j].intersectTriangle(a, b, c, false, tmp)) hits[j] = true;
      }
    }
  }
}
assert.deepEqual(hits, [true, false, true, false, true, true, true, false, true, true]);
assert.ok(foundations > 0 && Math.abs(top - height) < .12);
assert.ok(Number.isFinite(clearance) && clearance > 4, 'Obstruction outside collision box: ' + clearance);
assert.equal(lit.size, 0);
assert.ok(draws === 3 && triangles <= 18000 && bytes.length <= 256 * 1024);
console.log('[PASS] Jonggak', { draws, triangles, bytes: bytes.length, top, y0, clearance });
