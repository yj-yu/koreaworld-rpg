import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { additionalYards, anchors } from '../scripts/lib/country/town-rentals.mjs';
import { travelClearance } from '../scripts/lib/country/town-signs.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { createPlaces, encodeTowns } from '../public/countryside/town/places.js';
import { townServices } from '../scripts/regional-services/town-services.mjs';

const read = name => JSON.parse(readFileSync(new URL('../' + name, import.meta.url)));
const register = read('data/places/official-machinery.json');
const data = read('public/data/country/towns.json');

test('public source contains dated coordinates and district labels only', () => {
  const points = anchors(register);
  assert(points.length > 200);
  for (const [i, point] of points.entries()) {
    assert(point.age >= 0 && point.age <= 365);
    if (i) assert(points[i-1].age <= point.age);
  }
  const row = register.rows[0];
  for (const change of [
    { license:'review' }, { terms:'' }, { inputRows:0 }, { asOf:'not a date' },
    { rows:[row.concat('unapproved field')] }, { rows:[[0, ...row.slice(1)]] },
    { rows:[[...row.slice(0, 2), '2020-01-01', ...row.slice(3)]] },
    { rows:[[...row.slice(0, 2), '2100-01-01', ...row.slice(3)]] },
    { rows:[[...row.slice(0, 4), 'unexpected']] },
  ]) assert.throws(() => anchors({ ...register, ...change }));
});

test('old sites take precedence, adjacent districts and unsuitable ground are excluded', () => {
  const home = '전남|강진군|도암면', next = '전남|강진군|칠량면';
  const names = new Set([home, next]);
  const locate = x => x < 20500 ? home : next;
  const anchor = x => ({ x, z:0, province:'전남', district:'강진군' });
  const marker = (x, role='rental') => ({x, z:0, yaw:0, role});
  const place = a => marker(a.x);
  const check = (x, offset) => additionalYards([], names, locate, [anchor(x)], a => marker(a.x + offset));
  assert.equal(check(20000, 99).length, 1);
  assert.equal(check(20000, 100).length, 0);
  assert.equal(check(20499, 1).length, 0);
  assert.deepEqual(additionalYards([], names, locate, [anchor(20000)], () => null), []);
  assert.deepEqual(additionalYards([], names, locate, [{...anchor(20000), district:'해남군'}], place), []);
  const points = [20000, 20100, 20999, 22500].map(anchor);
  const selected = additionalYards([], names, locate, points, place);
  assert.deepEqual(selected.map(group => group.places[0].x), [20000, 22500]);
  const fixed = encodeTowns([{ name: home, places:[marker(20490)] }]);
  assert.deepEqual(additionalYards(fixed, names, locate, [anchor(18000), anchor(20700)], place), []);
  assert.deepEqual(additionalYards(encodeTowns(selected), names, locate, points, place), []);
});

test('an existing travel sign across a tile boundary survives the 15 m search exclusion', () => {
  const seen = new Set();
  const clear = travelClearance((x, z) => {
    const key = [x, z].join();
    assert(!seen.has(key), key);
    seen.add(key);
    return x === -1 && z === 0 ? [{ x: 0.4, z: 16000.3 }] : [];
  });
  assert.equal(clear({x:15, z:16000}), false);
  assert.equal(clear({x:16, z:16000}), true);
  assert.equal(travelClearance()({x:48260, z:-56180}), false, 'Sanae homestay');
});

test('offline placement replays against the terrain without moving the old town layout', () => {
  const locate = boundaryTowns(), registry = read('public/data/kr-dong-points.json');
  const known = new Set(registry.names.map(n => n.replace(/^\d+/, i => registry.sido[i])));
  const count = data.registerEstimates;
  assert(Number.isSafeInteger(count) && count >= 200);
  const old = data.towns.slice(0, -count), extra = data.towns.slice(-count);
  const added = additionalYards(old, known, locate);
  assert.deepEqual(encodeTowns(added), extra);
  const pins = [...townServices(extra, locate)];
  assert.equal(pins.length, count);
  assert(pins.every(p => p.kind === 'machinery' && p.source === 'townProps'));
  const districts = new Set(added.map(group => group.name.split('|').slice(0, 2).join('|')));
  assert(districts.size >= 80);
  assert([...districts].filter(d => d.endsWith('군')).length >= 45);
  assert.equal(new Set(added.map(g => g.name)).size, count);
  for (const name of ['경남|거창군|가조면', '강원|정선군|화암면', '전남|강진군|도암면']) {
    assert(added.some(group => group.name === name), name);
  }

  const places = createPlaces(data.towns, 32);
  for (const {x,z} of pins) {
    const local = places.near(x, z, 990).filter(p => p.role === 'rental');
    assert.equal(local.length, 1);
    assert.equal(local[0].x, x);
    assert.equal(local[0].z, z);
  }
  places.clear();
  assert.equal(places.retained(), 0);
  const bytes = towns => gzipSync(JSON.stringify(towns)).length;
  assert(bytes(data.towns) - bytes(old) < 5120);
});

test('compact travel index preserves every group and signed step in the source survey', () => {
  for (const [, x, z, steps] of data.towns) {
    assert.equal(x | 0, x);
    assert.equal(z | 0, z);
    assert.equal(steps.length % 3, 0);
    for (const step of steps) assert(Number.isInteger(step) && step >= -32768 && step <= 32767);
  }
  const all = createPlaces(data.towns);
  const travel = createPlaces(data.towns, 32);
  assert.equal(travel.count, all.count);
  for (const [, x, z] of data.towns) {
    const visible = travel.near(x, z, 210);
    assert.deepEqual(visible, all.near(x, z, 210));
    assert(travel.retained() <= 32);
  }
  travel.clear();
  const [, x, z] = data.towns[0];
  assert.deepEqual(travel.near(x, z, 600), all.near(x, z, 600));
});
