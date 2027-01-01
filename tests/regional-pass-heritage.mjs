import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { routes as trails } from '../public/journey/regional-pass/trails.js';
import { routes as tourism } from '../public/journey/regional-pass/tourism.js';

// Check game waypoints only. Distances are straight-line estimates, not path lengths.
function meters([,, a, b], [,, c, d]) {
  const scale = Math.cos((a + c) * Math.PI / 360);
  return 111195 * Math.hypot(c - a, (d - b) * scale);
}

const ids = new Set();
const records = new Set();
const counties = new Set();
for (const [kind, routes] of Object.entries({ trails, tourism })) {
  const file = new URL('../public/journey/regional-pass/' + kind + '.js', import.meta.url);
  const source = readFileSync(file, 'utf8');
  const refs = [...source.matchAll(/\], \/\/ (\d{13})\s*$/gm)].map(m => m[1]);
  assert.equal(refs.length, routes.flatMap(r => r.stops).length, kind);
  for (const ref of refs) {
    assert(!records.has(ref), 'Repeated KHS reference ' + ref);
    records.add(ref);
  }
  assert(gzipSync(source).length < 4096, kind + ' exceeds its small lazy-load budget');
  for (const route of routes) {
    assert(route.id.startsWith(kind + '-'));
    assert.match(route.id, /^[a-z]+-[a-z]+$/);
    assert(!ids.has(route.id), route.id);
    ids.add(route.id);
    counties.add(route.name.split(' ')[0]);
    assert.match(route.name, /^[가-힣]+ /);
    assert.match(route.en, /^[A-Z]/);
    assert.match(route.source, /Korea Heritage Service/);
    assert(route.stops.length >= 3 && route.stops.length <= 5, route.id);
    for (const [i, stop] of route.stops.entries()) {
      const [ko, en, lat, lon] = stop;
      assert.match(ko, /[가-힣]/);
      assert.match(en, /^[A-Za-z][A-Za-z -]+$/);
      assert(lat > 33 && lat < 39 && lon > 125 && lon < 130, ko);
      for (const previous of route.stops.slice(0, i)) {
        assert(meters(previous, stop) > 250, 'Overlapping stop pair in ' + route.id);
      }
      if (i) assert(meters(route.stops[i - 1], stop) < 10000, 'Long leg in ' + route.id);
    }
  }
}
assert(counties.size >= 19);
console.log('KHS regional pass:', ids.size, 'routes,', counties.size, 'counties,', records.size, 'sites');
