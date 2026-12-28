// node tests/shore-placements.mjs
// Use the shipped, rounded positions. Add --require-terrain for the active
// Jeju passenger crossing (requires rendered terrain or network access).
// Reproduce from the previous PBOT with these commands in order:
//   node scripts/bake-port-boats.mjs --beaches
//   node scripts/bake-port-boats.mjs --rendered
//   node scripts/bake-country-harbours.mjs
//   node scripts/bake-harbours.mjs --port=jeju
// Check the static hulls separately with:
//   node tests/port-boats-rendered.mjs --require-terrain
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onBeach } from '../scripts/lib/bathing-beaches.mjs';
import { beachRepair } from '../scripts/lib/port-beach-repair.mjs';
import { hullPoints, refit } from '../scripts/lib/port-hull-repair.mjs';
import { createSpots } from '../public/countryside/harbour/spots.js';
import { PORTS } from '../public/harbours/ports.js';

function fixture(records) {
  const bytes = Buffer.alloc(12 + records.length * 10);
  bytes.write('PBOT');
  bytes.writeUInt16LE(1, 4);
  bytes[6] = 1;
  bytes.writeUInt32LE(records.length, 8);
  records.forEach(([x, z, yaw, k], i) => {
    const offset = 12 + i * 10;
    bytes.writeInt32LE(x * 10, offset);
    bytes.writeInt32LE(z * 10, offset + 4);
    bytes[offset + 8] = yaw;
    bytes[offset + 9] = k;
  });
  return bytes;
}

const first = [-100, 5.6, 255, 0], last = [60, -20, 17, 1];
const source = fixture([first, [30, 0, 128, 0], [1400, 0, 0, 1], last]);
const original = Buffer.from(source);
const blocked = x => x === 30 || x === 1400;
const repair = beachRepair(source, blocked, {});
assert.deepEqual(repair.fixed, [[-100, 5.6, 5.75], [60, -20, 23]]);
const far = { x: 500, z: 0, n: 1, k: 0 };
const near = { x: 80, z: 0, n: 2, k: 0 };
const wrongKind = { x: 30, z: 0, n: 1, k: 1 };
const jobs = repair.assignments([far, wrongKind, near]);
assert.equal(jobs.size, 1, 'No remote substitution for an isolated vessel');
assert.equal(jobs.get(near)[0].index, 1, 'Use the nearest matching harbour');
assert.throws(() => repair.replace(repair.lost[0], 300, 0, 1), /replacement/);
repair.replace(repair.lost[0], 560, -5, 34);
assert.throws(() => repair.replace(repair.lost[0], 610, 0, 2), /replacement/);
assert.deepEqual(repair.encode(), fixture([first, [56, -0.5, 34, 0], last]));
assert.deepEqual(source, original, 'Leave the input untouched');
assert.throws(() => beachRepair(source.subarray(0, -1)), /PBOT/);
assert.throws(() => beachRepair(source, blocked, { quay: { at: [1400, 0] } }), /passenger/);
const unsupported = fixture([[0, 0, 0, 2]]);
assert.throws(() => beachRepair(unsupported), /vessel/);

// A protected berth can turn in place but its centre may never move.
const ferry = { x: 0, z: 0, k: 1, yaw: 0 };
const shoal = (x, z) => Math.abs(x - 5.5) > 2 || z < 22;
const turned = refit(ferry, shoal, () => false, true);
assert.equal(turned.x, 0);
assert.equal(turned.z, 0);
assert.notEqual(turned.yaw, 0);
assert.equal([...hullPoints(turned)].length, 9);
assert.equal([...hullPoints(turned, 1.5)].length, 8);
assert.ok([...hullPoints(turned)].every(p => shoal(...p)));
assert.equal(refit(ferry, () => false, () => true, true), null);
const fishing = { x: 0, z: 0, k: 0, yaw: 0 };
const slid = refit(fishing, x => x > 0, x => x >= 8, false);
assert.equal(slid.x, 8);
assert.equal(slid.z, 0);
assert.equal(refit(fishing, x => x > 0, () => false, false), null);

const file = path => readFileSync(new URL('../public/data/' + path, import.meta.url));
const boats = file('port-boats.bin');
const checked = beachRepair(boats);
assert.equal(checked.lost.length, 0, 'A second repair should be a no-op');
assert.deepEqual(checked.encode(), boats);
const ferries = [];
for (let o = 12; o < boats.length; o += 10) {
  const x = boats.readInt32LE(o) / 10, z = boats.readInt32LE(o + 4) / 10;
  const ferry = boats[o + 9] === 1;
  assert.ok(!onBeach(x, z, ferry ? 25 : 120), 'Boat in bathing area at ' + [x, z]);
  if (ferry) ferries.push([x, z]);
}
for (const [id, port] of Object.entries(PORTS)) {
  if (port.ship) continue;
  assert.ok(ferries.some(([x, z]) => Math.hypot(port.at[0] - x, port.at[1] - z) < 1), id);
}
const harbours = createSpots(JSON.parse(file('country/harbours.json')));
const all = harbours.near(0, 0, 900000);
assert.equal(all.length, harbours.count);
assert.ok(all.length > 0);
for (const p of all) {
  assert.ok(!onBeach(p.x, p.z, 25), 'Harbour goods on the beach in ' + p.county + ' at ' + [p.x, p.z]);
}
console.log('Clear of bathing areas:', checked.fixed.length, 'boats and', all.length, 'harbour placements');

// At a scheduled berth, the active ferry uses its baked lane heading even
// when tied up. A correction to the static vessel alone leaves it grounded.
if (process.argv.includes('--require-terrain')) {
  const { renderTerrain } = await import('../scripts/lib/render-terrain.mjs');
  const { wayOut } = await import('../public/harbours/service.js');
  const terrain = await renderTerrain();
  const route = wayOut('jeju');
  assert.ok(Number.isFinite(route.T) && route.T > 0);
  let probes = 0;
  for (let step = 0; step <= Math.ceil(route.T * 2); step++) {
    const t = Math.min(route.T, step / 2);
    const { x, z, out, back } = route.at(t);
    for (const angle of [out, back]) {
      for (const point of hullPoints({ x, z, yaw: angle * 128 / Math.PI, k: 1 })) {
        assert.equal(await terrain.coverAt(...point), 3, 'Jeju ferry at ' + t + 's, point ' + point);
        probes++;
      }
    }
  }
  console.log('Jeju passenger lane clear:', probes, 'hull probes');
  process.exit(0);
}
