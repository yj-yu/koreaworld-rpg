// Walk-up stair entrances stand on homes along back streets, never on a shop front, where the brick tower cut through the signs.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { stairEntryFits } from '../scripts/lib/entry-fit.mjs';

const lane = [{ ax: -50, az: 6, bx: 50, bz: 6, w: 5, c: 5 }], main = [{ ax: -50, az: 12, bx: 50, bz: 12, w: 14, c: 2 }];
assert.ok(stairEntryFits(2, 0, 0, 0, 1, lane), 'a villa on a lane keeps its entrance');
assert.ok(!stairEntryFits(2, 0, 0, 0, 1, main), 'no entrance tower facing a main road');
assert.ok(stairEntryFits(2, 0, 0, 0, -1, main), 'the back of the same house may have one');
for (const k of [3, 4, 5, 6, 7]) assert.ok(!stairEntryFits(k, 0, 0, 0, 1, lane), 'kind ' + k + ' has no villa entrance');

// The baked rows follow the rule: the two shop buildings where the towers were seen are clear, homes still have theirs.
const rows = JSON.parse(fs.readFileSync(new URL('../public/chunks/bake.json', import.meta.url))).filter(r => r[0] === 17);
for (const [x, z] of [[-4789.1, 1241.7], [3969.9, 6165.6]]) assert.ok(!rows.some(r => Math.hypot(r[1] - x, r[3] - z) < 1), 'tower on the shop front at ' + x);
assert.ok(rows.length > 150000, rows.length + ' entrances on homes');
console.log('[PASS] stair entrances', rows.length);

// Loose awning sets give way where the wall already has a shop front (tops: the upper edge of each front, by wall).
const { onShopWall } = await import('../public/app-ext/rooftops.js'), shop = [{ pts: [0, 0, 20, 0, 20, 10, 0, 10], tops: { 0: 4.2 } }, { pts: [30, 0, 40, 0, 40, 10] }];
assert.ok(onShopWall(shop, 5, -.3), 'on the shop wall');
for (const [x, z, why] of [[5, 10.3, 'the back of the shop'], [25, 0, 'past the corner'], [5, -2, 'out in the street'], [35, 0, 'a house without a shop']]) assert.ok(!onShopWall(shop, x, z), why);
assert.ok(!onShopWall(undefined, 0, 0), 'a tile that is not here yet');
// the walls of a tile are laid out once and read again only when the tile's list is another one or has grown
{ const tile = [{ pts: [0, 0, 20, 0, 20, 10, 0, 10], tops: { 0: 4.2 } }]; assert.ok(!onShopWall(tile, 35, -.3)); tile.push({ pts: [30, 0, 40, 0, 40, 10], tops: { 0: 4 } }); assert.ok(onShopWall(tile, 35, -.3), 'a wall added to the tile'); assert.ok(onShopWall(tile, 5, -.3) && !onShopWall([{ pts: [0, 0, 0, 0, 5, 5], tops: { 0: 4 } }], 0, 0), 'a wall without length is no wall'); }
