// The flowering and leaf calendar: order of the seasons, the south before the north, records of real years.
import assert from 'node:assert/strict';
import { flowering, leaves, lookOf, looksOf, seoulDay, shiftOf, wordOf, wrapped } from '../public/gardens/plants/bloom.js';
import { PLANTS, on } from '../public/gardens/plants/species.js';

const SEOUL = { lat: 37.5665, lon: 126.978 };
const POCHEON = { lat: 37.756, lon: 127.165 };
const JEJU = { lat: 33.469, lon: 126.491 };
const SUNCHEON = { lat: 34.928, lon: 127.503 };
const JEONJU = { lat: 35.869, lon: 127.054 };

for (const p of [SEOUL, POCHEON, JEJU, SUNCHEON]) {
  const shift = shiftOf(p);
  for (let d = 1; d < 365; d++) assert(seoulDay(d, shift) > seoulDay(d - 1, shift) - 1e-9, `the year runs forward at ${p.lat} on ${d}`);
}
assert(Math.abs(seoulDay(100, shiftOf(SEOUL)) - 100) < .5, 'Seoul is its own measure');

/** First and last day on which more than half of the flowers are open */
function full(id, place) {
  const shift = shiftOf(place);
  const days = Array.from({ length: 365 }, (_, d) => d).filter(d => flowering(PLANTS[id], seoulDay(d, shift)) > .5);
  return [days[0], days.at(-1)];
}
const within = (id, place, day, slack) => { const [a, b] = full(id, place); assert(day >= a - slack && day <= b + slack, `${id} at ${place.lat}: ${a} to ${b}, seen on ${day}`); };
// more than half open, forecast of the forest service for 2022 from its records since 2009, right to five days (korea.kr 148900291, bravo.etoday.co.kr 13186)
within('cherry', POCHEON, on(4, 18), 5);
within('azalea', POCHEON, on(4, 12), 5);
within('cherry', JEJU, on(4, 3), 5);
// tulips of Suncheon on 11 and 12 April 2026, roses of Jeonju on 24 May 2017
within('tulip', SUNCHEON, on(4, 12), 3);
within('rose', JEONJU, on(5, 24), 5);
assert(full('cherry', JEJU)[0] < full('cherry', SUNCHEON)[0] && full('cherry', SUNCHEON)[0] < full('cherry', POCHEON)[0]);
assert(full('chrysanthemum', JEJU)[0] >= full('chrysanthemum', POCHEON)[0], 'autumn is later in the south');

// the end of December: nothing in leaf that is not evergreen, only the flowers of winter
for (const place of [SEOUL, POCHEON, SUNCHEON, JEJU]) {
  for (const [id, p] of Object.entries(PLANTS)) {
    const look = lookOf(id, on(12, 28), shiftOf(place));
    if (!p.ever && place !== JEJU) assert.equal(look.leaf, 'bare', `${id} at ${place.lat}`);
    if (look.open) assert(['camellia', 'silvergrass', 'bougainvillea', 'orchid'].includes(id), `${id} flowers in December`);
  }
}
assert.equal(lookOf('banana', on(12, 28), shiftOf(SEOUL), true).leaf, 'green');
assert.equal(leaves(PLANTS.maple, on(11, 5)), 'turned');
assert.equal(leaves(PLANTS.tulip, on(7, 1)), 'bare', 'bulbs rest in summer');
assert(lookOf('holly', on(12, 28), shiftOf(SEOUL)).fruit && !lookOf('holly', on(7, 1), shiftOf(SEOUL)).fruit);
for (const [id, p] of Object.entries(PLANTS)) for (const [a, b] of p.bloom) assert(a < b && b < 365 && p.tint.length, id);
const looks = [{ leaf: 'turned', open: 3, fruit: true }, { leaf: 'bare', open: 0, fruit: false }];
assert.deepEqual(looksOf(wordOf(looks)), looks);
assert(wrapped(on(12, 28), shiftOf(JEJU)) && !wrapped(on(6, 1), shiftOf(SEOUL)) && wrapped(on(2, 1), shiftOf(SEOUL)));
console.log(`gardens bloom: ${Object.keys(PLANTS).length} plants [OK]`);
