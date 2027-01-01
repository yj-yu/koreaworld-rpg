import test from 'node:test';
import assert from 'node:assert/strict';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { compactAreas } from '../scripts/regional-services/import-areas.mjs';
import { areaIndex, loadAreas } from '../scripts/regional-services/areas.mjs';

const point = (a, b) => [127 + a / 1000, 36 + b / 1000];
const rect = (l, t, r, b) => [
  point(l, t), point(r, t), point(r, b), point(l, b), point(l, t)
];
const feature = (code, county, coordinates, type = 'Polygon') => ({
  properties: { sgg: code, sggnm: county, sidonm: '충청남도' },
  geometry: { type, coordinates }
});
const probe = (areas, a, b) => areas.names[areas.at(...xz(...point(a, b)))];

test('towns share a district ID, even when islands have opposite winding or span grid cells', () => {
  const west = feature('44110', '천안시동남구', [rect(-80, -10, 0, 10)]);
  const islands = feature('44110', '천안시동남구', [
    [rect(10, 10, 20, 20).reverse()], [rect(40, -80, 60, -60)]
  ], 'MultiPolygon');
  const areas = areaIndex(compactAreas([west, islands]));
  assert.deepEqual(areas.names, ['', '충남 천안시 동남구']);
  for (const p of [[-79, 0], [-1, -5], [15, 15], [55, -75]]) {
    assert.equal(probe(areas, ...p), areas.names[1]);
  }
  assert.equal(probe(areas, 1, 1), '');
});

test('holes and uncovered water are not snapped to the nearest district', () => {
  const areas = areaIndex(compactAreas([
    feature('44710', '금산군', [rect(-30, -40, 30, 40), rect(-20, -10, 20, 10)]),
    feature('44760', '부여군', [rect(-5, -5, 5, 5)])
  ]));
  assert.equal(probe(areas, 25, 0), '충남 금산군');
  assert.equal(probe(areas, 15, 0), '');
  assert.equal(probe(areas, 0, 0), '충남 부여군');
  assert.equal(probe(areas, 20, 1), '');
  assert.equal(probe(areas, -35, 0), '');
});

test('county borders and conflicting overlaps are left blank regardless of import order', () => {
  const a = feature('44710', '금산군', [rect(-10, -10, 0, 10)]);
  const b = feature('44760', '부여군', [rect(0, -10, 10, 10)]);
  const c = feature('44770', '서천군', [rect(8, 8, 12, 12)]);
  for (const features of [[a, b, c], [c, b, a]]) {
    const areas = areaIndex(compactAreas(features));
    assert.equal(probe(areas, -1, 1), '충남 금산군');
    assert.equal(probe(areas, 1, 1), '충남 부여군');
    for (const p of [[0, 0], [0, 10], [0, -10], [5, -10], [9, 9]]) {
      assert.equal(probe(areas, ...p), '');
    }
  }
});

test('rays through a polygon vertex do not toggle the result twice', () => {
  const diamond = [point(-5, 0), point(0, 5), point(5, 0), point(0, -5), point(-5, 0)];
  const areas = areaIndex(compactAreas([feature('44710', '금산군', [diamond])]));
  assert.equal(probe(areas, 0, 0), '충남 금산군');
  assert.equal(probe(areas, 2, 3), '');
  assert.equal(probe(areas, -5, 0), '');
  assert.equal(probe(areas, -6, 0), '');
});

test('an invalid or mixed release cannot silently replace the offline snapshot', () => {
  const square = rect(1, 1, 9, 9);
  const item = feature('44710', '금산군', [square]);
  assert.throws(() => compactAreas([feature('44710', '금산군', [square.slice(1)])]), /Open/);
  assert.throws(() => compactAreas([item, feature('44710', '부여군', [square])]), /Inconsistent/);
  assert.throws(() => compactAreas([feature('44710', '금산군', [], 'Point')]), /Missing/);
  assert.throws(() => compactAreas([feature('44710', '금산군', [square.map(p => p.slice().reverse())])]), /WGS84/);
  const [district] = compactAreas([item]);
  assert.throws(() => areaIndex([district, district]), /district/);
});

test('published polygons distinguish islands, homonymous counties and the Seoul exclusion', () => {
  const areas = loadAreas();
  assert.equal(areas.names.length, 232);
  assert.equal(new Set(areas.names).size, 232);
  assert.ok(Buffer.byteLength(JSON.stringify(areas.names)) < 5200);
  for (const [x, z, label] of [
    [-157557, 319651, '전남광주 신안군'], // Hongdo branch school
    [-62482, 487882, '제주 서귀포시'], // Gapa branch school
    [346308, 8914, '경북 울릉군'], // Ulleung elementary school
    [179400, 44500, '강원 태백시'],
    [80900, 302800, '경남 남해군'],
    [...xz(128.4679, 38.3805), '강원 고성군'],
    [...xz(128.3223, 34.9731), '경남 고성군'],
    [0, 0, ''], [NaN, NaN, ''], [Infinity, 1, ''], [...xz(130, 36), '']
  ]) assert.equal(areas.names[areas.at(x, z)], label);
});
