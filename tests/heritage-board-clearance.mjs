// Real register footprints on a controlled roadside. A road closes off the
// preferred front corner. The notice has to find a second, clear position.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { KINDS } from '../public/heritage-kr/kinds.js';
import { build } from '../public/heritage-kr/index.js';
import { stand } from '../public/heritage-kr/place.js';

function finish(generator) {
  let result;
  do result = generator.next(); while (!result.done);
  return result.value;
}

const folder = 'public/data/heritage-kr/';
const read = path => JSON.parse(readFileSync(folder + path, 'utf8'));
const index = read('index.json');
const makers = new Map();
for (const [kind, config] of Object.entries(KINDS)) {
  if (config.load) makers.set(kind, await config.load());
}

let checked = 0;
const tested = new Set();
for (const path of readdirSync(folder).filter(p => p.startsWith('s_'))) {
  const [, tx, tz] = path.slice(0, -5).split('_').map(Number);
  for (const [type, dx, dz, name, , n = 0] of read(path)) {
    const kind = index.kinds[type], original = makers.get(kind);
    if (!original) continue;
    const x = tx * index.tile + dx, z = tz * index.tile + dz;
    const seed = Math.round(x * 7) ^ Math.round(z * 13);
    const site = { x, z, kind, seed, name, n };
    const size = original.foot?.(site) || [2, 2];
    // Suppress monument geometry to isolate the board's one solid.
    site.maker = { foot: () => size, way: true, *make() {} };
    const edge = z + Math.max(...size) / 2 + .6;
    let roads = 0, count = 0;
    const env = {
      H: () => 0, cover: () => 1,
      free: (u, v, r) => (u === x && v === z) || v + r <= edge,
      road: () => { roads++; return null; }
    };
    finish(build(site, env, {
      near: { at() {}, box() {} }, text() {},
      solid(u, v) {
        count++;
        const radius = (seed & 1023) % 3 === 0 ? 1.04 : .86;
        assert.ok(Math.hypot(u - x, v - z) >= Math.hypot(...size) / 2 + radius, name);
        assert.ok(v + radius <= edge, name);
      }
    }));
    assert.equal(count, 1, name);
    assert.equal(roads, 2, 'one direction for the site and one for its notice');
    checked++;
    tested.add(kind);
  }
}
assert.ok(checked > 1000);
assert.deepEqual(tested, new Set(index.kinds.filter(kind => makers.has(kind))));

// A fully obstructed search cannot fall back to the monument itself.
const reserved = { x: 5, z: 7, r: 3 };
const blocked = { free: (x, z) => Math.hypot(x - 5, z - 7) < 3 };
assert.equal(finish(stand(blocked, 5, 7, 1, 16, 0, reserved)), null);
assert.deepEqual(finish(stand(blocked, 5, 7, 1, 16)), [5, 7]);
console.log('[PASS] notice clearance across', checked, 'registered sites in', tested.size, 'kinds');
