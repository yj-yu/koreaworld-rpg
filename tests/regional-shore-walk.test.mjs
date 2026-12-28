import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shoreCells, shoreStart } from '../scripts/regional-services/shore-walk.mjs';
import { openWorld } from '../scripts/regional-services/island-world.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';

const pin = ['강변공원', 0, 0, 'park', 1];
const district = { at: () => 1 };
function flat(overrides = {}) {
  const collider = { push() {}, roadAt: () => -Infinity, roofAt: () => -Infinity, ...overrides };
  return { streamer: { collider }, coverAt: x => x < 15 ? 3 : 2, heightAt: () => 1, surface: () => 1 };
}

test('banks must be unambiguous before district and obstruction filtering', async () => {
  const G = flat();
  assert.deepEqual(await shoreStart(G, pin, district), [...pin.slice(0, 4), 20, 0]);
  assert.deepEqual(shoreCells(0, 0, x => x >= 20 || x <= -30 ? 1 : 3), []);
  assert.deepEqual(shoreCells(0, 0, (x, z) => (x === 10 && !z) || (x === 20 && z === 10) ? 1 : 3)
    .map(c => c.a), [10]);
  assert.equal(await shoreStart(G, pin, { at: x => x >= 9 && x <= 11 ? 2 : 1 }), undefined);
  assert.equal(await shoreStart(G, pin, { at: x => x < 15 ? 1 : 2 }), undefined);
  assert.equal(await shoreStart(G, [...pin.slice(0, 4), 0], district), undefined);
  assert.equal(await shoreStart({ ...G, coverAt: () => 2 }, pin, district), undefined);
});

test('a short walk is required beyond a dry start, even at the radius limit', async () => {
  const G = flat();
  G.coverAt = x => x >= 45 ? 2 : 3;
  assert.deepEqual(await shoreStart(G, pin, district), [...pin.slice(0, 4), 50, 0]);
  assert.equal(await shoreStart(G, ['강변공원', -1, 0, 'park', 1], district), undefined);
  G.coverAt = (x, z) => Math.hypot(x - 20, z) < 5 ? 2 : 3;
  assert.equal(await shoreStart(G, pin, district), undefined);
});

test('a deep narrow channel or cliff cannot be skipped between samples', async () => {
  const G = flat();
  // The first strip is visible at metre resolution, between grid centres.
  G.coverAt = x => (x >= 4 && x < 7) || x >= 15 ? 2 : 3;
  assert.equal(await shoreStart(G, pin, district), undefined);
  G.coverAt = x => x >= 45 ? 2 : 3;
  G.surface = G.heightAt = (x, z) => Math.hypot(x - 50, z) < 4 ? 2 : 10;
  assert.equal(await shoreStart(G, pin, district), undefined);
});

test('bridge decks, roofs and collision pushes invalidate a pin or its landing', async () => {
  for (const blocked of [x => !x, x => x >= 15]) {
    for (const key of ['roofAt', 'roadAt']) {
      const G = flat({ [key]: x => blocked(x) ? 1 : -Infinity });
      assert.equal(await shoreStart(G, pin, district), undefined);
    }
    const G = flat({ push(p) { if (blocked(p.x)) p.x += 1; } });
    assert.equal(await shoreStart(G, pin, district), undefined);
  }
});

test('published starts stay in district, on grid, and representative walks replay in near terrain', async () => {
  const rows = JSON.parse(readFileSync(new URL('../data/places/shore-starts.json', import.meta.url)));
  const areas = loadAreas(), seen = new Set(), kinds = new Set(), ids = new Set();
  const world = await openWorld();
  try {
    for (const row of rows) {
      const [name, x, z, kind, dx, dz] = row, area = areas.at(x, z);
      const key = JSON.stringify(row.slice(0, 4));
      assert.ok(!seen.has(key) && area && row.length === 6, name);
      seen.add(key);
      ids.add(area);
      assert.ok([x, z, dx, dz].every(Number.isSafeInteger));
      assert.ok(!(kind === 'island' || kind === 'bus'));
      assert.ok(Math.hypot(dx, dz) > 0 && Math.hypot(dx, dz) <= 50, name);
      assert.ok(!((x + dx) % 10) && !((z + dz) % 10), name);
      assert.equal(areas.at(x + dx, z + dz), area, name);
      if (kinds.has(kind) && !process.env.REPLAY_ALL_SHORES) continue;
      kinds.add(kind);
      const G = await world.around(x, z, 65);
      assert.equal(G.coverAt(x,z), 3, name);
      assert.notEqual(G.coverAt(x + dx,z + dz), 3, name);
      if (kind === 'fuel') {
        const wet = await world.around(x,z,65,3);
        assert.ok(wet);
        assert.deepEqual(await shoreStart(wet, [name,x,z,kind,area], areas), row);
        assert.equal(await world.around(x + dx,z + dz,65,3), null);
      }
      assert.deepEqual(await shoreStart(G, [name, x, z, kind, area], areas), row);
    }
  } finally {
    world.close();
  }
  assert.ok(kinds.has('fuel'));
  assert.ok(kinds.size >= 8 && ids.size >= 70);
});
