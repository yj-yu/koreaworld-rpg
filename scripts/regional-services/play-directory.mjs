import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { xz } from '../lib/korea-cells.mjs';

const data = name => JSON.parse(readFileSync(new URL('../../data/places/' + name + '.json', import.meta.url)));
const key = (name, x, z) => JSON.stringify([name, Math.round(x), Math.round(z)]);
const radius = 1000;

// Split by player position. Retain a one-kilometre margin of destinations
// on both sides of every cut so even a boundary query reads just one page.
export function playTree(rows, page, depth = 0) {
  const length = Buffer.byteLength(JSON.stringify(rows)) + 1;
  if (length <= 12288 && rows.length <= 240) return page(rows);
  if (depth >= 20) throw Error('Review dense park equipment cluster');
  for (const axis of depth % 2 ? [2, 1] : [1, 2]) {
    rows.sort((a, b) => a[axis] - b[axis]);
    const cut = rows[rows.length >> 1][axis];
    const left = rows.filter(row => row[axis] <= cut + radius);
    const right = rows.filter(row => row[axis] >= cut - radius);
    if (Math.max(left.length, right.length) === rows.length) continue;
    return [axis, cut, playTree(left, page, depth + 1), playTree(right, page, depth + 1)];
  }
  throw Error('Cannot fit equipment records around one street');
}

export function playDirectory(boxes, read, page) {
  const group = data('portal-leisure').groups.park;
  const play = data('park-play');
  if (play.version !== 1 || play.url !== group.url ||
      play.sha256 !== createHash('sha256').update(JSON.stringify(group.rows)).digest('hex') ||
      play.kinds.join() !== '조합놀이대,그네,시소,미끄럼틀,흔들놀이기구,놀이터') {
    throw Error('Refresh dated park equipment');
  }
  const byPin = new Map();
  for (const [index, date, mask] of play.records) {
    const [name, lat, lon] = group.rows[index];
    const pin = key(name, ...xz(lon, lat));
    if (byPin.has(pin) || !Number.isInteger(mask) || mask < 1 || mask > 63 ||
        new Date(date).toISOString().slice(0, 10) !== date || date < '2025-01-01') {
      throw Error('Invalid park equipment record');
    }
    byPin.set(pin, [mask, date]);
  }
  const rows = [];
  for (const box of boxes) {
    for (const [name, x, z, kind, ...access] of JSON.parse(read(box[4]))) {
      const info = byPin.get(key(name, x, z));
      if (kind === 'park' && info) rows.push([name, x, z, ...info, ...access]);
    }
  }
  if (rows.length < 3000) throw Error('Review park equipment coverage');
  const text = JSON.stringify({ version: 1, tree: playTree(rows, page) }) + '\n';
  if (Buffer.byteLength(text) > 4096) throw Error('Park equipment index exceeds 4 KiB');
  return text;
}
