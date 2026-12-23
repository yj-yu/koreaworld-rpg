// Exercise the built-in near / far landmark and physical drive with the same
// footprints the game installs, independently of the geometry ray tests.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from 'three';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { ChunkCollider } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const id = 'lotte-hotel-jamsil';
const bytes = name => readFileSync(new URL('../public/' + name, import.meta.url));
const man = JSON.parse(bytes('chunks/manifest.json'));
const data = JSON.parse(bytes('data/landmarks-meta.json'));
const site = data.meta.find(t => t.id === id);
const lot = man.chunks['21,12'];
const { buildings, roads } = decodeChunk(bytes('chunks/' + lot.file));
assert.ok(isHiddenFootprint(buildings[2].pts), 'the former solid carport slot must remain empty');
const [cx, cz] = buildings[2].pts;
assert.ok(Math.hypot(cx - 10808.9, cz - 6094.5) < .11);
assert.equal(man.roofParts?.['21,12']?.[2], undefined);
const hlod = decodeHLOD(Uint8Array.from(bytes(man.hlod.file)).buffer);
assert.ok(!hlod.some(b => Math.abs(b.cx - cx) < 1 && Math.abs(b.cz - cz) < 1 && Math.abs(b.h - 7) < .2));
const drive = roads[103];
assert.ok(drive.w >= 5 && drive.pts.length >= 16);

const restore = localLandmarkFiles(), fetchFile = globalThis.fetch;
globalThis.fetch = async path => (path.url ?? path) === 'data/landmarks-meta.json'
  ? Response.json({ ...data, meta: [site] }) : fetchFile(path);
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const coll = new ChunkCollider();
  let quality = 1;
  const lm = createLandmarkManager({ scene: new Scene(), coll, heightAt, hasTerrainAt: () => true,
    origin: man.origin, nearScale: () => quality, mergeParts: () => true });
  const e = lm.get(id), anchor = new Vector3(e.x, heightAt(e.x, e.z), e.z);
  await lm.ensureNear(anchor);
  lm.update(anchor);
  assert.ok(e.nearLoaded && e.nearGroup.visible);
  const meshes = [];
  e.nearGroup.traverse(o => { if (o.isMesh) meshes.push(o); });
  assert.equal(meshes.length, 2, 'stone and night geometry');
  const c = Math.cos(site.ry), s = Math.sin(site.ry);
  const point = (x, z) => new Vector3(e.x + c*x + s*z, 0, e.z + c*z - s*x);
  const blocked = (p, y = heightAt(p.x, p.z) + 1.55, radius = .35) => !!coll.push(p.clone(), radius, y);
  // Test the real road between its bends, including the former worker block.
  const [x1, z1, x2, z2] = drive.pts.slice(12, 16);
  for (let i = 0; i <= 50; i++) {
    const p = new Vector3(x1 + (x2 - x1)*i/50, 0, z1 + (z2 - z1)*i/50);
    assert.ok(!blocked(p, heightAt(p.x, p.z) + 2.1, 1.15), 'drive along the arcade');
  }
  for (const z of [40, 48, 52, 60]) {
    assert.ok(blocked(point(55.2, z)), 'lobby wall');
    for (const x of [56.38, 57.5, 59.8, 63.69]) {
      assert.ok(!blocked(point(x, z)), 'walk beneath the canopy');
      assert.ok(blocked(point(x, z), e.y + 8.1), 'raised canopy');
    }
  }
  assert.ok(!blocked(point(37.5, 109)), 'south road stays clear');
  assert.ok(blocked(point(37.5, 105)), 'south end of facade');
  assert.ok(blocked(point(0, 50), e.y + 97), 'upper rooms');
  assert.ok(!blocked(point(34.5, 61.5), e.y + 97), 'former off-axis obstacle');

  const { position } = e.farMesh.geometry.attributes;
  const x = [], z = [];
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < 126) continue;
    x.push(c*position.getX(i) - s*position.getZ(i));
    z.push(s*position.getX(i) + c*position.getZ(i));
  }
  assert.ok(x.length > 0);
  const bounds = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)];
  for (const [i, val] of [-10.49, 10.33, 13.53, 87.33].entries())
    assert.ok(Math.abs(bounds[i] - val) < .5, 'far silhouette in the room block');
  for (quality of [.6, 1]) {
    const r = quality*e.nearRadius;
    for (const offset of [r - 1, r + 1, 0]) {
      lm.update(anchor.clone().add(new Vector3(offset, 0, 0)));
      assert.equal(e.nearGroup.visible, offset < r);
      assert.equal(e.farMesh.visible, offset >= r);
    }
  }
  console.log('Jamsil hotel drive', { draws: meshes.length, bounds });
} finally {
  restore();
}
