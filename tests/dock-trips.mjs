import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { closest, decode, distance } from '../public/phone/dock-trip-core.js';
import { pages, width } from '../public/phone/dock-pages.js';
import { dockDirectory, readPage } from '../public/phone/regional-docks.js';
import { dockLinks } from '../scripts/journey/dock-links.mjs';
import { connectOutings } from '../scripts/journey/dock-outings.mjs';
import { encode } from '../scripts/journey/dock-bake.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { EST } from '../public/traffic-ext/bus-net.js';

const data = JSON.parse(readFileSync('public/data/regional-docks.json'));
const points = data.points;
const lookup = dockDirectory(data);

test('Trip suggestions never expand the rental radius', () => {
  const remote = { x: -18051, z: 326864 };
  assert.deepEqual(lookup(remote), []);
  const top = closest(points, remote);
  const all = [];
  for (let i = 0; i < points.length; i += 3) {
    all.push({ id: i / 3, d: distance(remote, { x: points[i], z: points[i + 1] }) });
  }
  assert.deepEqual(top.map(s => s.id), all.sort((a, b) => a.d - b.d).slice(0, 5).map(s => s.id));
  assert.equal(closest(points, remote, '거 창군청')[0].name, '거창군청');
  assert.deepEqual(closest(points, remote, 'missing-no-such-dock'), []);
  assert.deepEqual(closest(points, {}), []);
});

test('Replay every rental, outing, return and onward boarding against published game data', () => {
  const geo = loadAreas();
  const docks = dockLinks();
  connectOutings(docks);
  const districts = new Set();
  let n = 0, visits = 0, stops = 0, boardings = 0, county = 0;
  for (const url of pages) {
    const bytes = readFileSync(url);
    assert.ok(bytes.length <= 18000 && gzipSync(bytes).length <= 6000);
    const pack = JSON.parse(bytes);
    for (const row of pack.rows) {
      const dock = docks[n++];
      assert.deepEqual(row, encode(dock, docks));
      const { area, outings, stops: lines } = decode(pack, dock, points, width);
      districts.add(area);
      if (area.endsWith('군')) county++;
      assert.equal(lookup(dock)[0][0], 0);
      visits += outings.length;
      for (const { place, end, back } of outings) {
        assert.equal(geo.names[geo.at(place.x, place.z)], area);
        assert.equal(geo.names[geo.at(end.x, end.z)], area);
        assert.equal(lookup(end)[0][0], 0);
        for (const candidate of docks) {
          if (candidate.area === area) assert.ok(distance(candidate, place) >= back);
        }
      }
      if (lines.length) stops++;
      for (const { stop, next, route, gap } of dock.choices) {
        assert.equal(route.stops[stop.i], stop);
        assert.equal(route.stops[stop.i + 1], next);
        assert.equal(route.est & EST.stops, 0);
        assert.equal(geo.at(stop.x, stop.z), dock.district);
        assert.ok(gap <= 400 && distance(stop, dock) <= 400);
        boardings++;
      }
    }
  }
  assert.deepEqual([n, districts.size, county, visits, stops, boardings], [913, 64, 46, 1825, 557, 2129]);
});

test('Reject stale coordinates, unknown returns, malformed schedules and oversized decoded data', async () => {
  const page = JSON.parse(readFileSync(pages[0]));
  const id = page.rows.findIndex(row => row[4].length);
  const [x, z] = page.rows[id];
  const station = { x, z, id };
  assert.throws(() => decode({ ...page, v: 2 }, station, points, width));
  for (const change of [
    r => r[0]++, r => r[3][0][3] = Infinity, r => r[4][0][5] = 8,
    r => r[4][0][6] = 1, r => r[4][0][1] += 1000, r => r[3][0][0] = '<b>',
  ]) {
    const copy = structuredClone(page);
    change(copy.rows[id]);
    assert.throws(() => decode(copy, station, points, width));
  }
  await assert.rejects(readPage(new Response('x'.repeat(18001)), 18000), /Oversize/);
});
