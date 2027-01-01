// Bank survey patches stop short of the surfaced fork on Olympic-daero.
// Fit a short dry approach to the existing NGII A2 deck, offline. The
// approach curve and shoulder fall-off are estimates, not survey readings.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { setHanRiverData } from '../src/hanriver.js';
import { editBank } from './lib/han-meter.mjs';
import { viaductControls } from './lib/viaduct-controls.mjs';

const [mode] = process.argv.slice(2);
assert(['--check', '--write'].includes(mode), 'Use --check or --write');
const data = new URL('../public/', import.meta.url);
const file = new URL('chunks/height_-10_1.bin', data);
setHanRiverData(JSON.parse(readFileSync(new URL('data/han-river.json', data))));
const input = readFileSync(file);
const { tile, encode } = editBank(input);
assert.equal(tile.tx, -10);
assert.equal(tile.tz, 1);

const [deck] = viaductControls.get('-9170.1,1270.8,-9011.9,1412.2');
assert.equal(deck, 17.42);
const start = deck - .12; // Surface offset at the approach, in metres
const x0 = -9170.1, z0 = 1270.8;
const ux = x0 + 9343.5, uz = z0 - 1083.9;
const len = Math.hypot(ux, uz);
const u = ux / len, v = uz / len;
const smooth = t => t * t * (3 - 2 * t);

function floorAt(x, z) {
  // Signed distances along and across the last straight before the split.
  const s = u * (x - x0) + v * (z - z0), w = u * (z - z0) - v * (x - x0);
  if (s < -38 || s > 42) return;
  // Follow the 18 m surface branch to its first bend. Do not fill the
  // viaduct underside or the median once the two alignments separate.
  const axis = Math.max(0, Math.min(9, .292 * s));
  const edge = -8.5 + 12.5 * smooth(Math.min(1, Math.max(0, s / 21)));
  const margin = Math.max(w - axis - 8.5, edge - w);
  if (margin > 2.5) return;
  let h;
  // The wheel probes start to see the closed end of the 12.5 m deck
  // (6.25 m radius plus .6 m) before reaching the seam.
  if (s < -7.5) {
    const t = (s + 38) / 30.5;
    h = 16.48 + (start - 16.48) * smooth(t) + .52 * t * (1 - t) ** 2;
  } else if (s < 0) h = start;
  else if (s < 22) {
    const t = s / 22;
    h = start + .27 * smooth(t) + .33 * t * (1 - t) ** 2;
  } else h = start + .27 - .25 * smooth((s - 22) / 20);
  return Math.round((h - .19 * Math.max(0, margin) ** 2) * 100);
}

// Just past the fork a surface lane dips as it passes the lower
// carriageway. Tie two vertical curves to the existing lane centre
// heights at -60 m and +20 m. These are local terrain samples and
// estimated tangent grades. Keep the adjacent lower roadway outside
// the mask. The approach normals come from the surface branch vertices.
function laneAt(x, z, cm) {
  const dx = x + 9059.3, dz = z - 1405.2;
  const [a, b] = dx * .587 + dz * .809 < 0 ? [53.9, 61.7] : [24.9, 35.9];
  const length = Math.hypot(a, b);
  const s = (dx * a + dz * b) / length, w = (dx * b - dz * a) / length;
  if (s < -60 || s > 20 || w < -8 || w > 6.5) return cm;
  const y0 = 16.727, y1 = 13.094, entry = -.022, exit = .025, inLen = 23, outLen = 32;
  // Solve for a single constant grade between the parabolas. Match the
  // endpoint elevations and both tangents without raising the whole road.
  const g = (y1 - y0 - (entry * inLen + exit * outLen) / 2) / (80 - (inLen + outLen) / 2);
  const t = s + 60, q = s - 20;
  const y = t < inLen ? y0 + entry * t + .5 * (g - entry) * t * t / inLen
    : q > -outLen ? y1 + exit * q + .5 * (exit - g) * q * q / outLen
    : y0 + .5 * (entry + g) * inLen + g * (t - inLen);
  // Only the paved centre is levelled. A tolerance growing towards the
  // shoulders and ends keeps the fit idempotent and retains the verges.
  const right = s < -5 ? 6.5 : 6.5 - (s + 5) / 25;
  if (w >= right) return cm;
  const edge = Math.max(0, (w - 3.8) / (right - 3.8), (-3.8 - w) / 4.2, 1 - t / 7, 1 + q / 7);
  const band = 22 * smooth(edge);
  const h = y * 100;
  return Math.round(Math.max(h - band, Math.min(h + band, cm)));
}

let changed = 0, maxLift = 0, count = 0, graded = 0, peak = 0;
for (const [key, grid] of tile.fine) {
  const tx = Math.round(key / 2048), tz = key - tx * 2048;
  if (tx < -185 || tx > -181 || tz < 24 || tz > 28) continue;
  // Adjacent 50 m grids store their shared perimeter twice. Apply the
  // same floor to both copies and leave cover bits and the raw DEM alone.
  for (let j = 0; j <= 50; j++) for (let i = 0; i <= 50; i++) {
    const x = 50 * tx + i, z = 50 * tz + j;
    const k = j * 51 + i;
    const grade = laneAt(x, z, grid[k]);
    if (grade !== grid[k]) {
      assert(Math.abs(grade - grid[k]) <= 35, 'Unexpected level on the ground lane ' + [x, z, grade, grid[k]]);
      peak = Math.max(peak, Math.abs(grade - grid[k]));
      grid[k] = grade;
      graded++;
    }
    const target = floorAt(x, z);
    if (target == null) continue;
    count++;
    if (grid[k] >= target) continue;
    const lift = target - grid[k];
    assert(lift <= 90 && grid[k] > 1550, 'Unexpected lower ground ' + [x, z, grid[k], target]);
    grid[k] = target;
    changed++;
    maxLift = Math.max(maxLift, lift);
  }
}
assert(count > 1000, 'Missing survey at the fork');
const result = Buffer.from(encode());
console.log('Yeomchang fork lifts', changed, 'maximum cm', maxLift, 'bend adjustments', graded, 'maximum cm', peak);
if (mode === '--write' && (changed || graded)) writeFileSync(file, result);
else assert(result.equals(input), 'Stale Olympic-daero approach');
