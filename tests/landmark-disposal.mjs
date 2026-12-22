// Close a scene before the palace module finishes importing. Repeat with a
// cached module, with a live scene in between to check that it still loads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import { Scene } from 'three';
import '../scripts/lib/world-static.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const restore = localLandmarkFiles();
const scene = new Scene();
try {
  // Keep the palace trigger but exclude unrelated near models.
  const pack = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
  globalThis.fetch = async path => {
    assert.equal(path, 'data/landmarks-meta.json');
    return Response.json({ ...pack, meta: [] });
  };
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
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
} finally {
  restore();
}
console.log('[PASS] Only an active landmark manager can request palace surveys');
