import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { overpassDirectory } from '../scripts/build-regional-overpasses.mjs';
import { createWalkSurvey } from '../public/structs/footways/page.js';
import { axis, shortRow, RUN } from '../public/structs/overpasses/axis.js';
import { crossings, crossingAt } from '../public/structs/overpasses/directory.js';
import { crossesRoad, fitOverpass } from '../public/structs/overpasses/fit.js';
import { nearest, roadClear, sameCell } from '../scripts/lib/overpasses/placement.mjs';
import { strip } from '../scripts/lib/overpasses/obstacles.mjs';

const road = { ax: 50, az: 250, bx: 450, bz: 250, c: 2, half: 8, walkable: true };
const row = nearest(250, 247, 32, 4, [road]);
assert.deepEqual(row, [0, 0, 2500, 2500, 512, 320, 40]);
assert.equal(nearest(250, 220, 32, 4, [road]), undefined);
assert.equal(nearest(250, 247, 18, 4, [road]), undefined);
assert.ok(roadClear(row, [road]));
assert.ok(!roadClear(row, [road, { ...road, ax: 253, bx: 253, bz: 340 }]));
assert.ok(!roadClear(row, [road, { ...road, az: 272, bz: 272 }]));
assert.ok(sameCell(row, () => true));
assert.ok(!sameCell(shortRow(250, 10, 1, 0, 32, 4), () => true));
assert.ok(!sameCell(row, (x, z) => z < 275));

const box = strip(row, 1);
assert.ok(box([245, 245, 270, 245]));
assert.ok(!box([230, 200, 230, 300]));
assert.ok(box([200, 200, 280, 200, 280, 300, 200, 300], true));

const all = [shortRow(-750, 2250, 0, -1, 22, 2), row, shortRow(1710, -1230, 1, -1, 20, 3)];
const keys = crossings(all);
assert.equal(keys.byteLength, 12 * all.length);
for (const r of all) assert.deepEqual(crossingAt(keys, r[0], r[1]), r);
assert.equal(crossingAt(keys, 2, 0), undefined);
assert.equal(crossingAt(null, 0, 0), undefined);
assert.equal(crossings([row, row]), null);
assert.equal(crossings([[0, 0, 2500, 2500, 0, 320, 500]]), null);

const matching = { c: 3, w: 10, pts: [[100, 250], [400, 250]] };
assert.ok(crossesRoad(row, [matching]));
assert.ok(!crossesRoad(row, []));
assert.ok(!crossesRoad(row, [{ ...matching, b: true }]));
assert.ok(!crossesRoad(row, [matching, { c: 3, w: 4, pts: [[250, 256], [250, 300]] }]));
const items = fitOverpass(row, () => 7);
assert.equal(items.length, 3);
assert.equal(items[0].t, 0);
assert.deepEqual(items[0].Y, [13.2, 13.2]);
for (const [i, stair] of items.slice(1).entries()) {
  assert.deepEqual(stair.P[0], items[0].P[i]);
  assert.deepEqual(stair.Y, [13.2, 7]);
  assert.equal(Math.abs(stair.P[0][1] - stair.P[1][1]), RUN);
}
assert.equal(fitOverpass(row, () => -1e9), undefined);
assert.equal(fitOverpass(row, (x, z) => z > 280 ? -8 : 0), undefined);
assert.equal(fitOverpass(row, (x, z) => z > 278 ? 5 : 0), undefined);
assert.equal(fitOverpass(row, () => NaN), undefined);
assert.ok(Math.abs(axis(row).uz - 1) < 1e-6);


// A crossing can be in a town with no NGII pavement widths. Its data
// should arrive on the directory request alone, without a new network trip.
const original = globalThis.fetch;
try {
  const requests = [];
  globalThis.fetch = async url => {
    requests.push(url);
    return { ok: true, json: async () => ({ packs: [], overpasses: all }) };
  };
  const tileFiles = (_, load) => {
    let promise;
    return k => promise ||= load(k);
  };
  const survey = createWalkSurvey({ assetUrl: name => name, tileFiles,
    roadPack: () => { throw Error('No pavement pack expected'); } });
  assert.equal(survey.overpass(0, 0), undefined);
  await survey.ready(0, 0);
  await survey.ready(3, 3);
  assert.deepEqual(requests, ['data/regional-footways/index.json']);
  assert.deepEqual(survey.overpass(0, 0), row);
  assert.equal(survey.overpass(3, 3), undefined);
  assert.equal(survey.of(0, 0), null);

  // A browser may still have the preceding index in its cache.
  for (const rows of [undefined, ['broken'], [row, row]]) {
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ packs: [], overpasses: rows }) });
    const fallback = createWalkSurvey({ assetUrl: name => name, tileFiles, roadPack: assert.fail });
    await fallback.ready(0, 0);
    assert.equal(fallback.overpass(0, 0), undefined);
  }
} finally {
  globalThis.fetch = original;
}


const index = new URL('../public/data/regional-footways/index.json', import.meta.url);
const { pedestrianSource, overpasses } = JSON.parse(readFileSync(index));
assert.deepEqual({ pedestrianSource, overpasses }, overpassDirectory());
console.log('[PASS] ground lane, flyover and staircase clearance, packed survey, terrain fit and rebake');
