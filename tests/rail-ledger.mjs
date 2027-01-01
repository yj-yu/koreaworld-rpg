import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRailCore } from '../public/journey/rail-core.js';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { formatDay, nextStamp, unpackLedger } from '../public/journey/rail-ledger-core.js';
import { stationPicker } from '../public/journey/rail-transfer-picker.js';

const payload = readFileSync(new URL('../public/journey/rail-ledger.json', import.meta.url));
assert(payload.length <= 12288);
const data = JSON.parse(payload);
const o = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin;
const project = (lat, lon) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz];
const save = { rail: { '곡성': 719, '서울역': 113 } };
const untouched = JSON.stringify(save);
const rail = createRailCore(RAIL_DATA, project, save);
const entries = unpackLedger(data, rail);
assert.equal(entries.size, 209);
assert.equal([...entries.values()].filter(row => row.length > 3).length, 116);
assert.equal(data.rows.reduce((n, r) => n + (r.length - 3) / 2, 0), 241);
const station = name => rail.stations.find(s => s.name === name);
assert.deepEqual(entries.get(station('곡성')), ['곡성',119345,122499,19331015,0,19380922,1]);
assert.equal(formatDay(19331015),'1933-10-15');
assert.equal(entries.get(station('철암')).length, 3);
for (const omitted of ['서울역','용산','판교','판교(서천)','신경주','서화성']) {
  assert(station(omitted));
  assert(!entries.has(station(omitted)));
}
const list = [...entries.keys()];
const origin = station('곡성');
const picker = stationPicker(list, origin, null);
assert.equal(picker.nearest, origin);
assert.equal(picker.find('곡성역')[0].station, origin);
const complete = Object.fromEntries(list.map(s => [s.name, 1]));
for (const s of list) {
  // Compare stop order to an independent scan of every line through this station.
  const expected = s.lines.flatMap(line => line.st.map((other, i) =>
    [other, Math.abs(i - line.st.indexOf(s))])).filter(([other, steps]) =>
      steps && entries.has(other) && !save.rail[other.name]);
  const result = nextStamp(s, entries, save.rail);
  assert.equal(result?.hops ?? Infinity, Math.min(...expected.map(e => e[1])));
  if (result) {
    assert(result.line.st.includes(result.station));
    assert(!save.rail[result.station.name]);
  }
  assert.equal(nextStamp(s, entries, complete), undefined);
}
assert.equal(JSON.stringify(save), untouched);
// A nearer line can win, but an equal-distance line must not replace the first.
{
  const [far, left, right, transfer, skipped] = list.filter(s => s !== origin);
  const hub = { lines: [] };
  const first = { st: [far, left, hub, right] };
  const second = { st: [hub, skipped, transfer] };
  hub.lines.push({ st: [far] }, first, second);
  const probes = [];
  const profiles = { has(s) { probes.push(s); return s !== skipped && entries.has(s); } };
  const stamps = {};
  assert.deepEqual(nextStamp(hub, profiles, stamps), { station: left, line: first, hops: 1 });
  assert.deepEqual(probes, [left]);
  stamps[left.name] = 1;
  assert.deepEqual(nextStamp(hub, profiles, stamps), { station: right, line: first, hops: 1 });
  stamps[right.name] = 1;
  assert.deepEqual(nextStamp(hub, profiles, stamps), { station: far, line: first, hops: 2 });
  stamps[far.name] = 1;
  assert.deepEqual(nextStamp(hub, profiles, stamps), { station: transfer, line: second, hops: 2 });
  stamps[transfer.name] = 1;
  assert.equal(nextStamp(hub, profiles, stamps), undefined);
}

const target = nextStamp(origin, entries, save.rail).station;
assert(rail.stamp(target.x, target.z, 1200).stamped.includes(target));
assert.equal(save.rail[target.name], 1200);
assert.notEqual(nextStamp(origin, entries, save.rail)?.station, target);
assert.equal(rail.stamp(target.x, target.z, 1800).stamped.length, 0);

const good = ['곡성', 2, 3];
for (const rows of [[good, good], [['미등록역', 2, 3]], [['곡성', -1, 0]], [[...good, 19191022]],
                    [[...good, 20190229, 1]], [[...good, 20120301, 5]], [[...good, 20010101, 0, 20010101, 0]]]) {
  assert.throws(() => unpackLedger({ ...data, rows }, rail));
}
assert.throws(() => unpackLedger({ ...data, year: 2026 }, rail));
console.log('[PASS] 209 ledger stations, 241 dates, existing and newly earned station stamps');
