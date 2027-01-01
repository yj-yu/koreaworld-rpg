// Offline verification against the game's 40 m ESA WorldCover grid.
// Run from the repository root with an optional path to public/korea.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { piers } from '../public/journey/islands/piers.js';
import { onShore } from '../public/journey/islands/southern-shores.js';
import { localPier } from '../public/journey/islands/return-window.js';

const root = process.argv[2] ?? 'public/korea';
// Empty sea tiles are omitted. A tracked tile missing locally is an error.
const tracked = new Set(execFileSync('git', ['ls-tree', '--name-only', 'HEAD:public/korea'],
  { encoding: 'utf8', maxBuffer: 8 << 20 }).trim().split('\n'));
const tiles = new Map();
function dry(x, z) {
  const tx = Math.floor(x / 400), tz = Math.floor(z / 400);
  const name = 'lc_' + tx + '_' + tz + '.bin';
  if (!tracked.has(name)) return false;
  if (!tiles.has(name)) {
    const data = inflateRawSync(readFileSync(join(root, name)));
    assert.equal(data.readUInt32LE(0), 0x434c4b53);
    assert.equal(data.readUInt16LE(4), 400);
    assert(data.length >= 160008);
    tiles.set(name, data);
  }
  const value = tiles.get(name)[8 + (z - tz * 400) * 400 + x - tx * 400];
  return value !== 13 && value !== 255;
}

const key = (x, z) => x + ',' + z;
function connected(x, z) {
  const cells = new Set();
  const stack = [[x, z]];
  while (stack.length) {
    const [i, j] = stack.pop();
    if (cells.has(key(i, j)) || !dry(i, j)) continue;
    cells.add(key(i, j));
    assert(cells.size < 60000, 'Check for an unintended land bridge');
    stack.push([i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]);
  }
  return cells;
}

for (const id of ['saryang', 'mara', 'heuksan', 'yeocheon', 'soan', 'yokji', 'dumi', 'sadong',
  'sado', 'chudo', 'sanghwa', 'hahwa', 'jedo', 'gaedo', 'jabong', 'ando', 'yeokpo', 'sonjuk', 'daedong', 'dongdo', 'seodo',
  'yeoseok', 'mojeon', 'dsongdo', 'wolho', 'dokjeong', 'daedura', 'nabal', 'woljeon', 'hoenggan', 'sogeomun', 'gwangdo']) {
  const p = piers[id];
  const x = Math.floor((p.lon - 126.978) * 88237.38064104556 / 40);
  const z = Math.floor((37.5665 - p.lat) * 110950 / 40);
  const island = connected(x, z);
  const radius = Math.ceil(p.radius / 40) + 1;
  let covered = 0;
  for (let i = x - radius; i <= x + radius; i++) {
    for (let j = z - radius; j <= z + radius; j++) {
      if (!dry(i, j)) continue;
      const pos = { lon: 126.978 + (i + 0.5) * 40 / 88237.38064104556, lat: 37.5665 - (j + 0.5) * 40 / 110950 };
      const here = island.has(key(i, j));
      assert.equal(onShore(id, pos), here, id + ' ' + key(i, j));
      if (!here) continue;
      const pier = localPier(pos)?.id;
      // Another landing on the same connected island can be nearer.
      const target = piers[pier];
      assert(target && island.has(key(
        Math.floor((target.lon - 126.978) * 88237.38064104556 / 40),
        Math.floor((37.5665 - target.lat) * 110950 / 40)
      )), id + ' ' + key(i, j) + ' -> ' + pier);
      covered++;
    }
  }
  assert(covered > 0);
  assert.equal(covered, island.size);
  console.log(id, covered, 'connected land cells');
}
