// Riverside paths lie on the bank that is drawn, not on the stored terrain above it, and still reach bridges and roads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getWorkerBridges } from '../src/han-geo.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { quadFlip } from '../src/chunk-decode.js';
import { manifest } from '../scripts/lib/seoul-road-worker.mjs';
import { displayedGround } from '../scripts/lib/displayed-ground.mjs';
import { roadTiles } from '../scripts/lib/road-tiles.mjs';
import { lowerPaths, trimPaths } from '../public/structs/bank-paths.js';

const overview = decodeTerrainOverview(Uint8Array.from(readFileSync(new URL('../public/' + manifest.terrain.overview, import.meta.url))).buffer);
const drawn = await displayedGround(['7,4', '8,4']);
const build = await roadTiles(manifest, overview, getWorkerBridges());
const hanging = async low => {
  let area = 0, high = 0, sunk = 0;
  for (const [tx, tz] of [[15, 8], [16, 8]]) { // Ttukseom: paths used to hang up to 5 m over the bank
    const { pos: p, idx, detail } = (await build(tx, tz, low)).road;
    for (let m = 0; m < idx.length; m += 3) {
      const d = detail[idx[m]];
      if (!(d > 0 && d < 1)) continue;
      const [a, b, c] = [0, 1, 2].map(k => 3 * idx[m + k]), mid = k => (p[a + k] + p[b + k] + p[c + k]) / 3;
      const over = mid(1) - drawn(mid(0), mid(2));
      if (!Number.isFinite(over)) continue;
      const s = Math.abs((p[b] - p[a]) * (p[c + 2] - p[a + 2]) - (p[c] - p[a]) * (p[b + 2] - p[a + 2])) / 2;
      area += s; if (over > .5) high += s; if (over < -.05) sunk += s;
    }
  }
  return { area, high, sunk };
};
const before = await hanging(false), after = await hanging(true);
// 325 m2 since the banks have a 1 m survey and the levee roads their surveyed heights, over 500 before.
assert.ok(before.high > 250, 'the stored terrain leaves paths in the air here ' + before.high);
assert.ok(after.high < before.high * .2, `hanging path ${before.high.toFixed()} to ${after.high.toFixed()} m2`);
assert.ok(after.sunk < 5, 'no path goes under the bank ' + after.sunk);

// A path 40 m long on ground lowered by 3 m. One end meets a deck that stays at the old height.
{
  const n = 105, flat = h => new Float32Array(n * n).fill(h), low = [{ tx: 0, tz: 0, x0: -20, z0: -20, n, cell: 10, heights: flat(7), cover: new Uint8Array(n * n) }];
  const pos = [], uv = [], detail = [], dy = .065;
  for (let x = 100; x <= 140; x += 2) for (const z of [199, 201]) { pos.push(x, 10 + dy, z); uv.push(z === 199 ? 1 : -1, x); detail.push(.04); }
  const end = detail.length;
  for (const z of [199, 201]) { pos.push(100, 10.1, z); uv.push(0, 0); detail.push(0); } // the deck
  const road = { pos: Float32Array.from(pos), uv: Float32Array.from(uv), detail: Float32Array.from(detail), bs: [120, 10, 200, 25] };
  const fit = lowerPaths(road, [0, end, dy], dy, low, quadFlip, () => 10), y = i => road.pos[3 * i + 1];
  assert.ok(fit.starts.has(0));
  assert.ok(Math.abs(y(0) - 10.065) < 1e-4 && Math.abs(y(1) - 10.065) < 1e-4, 'joined to the deck');
  for (let i = 2; i < end; i += 2) assert.ok(y(i - 2) - y(i) >= -1e-4 && y(i - 2) - y(i) <= .401, 'climbs at one in five');
  assert.ok(Math.abs(y(end - 1) - 7.065) < 1e-4, 'the far end lies on the bank');
  assert.equal(y(end), Math.fround(10.1), 'the deck stays');
  // Nothing moves where the bank is drawn as stored, or without river tiles.
  assert.equal(lowerPaths(road, [0, end, dy], dy, null, quadFlip, () => 10), undefined);
}
// Beside paving a path ends in a clean line (its wear starts past the drawn edge); beside grass it still frays, and roads, steps and paving stay as they are.
{
  const road = { pos: new Float32Array([0, 0, 0, 0, 0, 3, 5, 0, 0, 5, 0, 3, 9, 0, 0, 9, 0, 3]), detail: new Float32Array([.06, .06, .06, 0, 1, -1]) };
  trimPaths(road, x => x < 1 ? 0 : x < 6 ? 2 : 0);
  const [a, b, c, ...rest] = road.detail, wear = .78; // most the shader takes off, in metres (pn * .9 - .12)
  assert.ok(Math.min(a, b) * 25 - .06 * 25 > wear + .5, 'no wear at the edge on paving');
  assert.ok(Math.abs(c - .06) < 1e-6 && rest.join() === '0,1,-1');
}
console.log(`bank-paths ok: hanging path ${before.high.toFixed()} to ${after.high.toFixed()} m2 of ${after.area.toFixed()}`);
