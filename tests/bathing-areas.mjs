// node tests/bathing-areas.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { beachIndex, onBeach } from '../scripts/lib/bathing-beaches.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

const box = (x, z, w, h) => [[x, z], [x + w, z], [x + w, z + h], [x, z + h], [x, z]];
const file = name => JSON.parse(readFileSync(new URL('../data/' + name, import.meta.url), 'utf8'));
const { beaches } = file('osm-beaches.json');
const { sites } = file('osm-bathing-areas.json');

test('the lagoon stays open regardless of winding order', () => {
  const outer = box(-500, -500, 1000, 1000);
  for (const reverse of [true, false]) {
    const hole = box(-250, -250, 500, 500);
    const inside = beachIndex([[outer, reverse ? hole.reverse() : hole]]);
    assert.ok(inside(-500, -500));
    assert.ok(inside(0, 500));
    assert.ok(inside(250, 100));
    assert.ok(inside(-300, 0));
    assert.ok(!inside(0, 0, 120));
    assert.ok(!inside(230, 0));
    assert.ok(!inside(230, 0, 20));
    assert.ok(inside(230, 0, 21));
    assert.ok(!inside(520, 520, 25));
    assert.ok(inside(520, 520, 29));
  }
});

test('separate polygons, including a land patch inside a hole', () => {
  const inside = beachIndex([[box(-400, -400, 800, 800), box(-300, -300, 600, 600)],
    [box(-10, -10, 20, 20)], [box(1200, 50, 50, 50)]]);
  assert.ok(inside(0, 0));
  assert.ok(!inside(170, 0, 120));
  assert.ok(!inside(800, 80, 120));
  assert.ok(inside(1210, 80));
});

test('distance thresholds remain strict across positive and negative grid seams', () => {
  for (const seam of [-2000, 0, 2000]) {
    const inside = beachIndex([[box(seam - 50, seam - 50, 40, 40)]]);
    assert.ok(inside(seam + 109, seam - 25, 120));
    assert.ok(!inside(seam + 110, seam - 25, 120));
    assert.ok(inside(seam - 25, seam + 14, 25));
    assert.ok(!inside(seam - 25, seam + 15, 25));
    assert.ok(inside(seam + 2500, seam - 20, 2511));
    assert.ok(!inside(seam + 2500, seam - 20, 2510));
  }
});

test('a concave shore leaves the inlet open', () => {
  const inside = beachIndex([[[[0, 0], [300, 0], [300, 50], [50, 50], [50, 300], [0, 300]]]]);
  assert.ok(inside(10, 250));
  assert.ok(inside(250, 10));
  assert.ok(!inside(200, 200, 120));
  assert.ok(inside(160, 160, 120));
});

test('curated and supplemental features stay queryable', () => {
  assert.ok(Object.keys(beaches).length >= 15);
  assert.ok(sites.length >= 236);
  assert.equal(new Set(sites.map(s => s.id)).size, sites.length);
  for (const beach of Object.values(beaches)) {
    assert.ok(onBeach(...xz(...beach.ring[0])), beach.name);
  }
  for (const { id, name, polygons } of sites) {
    assert.match(id, /^(way|relation)\/[1-9]\d*$/);
    assert.ok(name && polygons.length, id);
    for (const rings of polygons) {
      assert.ok(rings.length, id);
      for (const ring of rings) {
        assert.ok(ring.length >= 4, id);
        assert.deepEqual(ring[0], ring.at(-1), id);
        assert.ok(onBeach(...xz(...ring[0])), id);
        for (const [lon, lat] of ring) {
          assert.ok(lon >= 124 && lon <= 132 && lat >= 33 && lat <= 39, id);
        }
      }
    }
  }
});

test('check both Imrang components and island interiors on all three coasts', () => {
  const curated = beachIndex(Object.values(beaches).map(b => [b.ring.map(p => xz(...p))]));
  for (const [lon, lat] of [
    [129.2636269, 35.3176775], [129.2677023, 35.3213997], // Imrang
    [125.4270361, 34.6890653], // Heuksando
    [126.0516174, 34.2431803], // Gwanmaedo
    [130.8662697, 37.4596997], // Ulleungdo
    [126.9416799, 33.5051158], // Udo
    [126.4233181, 37.0467273], // Nanjido
  ]) {
    const p = xz(lon, lat);
    assert.ok(!curated(...p));
    assert.ok(onBeach(...p));
  }
  assert.ok(!onBeach(0, 0, 120));
});
