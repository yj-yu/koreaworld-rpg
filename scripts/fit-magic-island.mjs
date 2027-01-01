// Seat Magic Island (gen_a79_magic_island.py) in Seokchon Lake: the lake runs on under its flat promenade and
// through the moat, the generic shops and draped footpaths give way to the model, and people walk on its floors.
// Repeatable. Reads scripts/blender/data/a79-magic-island-site.json, which the generator writes.
// node scripts/fit-magic-island.mjs [--write]
// Afterwards: sync-chunk-index --write, build-playgrounds, build-twin-validation, audit-conflicts.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, encodeChunk, decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { hideParcels } from './lib/slab-site.mjs';

const write = process.argv.includes('--write'), stale = [];
const read = p => readFileSync('public/' + p), json = p => JSON.parse(readFileSync(p));
const hash = b => createHash('sha256').update(b).digest('hex');
const save = (p, next) => {
  if (read(p).equals(Buffer.from(next))) return;
  stale.push(p);
  if (write) writeFileSync('public/' + p, next);
};
const site = json('scripts/blender/data/a79-magic-island-site.json');
const { origin } = json('scripts/blender/data/a79-magic-island-osm.json');
const { origin: o } = json('public/chunks/manifest.json');
const CX = (origin.lon - o.lon) * o.kx, CZ = (o.lat - origin.lat) * o.kz;
const inside = (x, z, ring) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
};
// Shore of the whole island with its moat, a little outside the banks of the model.
const onIsland = (x, z) => inside(x - CX, z - CZ, site.shore) || Math.hypot(x - CX - 8, z - CZ - 31) < 34;

// 1. generic shops of the island, kept as a point under their index
const TILE = '21_12';
{
  const { buildings } = decodeChunk(read(`chunks/c_${TILE}.bin`)), rows = [];
  buildings.forEach((b, index) => {
    if (isHiddenFootprint(b.pts)) return;
    const n = b.pts.length / 2;
    let x = 0, z = 0;
    for (let k = 0; k < n; k++) { x += b.pts[2 * k] / n; z += b.pts[2 * k + 1] / n; }
    if (onIsland(x, z)) rows.push({ index, key: hash(JSON.stringify(b)) });
  });
  if (rows.length) stale.push(rows.length + ' shops');
  if (write) hideParcels(TILE, rows);
}

// 2. footpaths that were draped over the terrain, with the two park bridges of the model
{
  const path = `chunks/c_${TILE}.bin`, raw = read(path), { tx, tz, buildings, roads } = decodeChunk(raw);
  const ends = json('scripts/blender/data/a79-magic-island-osm.json').parkBridges;
  const gone = r => {
    if (r.c < 6) return false;
    let n = 0;
    for (let k = 0; k < r.pts.length; k += 2) n += onIsland(r.pts[k], r.pts[k + 1]);
    return n / (r.pts.length / 2) > .7 || ends.some(([a, b]) => [a, b].every(([x, z]) => {
      for (let k = 0; k < r.pts.length; k += 2) if (Math.hypot(r.pts[k] - CX - x, r.pts[k + 1] - CZ - z) < 1.5) return true;
      return false;
    }));
  };
  const kept = roads.filter(r => !gone(r));
  if (kept.length < roads.length) {
    const next = Buffer.from(encodeChunk(tx, tz, buildings, kept)), from = hash(raw), to = hash(next);
    const table = 'data/arch-map/index.json', inst = `data/arch-inst/${TILE}.bin`, text = read(table).toString(), bytes = read(inst);
    assert.equal(text.split(from).length, 2);
    assert.equal(bytes.toString('hex', 16, 48), from);
    bytes.write(to, 16, 'hex');
    save(path, next);
    save(table, text.replace(from, to));
    save(inst, bytes);
  }
}

// 3. lake bed below the island. The surface (about 10.2 m) follows from the cells marked as water.
{
  const BED = 9.3, path = 'chunks/height_10_6.bin', raw = read(path), t = decodeTerrainTile(raw);
  assert.ok(raw.equals(Buffer.from(encodeTerrainTile(t))));
  const heights = t.heights.slice(), cover = t.cover.slice(), over = read('chunks/terrain_overview.bin');
  const cell = over.readUInt16LE(6), x0 = over.readFloatLE(8), z0 = over.readFloatLE(12), nx = over.readUInt16LE(16), nz = over.readUInt16LE(18);
  for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) {
    const x = t.x0 + i * t.cell, z = t.z0 + j * t.cell, q = j * t.n + i;
    if (!onIsland(x, z)) continue;
    assert.ok(i > 4 && j > 4 && i < t.n - 5 && j < t.n - 5, 'shared border');
    heights[q] = BED;
    cover[q] = 3;
    if (x % cell || z % cell) continue;
    const k = (z - z0) / cell * nx + (x - x0) / cell;
    over.writeInt16LE(Math.round(BED * 10), 20 + k * 2);
    over[20 + nx * nz * 2 + k] = 3;
  }
  save(path, Buffer.from(encodeTerrainTile({ ...t, heights, cover })));
  save('chunks/terrain_overview.bin', over);
}

// 4. floors, walls and trees of the model. Both models keep a level of their own: there is water below them.
{
  const path = 'data/landmarks-meta.json', text = read(path).toString();
  const entry = JSON.parse(text).meta.find(m => m.id === 'magic-island'), old = JSON.stringify(entry);
  assert.equal(text.split(old).length, 2, 'the entry stands once, in compact form');
  Object.assign(entry, { r: 172, coll: site.coll, plat: site.plat, treePts: site.treePts, trees: 'zelk' });
  save(path, text.replace(old, () => JSON.stringify(entry)));
  const ws = 'data/world-static.json', before = read(ws).toString();
  save(ws, before.replace(/("magic-castle": ?)[\d.]+(?=,)/, '$1' + 10.65).replace(/("magic-island": ?)[\d.]+(?=,)/, '$1' + 11.6));
}
// 5. no street tree grows through the long bridge where it runs over land and road
{
  const path = 'data/landmark-tree-clear.json', trees = json('public/' + path), NOTE = '롯데월드 매직아일랜드로 가는 긴 다리';
  const { bridgeLine: line } = json('scripts/blender/data/a79-magic-island-osm.json');
  // The row keeps its place in the list, so circles that others add after it do not make it stale.
  const old = trees.circles.findIndex(c => c[3] === NOTE), at = old < 0 ? trees.circles.length : old, row = [];
  trees.circles = trees.circles.filter(c => c[3] !== NOTE);
  for (let z = -130; z <= -44; z += 7) {
    const i = line.findIndex((p, n) => n && p[1] >= z), [ax, az] = line[i - 1], [bx, bz] = line[i], x = ax + (bx - ax) * (z - az) / (bz - az);
    row.push([+(o.lat - (CZ + z) / o.kz).toFixed(7), +(o.lon + (CX + x) / o.kx).toFixed(7), 11, NOTE]);
  }
  trees.circles.splice(at, 0, ...row);
  // Many tools write this list, each with its own spaces and line ends: only another content is stale.
  if (JSON.stringify(trees) !== JSON.stringify(json('public/' + path))) save(path, JSON.stringify(trees, null, 2) + '\n');
}
console.log('Magic Island,', stale.length ? (write ? 'rewrote ' : 'stale: ') + stale.join(', ') : 'nothing to change');
if (stale.length && !write) process.exit(1);
