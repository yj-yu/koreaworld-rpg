// Where the map has a lamp or a bench, the layers that only guess where such things stand put none beside it: small parks, promenades, river parks, open ground, downtown lanes
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as sp from '../src/street-props.js';
import { encodeTile } from '../public/grounds/format.js';
import { packThing } from '../public/grounds/points/format.js';
import { GIVES, guessGives, mappedPoints } from '../public/grounds/points/real.js';
import { make as makeBlocks } from '../public/props/block-yards.js';
import { make as makeDowntown } from '../public/props/downtown-lamps.js';
import { make as makeOpen } from '../public/props/open-lamps.js';
import { make as makeRivers } from '../public/props/river-parks.js';
import { make as makeParks } from '../public/props/small-parks.js';

const L = { THREE, ...sp };
const [X, Z] = [16000 * 3 + 1250, 16000 * 4 + 1250]; // middle of a chunk of the test, in tile 3, 4 of the land
const ctx = { tx: Math.floor(X / 500), tz: Math.floor(Z / 500), coll: [], bAt: () => [], rd: () => false, H: () => 10, roads: [] };
const round = (x0, z0, x1, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];

// ---- a store of its own, filled from a tile ----

const mapped = [['lamp', X, Z], ['bench', X + 100, Z], ['bin', X + 50, Z]];
const tile = encodeTile(mapped.map(([kind, x, z]) => [Math.round((x - 48000) * 10), Math.round((z - 64000) * 10), ...packThing({ kind, wide: 1, deep: .5, high: 1 })]));
const real = globalThis.fetch;
globalThis.fetch = async () => ({ ok: true, json: async () => ({ groups: { points: [3, 4] } }), arrayBuffer: async () => tile.slice().buffer });
const wait = mappedPoints(ctx);
let step = wait.next();
for (let turns = 0; !step.done; turns++, step = wait.next()) {
  assert(turns < 50, 'the wait ends');
  await new Promise(r => setTimeout(r, 2));
}
globalThis.fetch = real;
const gives = step.value;
assert(gives('lamp', X + GIVES.lamp - 1, Z) && !gives('lamp', X + GIVES.lamp + 1, Z) && !gives('lamp', X + 100, Z) && !gives('lamp', X + 50, Z));
assert(gives('seat', X + 100 + GIVES.seat - 1, Z) && !gives('seat', X, Z));

// ---- every layer: what it guesses without the map, and with one of these things on the map ----

/** place(mapped): [[what, x, z] ...] of the lamps and seats that a layer sets */
function check(name, what, place) {
  const before = place(null).filter(p => p[0] === what);
  assert(before.length > 1, `${name}: ${before.length} guessed`);
  const [, x, z] = before[Math.floor(before.length / 2)];
  const kind = what === 'lamp' ? 'lamp' : 'stool';
  const after = place(guessGives([{ kind, x: x + 2, z }])).filter(p => p[0] === what);
  assert(after.length > 0 && after.length <= before.length, `${name}: ${before.length} to ${after.length}`);
  assert(before.some(([, a, b]) => Math.hypot(a - x - 2, b - z) < GIVES[what]));
  for (const [, a, b] of after) assert(Math.hypot(a - x - 2, b - z) >= GIVES[what], `${name}: one beside the mapped one`);
  assert.equal(place(guessGives([{ kind: 'bin', x, z }])).filter(p => p[0] === what).length, before.length, `${name}: only a like thing counts`);
  return `${name} ${before.length} to ${after.length}`;
}

/** Lamps are told by their pole, seats by their board: the boxes of a layer by their size */
const told = (items, pole, seat) => items.flatMap(q => (pole && Math.abs(q.s[1] - pole) < 1e-6 ? [['lamp', q.x, q.z]] : seat?.(q) ? [['seat', q.x, q.z]] : []));
const board = q => Math.abs(q.s[1] - .06) < 1e-6 && Math.max(q.s[0], q.s[2]) === 1.6;

const said = [];
{
  const SP = makeParks(L);
  const seats = [[-60, 0], [60, 0], [0, -60], [0, 60]].flatMap(([a, b]) => [2, a * 2, b * 2, 0]);
  const BY = SP.index([[X, Z, 6400, 0, seats, [-400, -400, 400, -400, 400, 400, -400, 400]]]);
  const place = m => told(SP.place({ ...ctx, BY, lamps: true, mapped: m }), 4.2, board);
  said.push(check('small parks, lamps', 'lamp', place), check('small parks, seats', 'seat', place));
}
{
  const RP = makeRivers(L);
  const P = RP.prepare({ rivers: [{ id: 'test', paths: [{ k: 1, w: 3, p: 1, e: 0, pts: [X - 200, Z, X + 200, Z], water: 1 }], fitness: [], benches: [] }] }, null, null);
  const place = m => told(RP.place({ ...ctx, ...P, mapped: m }), 4.2, board);
  said.push(check('river parks, lamps', 'lamp', place), check('river parks, seats', 'seat', place));
}
{
  const DL = makeDowntown(L);
  const roads = [{ c: 5, w: 4, pts: [[X - 200, Z], [X + 200, Z]] }];
  said.push(check('downtown lanes', 'lamp', m => {
    DL.place({ ...ctx, roads, spots: [{ x: X, z: Z, r: 400 }], mapped: m });
    return DL.placeSteps.last.lamps.map(l => ['lamp', l.x, l.z]);
  }));
}
{
  const OL = makeOpen(L);
  const house = (x, z) => ({ k: 1, top: 20, x0: x - 5, x1: x + 5, z0: z - 5, z1: z + 5, pts: round(x - 5, z - 5, x + 5, z + 5) });
  const houses = [house(X - 80, Z + 40), house(X, Z + 40), house(X + 80, Z + 40)];
  const roads = [{ c: 7, w: 2, pts: [[X - 200, Z], [X + 200, Z]] }];
  const bAt = (x, z) => houses.filter(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
  said.push(check('open ground', 'lamp', m => {
    OL.place({ ...ctx, coll: houses, blds: houses, bAt, roads, cover: () => 2, mapped: m });
    return OL.placeSteps.last.lamps.map(l => ['lamp', l.x, l.z]);
  }));
}
{
  // ground of 90 by 90 m between houses: a paved yard, a green, a stone square
  const BY = makeBlocks(L);
  const houses = [[-60, -60], [60, -60], [-60, 60], [60, 60], [0, -70], [0, 70]].map(([a, b]) => ({ k: 1, top: 40, x0: X + a - 8, x1: X + a + 8, z0: Z + b - 8, z1: Z + b + 8, pts: round(X + a - 8, Z + b - 8, X + a + 8, Z + b + 8) }));
  const bAt = (x, z) => houses.filter(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
  const place = (kind, pole) => m => told(BY.place({
    ...ctx, coll: houses, bAt, cover: (x, z) => (Math.abs(x - X) < 45 && Math.abs(z - Z) < 45 ? kind : 11), plazas: true, parkLights: true, mapped: m,
  }), pole, board);
  said.push(check('yards', 'lamp', place(0, 6.5)));
  for (const [name, kind] of [['greens', 2], ['squares', 6]]) for (const what of ['lamp', 'seat']) said.push(check(`${name}, ${what}s`, what, place(kind, 6)));
}
console.log(`[OK] guesses give way to the map: ${said.join(', ')}`);
