// Surveyed decks outside Seoul: the tiles, and that they still lie on the roads of the national tiles.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeDecks, encodeDecks, deckIndex, handOver, handoffWindow, findDeck, shiftAt, tileOf, TILE, REACH } from '../public/structs/deck-survey/index.js';
import { roadNet } from '../scripts/lib/regional-decks/road-net.mjs';
import { readPacks } from '../scripts/lib/regional-packs.mjs';

// Repeated samples and a return across the chunk edge must retain each
// deck once, in survey order. A distant cell cannot wrap onto a local one.
{
  const back = { Q: [[-250, 250], [260, 250], [260, 250], [-250, 250]] };
  const next = { Q: [[-260, 250], [-250, 250]] };
  const distant = { Q: [[249, 250 - 16384 * 500], [250, 250 - 16384 * 500]] };
  const anchors = [back.Q[0], next.Q[0], distant.Q[0]];
  const grid = deckIndex({ decks: [back, next, distant], anchors });
  assert.deepEqual(grid.decks(-1, 0), [back, next]);
  assert.deepEqual(grid.decks(1, 0), [back], 'exactly 240 m before the edge');
  assert.deepEqual(grid.anchors(-1, 0), anchors.slice(0, 2));
  assert.deepEqual(grid.decks(0, -16384), [distant]);
  assert.deepEqual(grid.anchors(0, -16384), [anchors[2]]);
  assert.deepEqual(grid.decks(.5, -8192), []);
}

// Anchors exactly at the reach boundary stay excluded. A negative cell
// and two source tiles also exercise ordering across the meridian.
{
  const decks = [{ Q: [[0, 0], [25, 0]] }];
  const left = [-1, 0, 1], first = [0, 0, 2], second = [0, 0, 3];
  const tiles = [
    deckIndex({ decks: [], anchors: [first, [-REACH, 0, 4], [25 + REACH, 0, 5]] }),
    deckIndex({ decks: [], anchors: [left, second, [0, -REACH, 6], [0, REACH, 7]] }),
  ];
  assert.deepEqual(handoffWindow(decks, tiles, 0, 0, 4), { decks, anchors: [left, first, second] });
  assert.deepEqual(handoffWindow(decks, tiles, 0, 0, 0), { decks, anchors: [first, second] });
  assert.equal(handoffWindow(decks, tiles, 8, 8, 4), null);
  assert.equal(handoffWindow([], tiles, 0, 0, 4), null);
}

const dir = new URL('../public/data/regional-decks/', import.meta.url), { size, tiles } = JSON.parse(fs.readFileSync(new URL('index.json', dir)));
assert.equal(size, TILE);
assert.deepEqual(fs.readdirSync(dir).filter(f => f !== 'index.json').sort(), tiles.map(t => t + '.bin').sort());
const all = [], anchors = []; let bytes = 0, most = 0;
for (const t of tiles) {
  const b = fs.readFileSync(new URL(t + '.bin', dir)), d = decodeDecks(b); bytes += b.length; most = Math.max(most, b.length);
  assert.deepEqual(Buffer.from(encodeDecks({ decks: d.decks.map(k => ({ P: k.Q, Y: k.Q.map(q => q[2]), land: k.land })), anchors: d.anchors })), b, 'codec ' + t);
  for (const k of d.decks) assert.equal(tileOf(...k.Q[0]), t);
  all.push(...d.decks); anchors.push(...d.anchors);
}
assert.throws(() => decodeDecks(new Uint8Array(8))); assert.throws(() => decodeDecks(fs.readFileSync(new URL(tiles[0] + '.bin', dir)).subarray(0, 40)));
assert.ok(all.length > 12000 && bytes < 900e3 && most < 60e3, 'small tiles');

