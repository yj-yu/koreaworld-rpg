// Inspect the actual compressed facade against both live DDP terrain tiles.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const { heroLandmarks, landmarkDemY } = JSON.parse(read('public/data/world-static.json'));
const { meta, radMap } = JSON.parse(read('public/data/landmarks-meta.json'));
const { origin } = JSON.parse(read('public/chunks/manifest.json'));
const site = heroLandmarks.find(e => e.id === 'ddp');
const [entry, ...extras] = meta.filter(e => e.id === 'ddp');
assert.equal(extras.length, 0);
assert.equal(entry.glb, 'models/heroes/ddp.glb');
assert.ok(entry.approxDims && entry.approxFacade && !entry.far && !entry.ry && entry.coll.length === 1);
assert.deepEqual(radMap.ddp, [50, 28]);
assert.deepEqual([site.lat, site.lon, site.h], [37.5665, 127.0092, 29]);
const wall = entry.coll[0].pts;
// Signed distance outside the collision wall, negative inside.
function outside(x, z) {
  let best = Infinity, inner = false;
  wall.forEach(([ax, az], i) => {
    const [bx, bz] = wall[(i + 1) % wall.length], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x-ax)*dx + (z-az)*dz) / (dx*dx + dz*dz)));
    best = Math.min(best, Math.hypot(x-ax-t*dx, z-az-t*dz));
    if (az > z !== bz > z && x < (z-az)*dx/dz + ax) inner = !inner;
  });
  return inner ? -best : best;
}
// The whole building stands inside the culling radius and its real outline is kept clear.
assert.ok(wall.every(([x, z]) => Math.hypot(x, z) < site.exclusionRadius));
const startX = (site.lon - origin.lon) * origin.kx;
const startZ = (origin.lat - site.lat) * origin.kz;
const tiles = [0, -1].map(j => decodeTerrainTile(read('public/chunks/height_2_' + j + '.bin'), 1));
function ground(x, z) {
  const t = tiles[z + startZ < 0 ? 1 : 0];
  return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x + startX, z + startZ, t.cover);
}
const y0 = ground(0, 0);
assert.ok(Math.abs(y0 - landmarkDemY.ddp) < 0.1);
const bytes = read('public/' + entry.glb);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.readBinary(bytes)).getRoot();
assert.equal(root.listAnimations().length, 0);
assert.equal(root.listTextures().length, 5);
assert.ok(root.listTextures().every(t => !t.getURI() && Math.max(...t.getSize()) <= 2048));

const lit = new Set(['DDP_Skin', 'DDP_Glass']);
let top = -Infinity, clearance = Infinity, draws = 0, triangles = 0, sunk = 0;
for (const node of root.listNodes()) {
  if (!node.getMesh()) continue;
  const m = node.getWorldMatrix();
  for (const p of node.getMesh().listPrimitives()) {
    draws++;
    const mat = p.getMaterial();
    assert.ok(p.getAttribute('NORMAL') && p.getAttribute('COLOR_0'));
    if (lit.delete(mat.getName())) {
      assert.ok(p.getAttribute('TEXCOORD_0') && mat.getBaseColorTexture() && mat.getEmissiveTexture());
      assert.ok(mat.getEmissiveFactor().some(c => c > 0));
    }
    const pos = p.getAttribute('POSITION'), indices = p.getIndices().getArray();
    triangles += indices.length / 3;
    const pts = [];
    function inspect(x, y, z) {
      // The raking columns stand under the belly. Check the metal skin beyond
      // the wall against the walking surface on every side.
      if (mat.getName() === 'DDP_Skin' && outside(x, z) > .8) {
        clearance = Math.min(clearance, y + y0 - ground(x, z));
      }
    }
    for (let i = 0; i < pos.getCount(); i++) {
      const [a, b, c] = pos.getElement(i, []);
      const x = m[0]*a + m[4]*b + m[8]*c + m[12];
      const y = m[1]*a + m[5]*b + m[9]*c + m[13];
      const z = m[2]*a + m[6]*b + m[10]*c + m[14];
      pts.push([x, y, z]);
      assert.ok(Math.hypot(x, y, z) < entry.r, 'Outside DDP culling radius');
      top = Math.max(top, y);
      if (y + y0 < ground(x, z) - .8) sunk++;
            inspect(x, y, z);
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = pts[indices[i]], b = pts[indices[i+1]], c = pts[indices[i+2]];
      inspect((a[0]+b[0]+c[0])/3, (a[1]+b[1]+c[1])/3, (a[2]+b[2]+c[2])/3);
    }
  }
}
assert.equal(lit.size, 0);
assert.ok(sunk > 60, 'Facade does not reach the ground: ' + sunk);
assert.ok(top <= site.h + .5 && top >= site.h - 1);
assert.ok(clearance > 2.5 && Number.isFinite(clearance), 'Roof too low above the plaza: ' + clearance);
assert.ok(draws === 3 && triangles <= 42000 && bytes.length <= 720 * 1024);
console.log('[PASS] DDP', { draws, triangles, bytes: bytes.length, y0, top, clearance });
