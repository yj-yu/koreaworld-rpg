// Writes the tiles of a group of grounds and its part of public/data/grounds/index.json. Tiles of the group that have no rows any more go.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { TILE, encodeTile, tileName, tileOf } from '../../../public/grounds/format.js';

export const DIR = path.resolve(import.meta.dirname, '../../../public/data/grounds');

/** items: [{ x, z, row: numbers after the middle }] in metres. The order of the items is kept within a tile */
export function tilesOf(items) {
  const tiles = new Map();
  for (const { x, z, row } of items) {
    const [gx, gz] = [tileOf(x), tileOf(z)];
    const k = gx + ',' + gz;
    if (!tiles.has(k)) tiles.set(k, { gx, gz, rows: [] });
    tiles.get(k).rows.push([Math.round((x - gx * TILE) * 10), Math.round((z - gz * TILE) * 10), ...row]);
  }
  return [...tiles.values()].sort((a, b) => a.gx - b.gx || a.gz - b.gz).map(t => ({ ...t, bytes: encodeTile(t.rows) }));
}

/** meta: { source, release }. check: only compare; answers the names that differ */
export function writeGroup(group, items, meta, { check = false, dir = DIR } = {}) {
  const tiles = tilesOf(items);
  const names = new Set(tiles.map(t => tileName(group, t.gx, t.gz)));
  const differ = [];
  if (!check) mkdirSync(dir, { recursive: true });
  for (const t of tiles) {
    const name = tileName(group, t.gx, t.gz);
    const file = path.join(dir, name);
    if (existsSync(file) && Buffer.compare(readFileSync(file), t.bytes) === 0) continue;
    differ.push(name);
    if (!check) writeFileSync(file, t.bytes);
  }
  const own = new RegExp(`^${group}_-?\\d+_-?\\d+\\.bin$`);
  for (const name of existsSync(dir) ? readdirSync(dir) : []) {
    if (!own.test(name) || names.has(name)) continue;
    differ.push(name);
    if (!check) rmSync(path.join(dir, name));
  }
  const list = path.join(dir, 'index.json');
  const before = existsSync(list) ? readFileSync(list, 'utf8') : '';
  const index = before ? JSON.parse(before) : { groups: {} };
  const groups = { ...index.groups, [group]: tiles.flatMap(t => [t.gx, t.gz]) };
  const text = JSON.stringify({ ...meta, groups: Object.fromEntries(Object.keys(groups).sort().map(k => [k, groups[k]])) }) + '\n';
  if (text !== before) {
    differ.push('index.json');
    if (!check) writeFileSync(list, text);
  }
  return { differ, tiles: tiles.length, bytes: tiles.reduce((s, t) => s + t.bytes.length, 0) };
}
