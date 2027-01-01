#!/usr/bin/env node
// The mapped orchards and meadows outside Seoul -> public/data/grounds/orchards_*.bin (rows: public/grounds/orchards/format.js)
//   MEASURED: outlines, for a few dozen what grows there or that a meadow is a pasture (OpenStreetMap through Overture, ODbL).
//   ESTIMATED: the fruit of all others, every tree, all gear, which meadows are cut. Nothing lies outside the outline or on a building, road, footpath or rail.
//   lib/grounds/orchards/: kinds.mjs which fruit, rows.mjs rows of trees, gear.mjs, meadows.mjs, taken.mjs where they give way
// Baked last, after the points. The ground below: scripts/paint-orchards-ground.mjs.
//   node scripts/bake-grounds-orchards.mjs [--check]     --check: only compare with what is written
import { hash } from '../public/nature/kit.js';
import { FRUITS } from '../public/grounds/orchards/fruits.js';
import { KINDS, NOTE, pack } from '../public/grounds/orchards/format.js';
import { layGear } from './lib/grounds/orchards/gear.mjs';
import { TEA, fruitAt } from './lib/grounds/orchards/kinds.mjs';
import { layMeadow, useOf } from './lib/grounds/orchards/meadows.mjs';
import { layRows } from './lib/grounds/orchards/rows.mjs';
import { createTaken } from './lib/grounds/orchards/taken.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { insideOf } from './lib/grounds/plots/room.mjs';
import { builtOver } from './lib/grounds/pits/brownfield.mjs';
import { createPlot, gateOf, spots } from './lib/grounds/pits/plot.mjs';
import { createFenced } from './lib/grounds/pits/taken.mjs';
import { area, centroid, smallestRect } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { createSquares } from './lib/grounds/standing/squares.mjs';

const LEAST = { orchard: 60, meadow: 100 }; // square metres
const FURNISHED = 600; // square metres from which there is something on a meadow
const NETTED = .2;     // share of the apple orchards with a net

const boxOf = P => [0, 1].flatMap(k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))]);
const touch = (a, b) => a.box[0] < b.box[1] && a.box[1] > b.box[0] && a.box[2] < b.box[3] && a.box[3] > b.box[2];

/**
 * The outlines that are laid out: [{ id, kind, tags, points, within, over }], orchards first and the larger first. within(x, z): it holds a place. over: those before it whose
 * box meets its own.
 * left: why the others are not
 */
export function chosen(taken = createTaken()) {
  const { items: all, source, release } = readGrounds('orchards');
  const items = all.filter(i => LEAST[i.kind]); // the file has one place for keeping animals too
  const left = { orchard: {}, meadow: {} };
  const kept = [];
  const squares = createSquares();
  const sorted = items.map(s => ({ ...s, size: Math.abs(area(s.points)), box: boxOf(s.points) }))
    .sort((a, b) => (a.kind < b.kind ? 1 : a.kind > b.kind ? -1 : b.size - a.size || (a.id < b.id ? -1 : 1)));
  for (const s of sorted) {
    const [x0, x1, z0, z1] = s.box;
    const over = [...squares.near((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2)].filter(k => touch(k, s));
    const why = s.tags.trees === TEA ? 'tea' : s.size < LEAST[s.kind] ? 'too small' : taken.whole(...centroid(s.points))
      || (over.length && doubled(s.points, over) ? 'mapped twice' : builtOver(s.points) ? 'built over' : null);
    if (why) left[s.kind][why] = (left[s.kind][why] || 0) + 1;
    else {
      const one = { ...s, over, within: insideOf(s.points) };
      kept.push(one);
      squares.put(one, x0, z0, x1, z1);
    }
  }
  return { kept, left, mapped: items.length, meta: { source, release } };
}

/** Whether half of it or more lies in others */
function doubled(points, others) {
  const all = spots(points, { x: 0, z: 0 }, { step: 4, most: 200 });
  return all.filter(p => others.some(o => o.within(p.x, p.z))).length > all.length / 2;
}

const LAY = {
  orchard(plot, gate, { tags, size, seed, look, middle }) {
    const { fruit, guessed } = fruitAt({ tags, size }, ...middle, seed);
    const netted = FRUITS[fruit].name === 'apple' && hash(seed, 5, 252) < NETTED;
    const gear = layGear(plot, gate, { fruit, look, seed });
    const rows = layRows(plot, fruit, { look, notes: (guessed ? NOTE.guessed : 0) + (netted ? NOTE.net : 0) });
    return { as: FRUITS[fruit].name, things: rows.length ? [...gear, ...rows] : [] };
  },
  meadow(plot, gate, { tags, points, size, seed, look, fenced }) {
    const as = useOf({ tags, points });
    return { as, things: size < FURNISHED ? [] : layMeadow(plot, gate, as, { look, seed, fenced }) };
  },
};

/** wanted(outline): for a test that lays out only some of them */
export function plan({ wanted = () => true } = {}) {
  const taken = createTaken();
  const { kept, left, mapped, meta } = chosen(taken);
  const fenced = createFenced();
  const count = {};
  const things = [];
  for (const s of kept) {
    if (!wanted(s)) continue;
    const middle = centroid(s.points);
    const seed = Math.floor(hash(Math.round(middle[0]), Math.round(middle[1]), 253) * 1e6);
    const plot = createPlot({ ring: s.points, within: s.within, taken: (x, z) => s.over.some(o => o.within(x, z)) || taken.at(x, z) });
    plot.yaw = smallestRect(s.points)?.yaw || 0;
    const { as, things: made } = LAY[s.kind](plot, gateOf(s.points), { ...s, middle, seed, look: seed % 16, fenced });
    const c = count[as] ||= { mapped: 0, empty: 0, hectares: 0, things: 0 };
    c.mapped++;
    c.hectares += s.size / 1e4;
    c.things += made.length;
    if (!made.length) c.empty++;
    things.push(...made);
  }
  return { things, count, left, kept, mapped, meta };
}

export const rowsOf = things => things.map(t => ({ x: t.x, z: t.z, row: pack(t) }));

export function bake({ check = false } = {}) {
  const { things, meta, ...rest } = plan();
  return { ...writeGroup('orchards', rowsOf(things), meta, { check }), things, ...rest };
}

if (process.argv[1] === import.meta.filename) {
  const check = process.argv.includes('--check');
  const { things, count, left, kept, mapped, tiles, bytes, differ } = bake({ check });
  for (const c of Object.values(count)) c.hectares = Math.round(c.hectares);
  console.table(count);
  console.log(`${kept.length} of ${mapped} outlines, left out`, left);
  console.log(KINDS.map(k => `${k} ${things.filter(t => t.kind === k).length}`).join(', '));
  console.log(`${things.length} things in ${tiles} tiles, ${bytes} bytes, ${differ.length} files ${check ? 'differ' : 'written'}`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
