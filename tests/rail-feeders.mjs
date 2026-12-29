import assert from 'node:assert/strict';
import { createRailCore, FROM_MAX, ARRIVE_R } from '../public/journey/rail-core.js';
import { RAIL_DATA } from '../public/journey/rail-data.js';

// Distances in metres. A nearer dead end is not a usable departure.
// The two shared stations have different transfer times.
const data = {
  access: 1800, transfer: 1200,
  stations: [
    ['Dead end', 1000, 0], ['A', FROM_MAX, 0], ['B', 60000, 0],
    ['C', 75000, 0], ['D', 100000, 0], ['Other', -FROM_MAX, 0],
    ['Isolated', 0, 70000]
  ],
  lines: [
    ['branch', 'Branch', [0, 6], [0, 3000]],
    ['local', 'Local', [1, 2, 3], [0, 900, 1500]],
    ['express', 'Express', [2, 3, 4], [0, 720, 1800]],
    ['other', 'Other', [5, 2], [0, 5400]]
  ]
};
const rail = createRailCore(data, (x, z) => [x, z], {});
const ride = (x, z = 0) => rail.trip(x, z, 100000, 0);
assert.deepEqual(ride(0), {
  from: 'A', to: 'D', line: 'Local', via: 'C', nextLine: 'Express',
  min: Math.round((1800 + 1500 + 1200 + 1080) / 60)
});
assert.equal(ride(-1).from, 'Other', 'the nearest eligible departure wins');
assert.equal(ride(0, 1), null, 'the radius is circular and inclusive');
assert.equal(ride(1000 - ARRIVE_R), null, 'a station origin cannot borrow another station');
assert.equal(ride(20000).from, 'B', 'keep the existing direct ride at the distance limit');
assert.equal(ride(35000).via, undefined, 'direct service beats a closer feeder');
assert.equal(ride(100000 - 14999), null);
assert.equal(rail.trip(0, 0, 100000, ARRIVE_R + 1), null);
assert.deepEqual(rail.saved, {}, 'route estimates do not stamp stations');

// On real corridors compare with an independent search over station-origin
// cards. Never infer an interchange from proximity or a matching label.
const project = (lat, lon) => [(lon - 127) * 88237.38064104556, (37.56 - lat) * 110950];
const network = createRailCore(RAIL_DATA, project, {});
const station = name => network.stations.find(s => s.name === name);
const origins = ['태백', '벌교', '울진', '문경', '군산', '영월', '수안보온천'];
const destinations = ['군산', '안강', '서대전', '구미', '전주', '강릉', '목포', '순천', '안동'];
let recovered = 0;
for (const name of origins) {
  const { x, z } = station(name), fx = x + 1600;
  const nearby = network.stations.filter(s => Math.hypot(s.x - fx, s.z - z) <= FROM_MAX)
    .sort((a, b) => Math.hypot(a.x - fx, a.z - z) - Math.hypot(b.x - fx, b.z - z));
  for (const dest of destinations) {
    const end = station(dest);
    // Far enough that all candidate rides meet the 15 km trip threshold.
    if (Math.hypot(end.x - fx, end.z - z) < FROM_MAX + 15000) continue;
    const options = nearby.map(s => network.trip(s.x, s.z, end.x, end.z)).filter(Boolean);
    const expected = options.find(t => !t.via) ?? options[0] ?? null;
    const result = network.trip(fx, z, end.x, end.z);
    assert.deepEqual(result, expected, name + ' to ' + dest);
    if (result?.via) recovered++;
  }
}
assert.ok(recovered > 0);
assert.deepEqual(network.saved, {});
console.log('Regional rail, off-station transfer estimates:', recovered);
