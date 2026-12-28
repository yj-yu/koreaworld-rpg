// The walls and fences outside Seoul as they are written, for their tests
import { readFileSync } from 'node:fs';
import { decodeBarrier } from '../../public/grounds/barriers/format.js';
import { TILE, decodeTile, tileName } from '../../public/grounds/format.js';
import { DIR } from '../../scripts/lib/grounds/pack.mjs';

export const read = name => readFileSync(DIR + '/' + name);

/** Tiles: [{ gx, gz, rows }] */
export function barrierTiles() {
  const list = JSON.parse(read('index.json')).groups.barriers;
  return Array.from({ length: list.length / 2 }, (_, i) => ({ gx: list[2 * i], gz: list[2 * i + 1], rows: decodeTile(read(tileName('barriers', list[2 * i], list[2 * i + 1]))) }));
}

/** All pieces as sites, square by square, so that the ground round them is read once */
export function barrierSites(tiles) {
  const square = s => [s.x, s.z].map(v => Math.floor(v / 2000));
  return tiles.flatMap(({ gx, gz, rows }) => rows.map(row => decodeBarrier(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10)))
    .map(s => ({ s, q: square(s) })).sort((a, b) => a.q[0] - b.q[0] || a.q[1] - b.q[1]).map(o => o.s);
}
