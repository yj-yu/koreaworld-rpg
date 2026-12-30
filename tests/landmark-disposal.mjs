// Close a scene before the palace module finishes importing. Repeat with a
// cached module, with a live scene in between to check that it still loads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Scene } from 'three';
import '../scripts/lib/world-static.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const restore = localLandmarkFiles();
const scene = new Scene();
try {
  // Keep the palace trigger but exclude unrelated near models.
  const pack = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
  globalThis.fetch = async path => {
    assert.equal(path, 'data/landmarks-meta.json');
    return Response.json({ ...pack, meta: pack.meta.filter(m => m.id === 'gwangju-science') });
  };
  const { createLandmarkManager, getGltfLoader } = await import('../src/landmarks/index.js');
  const pos = { x: 400, z: -900 };
  // heritageStream resolves the survey module URL against this base.
  const base = document.baseURI;
  let requests = 0;
  Object.defineProperty(document, 'baseURI', { get() { requests++; return base; } });
  for (const alive of [false, true, false]) {
    const manager = createLandmarkManager({ scene, heightAt: () => 25 });
    requests = 0;
    try {
      manager.update(pos);
      if (!alive) manager.dispose();
      await import('../src/landmarks/palace-detail.js');
      await setImmediate();
      assert.equal(requests, Number(alive), 'survey request from the wrong scene');
    } finally {
      if (alive) manager.dispose();
    }
    assert.equal(scene.children.length, 0);
  }

  // The first GLB can arrive after another visit to the very same place.
  // The loader is shared, but prepared materials and geometry belong to one visit.
  const manager = createLandmarkManager({ scene, heightAt: () => 25 });
  const site = manager.get('gwangju-science'), loader = await getGltfLoader();
  const model = () => new Mesh(new BoxGeometry(), new MeshStandardMaterial());
  const old = model(), next = model(), load = loader.loadAsync;
  let calls = 0, release, retired = 0, live = 0;
  old.geometry.addEventListener('dispose', () => retired++);
  next.geometry.addEventListener('dispose', () => live++);
  const delayed = new Promise(resolve => { release = resolve; });
  loader.loadAsync = async () => {
    const mesh = ++calls === 1 ? await delayed : next;
    return { scene: new Group().add(mesh), animations: [] };
  };
  try {
    const leave = () => manager.update({ x: -50000, z: -50000 });
    const queued = manager.ensureNear(site);
    leave();
    await setImmediate();
    assert.equal(calls, 0, 'skip a queued download if the loader arrives after eviction');
    await queued;
    const first = manager.ensureNear(site);
    await setImmediate();
    assert.equal(calls, 1);
    leave();
    await manager.ensureNear(site);
    assert.equal(calls, 2);
    release(old);
    await first;
    assert.equal(retired, 1);
    assert.equal(old.material.onBeforeCompile, MeshStandardMaterial.prototype.onBeforeCompile, 'discard before material setup');
    assert.equal(live, 0);
    assert.deepEqual(site.nearGroup.children, [next]);
    leave();
    assert.equal(live, 1);
  } finally {
    loader.loadAsync = load;
    manager.dispose();
  }
} finally {
  restore();
}
console.log('[PASS] Stale landmark visits skip palace surveys, queued downloads and GLB setup');
