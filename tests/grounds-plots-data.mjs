// Every row of the plots of public/data/grounds: it reads back, its shape is whole, and nothing of it lies on a building, road, footpath or rail
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeTile, tileName, TILE } from '../public/grounds/format.js';
import { KINDS, PITCH, decode, encode } from '../public/grounds/plots/format.js';
import { onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { createDrawn } from '../scripts/lib/grounds/barriers/drawn.mjs';
import { over } from '../scripts/lib/grounds/plots/room.mjs';
import { area } from '../scripts/lib/grounds/shapes.mjs';

const DATA = new URL('../public/data/grounds/', import.meta.url);
const tiles = JSON.parse(readFileSync(new URL('index.json', DATA))).groups.plots;
const count = Object.fromEntries(KINDS.map(k => [k, 0]));
const keys = new Set();
const drawn = createDrawn();
let places = 0;
let total = 0;
for (let i = 0; i < tiles.length; i += 2) {
  const [ox, oz] = [tiles[i] * TILE, tiles[i + 1] * TILE];
  for (const row of decodeTile(new Uint8Array(readFileSync(new URL(tileName('plots', tiles[i], tiles[i + 1]), DATA))))) {
    const s = decode(row, ox + row[0] / 10, oz + row[1] / 10);
    count[s.kind]++;
    total++;
    assert(!keys.has(s.k), `${s.k} twice`);
    keys.add(s.k);
    assert(s.r < 17 && Math.hypot(s.x, s.z) > 9000, `${s.k}: ${s.r} m`);
    const [sin, cos] = [Math.sin(s.yaw), Math.cos(s.yaw)];
    const world = ([u, v]) => [s.x + cos * u + sin * v, s.z - sin * u + cos * v];
    const back = encode({ ...s, ring: s.P?.map(world), kerb: s.kerb });
    assert.deepEqual(back, row.slice(2), `${s.k} comes back`);
    assert(!drawn(s.x, s.z), `${s.k} on a pitch or playground`);
    if (s.P) assert(s.P.length > 2 && s.P.length <= 26 && Math.abs(area(s.P)) > .9, `${s.k}: ${s.P.length} corners, ${area(s.P)} m2`);
    if (PITCH[s.kind]) assert(s.rows > 0 && s.rows < 9 && s.long >= 2.3 && s.long < 14, `${s.k}: ${s.rows} of ${s.long} m`);
    // corners and middles of all; every place would take minutes
    const P = s.P ? s.P.flatMap((a, k) => [a, a.map((v, e) => (v + s.P[(k + 1) % s.P.length][e]) / 2)]) : [...over({ long: s.long || 1, wide: s.wide || 1 }, 6)];
    for (const p of [[0, 0], ...P].slice(s.P ? 1 : 0)) {
      const [x, z] = world(p);
      assert(!onBuilding(x, z) && !onRoad(x, z, 0, s.kind === 'path' ? 6 : 9) && !onRail(x, z), `${s.k}: ${x.toFixed(1)}, ${z.toFixed(1)} is taken`);
      places++;
    }
  }
}
for (const kind of KINDS) assert(count[kind] > 20, `${kind}: ${count[kind]}`);
assert(count.beds > 30000 && count.vines > 4000);
console.log(`[PASS] ${total} rows, ${places} places free`, count);
