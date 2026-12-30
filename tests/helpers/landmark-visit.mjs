// Inspect the protected asset itself and the exact lot loaded by the game.
// Call once per test file. The near worker keeps module-level state.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BufferGeometry, Mesh, Raycaster, Scene, Vector3 } from 'three';
import { checkManifestDoc, inspectGlb } from '../../public/contribute/asset-checks.mjs';
import { heightAt } from '../../scripts/bake-props.mjs';
import '../../scripts/lib/world-static.mjs';
import { decodeTerrainOverview } from '../../src/chunk-format.js';
import { loadWorkerData } from '../../src/worker-init-data.js';
import { ChunkCollider, chunkTerrainOffsets } from '../../src/streamer.js';
import { landmarkMeshes, localLandmarkFiles } from './landmark-meshes.mjs';

export const file = key => readFileSync(new URL('../../public/' + key, import.meta.url));
export const bin = name => Uint8Array.from(file('chunks/' + name + '.bin')).buffer;

export async function visitLandmark({ id, x, z, dem, name, english, gu, triangles, kib, tag, atlas }) {
  const { meta, farShapes } = JSON.parse(file('data/landmarks-meta.json'));
  const path = 'models/heroes/' + id + '.glb';
  const found = meta.filter(v => v.id === id || v.glb === path || v.name === name);
  assert.equal(found.length, 1);
  const [hero] = found;
  assert.deepEqual([hero.id, hero.glb, hero.name], [id, path, name]);
  assert.ok(hero.inline && hero.approxFacade && hero.approxDims && hero.far);
  assert.equal(hero.gu, gu);
  assert.deepEqual(hero.walkableRoof, true);
  assert.ok(!JSON.parse(file('data/world-static.json')).heroLandmarks.some(v => v.id === id));
  assert.equal(JSON.parse(file('i18n/en.json'))[hero.name], english);
  const rel = 'contributions/assets/' + id + '.json';
  const doc = JSON.parse(readFileSync(rel));
  const report = checkManifestDoc(doc, id, rel, file);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
  assert.deepEqual(doc.origin, [hero.lon, hero.lat]);
  const glb = file(path), stats = inspectGlb(glb);
  assert.equal(stats.drawCalls, 1);
  assert.equal(stats.materials, 1);
  assert.ok(stats.tris <= triangles && stats.bytes < kib * 1024);
  assert.deepEqual(stats.textures.map(t => [t.w, t.h]), [atlas]);
  const meshes = await landmarkMeshes(hero);
  assert.equal(meshes.length, 1);
  const [mesh] = meshes;
  assert.equal(mesh.material.map.source, mesh.material.emissiveMap.source);
  assert.equal(mesh.material.emissiveMap.channel, 1);

  const restore = localLandmarkFiles();
  const coll = new ChunkCollider();
  let manager;
  try {
    const { createLandmarkManager } = await import('../../src/landmarks/index.js');
    manager = createLandmarkManager({ scene: new Scene(), coll, heightAt });
  } finally { restore(); }
  const entry = manager.get(id);
  assert.ok(Math.hypot(entry.x - x, entry.y - dem, entry.z - z) < .003);
  assert.equal(entry.footprints.length, hero.coll.length);

  const { fetch, self } = globalThis;
  let data, result;
  try {
    globalThis.fetch = async p => p === 'data/building-colors.json' || p === 'data/worker-tables.json'
      ? Response.json(JSON.parse(file(p))) : new Response(null, { status: 404 });
    data = await loadWorkerData(p => p);
  } finally { globalThis.fetch = fetch; }
  const worker = new URL('../../src/chunk-worker.js', import.meta.url);
  const scope = { location: { href: worker.href }, postMessage: v => { result = v; } };
  async function send(data) {
    globalThis.self = scope;
    try {
      if (!scope.onmessage) await import(worker.href);
      result = undefined;
      await scope.onmessage({ data });
      assert.notEqual(result.type, 'error', result.message);
      return result;
    } finally { globalThis.self = self; }
  }
  const manifest = JSON.parse(file('chunks/manifest.json'));
  const ready = await send({ type: 'init', grid: manifest.grid,
    overview: decodeTerrainOverview(bin('terrain_overview')), tables: data.tables, bldgColors: data.bldgColors });
  assert.equal(ready.type, 'ready');
  const [tx, tz] = tag.split('_').map(Number), key = tx + ',' + tz;
  const parts = manifest.roofParts[key];
  async function build(roofParts = parts) {
    const [demBuf, ...extraDemBufs] = chunkTerrainOffsets(tx, tz).map(([dx, dz]) =>
      bin('height_' + (Math.floor(tx / 2) + dx) + '_' + (Math.floor(tz / 2) + dz)));
    const chunk = await send({ type: 'build', lod: 'near', key,
      buffer: bin('c_' + tag), demBuf, extraDemBufs, nbBufs: [], roofParts });
    assert.equal(chunk.type, 'built');
    return chunk;
  }
  const built = await build();
  coll.setChunk(key, built.coll);
  // Exercise both streaming states. The floor above a road is its visible
  // top, never the bare DEM underneath. Limit the probe to the ground level.
  function loadRoads() { coll.setRoad(key, built.road); }
  function paving(x, z) {
    const y = heightAt(x, z);
    return Math.max(y, coll.roadAt(x, z, y + .4));
  }
  return { hero, mesh, glb, stats, far: farShapes[id], coll, manager, data, parts, build, built, loadRoads, paving };
}

// A full height survey would otherwise cast every ray at every triangle.
// Bin by world-space X and Z, keeping the material, matrix, normals and UVs.
// Oblique rays may cross bins, so send these through the whole mesh.
export function landmarkRay(mesh) {
  const tiles = new Map(), cell = n => Math.floor(n / 4);
  const { index, attributes } = mesh.geometry;
  const vertex = i => new Vector3().fromBufferAttribute(attributes.position, i).applyMatrix4(mesh.matrixWorld);
  for (let i = 0; i < index.count; i += 3) {
    const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const pts = ids.map(vertex), X = pts.map(p => cell(p.x)), Z = pts.map(p => cell(p.z));
    for (let a = Math.min(...X); a <= Math.max(...X); a++) {
      for (let b = Math.min(...Z); b <= Math.max(...Z); b++) {
        const key = a + ',' + b;
        if (!tiles.has(key)) tiles.set(key, []);
        tiles.get(key).push(...ids);
      }
    }
  }
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  for (const [key, ids] of tiles) {
    const geo = new BufferGeometry().setIndex(ids);
    geo.attributes = mesh.geometry.attributes;
    geo.boundingSphere = mesh.geometry.boundingSphere;
    const part = new Mesh(geo, mesh.material);
    part.matrixWorld.copy(mesh.matrixWorld);
    tiles.set(key, part);
  }
  const down = new Vector3(0, -1, 0);
  return (o, d = down, end = Infinity) => {
    const part = d.x || d.z ? mesh : tiles.get(cell(o.x) + ',' + cell(o.z));
    return part && new Raycaster(o, d, 0, end).intersectObject(part)[0];
  };
}
