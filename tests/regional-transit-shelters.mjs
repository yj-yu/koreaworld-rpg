import assert from 'node:assert/strict';
import { findShelter, indexShelters, matchPacks } from '../tools/regional-transit/shelters.mjs';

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
console.log('Regional shelter matching passed');
