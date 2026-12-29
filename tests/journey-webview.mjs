import assert from 'node:assert/strict';
import { connections, version } from '../public/journey/connection-core.js';
import { districtRows } from '../public/journey/district-tour-data.js';
import { projectCircuit, resolveDistrict } from '../public/journey/district-tour-core.js';

const pack = {
  area: 'test', v: version,
  terms: [['Terminal', 300, 0, 'County', 0]],
  sites: [['Library', 100, 0, 'library']],
  stops: [['Board', 0, 0], ['Exit', 100, 0]],
  lines: [['T1', 7, 0]],
  rows: [[0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0]],
  airports: {
    terms: [['Airport', 0, 0, 'County', 2]],
    rows: [[1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1]],
  },
};
const decode = () => connections(pack, pack.area, { x: 0, z: 0 });
const row = districtRows()[0];
const city = { id: row[0], name: row[0] };
const project = (lat, lon) => [lon, lat];
const resume = () => resolveDistrict('district:' + city.id, [city], project);
const expected = resume();
const descriptor = Object.getOwnPropertyDescriptor(Object, 'hasOwn');
try {
  delete Object.hasOwn;
  const { pairs } = decode();
  assert.equal(pairs[0].terminal.type, 'airport');
  assert.equal(pairs[0].site.type, 'library'); // Non-enumerable category.
  assert.equal(pairs[0].legs[0][0].line.no, 'T1');
  assert.equal(pairs[0].legs[1].length, 0);
  assert.deepEqual(resume(), expected);
  for (const kind of ['constructor', '__proto__', 'toString']) {
    pack.sites[0][3] = kind;
    assert.throws(decode, /Unknown bus destination/);
    const invalid = [row[0], [row[1][0], kind, ...row[1].slice(2)], ...row.slice(2)];
    assert.throws(() => projectCircuit(invalid, city, project), /Invalid district stop/);
  }
} finally {
  if (descriptor) Object.defineProperty(Object, 'hasOwn', descriptor);
}
