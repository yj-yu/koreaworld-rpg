// Some curved kerbs extend the zebra outside its measured road span.
// Test the actual worker with adjacent markings present. Keep only a
// simple 3-by-2 (or 3-by-4 on wider roads) quad grid, no corner wings.
import { inflateRawSync } from 'node:zlib';
import { crossingIndex, crossingSlot } from '../../../src/crossing-data.js';
import { packOf } from '../../../public/structs/footways/slot.js';
import { extraRows } from './packs.mjs';
import { crossingWorker } from './worker.mjs';

export function cellsOf(points) {
  const cells = new Map();
  for (const row of points) {
    const tx = Math.floor(row[1] / 5000), tz = Math.floor(row[2] / 5000);
    const key = tx + ',' + tz;
    if (!cells.has(key)) cells.set(key, { tx, tz, rows: [] });
    cells.get(key).rows.push(row);
  }
  return cells;
}

export async function plainStripes(files, points) {
  const extra = extraRows(points), omit = new Set();
  for (const { tx, tz, rows } of cellsOf(points).values()) {
    const name = 'xw_' + packOf(tx, tz) + '.bin';
    const slot = set => crossingSlot(crossingIndex(inflateRawSync(set.get(name))), tx, tz);
    const before = slot(files), added = slot(extra);
    if (added.length !== rows.length * 6) throw Error('Missing supplemental slot');
    const run = crossingWorker(tx, tz);
    const size = async marks => (await run(marks)).road.idx.length / 3;
    const base = await size(before);
    const triangles = i => added[6 * i + 4] > 7 ? 24 : 12;
    const total = rows.reduce((sum, _, i) => sum + triangles(i), 0);
    if (await size(before.concat(added)) - base === total) continue;
    for (const [i, [id]] of rows.entries()) {
      const mark = added.slice(i * 6, i * 6 + 6);
      if (await size(before.concat(mark)) - base !== triangles(i)) omit.add(id);
    }
  }
  return points.filter(([id]) => !omit.has(id));
}