// Every deck of the file is a deck of the game, with the same ends and the same landings.
const { rTiles } = JSON.parse(fs.readFileSync(new URL('../public/data/korea-atlas.json', import.meta.url))), folder = fileURLToPath(new URL('../public/korea', import.meta.url));
const net = roadNet(folder, rTiles), id = (a, b) => a.concat(b).map(v => Math.round(v * 10)).join(), game = new Map(net.decks.map(d => [id(d.p.slice(0, 2), d.p.slice(-2)), d]));
let lost = 0; for (const d of all) { const g = game.get(id(d.Q[0].slice(0, 2), d.Q.at(-1).slice(0, 2))); if (!g) lost++; else assert.deepEqual(d.land, g.land); }
assert.ok(lost < all.length * .02, `${lost} surveyed decks are no longer in the road tiles: run scripts/build-regional-decks.mjs`);

// Decks that meet have one height, no deck is steeper than a road can be.
const ends = new Map(); for (const d of all) for (const q of [d.Q[0], d.Q.at(-1)]) { const k = q.slice(0, 2).join(); (ends.get(k) || ends.set(k, []).get(k)).push(q[2]); }
for (const [k, y] of ends) assert.ok(Math.max(...y) - Math.min(...y) < .11, 'joint ' + k);
for (const { Q } of all) for (let i = 1; i < Q.length; i++) { const l = Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); if (l > 4) assert.ok(Math.abs(Q[i][2] - Q[i - 1][2]) < .2 * l + .2, 'grade at ' + Q[i]); }

// Each chunk finds the decks it owns, also the part of a record that runs past its edge, and has ground to stand them on.
const parts = tiles.map(t => deckIndex(decodeDecks(fs.readFileSync(new URL(t + '.bin', dir))))); let seen = 0, far = 0;
const known = new Set(all.map(d => id(d.Q[0].slice(0, 2), d.Q.at(-1).slice(0, 2))));
// Myeongchon Bridge in Ulsan was rejoined from two stubs. A sample
// restricted to already known decks cannot catch a missing replacement.
{
  const crossing = [209764.7, 224417], joint = [209926.8, 223956.4];
  const road = game.get(id(crossing, joint));
  assert.ok(road, 'Myeongchon crossing');
  const P = [];
  for (let i = 0; i < road.p.length; i += 2) P.push([road.p[i], road.p[i + 1]]);
  const deck = findDeck(parts.flatMap(p => p.decks(419, 448)), P);
  assert.ok(deck, 'continuous Myeongchon survey');
  assert.deepEqual(deck.land, road.land);
  assert.ok(P.every(p => Number.isFinite(deck.survey(...p))));
}
for (const { tx, tz, roads } of readPacks(folder, rTiles).values()) {
  if ((tx * 7 + tz) % 23) continue; // a sample spread over the country
  const mine = roads.filter(r => r.fl & 1 && known.has(id(r.pts.slice(0, 2), r.pts.slice(-2)))); if (!mine.length) continue;
  const near = []; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (const p of parts) near.push(...p.anchors(tx + a, tz + b));
  const hand = handOver(parts.flatMap(p => p.decks(tx, tz)), near); assert.ok(hand, `chunk ${tx},${tz}`);
  assert.deepEqual(handoffWindow(hand.decks, parts, tx, tz, 4), hand);
  for (const r of mine) {
    const P = []; for (let i = 0; i < r.pts.length; i += 2) { P.push([r.pts[i], r.pts[i + 1]]); far = Math.max(far, Math.max(Math.abs(r.pts[i] - tx * 500 - 250), Math.abs(r.pts[i + 1] - tz * 500 - 250)) - 250); }
    const d = findDeck(hand.decks, P); assert.ok(d, `deck of chunk ${tx},${tz}`);
    for (const p of [P[0], P.at(-1)]) assert.ok(d.survey(...p) !== null && shiftAt(hand.anchors.map(a => [...a, 0]), ...p), 'height at ' + p);
    seen++;
  }
}
assert.ok(seen > 400 && far < 240 && REACH < 500);
console.log('regional-decks', { decks: all.length, anchors: anchors.length, kB: Math.round(bytes / 1e3), lost, sampled: seen });
