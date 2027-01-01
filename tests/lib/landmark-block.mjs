// Exercise one streaming group twice. Real model buffers, the part merger,
// dusk lighting and late terrain changes all stay in the test.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene } from 'three';
import '../../scripts/lib/world-static.mjs';
import { approach } from './landmark-walk.mjs';
import { localLandmarkFiles } from '../helpers/landmark-meshes.mjs';

export async function checkBlock(anchor, ids, limits) {
  const restore = localLandmarkFiles(), get = globalThis.fetch;
  globalThis.fetch = async url => {
    const r = await get(url);
    if (url !== 'data/landmarks-meta.json') return r;
    const pack = await r.json();
    pack.meta = pack.meta.filter(t => ids.includes(t.id));
    return Response.json(pack);
  };
  try {
    const { createLandmarkManager } = await import('../../src/landmarks/index.js');
    const camera = new PerspectiveCamera(55, 390 / 800, .1, 16000);
    let quality = 1;
    let trees = 0;
    const pbrSource = { addTrees(kind, matrices) {
      assert.equal(kind, 'zelk');
      assert.ok(matrices.every(Number.isFinite));
      trees += matrices.length / 16;
      return () => { trees -= matrices.length / 16; };
    } };
    const lm = createLandmarkManager({ scene: new Scene(), nearScale: () => quality, mergeParts: () => true,
      pbrSource, heightAt: () => 4.5 });
    const view = (e, offset) => {
      camera.position.set(e.x, e.y + 2, e.z + offset);
      camera.lookAt(e.x, e.y + e.h / 2, e.z);
      lm.update(camera.position, camera);
    };
    try {
      assert.equal(lm.entries.length, ids.length);
      for (quality of [1, .6]) {
        let buffers = 0, near = 0, far = 0;
        const focus = lm.get(anchor);
        await lm.ensureNear(focus);
        for (const e of lm.entries) {
          await lm.ensureNear(e);
          view(e, 64);
          assert.ok(e.nearGroup.visible && e.nearLoaded, e.id);
          assert.equal(e.nearGroup.children.length, 1, e.id + ' must merge to one draw');
          const [{ geometry: g, material: m, userData: u }] = e.nearGroup.children;
          assert.ok(m.map && m.emissiveMap && m._em, e.id + ' missing room masks');
          lm.setTod({ id: 'noon' });
          assert.equal(m.emissiveIntensity, 0);
          lm.setTod({ id: 'sunset' });
          const dusk = m.emissiveIntensity;
          lm.setTod({ id: 'night' });
          assert.ok(m.emissiveIntensity > dusk && dusk > 0, e.id + ' night lighting');
          for (const a of [...Object.values(g.attributes), g.index]) buffers += a.array.byteLength;
          const close = Math.min(g.index.count, g.drawRange.count);
          view(e, 600);
          const reduced = g.drawRange.count;
          assert.ok(0 < reduced && reduced < g.index.count && reduced === u.standardCount, e.id + ' distance cut');
          if (quality === 1 || u.everyDevice) assert.ok(reduced < close, e.id + ' close detail');
          near += close / 3;
          far += reduced / 3;
        }
        assert.ok(near <= limits.close && far <= limits.standard && buffers < limits.bytes, JSON.stringify({ near, far, buffers }));
        assert.equal(trees, limits.trees, 'shared street tree pool');
        view(focus, 5500);
        assert.equal(trees, 0, 'trees must leave with their buildings');
        for (const e of lm.entries) {
          assert.ok(!e.nearLoaded && !e.nearGroup.children.length && !e.glbMats && !e.detailParts, e.id + ' retained');
        }
        console.log('[PASS]', anchor, ids.length, 'merged sites, day/dusk/night and eviction', { quality, near, far, buffers });
      }
    } finally {
      lm.dispose();
    }
  } finally {
    restore();
  }
}

export async function withApproach(id, box, check) {
  // The walking harness serves one catalogue entry. Restore fetch and
  // document before a later block check tries to decode GLB image blobs.
  const { fetch } = globalThis, document = Object.getOwnPropertyDescriptor(globalThis, 'document');
  let path;
  try {
    path = await approach(id, ...box);
    return await check(path);
  } finally {
    path?.lm.dispose();
    globalThis.fetch = fetch;
    if (document) Object.defineProperty(globalThis, 'document', document);
    else delete globalThis.document;
  }
}

// Profiles use the streamed grid spacing of 10 m. Store heights as
// decimetres with X moving first, followed by the next Z row. The last
// pair, if present, gives the stone height above the sampled ground
// at each end. Always test that landing against the keyboard driver.
export async function checkApproach(id, box, from, to, profiles) {
  return withApproach(id, box, ({ walk, load, probe, citizen, heightAt, world }) => {
    for (const [elevation, samples, start = 0, end = 0] of profiles) {
      const stats = load(samples, elevation);
      const target = (pt, rise) => [...pt, rise ? heightAt(...world(...pt)) + rise - elevation : null];
      for (const fps of [20, 60]) for (const fast of [true, false]) {
        walk(from, target(to, end), fast, fps);
        walk(to, target(from, start), fast, fps);
      }
      for (let i = 0; i <= 24; i++) {
        const [x, z] = to.map((v, k) => from[k] + (v - from[k]) * i / 24);
        for (const low of [true, false]) probe(x, z, low);
        citizen(x, z);
      }
      assert.ok(stats.gap < .03 && stats.clear > 2.2 && stats.peak < .1, id + ' ' + JSON.stringify(stats));
    }
  });
}
