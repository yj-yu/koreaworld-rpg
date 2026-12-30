import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as harbour from '../public/countryside/harbour/index.js';
import * as people from '../public/countryside/people/theme.js';
import { onQuays } from '../public/countryside/people/crews/quays.js';
import * as town from '../public/countryside/town/index.js';
import { createPlaces } from '../public/countryside/town/places.js';
import { createSpots, encodeSpots } from '../public/countryside/harbour/spots.js';

const load = f => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url)));
const env = { day: 85, year: 2026, dayMs: Date.UTC(2026, 2, 27), hour: 13, json: load };

test('signed cells preserve source order and exclude the exact edge', () => {
  const sample = [[2, -1], [-1, 2], [3, -1], [-2, -1], [0, 4], [-2, 0]];
  const raw = encodeSpots(sample.map(([x,z]) => ({ x, z, county: 'a', flags: 7, yaw: 0 })));
  const items = createSpots(raw);
  const near = items.near(0, 0, 4);
  assert.deepEqual(near.map(p => [p.x,p.z]), [[-2,-1],[-1,2],[-2,0],[2,-1],[3,-1]]);
  assert.ok(near.every(p => p.port && p.mole && p.open));
  assert.equal(items.retained(), 5);
  assert.equal(items.near(2, -1, 1)[0], near[3]);
  assert.deepEqual(createSpots({ counties: [], at: [] }).near(0, 0, 10), []);
});

const layout = sites => sites.map(s => [s.k, s.x, s.z, s.r, s.kind, s.pieces]);

test('one coastal survey per visit, including crew arrivals and failed requests', async t => {
  // The first crew tick also requests the separate garden registry.
  const coast = 'country/harbours.json', garden = 'country/gardens.json';
  const reads = [];
  const visit = { ...env, villages: { near: () => [] }, async json(file) {
    reads.push(file);
    if (reads.length === 1) throw new Error('offline');
    return load(file);
  } };
  await assert.rejects(harbour.load(visit), /offline/);
  const [a, shore] = await Promise.all([people.load(visit), harbour.load(visit)]);
  assert.deepEqual(reads, [coast, coast]);
  assert.equal(a.source, shore);
  const crew = onQuays(visit, a.source);
  const raw = load('country/harbours.json');
  const separate = onQuays(visit, createSpots(raw));
  const keys = plans => plans.map(p => p.key);
  let shown = 0;
  for (let i = 0, x = 0, z = 0; i < raw.at.length; i += 3) {
    x += raw.at[i];
    z += raw.at[i + 1];
    harbour.sites(shore, x, z, harbour.R, visit);
    const plans = crew(x, z, 120, visit);
    assert.deepEqual(keys(plans), keys(separate(x, z, 120, visit)));
    shown += plans.length;
    assert.ok(shore.retained() <= 128);
  }
  assert.ok(shown > 0);
  const game = globalThis.__game;
  t.after(() => { globalThis.__game = game; });
  function tick(owner, glow) {
    globalThis.__game = { scene: { getObjectByName: () => ({ material: { uniforms: { uGlow: { value: glow } } } }) } };
    people.sites(owner, 20000, 10000, 0, visit);
  }
  tick(a, .3);
  const b = await people.load({ ...visit });
  assert.notEqual(b.source, shore);
  tick(b, .7);
  people.away(a);
  harbour.away(shore);
  assert.equal(a.renderer, null);
  assert.equal(a.lamps, null);
  assert.equal(shore.retained(), 0);
  assert.ok(b.renderer);
  assert.equal(b.lamps.value, .7);
  people.away(b);
  assert.deepEqual(reads, [coast, coast, garden, coast, garden]);
});

for (const [theme, max] of [[harbour, 128], [town, 32]]) {
  test(theme.id + ' keeps only nearby detailed layouts on a nationwide trip', async t => {
    let reads = 0;
    const runtime = await theme.load({ json(f) { reads++; return load(f); } });
    const all = theme === town ? createPlaces(load('country/towns.json').towns)
      : createSpots(load('country/harbours.json'));
    assert.equal(runtime.retained(), 0);
    const inventory = all.near(0, 0, 900000);
    assert.equal(inventory.length, runtime.count);
    const first = inventory[0];
    const visit = (index, at, now) => theme.sites(index, at.x, at.z, theme.R, now);
    const original = layout(visit(runtime, first, env));
    let total = 0;
    for (const point of inventory) {
      const actual = visit(runtime, point, env);
      const expected = visit(all, point, env);
      assert.deepEqual(actual.map(s => s.k), expected.map(s => s.k));
      assert.ok(runtime.retained() <= max);
      total += actual.length;
    }
    assert.ok(total > 0);
    assert.equal(runtime.retained(), max);
    assert.deepEqual(layout(visit(runtime, first, env)), original);
    theme.away(runtime);
    assert.equal(runtime.retained(), 0);
    const winter = { ...env, day: 19, dayMs: Date.UTC(2026, 0, 20), hour: 19 };
    for (let i = 0; i < inventory.length; i += 53) {
      const at = inventory[i];
      assert.deepEqual(layout(visit(runtime, at, winter)), layout(visit(all, at, winter)));
    }
    assert.equal(reads, 1);
    t.diagnostic(JSON.stringify({ positions: inventory.length, total, retained: runtime.retained() }));
  });
}
