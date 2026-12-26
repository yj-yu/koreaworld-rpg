// What the game already has in and around Seoul: the chunks of the city, and the arrows of the city survey.
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../../../', import.meta.url);

export function seoulChunks() {
  const { chunks } = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root)));
  return (i, j) => chunks[i + ',' + j] !== undefined;
}

// The city survey reaches past the last chunk of Seoul. True within 6 m of one of its arrows.
export function cityArrows() {
  const dir = new URL('public/data/lane-arrows/', root), cells = new Map(), key = (i, j) => i * 4194304 + j;
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.bin')) continue;
    const b = readFileSync(new URL(file, dir)), [i, j] = file.slice(0, -4).split('_').map(Number);
    for (let o = 134; o < b.length; o += 6) {
      const x = 4000 * i + 2000 + b.readInt16LE(o) / 10, z = 4000 * j + 2000 + b.readInt16LE(o + 2) / 10;
      const k = key(Math.floor(x / 6), Math.floor(z / 6));
      cells.has(k) ? cells.get(k).push([x, z]) : cells.set(k, [[x, z]]);
    }
  }
  return (x, z) => {
    const i = Math.floor(x / 6), j = Math.floor(z / 6);
    for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++)
      if (cells.get(key(p, q))?.some(a => Math.hypot(a[0] - x, a[1] - z) < 6)) return true;
    return false;
  };
}
