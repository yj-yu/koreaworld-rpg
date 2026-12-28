// Exercise the producer and browser reader together without a server.
// The final check runs the public CLI in comparison mode, without writing.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decode, lowerBound, nextRun } from '../public/phone/intermodal/service.js';
import { encodeServices, groupTrips, walkLinks } from '../tools/intermodal/pack.mjs';

const root = new URL('../', import.meta.url);
const dir = new URL('public/data/intermodal/', root);
const data = JSON.parse(readFileSync(new URL('directory.json', dir)));
// Node buffers can share a larger slab. The browser receives exactly the
// bytes of the file, including the table's last byte.
const asBuffer = bytes => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const stops = [['A', 0, 0], ['B', 500, 0], ['A', 0, 0]];
const trip = (start, changes) => ({
  line: 'Local', days: 1, calls: [[0, start, start], [1, start + 9, start + 10], [2, start + 19, start + 19]],
  ...changes
});
const group = (...trips) => groupTrips({ stops, trips });
const rows = group(
  trip(90), trip(10), trip(90), trip(1439), trip(2879),
  trip(10, { days: 64 }), trip(10, { estimated: true }),
  trip(10, { departureEstimated: true }), trip(10, { estimated: true, departureEstimated: true }),
  trip(10, { line: 'Express' }),
  trip(10, { calls: [[0, 10, 10], [1, 19, 21], [2, 29, 29]] }),
  trip(10, { calls: [[0, 10, 10], [1, 19, 20], [0, 29, 29]] })
);
assert.equal(rows.length, 8, 'only identical patterns, masks, labels and provenance may share runs');
const { labels, bytes } = encodeServices(rows);
assert.deepEqual(labels, ['Local', 'Express']);
assert.equal(bytes.toString('ascii', 0, 4), 'KWI1');
assert.equal(bytes.readUInt32LE(4), rows.length);
assert.equal(bytes.readUInt32LE(8 + 4 * rows.length), bytes.length);
const meta = { labels, marker: rows.length, size: stops.length, base: 21 };
const buffer = asBuffer(bytes);
const services = decode(buffer, meta);
assert.deepEqual(decode(buffer, meta, { id: 23 }), [], 'no boardings at a terminal');
assert.deepEqual(decode(buffer, meta, { id: 21, destination: 21 }), [services.at(-1)],
  'a circular service returns to the same platform later');
assert.deepEqual(decode(buffer, meta, { id: 22, destination: 21 }), [services.at(-1)],
  'a destination before boarding only counts on the return');
assert.deepEqual([...services[0].runs], [10, 90, 1439, 2879]);
assert.deepEqual(services.map(r => r.flags), [0, 0, 1, 2, 3, 0, 0, 0]);
for (const [i, row] of services.entries()) {
  const [line, days, flags, pattern, runs] = rows[i];
  assert.deepEqual([row.line, row.days, row.flags, row.base], [line, days, flags, 21]);
  assert.deepEqual([...row.calls], pattern);
  assert.deepEqual([...row.runs], runs);
  assert.equal((bytes.readUInt32LE(12 + i * 4) - bytes.readUInt32LE(8 + i * 4)),
    8 + 2 * (pattern.length + runs.length));
  if (new Uint8Array(Uint16Array.of(1).buffer)[0] === 1) {
    assert.equal(row.calls.buffer, buffer);
    assert.equal(row.runs.buffer, buffer);
  }
}
// Incoming dwell at the first stop is before the trip's time origin.
// There is no earlier leg on which the rider could have boarded.
const first = encodeServices(group(trip(11, { calls: [[0, 8, 11], [2, 32, 33]] })));
const [start] = decode(asBuffer(first.bytes), { ...meta, marker: 1 });
assert.deepEqual([...start.calls], [0, 0, 0, 2, 21, 22]);
assert.deepEqual([...start.runs], [11]);
assert.deepEqual(decode(asBuffer(encodeServices([]).bytes), { ...meta, marker: 0 }), []);
assert.deepEqual([0, 10, 11, 90, 2880].map(v => lowerBound(services[0].runs, v)), [0, 0, 1, 1, 4]);
assert.equal(nextRun(services[0], 1, 1439, 1439), 1439, 'Monday 47:59 belongs to Tuesday evening');
assert.equal(nextRun(services[0], 1, 1439, 1438), Infinity);
assert.equal(nextRun(services[1], 5, 1420, 1450), 1450, 'Sunday follows Saturday');

