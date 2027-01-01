// Recreate a missing online source on the Tongyeong car ferry tile. Run the
// real terrain builder, but keep network responses and both caches in memory.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const local = p => /[\\/]raw[\\/]terrain-(cache|cover)([\\/]|$)/.test(String(p));
const disk = new Map();
const covers = () => [...disk.keys()].filter(p => p.endsWith('.bin'));

function fixture(t, fetch) {
  t.mock.method(globalThis, 'fetch', fetch);
  for (const [name, cached] of Object.entries({
    mkdirSync: () => {},
    existsSync: p => disk.has(p),
    readFileSync: p => disk.get(p),
    writeFileSync: (p, data) => disk.set(p, data),
  })) {
    const original = fs[name];
    t.mock.method(fs, name, (p, ...args) => local(p) ? cached(p, ...args) : original(p, ...args));
  }
  // Don't spend seconds backing off a simulated network outage.
  const later = globalThis.setTimeout;
  t.mock.method(globalThis, 'setTimeout', (fn, ms, ...args) => later(fn, ms >= 1500 ? 0 : ms, ...args));
}

async function build(run, offline = false) {
  const { renderTerrain } = await import('../scripts/lib/render-terrain.mjs?' + run);
  const renderer = await renderTerrain({ offline });
  const tile = await renderer.tileOf(130, 303);
  assert.equal(tile.cover.length, 105 * 105);
  return renderer.stats;
}

for (const failure of ['blocked', 'network', 'vector']) {
  test('never persist a provisional ferry tile after ' + failure, async t => {
    disk.clear();
    let misses = 0;
    fixture(t, async url => {
      const dem = url.endsWith('.png');
      if (failure === 'vector' ? dem : !dem) return new Response(null, { status: 404 });
      misses++;
      if (failure === 'network') throw Error('simulated lost connection');
      return new Response(null, { status: 599 });
    });
    assert.equal((await build(failure)).built, 1);
    assert(misses > 0);
    assert.equal(covers().length, 0, 'the next online run must rebuild');
  });
}

test('confirmed 404s and intentional offline builds retain separate cache entries', async t => {
  disk.clear();
  let requests = 0;
  fixture(t, async () => { requests++; return new Response(null, { status: 404 }); });
  assert.equal((await build('absent')).built, 1);
  assert(requests > 0);
  assert.equal([...disk.keys()].filter(p => p.endsWith('.404')).length, requests);
  assert.equal(covers().length, 1);
  const count = requests;
  assert.equal((await build('again')).coverHit, 1);
  assert.equal((await build('offline', true)).built, 1);
  assert.equal(covers().length, 2);
  assert.equal(requests, count);
});
