// Observe the game's own loaded track geometry, level crossing run and
// closing/opening cycle on each new site. The flat ground is synthetic.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { existsSync, readFileSync } from 'node:fs';
import { BOOM_T, sOnRun } from '../public/props-ext/level-crossings.js';

const sites = JSON.parse(readFileSync(new URL('../data/roads/korail-fits.json', import.meta.url)));
globalThis.window = globalThis;
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
globalThis.location = { search: '?lowspec=1' };
globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 0);
globalThis.cancelAnimationFrame = clearTimeout;
globalThis.__game = { env: { tod: 'noon' }, weekday: 3 };
globalThis.fetch = async url => {
  const path = new URL(url, document.baseURI);
  if (!path.href.startsWith(document.baseURI) || !existsSync(path)) return new Response(null, { status: 404 });
  return new Response(readFileSync(path));
};

const { createRailways } = await import('../public/props-ext/railways.js');
const pause = () => new Promise(resolve => setTimeout(resolve, 2));
let count = 0;
for (const { tile, track, center: [x, z] } of sites) {
  const key = tile + '/' + track;
  const scene = new THREE.Scene();
  const rails = createRailways({ THREE }, scene, () => 10);
  try {
    let c;
    for (let i = 0; i < 800; i++) {
      rails.update(x, z);
      const local = rails.trains?.crossings.list.filter(q => Math.hypot(q.x - x, q.z - z) < 4);
      if (local?.length) {
        assert.equal(local.length, 1, 'duplicate crossing ' + key);
        c = local[0];
        break;
      }
      await pause();
    }
    assert.ok(c, 'no crossing at ' + key);
    assert.equal(c.posts.length, 4);
    assert.ok(c.p.length >= 2);
    const { crossings, runs } = rails.trains;
    const r = runs.find(r => sOnRun(r, c.x, c.z) >= 0);
    assert.ok(r, 'no active track at ' + key);
    const u = sOnRun(r, c.x, c.z);
    for (const dir of [1, -1]) {
      const train = { r, dir, u: (dir > 0 ? u : r.L - u) - 20, v: 15, len: 100 };
      for (let i = 0; i <= BOOM_T * 10; i++) crossings.update(.1, [train], runs);
      assert.ok(c.on && c.a === 1, 'no warning or barrier at ' + key);
      assert.ok(crossings.shut().length >= c.p.length);
      for (let i = 0; i <= BOOM_T * 10; i++) crossings.update(.1, [], runs);
      assert.ok(!c.on && c.a === 0, 'did not reopen at ' + key);
      assert.equal(crossings.shut().length, 0);
    }
    count++;
  } finally {
    rails.dispose();
  }
}
console.log('[PASS] paired barriers with trains approaching from both directions', count);
