import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decode } from '../public/phone/intermodal/service.js';
import { prepare, search } from '../public/phone/intermodal/route.js';
import { alternatives } from '../public/phone/intermodal/alternatives.js';
import { latest, nearbyDeadlines } from '../public/phone/intermodal/arrive.js';

const read = file => readFileSync(new URL('../public/data/intermodal/' + file, import.meta.url));
const directory = JSON.parse(read('directory.json'));
const buffers = directory.modes.map(meta => Uint8Array.from(read(meta.filename)).buffer);
const reference = directory.modes.map((meta, i) => decode(buffers[i], meta));
const tables = directory.modes.map((meta, i) => decode(buffers[i], meta, undefined, true));
const packed = !!tables[0].words;
for (const [i, meta] of directory.modes.entries()) {
  // Unvisited services must still be checked. Damage the very last departure.
  const broken = buffers[i].slice(0);
  new DataView(broken).setUint16(broken.byteLength - 2, 2880, true);
  assert.throws(() => decode(broken, meta, undefined, true), /Bad departure/);
  if (packed) assert.equal(tables[i].words.buffer, buffers[i]);
}
const id = name => {
  const index = directory.stops.findIndex(s => s[0] === name);
  assert.notEqual(index, -1);
  return index;
};
let checked = 0;
for (const inbound of [false, true]) {
  for (const mode of ['any', 'rail', 'coach']) {
    const select = (rows, i) => mode === 'any' || mode === ['coach', 'rail'][i] ? rows : [];
    const baseline = prepare(directory, reference.map(select), inbound);
    const graph = prepare(directory, tables.map(select), inbound);
    assert.deepEqual(graph.offset, baseline.offset);
    assert.deepEqual(graph.entries, baseline.entries);
    if (packed) assert.equal(graph.rows.filter(Boolean).length, 0);
    const run = inbound ? latest : search;
    for (const [from, to, minute] of [['강릉', '간성', 360], ['목포', '완도', 580],
      ['해남', '광주', 1220], ['여수', '속초', 1439]]) {
      const query = { from: id(from), to: id(to), minute, weekday: 4, transfers: 2, mode };
      const actual = run(graph, query);
      assert.deepEqual(actual, run(baseline, query));
      if (packed && !inbound && mode === 'any' && from === '강릉') {
        assert.ok(actual.length);
        assert.ok(graph.rows.filter(Boolean).length < graph.rows.length / 2);
      }
      if (!actual.length) {
        const options = inbound ? nearbyDeadlines : alternatives;
        assert.deepEqual(options(directory, graph, query), options(directory, baseline, query));
      }
      checked++;
    }
    // Include every relative offset in both modes, even patterns not
    // reached by these queries. Reading a service twice reuses its views.
    for (const [i, expected] of baseline.rows.entries()) {
      const row = graph.rowAt(i);
      assert.deepEqual(row, expected);
      assert.equal(graph.rowAt(i), row);
    }
  }
}
console.log('[PASS] timetable index, lazy pattern parity and service validation', checked);
