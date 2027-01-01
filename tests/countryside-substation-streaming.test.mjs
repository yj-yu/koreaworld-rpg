import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load, prepare, sites, R, build } from '../public/countryside/substation/index.js';
import { levelOf, RELIEF, samples, world } from '../public/countryside/substation/plan.js';
import { sculpt } from '../public/nature/kit.js';

const source = readFileSync(new URL('../public/data/country/substations.json', import.meta.url), 'utf8');
const inventory = () => prepare(JSON.parse(source));
const stream = () => load({ async json(name) {
  assert.equal(name, 'country/substations.json');
  return JSON.parse(source);
} });
const reach = R + 40;
const env = { low: false, H: () => 35 };
const view = list => list.map(({ k, was, x, z, r, lod, level, s, q }) =>
  [k, was, x, z, r, lod, level, s.i, q.id, s.road, s.gate, s.duct]);

test('the packed survey waits until the inclusive sight radius and stays warm at its edge', async () => {
  const packed = await stream();
  const all = inventory();
  assert.equal(packed.length, all.length);
  assert.ok(all.reduce((n, s) => n + s.units.length, 0) > 5000);
  for (const slot of packed) {
    const s = all[slot.i];
    assert.deepEqual([slot.x, slot.z, slot.r], [s.x, s.z, s.r]);
    assert.equal(slot.current, null);
    const at = distance => sites([slot], s.x + distance, s.z, reach, env);
    at(reach + s.r + .001);
    assert.equal(slot.current, null);
    const edge = reach + s.r;
    assert.deepEqual(view(at(edge)), view(sites([s], s.x + edge, s.z, reach, env)));
    at(edge - .001);
    const entered = slot.current;
    assert.ok(entered);
    at(edge + 1);
    assert.equal(slot.current, entered);
    at(edge + 1000);
    assert.equal(slot.current, null);
    assert.ok(slot.history);
  }
});

test('all real substations retain the same unit order, level hysteresis and replacement keys on return', async t => {
  const packed = await stream();
  const all = inventory();
  let height = 0, total = 0, peak = 0;
  const context = { low: false, H: () => height };
  function compare(x, z) {
    const expected = sites(all, x, z, reach, context);
    const seen = sites(packed, x, z, reach, context);
    assert.deepEqual(view(seen), view(expected));
    total += seen.length;
    peak = Math.max(peak, packed.filter(slot => slot.current).length);
  }
  for (const s of all) {
    for (const low of [false, true]) {
      context.low = low;
      height = NaN;
      compare(s.x, s.z);
      height = 40;
      for (const d of [900, 240, 3, 27, 12]) compare(...world(s, s.w / 2 + d, 0));
      compare(0, 0);
      assert.equal(packed[s.i].current, null);
      height = 42;
      for (const d of [27, 255, 2, 1]) compare(...world(s, s.w / 2 + d, 0));
    }
  }
  compare(0, 0);
  assert.equal(packed.filter(slot => slot.current).length, 0);
  assert.ok(total > 10000 && peak < 10);
  t.diagnostic(JSON.stringify({ yards: all.length, total, peak }));
});

test('retiring a yard does not detach units from a ground job that has yielded', async () => {
  const packed = await stream();
  const s = packed[0];
  const ground = sites(packed, s.x, s.z, reach, env).find(site => site.s.i === s.i && site.q.kind === 'ground');
  assert.ok(ground.lod > 0);
  const out = { far: sculpt(), coll: [], text() {} };
  const job = build(ground, env, out);
  assert.equal(job.next().done, false);
  sites(packed, 0, 0, reach, env);
  assert.equal(s.current, null);
  const returning = sites(packed, s.x, s.z, reach, env);
  assert.ok(returning.some(site => site.k === ground.k));
  assert.notEqual(s.current, ground.s);
  assert.equal(job.next().done, true);
  assert.ok(out.coll.length > 0);
});

test('streamed equipment matches the wired layout and probes exactly the surveyed grid', async () => {
  const all = inventory();
  for (const slot of await stream()) {
    sites([slot], slot.x, slot.z, reach, env);
    const s = all[slot.i];
    assert.deepEqual(slot.current.lines, s.lines.map(({ side, bay }) => ({ side, bay })));
    assert.deepEqual(slot.current.units.map(({ lod, k, was, ...q }) => q), s.units.map(({ lod, ...q }) => q));

    const a = s.w / 2 + 1.5, b = s.d / 2 + 1.5;
    const n = Math.ceil(2 * a / 15), m = Math.ceil(2 * b / 15);
    const grid = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      grid.push(world(s, -a + 2 * a * i / n, -b + 2 * b * j / m));
    }
    assert.deepEqual(samples(s), grid);
    const seen = [];
    assert.deepEqual(levelOf(s, (x, z) => {
      seen.push([x, z]);
      return seen.length === 1 ? 0 : RELIEF;
    }), { y: RELIEF + .15, low: 0 });
    assert.deepEqual(seen, grid);
    let calls = 0;
    assert.equal(levelOf(s, () => ++calls === 1 ? 0 : RELIEF + .01), null);
    assert.equal(calls, 2);
  }
});

test('a visible fence keeps its hysteresis then clears the old key when it leaves the budget', async () => {
  const slot = (await stream())[0];
  const s = inventory()[0];
  const panel = s.units.find(q => q.near && q.a === 0);
  const scan = d => {
    const [x, z] = world(s, panel.u, panel.v + panel.r + d);
    return sites([slot], x, z, reach, env).find(site => site.q.id === panel.id);
  };
  assert.equal(scan(28), undefined);
  const close = scan(1);
  assert.equal(close.lod, 2);
  assert.equal(scan(28).k, close.k);
  assert.equal(scan(31), undefined);
  assert.equal(close.q.was, close.k);
  assert.equal(close.q.lod, -1);
  assert.equal(scan(28), undefined);
  assert.equal(scan(1).was, undefined);
});
