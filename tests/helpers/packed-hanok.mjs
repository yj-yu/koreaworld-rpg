// Reproduce the collF split done by pack-chunks-v2 without requiring dist.
// Compare the actual layer, including the order of the boxes and glow heads.
import assert from 'node:assert/strict';
import { setImmediate, setTimeout as delay } from 'node:timers/promises';
import { make } from '../../public/props/hanok-lanes.js';
import { setSeoulHeroLandmarks } from '../../src/districts.js';

export async function checkPackedLanes(L, options, p, world, source, prefix, expected) {
  setSeoulHeroLandmarks(world.heroLandmarks);
  const packed = structuredClone(source), files = new Map();
  for (const m of packed.meta) {
    if (!m.coll || JSON.stringify(m.coll).length < 1500) continue;
    files.set(m.id, m.coll);
    delete m.coll;
    m.collF = 1;
  }
  const wanted = [...files.keys()].filter(id => prefix.test(id));
  assert.ok(wanted.length >= 2 && files.size > wanted.length);
  const first = wanted[0];
  const prior = globalThis.fetch, calls = new Map();
  const landmarks = () => import('../../src/landmarks/index.js');
  let layer;
  try {
    globalThis.fetch = async url => {
      if (url === 'data/landmarks-meta.json') return Response.json(packed);
      const id = /^data\/lm-coll\/(.+)\.json$/.exec(url)?.[1];
      calls.set(id, (calls.get(id) || 0) + 1);
      if (id === first && calls.get(id) === 1) return new Response(null, { status: 503 });
      return files.has(id) ? Response.json(files.get(id)) : new Response(null, { status: 404 });
    };
    layer = make({ ...L, landmarks }).create(options);
    const { readLandmarkColl, SEOUL_TOP15_META } = await landmarks();
    assert.equal(calls.size, 0, 'no outlines during initialization');
    // A landmark already requested one of the files, even before the layer.
    const job = readLandmarkColl(wanted[1]);
    assert.equal(readLandmarkColl(wanted[1]), job);
    await job;
    for (let f = 0; f < 6000 && (f < 10 || layer.busy || !layer.items.length); f++) {
      layer.update(1 / 60, p);
      if (calls.get(first) === 1) await delay(5);
      else await setImmediate();
    }
    assert.ok(!layer.busy);
    assert.deepEqual([...calls.keys()].sort(), [...wanted].sort(), 'only the nearby village');
    for (const [id, count] of calls) {
      assert.equal(SEOUL_TOP15_META.find(m => m.id === id).coll, undefined, 'shared metadata stays packed');
      assert.equal(count, id === first ? 2 : 1, id);
    }
    assert.deepEqual(layer.items, expected, 'packed placements match the original');
  } finally {
    layer?.dispose();
    globalThis.fetch = prior;
  }
}
