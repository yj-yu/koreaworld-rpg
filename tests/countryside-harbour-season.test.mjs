import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as harbour from '../public/countryside/harbour/index.js';
import { createSpots } from '../public/countryside/harbour/spots.js';
import { kindOf, layout } from '../public/countryside/harbour/plan.js';
import { left } from '../public/nature/index.js';
import { buildSite, testEnv } from './lib/countryside.mjs';

const raw = JSON.parse(readFileSync(new URL('../public/data/country/harbours.json', import.meta.url)));
const inventory = () => createSpots(raw).near(0, 0, 900000);
const single = spot => ({ near: () => [spot] });
const at = (spot, day, hour = 12) => harbour.sites(single(spot), spot.x, spot.z, 1, { day, hour })[0];

test('fixed quay coordinates retain a key only while the same seasonal pieces can be built', t => {
  // Sample both sides of the main harvest, fishing and drying seasons.
  // At noon every rack is occupied. Compare the actual generated shapes,
  // not the phase helper that defines the cache key.
  const days = [0, 15, 24, 52, 60, 70, 80, 102, 120, 134, 145, 155, 175, 185, 196, 220, 245, 260, 291, 310, 336, 340];
  const counties = new Set();
  let changed = 0, disappears = 0, sameKind = 0;
  for (const spot of inventory()) {
    const keys = new Map(), shapes = new Set(), kinds = new Set();
    let empty = false;
    for (const day of days) {
      const kind = kindOf(spot, day);
      const site = at(spot, day);
      if (!kind) { assert.equal(site, undefined); empty = true; continue; }
      assert.equal(site.kind, kind);
      assert.ok(site.k.startsWith(harbour.follows));
      const shape = layout(spot, kind, day, 12).map(p => p.shape).join(',');
      if (keys.has(site.k)) assert.equal(keys.get(site.k), shape, spot.county);
      keys.set(site.k, shape);
      kinds.add(kind);
      shapes.add(shape);
    }
    if (shapes.size && empty) disappears++;
    if (shapes.size > kinds.size) sameKind++;
    if (shapes.size > 1 || (shapes.size && empty)) { changed++; counties.add(spot.county); }
  }
  t.diagnostic(JSON.stringify({ changed, disappears, sameKind, counties: counties.size }));
  assert.ok(changed > 5000 && disappears > 400 && sameKind > 4000 && counties.size > 60);
});

test('Wando rack changes replace the old cargo and a queued build keeps its snapshot', async () => {
  const spot = inventory().find(p => p.x === 9183 && p.z === 357512);
  assert.equal(spot.county, '전남 완도군');
  const winter = at(spot, 19), spring = at(spot, 85), summer = at(spot, 155);
  assert.equal(winter.kind, 'drying');
  assert.equal(spring.kind, 'drying');
  assert.equal(summer.kind, 'drying');
  assert.equal(spring.was, winter.k);
  assert.equal(summer.was, spring.k);
  assert.equal(new Set([winter.k, spring.k, summer.k]).size, 3);
  const night = at(spot, 155, 18);
  assert.equal(night.was, summer.k);
  assert.equal(at(spot, 155, 8).was, night.k);

  // Actual spot orientation on a controlled level quay with a water edge.
  const level = (x, z) => 12 - (x - spot.x) * Math.sin(spot.yaw) - (z - spot.z) * Math.cos(spot.yaw);
  const H = (x, z) => Math.max(-.4, Math.min(2.6, level(x, z) * .26));
  const env = await testEnv({ H, cover: (x, z) => H(x, z) < .8 ? 3 : 8, free: (x, z) => H(x, z) > 2, day: 19, hour: 12 });
  const before = buildSite(harbour, winter, env);
  assert.ok(before.tris[0] > 0);
  env.day = 205;
  env.hour = 22;
  at(spot, env.day, env.hour);
  const after = buildSite(harbour, winter, env);
  assert.deepEqual(after.shapes, before.shapes);
  assert.deepEqual(after.solids, before.solids);
});

test('a Sinan quay that empties in summer expires without moving or releasing other themes', () => {
  const spot = inventory().find(p => p.x === -58608 && p.z === 292668);
  assert.equal(spot.county, '전남 신안군');
  const winter = at(spot, 19);
  assert.equal(at(spot, 205), undefined);
  const old = 'harbour:' + winter.k;
  const built = new Map([[old, {}], ['town:' + winter.k, {}]]);
  const prefix = 'harbour:' + harbour.follows;
  for (let i = 0; i < 5; i++) assert.deepEqual(left(built, new Set(), prefix), []);
  assert.deepEqual(left(built, new Set(), prefix), [old]);
  assert.equal(at(spot, 19).k, winter.k);
  assert.deepEqual(left(built, new Set([old]), prefix), []);
});

test('unchanged gear survives midnight while a growing oyster heap is refreshed', () => {
  const all = inventory();
  const gear = all.find(s => kindOf(s, 1) === 'gear');
  assert.equal(at(gear, 1, 23).k, at(gear, 2, 0).k);
  const oyster = all.find(s => kindOf(s, 1) === 'oysters');
  assert.notEqual(at(oyster, 1, 23).k, at(oyster, 2, 0).k);
});
