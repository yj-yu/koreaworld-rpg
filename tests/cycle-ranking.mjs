import assert from 'node:assert/strict';
import test from 'node:test';
import { rank } from '../public/journey/cycle-atlas/ranking.js';
import { distance } from '../public/journey/trails/line.js';

const points = Array.from({ length: 900 }, (_, i) => ({
  lat: 33 + ((i * 73) % 113) / 20,
  lon: 125 + ((i * 17) % 113) / 20,
  road: i % 13 + 1,
  mask: i % 15 + 1,
  name: i % 3 ? '금강' : '한강',
}));

test('pages agree with a stable full sort including equal distances and source order', () => {
  for (const located of [false, true]) {
    for (const [road, required, query] of [[0,0,''], [0,3,'금강'], [2,1,''], [8,15,'한강'], [0,0,'없음']]) {
      const origin = located ? { lat: 36, lon: 127 } : null;
      const matches = query ? p => p.name.includes(query) : null;
      const expected = points.filter(p => (!road || p.road === road) &&
        (p.mask & required) === required && p.name.includes(query))
        .map(point => ({ point, metres: located ? distance(origin, point) : null }));
      if (located) expected.sort((a,b) => a.metres - b.metres);
      const result = rank(points, { road, required, origin }, matches);
      assert.equal(result.length, expected.length);
      if (origin) origin.lon += 1;
      for (let start = 0; start <= expected.length; start += 5) {
        assert.deepEqual(result.slice(start, start + 5), expected.slice(start, start + 5));
      }
      for (const start of [15, 0, 5]) {
        assert.deepEqual(result.slice(start, start + 5), expected.slice(start, start + 5));
      }
    }
  }
});

test('jumping beyond the first page preserves source identity for coincident stops', () => {
  const origin = { lat: 35, lon: 128 };
  const stops = Array.from({ length: 19 }, () => ({ ...origin, mask: 1 }));
  const result = rank(stops, { required: 1, origin });
  for (const offset of [15, 5, 10, 0]) {
    result.slice(offset, offset + 5).forEach(({ point, metres }, i) => {
      assert.equal(point, stops[offset + i]);
      assert.equal(metres, 0);
    });
  }
});
