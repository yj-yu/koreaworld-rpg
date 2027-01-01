// Tower Palace G, run against a raw Blender export or its marked meshopt build.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Vector3 } from 'three';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const id = 'tower-palace';
const { origin } = JSON.parse(read('public/chunks/manifest.json'));
const { meta, specs, farShapes } = JSON.parse(read('public/data/landmarks-meta.json'));
const { heroLandmarks, landmarkDemY } = JSON.parse(read('public/data/world-static.json'));
const site = heroLandmarks.find(e => e.id === id);
const [entry, ...duplicates] = meta.filter(e => e.id === id);
const { skirt, tiers, a0 } = specs.TOWER_PALACE_SPEC;
assert.equal(duplicates.length, 0);
assert.equal(entry.glb, 'models/heroes/tower-palace.glb');
assert.ok(entry.far && entry.approxDims && entry.approxFacade && !entry.ry && !entry.coll);
assert.deepEqual([site.lat, site.lon, site.h, a0, skirt], [37.487134, 127.052866, 264, -.895, -5]);
assert.equal(farShapes[id][2][2] + farShapes[id][2][8], site.h);
const tile = decodeTerrainTile(read('public/chunks/height_6_8.bin'), 1);
const cx = (site.lon - origin.lon) * origin.kx, cz = (origin.lat - site.lat) * origin.kz;
function ground(x, z) {
  return sampleTri(tile.heights, tile.n, tile.n, tile.x0, tile.z0, tile.cell, cx + x, cz + z, tile.cover);
}
const y0 = ground(0, 0);
assert.ok(Math.abs(landmarkDemY[id] - y0) < .01);
const data = read(process.argv[2] || 'public/' + entry.glb);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.readBinary(data)).getRoot();
const compressed = root.listExtensionsRequired().some(ext => ext.extensionName === 'EXT_meshopt_compression');
assert.equal(root.listAnimations().length, 0);
assert.ok(root.listTextures().every(t => !t.getURI() && Math.max(...t.getSize()) <= 1024));

const wings = [0, 1, 2].map(k => {
  const angle = a0 + k*2*Math.PI/3;
  return { c: Math.cos(angle), s: Math.sin(angle), levels: new Set(), lobby: [] };
});
const lit = new Set(['Dogok_Apartments', 'Dogok_Reveals']);
let top = -Infinity, bottom = Infinity, radius = 0, pavingError = 0, clearance = Infinity;
let draws = 0, triangles = 0;
for (const node of root.listNodes()) {
  if (!node.getMesh()) continue;
  const m = new Matrix4().fromArray(node.getWorldMatrix());
  for (const p of node.getMesh().listPrimitives()) {
    draws++;
    triangles += p.getIndices().getCount()/3;
    const mat = p.getMaterial(), name = mat.getName();
    assert.ok(p.getAttribute('NORMAL') && p.getAttribute('COLOR_0'));
    if (lit.delete(name)) {
      assert.ok(p.getAttribute('TEXCOORD_0') && mat.getBaseColorTexture() && mat.getEmissiveTexture());
      assert.ok(mat.getEmissiveFactor().some(v => v > 0));
    }
    const pos = p.getAttribute('POSITION');
    for (let i = 0; i < pos.getCount(); i++) {
      const { x, y, z } = new Vector3().fromArray(pos.getElement(i, [])).applyMatrix4(m);
      radius = Math.max(radius, Math.hypot(x, z));
      top = Math.max(top, y);
      bottom = Math.min(bottom, y);
      if (name === 'Dogok_Granite') {
        if (Math.abs(y - skirt) < .01) assert.ok(y + y0 < ground(x, z));
        else pavingError = Math.max(pavingError, Math.abs(y + y0 - ground(x, z) - .055));
        continue;
      }
      let solid = false;
      for (const wing of wings) {
        const u = wing.c*x + wing.s*z, v = -wing.s*x + wing.c*z;
        // The existing engine collision consists of three 38 by 17.6 m bars.
        if (u >= -.01 && u < 38.01 && Math.abs(v) < 8.81) solid = true;
        if (name !== 'Dogok_Apartments') continue;
        if (Math.abs(u - 37.76) < .01 && Math.abs(v) < 2) wing.lobby.push(y);
        for (const [,h,len] of tiers) {
          if (Math.abs(y - h) < .01 && Math.abs(u - len - 1.66) < .01) wing.levels.add(h);
        }
      }
      if (!solid) clearance = Math.min(clearance, y + y0 - ground(x, z));
    }
  }
}
for (const { c, s, levels, lobby } of wings) {
  assert.deepEqual(levels, new Set(tiers.map(t => t[1])));
  const doorstep = ground(37.86*c, 37.86*s) - y0;
  assert.ok(Math.abs(Math.min(...lobby) - doorstep + .403) < .01, 'Lobby sill misses terrain');
}
assert.equal(lit.size, 0);
assert.ok(Math.abs(top - site.h) < .01 && Math.abs(bottom - skirt) < .01);
assert.ok(Math.abs(radius - 40.2) < .01 && radius < entry.r);
assert.ok(pavingError < .01 && Number.isFinite(clearance) && clearance > 2.45, 'Walkway: ' + clearance);
assert.ok(draws <= 5 && triangles <= 32000 && (!compressed || data.length <= 470000));
console.log('[PASS] Dogok', { draws, triangles, compressed, bytes: data.length, top, bottom, radius, pavingError, clearance });
