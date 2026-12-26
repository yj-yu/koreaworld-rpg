// Cuts rows into tiles of 16 km, the size of the regional road and building files, and writes them for the web.
import fs from 'node:fs';
import path from 'node:path';

export const TILE = 16000;
const r1 = v => Math.round(v * 10) / 10;

/** pack(row, x, z) -> array for the file, with x and z in metres from the corner of the tile. Returns the keys of the tiles written. */
export function writeTiles(dir, prefix, rows, pack) {
  const tiles = new Map();
  for (const row of rows) {
    const tx = Math.floor(row.x / TILE), tz = Math.floor(row.z / TILE), key = tx + '_' + tz;
    if (!tiles.has(key)) tiles.set(key, []);
    tiles.get(key).push(pack(row, r1(row.x - tx * TILE), r1(row.z - tz * TILE)));
  }
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (f.startsWith(prefix + '_') && !tiles.has(f.slice(prefix.length + 1, -5))) fs.rmSync(path.join(dir, f));
  let bytes = 0, largest = 0;
  for (const [key, list] of tiles) {
    list.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
    const text = JSON.stringify(list) + '\n';
    fs.writeFileSync(path.join(dir, `${prefix}_${key}.json`), text);
    bytes += text.length; largest = Math.max(largest, text.length);
  }
  return { keys: [...tiles.keys()].sort(), bytes, largest };
}
