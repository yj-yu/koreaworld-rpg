import assert from 'node:assert/strict';
import { metres, regions } from './districts.mjs';
import { classify } from './stops.mjs';
import { routeId } from './circuits.mjs';

function verifyText(ko, en) {
  assert.equal(typeof ko, 'string');
  assert.equal(typeof en, 'string');
  assert.match(ko, /[가-힣]/u);
  assert.match(en, /[a-z]/i);
  assert.doesNotMatch(en, /[가-힣]/u);
  for (const text of [ko, en]) {
    assert.equal(text.trim(), text);
    assert.doesNotMatch(text, /[<>\r\n]|undefined|\uFFFD/);
  }
}

export function verifyStop(tuple, area, lookup) {
  assert.ok(Array.isArray(tuple) && tuple.length === 4, 'Malformed relay stop');
  const [name, en, lat, lon] = tuple;
  verifyText(name, en);
  assert.ok(Number.isFinite(lat) && lat > 33 && lat < 39, 'Bad stop latitude');
  assert.ok(Number.isFinite(lon) && lon > 124 && lon < 132, 'Bad stop longitude');
  const point = { name, lat, lon };
  const label = classify(name);
  assert.ok(label && en.includes(label.en), 'Unrecognized stop name or role: ' + name);
  const district = lookup(point);
  assert.ok(district, 'Ambiguous service area: ' + name);
  assert.equal(district.id, area.id, name + ' grouped under wrong district');
  return { ...point, role: label.role, base: label.base };
}

export function checkSpacing(a, b) {
  const where = a.name + ' / ' + b.name;
  const game = Math.hypot((a.lon - b.lon) * 88237.38, (a.lat - b.lat) * 110950);
  const distance = metres(a, b);
  assert.ok(distance > 220 && game > 220, 'Overlapping stops: ' + where);
  return distance;
}

export function checkGeometry(points) {
  const [a, b, c] = points;
  const first = checkSpacing(a, b);
  const second = checkSpacing(b, c);
  const chord = checkSpacing(a, c);
  assert.ok(first <= 4800 && second <= 4800 && first + second <= 7600, 'Run is too long');
  assert.ok(first + second <= 1.9 * chord, 'Run doubles back');
  return first + second;
}

export function verifyCatalogue(directory, packs, centers, lookup) {
  const ids = new Set();
  const listed = new Set();
  const points = [];
  const areas = new Map(centers.filter(c => c.id).map(c => [c.id, c]));
  let total = 0;
  let longest = 0;
  let postal = 0;
  let countyRoutes = 0;
  assert.deepEqual(directory.map(({ id, name, en }) => ({ id, name, en })), regions);
  assert.deepEqual([...packs.keys()].sort(), regions.map(r => r.id).sort());
  for (const region of directory) {
    verifyText(region.name, region.en);
    const routes = packs.get(region.id);
    assert.ok(routes.length > 0);
    assert.equal(region.count, routes.length);
    const counts = new Map();
    const labels = new Set();
    const titles = new Set();
    for (const row of region.districts) {
      const area = areas.get(row.id);
      assert.equal(area?.region, region.id, 'Wrong province for ' + row.id);
      verifyText(row.name, row.en);
      for (const key of ['name', 'en', 'lat', 'lon']) assert.equal(row[key], area[key]);
      assert.ok(!listed.has(row.id), 'Repeated district: ' + row.id);
      assert.ok(Number.isSafeInteger(row.count) && row.count > 0);
      listed.add(row.id);
      counts.set(row.id, 0);
    }
    for (const route of routes) {
      const area = areas.get(route.district);
      assert.ok(counts.has(route.district), 'Orphaned route: ' + route.id);
      counts.set(route.district, counts.get(route.district) + 1);
      assert.match(route.id, /^rel-[a-z0-9-]+-[0-9a-f]{12}$/);
      assert.ok(!ids.has(route.id), 'Duplicate ID: ' + route.id);
      ids.add(route.id);
      verifyText(route.name, route.en);
      assert.ok(route.name.startsWith(area.name) && route.en.startsWith(area.en));
      for (const title of [route.name, route.en]) {
        assert.ok(!titles.has(title), 'Duplicate title: ' + title);
        titles.add(title);
      }
      assert.equal(route.stops.length, 3);
      const stops = route.stops.map(s => verifyStop(s, area, lookup));
      assert.equal(routeId(area, stops), route.id, 'Route ID no longer matches its itinerary');
      assert.equal(new Set(route.stops.map(s => s[1])).size, 3, 'Ambiguous English labels');
      assert.ok(new Set(stops.map(s => s.role)).size >= 2);
      const distance = checkGeometry(stops);
      total += distance;
      longest = Math.max(longest, distance);
      if (area.name.endsWith('군')) countyRoutes++;
      if (stops[0].role === 'post') postal++;
      for (const stop of stops) {
        const key = area.id + '/' + stop.base;
        assert.ok(!labels.has(key), 'Repeated stop label: ' + key);
        labels.add(key);
        points.push(stop);
      }
    }
    for (const area of region.districts) assert.equal(counts.get(area.id), area.count);
  }

  // Inspect other provinces as well. Latitude bounds avoid pairwise trig on
  // unrelated towns but leave the full 220 m neighbourhood in both scales.
  points.sort((a, b) => a.lat - b.lat);
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length && points[j].lat - points[i].lat < 0.003; j++) {
      checkSpacing(points[i], points[j]);
    }
  }
  return {
    districts: listed.size, counties: [...listed].filter(id => areas.get(id).name.endsWith('군')).length,
    routes: ids.size, countyRoutes, postal, stops: points.length,
    totalMetres: Math.round(total), longestMetres: Math.round(longest),
  };
}
