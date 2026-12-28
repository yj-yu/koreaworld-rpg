import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REGIONS } from '../public/app-ext/regional/access/local-cells.js';
import { bestRides, collectTile } from '../public/app-ext/regional/access/local-rides.js';
import { findTransfer } from '../public/app-ext/regional/access/local-transfer.js';

const pin = ([x, z]) => ['pin', '', 'p', Math.round(x / 10), Math.round(z / 10)];
const read = file => JSON.parse(readFileSync('public/bus/' + file + '.json', 'utf8'));

test('each regional tile gives both legs exactly the calls of two independent scans', t => {
  let tiles = 0, reused = 0;
  for (const region of REGIONS) {
    const keys = read(region + '/index');
    assert.ok(keys.length);
    for (const key of keys) {
      const tile = read(region + '/t_' + key);
      const a = pin(tile.s[0]), via = pin(tile.s[tile.s.length >> 1]), end = pin(tile.s.at(-1));
      const first = new Map(), routes = new Map();
      collectTile(first, region, tile, a, via, key, { routes, end });
      for (const [leg, from, to] of [[first, a, via], [routes, via, end]]) {
        const single = new Map();
        collectTile(single, region, tile, from, to, key);
        assert.deepEqual([...leg.keys()], [...single.keys()]);
        for (const [id, service] of leg) {
          assert.deepEqual(service.calls, single.get(id).calls);
          assert.deepEqual(service.counts, single.get(id).counts);
        }
        assert.deepEqual(bestRides(leg, from, to), bestRides(single, from, to));
      }
      const pins = new Set();
      for (const service of first.values()) for (const { point } of service.calls) pins.add(point.stop);
      for (const service of routes.values()) for (const { point } of service.calls) {
        if (pins.delete(point.stop)) reused++;
      }
      tiles++;
    }
  }
  assert.ok(reused >= tiles);
  t.diagnostic(tiles + ' tiles, ' + reused + ' shared pin references');
});

test('an onward-only call still needs a valid service and stop reference', () => {
  const s = [[0, 0, 0, 0, 'A'], [30000, 0, 0, 0, 'B'], [60000, 0, 0, 0, 'C']];
  const row = ['line', '42', 0, '', '', 0, 0, [1], 0, 0, [[0, 0, 2]]];
  const scan = () => collectTile(new Map(), 'jeolla', { s, r: [row] },
    pin(s[0]), pin(s[1]), undefined, { routes: new Map(), end: pin(s[2]) });
  assert.throws(scan, /Invalid daily runs/);
  row[7] = [210, 630, 6];
  row[10][0][2] = 3;
  assert.throws(scan, /Unknown stop/);
});

// Real rural transfers cover both extremes: a shared boarding pin in
// Jangheung and two platforms with the same name in Hongcheon.
for (const [tile, stops, lines, change, shared] of [
  ['jeolla/-1_41', [['방촌(산저)', -2842, 335445], ['관산버스터미널', -3650, 332890],
    ['신흥', -3397, 331170]], ['9-2-2', '8-5-2'], '봉동', true],
  ['gangwon/11_-5', [['원동다리골', 91246, -36658], ['두촌정류소', 92026, -33604],
    ['외후동', 92395, -35438]], ['22', '22-1'], '두촌정류소', false],
]) test('transfer via ' + change + ' preserves stop identity and source tile', async t => {
  const requests = new Set();
  t.mock.method(globalThis, 'fetch', async url => {
    assert.ok(!requests.has(url.href), 'duplicate read: ' + url);
    requests.add(url.href);
    return new Response(readFileSync(url));
  });
  const pins = stops.map(([name, x, z]) => [name, '', 'p', x, z]);
  const { pairs } = await findTransfer(...pins, { signal: new AbortController().signal });
  const pair = pairs.find(p => p.first.no === lines[0] && p.second.no === lines[1]);
  assert.ok(pair);
  const a = pair.first.to, b = pair.second.from;
  for (const point of [a, b]) {
    assert.equal(point[0], change);
    assert.equal(point[6].bus, tile);
  }
  assert.equal(a === b, shared);
  assert.equal(pair.gap === 0, shared);
  assert.deepEqual(pair.days, [true, true, true]);
});
