// The rows of the campuses are those the bake lays: one square of the land in full. Which school gets what follows from its place alone, so no other square is needed
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE, encodeTile, tileName, tileOf } from '../public/grounds/format.js';
import { plan, rowsOf } from '../scripts/bake-grounds-campuses.mjs';
import { tilesOf } from '../scripts/lib/grounds/pack.mjs';

const [GX, GZ] = [2, 18]; // a square of the south coast with places of every kind
const REACH = 1500; // metres round it from which a large campus reaches in
const inTile = v => [v[0] - GX * TILE, v[1] - GZ * TILE].every(d => d > -REACH && d < TILE + REACH);
const { things, laid } = plan(c => inTile(c.at));
const tile = tilesOf(rowsOf(things)).find(t => t.gx === GX && t.gz === GZ);
const written = readFileSync(new URL('../public/data/grounds/' + tileName('campuses', GX, GZ), import.meta.url));
assert(laid.length > 20, String(laid.length));
assert.equal(Buffer.compare(Buffer.from(encodeTile(tile.rows)), written), 0, 'node scripts/bake-grounds-campuses.mjs writes something else');
assert(tileOf(GX * TILE) === GX);
console.log(`[OK] campuses: ${tile.rows.length} rows of one tile as baked, ${laid.length} campuses`);