// Bad source records should fail the bake even before integer conversion.
for (const bad of [{ line: '' }, { days: 0 }, { days: 128 }, { days: 1.2 }, { calls: [[0, 1, 1]] }]) {
  assert.throws(() => group(trip(10, bad)), /Invalid trip/);
}
for (const calls of [
  [[0, 10, 10], [3, 20, 20]], [[0, 10, 10], [1.5, 20, 20]],
  [[0, 10, 11], [1, 10, 12]], [[0, 10, 10], [1, 20, 19]],
  [[0, -1, 0], [1, 20, 20]], [[0, 10, 10], [1, NaN, 21]],
  [[0, 10, 10], [1, 19, 20.1]], [[0, 2879, 2879], [1, 4320, 4320]]
]) assert.throws(() => group(trip(10, { calls })), /Invalid call/);
assert.throws(() => group(trip(2880)), /search span/);
assert.throws(() => group(trip(0, { calls: [[0, 0, 0], [1, 1440, 1440]] })), /search span/);

// Corrupt a copy at one boundary at a time. Never modify the packed files.
function corrupt(edit, message) {
  const copy = Buffer.from(bytes);
  edit(copy);
  assert.throws(() => decode(asBuffer(copy), meta), message);
  // Even a corrupt row that the board would discard must fail validation.
  assert.throws(() => decode(asBuffer(copy), meta, { id: 23 }), message);
}
const offset = bytes.readUInt32LE(8), calls = offset + 8, runs = calls + 3 * 3 * 2;
corrupt(b => b.write('KWI2'), /Incompatible/);
corrupt(b => b.writeUInt32LE(rows.length + 1, 4), /Incompatible/);
corrupt(b => b.writeUInt32LE(b.length + 2, 8 + rows.length * 4), /Incompatible/);
corrupt(b => b.writeUInt32LE(offset + 2, 8), /Bad pattern/);
corrupt(b => b.writeUInt32LE(offset, 12), /Bad pattern/);
corrupt(b => b.writeUInt16LE(labels.length, offset), /Bad service/);
corrupt(b => b.writeUInt16LE(0x100, offset + 2), /Bad service/);
corrupt(b => b.writeUInt16LE(1, offset + 4), /Bad service/);
corrupt(b => b.writeUInt16LE(0, offset + 6), /Bad service/);
corrupt(b => b.writeUInt16LE(stops.length, calls), /Bad stop/);
corrupt(b => b.writeUInt16LE(12, calls + 8), /Bad stop/);
corrupt(b => b.writeUInt16LE(8, calls + 14), /Bad stop/);
corrupt(b => b.writeUInt16LE(2880, runs + 6), /Bad departure/);
corrupt(b => b.writeUInt16LE(10, runs + 2), /Bad departure/);
corrupt(b => b.writeUInt16LE(8, runs + 2), /Bad departure/);
for (const n of [0, 3, 7, offset - 1, bytes.length - 1]) assert.throws(() => decode(buffer.slice(0, n), meta));
const padded = Buffer.concat([bytes, Buffer.alloc(2)]);
padded.writeUInt32LE(padded.length, 8 + rows.length * 4);
assert.throws(() => decode(asBuffer(padded), meta), /Truncated/);

// Distances are rounded up. Same-name stops stay distinct and a colocated
// pair is still a link between two identities, never a zero-cost merge.
assert.deepEqual(walkLinks([['A', 0, 0], ['A', 0, 0], ['B', 450, 600], ['C', 450, 600.1]]),
  [[0, 1, 0], [0, 2, 750], [1, 2, 750], [2, 3, 1]]);
assert.throws(() => walkLinks([['A', 0, NaN]]), /Invalid station/);
assert.equal(data.version, 1);
assert.deepEqual(data.modes.map(m => m.filename), ['coach.bin', 'rail.bin']);
let base = 0;
for (const mode of data.modes) {
  assert.equal(mode.base, base);
  const file = readFileSync(new URL(mode.filename, dir));
  const services = decode(asBuffer(file), mode);
  assert.equal(services.length, mode.marker);
  const used = new Set();
  for (const row of services) {
    assert.ok(row.calls[1] === 0 && row.calls[2] === 0);
    assert.ok(row.calls.at(-1) < 1440);
    assert.ok(mode.base ? row.flags === 0 : row.days === 127 && (row.flags === 1 || row.flags === 3));
    for (let i = 0; i < row.calls.length; i += 3) used.add(row.calls[i]);
  }
  assert.equal(used.size, mode.size, 'all directory entries take part in a service');
  base += mode.size;
}
assert.equal(base, data.stops.length);
assert.deepEqual(walkLinks(data.stops), data.walks);
const log = execFileSync(process.execPath, ['tools/intermodal/build.mjs', '--check'],
  { cwd: fileURLToPath(root), encoding: 'utf8' });
for (const file of ['directory.json', 'rail.bin', 'coach.bin']) assert.ok(log.includes(file));
console.log('[PASS] intermodal binary round trip, corruption, transfer distances and reproducible bake');
