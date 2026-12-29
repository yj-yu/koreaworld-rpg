import assert from 'node:assert/strict';
import { findShelter, indexShelters, matchPacks, registeredShelter } from '../tools/regional-transit/shelters.mjs';

const stop = (id, x, z) => ({ id, name: '중앙 역', lon: 126.978 + x / 88237.38064104556, lat: 37.5665 - z / 110950 });
const row = [40, 50, 1000, 0, '중앙역'];
const index = indexShelters([row, [40, -50, -1000, 0, '중앙역']]);
const east = [[1, 0]], west = [[-1, 0]];
const a = stop('a', 5, 4);
assert.deepEqual(findShelter(a, index, east), [4, 5]);
assert.deepEqual(findShelter(stop('b', 4, -6), index, west), [4, -5]);
assert.equal(findShelter(a, index, west), undefined);
assert.equal(findShelter(a, index, [...east, ...west]), undefined);
assert.equal(findShelter(a, index), undefined);
assert.equal(findShelter({ ...a, name: '중앙역앞' }, index, east), undefined);
assert.equal(findShelter(stop('c', 4, 0), index, east), undefined);
assert.equal(findShelter(stop('d', 23, 5), index, east), undefined);
const ambiguous = indexShelters([row, [60, 50, 1000, 0, '중앙역']]);
assert.equal(findShelter(a, ambiguous, east), undefined);

const pack = { stops: [stop('west', -200, 5), a, stop('east', 200, 5)], routes: [{ stops: [0, 1, 2] }] };
const copy = structuredClone(pack);
assert.deepEqual(matchPacks([pack, copy], index), { matched: 1, stops: 3 });
assert.deepEqual(copy.stops[1].shelter, [4, 5]);
copy.stops[1].id = 'duplicate';
assert.deepEqual(matchPacks([pack, copy], index), { matched: 0, stops: 4 });
assert.equal(a.shelter, undefined);

// A wide shoulder may put the official point beyond the 12 m search.
// Its own baked road position is stronger evidence than a larger radius.
const wide = stop('town-A', 4, 18);
const registry = new Map([['A', { ...wide, id: 'A' }]]);
const project = () => ({ x: 4, z: 5, tx: 1, tz: 0 });
const registered = (s, dirs = east, place = project) =>
  registeredShelter(s, index, dirs, registry, place);
assert.equal(findShelter(wide, index, east), undefined);
assert.deepEqual(registered(wide), [4, 5]);
assert.equal(registered(wide, west), undefined);
assert.equal(registered(wide, [...east, ...west]), undefined);
assert.equal(registered(wide, []), undefined);
assert.equal(registered({ ...wide, id: 'town-B' }), undefined);
assert.equal(registered({ ...wide, lat: wide.lat + 0.000001 }), undefined);
assert.equal(registered({ ...wide, name: '다른 역' }), undefined);
assert.equal(registered(wide, east, () => 'noRoad'), undefined);
assert.equal(registered(wide, east, () => ({ ...project(), x: 4.1 })), undefined);
assert.equal(registered(wide, east, () => ({ ...project(), tx: -1 })), undefined);
const repeated = indexShelters([row, row]);
assert.equal(registeredShelter(wide, repeated, east, registry, project), undefined);

const run = s => ({ id: 'kr-a', stops: [s, stop('east', 200, 18)], routes: [{ stops: [0, 1] }] });
const single = run(wide);
matchPacks([single], index, registry, project);
assert.deepEqual(wide.shelter, [4, 5]);
const competing = run({ ...wide, id: 'town-B' });
registry.set('B', { ...wide, id: 'B' });
matchPacks([single, competing], index, registry, project);
assert.equal(wide.shelter, undefined);
assert.equal(competing.stops[0].shelter, undefined);
const prior = run(stop('town-early', 4, 4));
matchPacks([prior, single], index, registry, project);
assert.deepEqual(prior.stops[0].shelter, [4, 5]);
assert.equal(wide.shelter, undefined);
single.routes[0].departures = [];
matchPacks([single], index, registry, project);
assert.equal(wide.shelter, undefined);
console.log('Regional shelter matching passed');
