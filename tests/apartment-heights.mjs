// Apartment blocks of unknown height (scripts/apartment-heights.mjs): the rule, and the Hwaseong tiles as committed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { TILES, AREA_MIN, RADII, PEERS_MIN, MADE_UP, heightOf, ownHeights, estimate, blocksOf, run } from '../scripts/apartment-heights.mjs';
import { HEST_BIT, encodeH8 } from '../scripts/patch-korea-buildings-overture.mjs';

// 1. The rule. rings: { radius: heights of the measured blocks that first come into reach at that radius }
const box = (w, d) => ({ area: w * d, pts: [0, 0, w, 0, w, d, 0, d] });
const reach = rings => R => Object.entries(rings).filter(([r]) => +r <= R).flatMap(([, v]) => v);
assert.deepEqual(estimate(box(25, 25), reach({ 150: [90, 60, 66, 62, 64] })), { h: 64, R: 150, n: 5 }, 'median of five blocks of the same estate');
assert.deepEqual(estimate(box(25, 25), reach({ 150: [60, 62, 64, 66], 300: [70, 72] })), { h: 65, R: 300, n: 6 }, 'four are too few: the next ring, with every block inside it');
assert.equal(estimate(box(25, 25), reach({ [RADII.at(-1)]: [60, 62, 64, 66] })), null, 'no height without five measured blocks');
assert.equal(estimate(box(25, 25), reach({ [RADII.at(-1) * 2]: [60, 62, 64, 66, 68] })), null, 'blocks beyond the last ring are not asked');
assert.equal(estimate(box(10, 10), reach({ 150: [80, 80, 80, 80, 80] })).h, 40, 'a small piece gets no tower floors (4 x the side)');
assert.equal(estimate(box(80, 5), reach({ 150: [70, 70, 70, 70, 70] })).h, 55, 'a thin wall stays low (11 x the width)');
assert.equal(estimate(box(25, 25), reach({ 150: [15, 15, 15, 15, 15] })).h, 15, 'a block among five storey blocks stays low');
assert.equal(PEERS_MIN, 5);
assert.equal(MADE_UP.size, 16);
for (const h of [12.5, 15.5, 18.5, 35, 37.9, 69.8]) assert.ok(MADE_UP.has(encodeH8(h)), `${h} m is a made-up value`);
for (const h of [15, 45, 59, 88.5]) assert.ok(!MADE_UP.has(encodeH8(h)), `${h} m is not`);
// the hash gives a centre two of them, one for a slab and one for any other shape: a marked block with another height was set by a script
const two = ownHeights({ cx: 12034.2, cz: 40510.7 });
assert.ok(two.length === 2 && two.every(h => MADE_UP.has(h)) && heightOf(two[0]) >= 35 && heightOf(two[1]) <= 18.5, `heights of one centre: ${two.map(heightOf)}`);
assert.deepEqual(ownHeights({ cx: 12034.3, cz: 40510.6 }), two, 'the same within a third of a metre');
assert.equal(new Set(Array.from({ length: 400 }, (_, i) => ownHeights({ cx: 12000 + i * 7, cz: 40500 - i * 3 })).flat()).size, MADE_UP.size, 'and every made-up value comes from some centre');

// 2. The committed tiles are what the script makes: nothing left to set, and a second run changes nothing.
const left = run(TILES, true);
assert.deepEqual([left.set, left.marked, left.written], [0, 0, 0], `tiles are up to date: ${JSON.stringify(left)}`);
assert.equal(left.tiles, TILES.length);

// 3. Dongtan 2 (chunk 24,81, east of Dongtan station): 22 of its 30 apartment blocks stood 12.5 to 18.5 m high.
//    estimate-korea-heights.py gave 22 of the 30 a height and left eight stubs, which this script raised.
const u8 = inflateRawSync(fs.readFileSync(new URL('../public/korea/m_0_2.bin', import.meta.url)));
const blocks = blocksOf(u8, '0_2'), here = blocks.filter(b => b.tx === 24 && b.tz === 81);
assert.ok(here.length >= 25 && here.every(b => b.r.area >= AREA_MIN), `apartment blocks of the chunk: ${here.length}`);
assert.ok(here.every(b => b.r.hdr & HEST_BIT), 'no height of this estate is measured, and every one says so');
assert.ok(here.every(b => heightOf(b.r.h8) > 20), `no stub is left: ${here.map(b => heightOf(b.r.h8))}`);
assert.ok(here.filter(b => heightOf(b.r.h8) >= 40).length >= here.length * .8, `towers: ${here.map(b => heightOf(b.r.h8))}`);
// across the tile hardly a marked block still stands at the stub height the hash gave it
const stubs = blocks.filter(b => b.r.hdr & HEST_BIT && ownHeights(b.r).includes(b.r.h8) && heightOf(b.r.h8) < 20);
assert.ok(stubs.length <= 10, `marked blocks still at their own 12.5 to 18.5 m (their measured neighbours are that low): ${stubs.length}`);
// every estimate carries the mark and the measured blocks do not: about a quarter of the apartment blocks of this tile
const marked = blocks.filter(b => b.r.hdr & HEST_BIT).length;
assert.ok(marked > 1400 && marked < blocks.length / 2, `marked ${marked} of ${blocks.length}`);

console.log('apartment-heights ok');
