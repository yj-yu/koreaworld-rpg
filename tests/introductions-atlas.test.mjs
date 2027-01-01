import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { geometry, ring, projection } from '../public/god/introductions/atlas.js';
import { neighbours } from '../public/god/introductions/neighbours.js';

const json = file => JSON.parse(fs.readFileSync(new URL('../public/data/' + file, import.meta.url)));
const layers = geometry(json('seoul-district-boundaries.json'), json('han-river.json'));
const mapo = layers.districts.find(d => d.name === '마포구').paths.flat();

test('the local overview includes all 25 districts and a finite river width', () => {
  assert.equal(layers.districts.length, 25);
  assert.ok(layers.water.length > 5);
  for (const point of layers.water) {
    assert.ok(point.metres > 0);
    assert.ok(Number.isFinite(point.lat) && Number.isFinite(point.lon));
  }
  for (const district of layers.districts) {
    for (const path of district.paths) {
      assert.ok(path.length >= 3);
      for (const point of path) {
        assert.ok(point.lat > 37.4 && point.lat < 37.8);
        assert.ok(point.lon > 126.7 && point.lon < 127.3);
      }
    }
  }
});

test('bad map data is rejected before coordinates can reach the SVG', () => {
  assert.throws(() => ring(''));
  assert.throws(() => ring('AQ=='));
  assert.throws(() => ring('%%%'));
});

test('all stops fit in the overview, with north up and east to the right', () => {
  const { project, scale } = projection(mapo);
  assert.ok(scale > 0);
  for (const person of neighbours) {
    const p = person.anchors.home;
    const [x, y] = project(p);
    assert.ok(x >= 0 && x <= 360 && y >= 0 && y <= 244);
    assert.ok(project({ ...p, lat: p.lat + 0.0001 })[1] < y);
    assert.ok(project({ ...p, lon: p.lon + 0.0001 })[0] > x);
  }
});

test('the projection centres coincident visits and preserves the metre scale', () => {
  const a = neighbours[0].anchors.home;
  assert.deepEqual(projection([a, a]).project(a), [180, 122]);
  const north = { ...a, lat: a.lat + 100 / 110540 };
  const { project, scale } = projection([a, north]);
  assert.ok(Math.abs((project(a)[1] - project(north)[1]) / scale - 100) < 1e-6);
});
