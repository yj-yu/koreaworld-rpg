// Compare the game's combined calendar with independent expansion of
// every shipped service. No network, simulated clock or graph required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REGIONS } from '../public/traffic-ext/bases.js';
import { trips } from '../public/traffic-ext/bus-service.js';

function expand(d) {
  if (!d) return [];
  if (d.length !== 3) return d.at(-1) < 0 ? d.slice(0, -1) : d;
  const [first, last, n] = d;
  if (!n) return [];
  if (n === 1) return [first];
  return Array.from({ length: n }, (_, i) => first + (last - first) * i / (n - 1));
}

const weekend = [5, 6, 0], holiday = [2, 0, 4];
let routes = 0, calls = 0;
function check(wd, sat, sun) {
  const route = { wd, sat, sun };
  const weekday = expand(wd), saturday = expand(sat || wd), sunday = expand(sun || sat || wd);
  for (const [days, expected] of [
    [weekend, [weekday, saturday, sunday]],
    [holiday, [weekday, sunday, weekday]]
  ]) {
    const actual = trips(route, days);
    const all = expected.flatMap((a, i) => a.map(m => m + (i - 1) * 1440)).sort((a, b) => a - b);
    assert.deepEqual(actual, all);
    assert.equal(trips(route, days), actual, 'repeated route lookups must reuse the cached calendar');
    calls += actual.length;
  }
  routes++;
}

const read = file => JSON.parse(readFileSync(new URL('../public/bus/' + file + '.json', import.meta.url)));
for (const region of ['seoul', ...REGIONS.map(r => r.id)]) {
  const seen = new Set();
  for (const tile of read(region + '/index')) {
    for (const row of read(region + '/t_' + tile).r) {
      if (seen.has(row[0])) continue;
      seen.add(row[0]);
      check(row[7], row[8], row[9]);
    }
  }
  assert.ok(seen.size, region);
}
for (const row of read('coach/index').r) check(row[4], 0, 0);

// Friday's final runs overlap the Saturday service. Equal departures
// still need two distinct vehicle slots. Sunday explicitly has no runs.
assert.deepEqual(trips({
  wd: [1380, 1450, 1460, -1], sat: [0, 20, 3], sun: [300, 300, 0]
}, weekend), [-60, 0, 10, 10, 20, 20]);
console.log({ routes, calls });
