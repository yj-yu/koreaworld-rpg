#!/usr/bin/env node
// Walls, fences, hedges and retaining walls outside Seoul for the game: data/grounds/barriers.json.gz (OpenStreetMap through Overture, ODbL) to
// public/data/grounds/barriers_*.bin, format in public/grounds/barriers/format.js.
//   lines.mjs clean and joined lines    kinds.mjs what they are    clip.mjs openings at roads, nothing in buildings    gates.mjs no yard without a way out
// Baked after pitches and playgrounds, whose places it reads (drawn.mjs).
// Run: node scripts/bake-grounds-barriers.mjs [--check]     --check: only compare with what is written
import { KINDS, NOTE, packBarrier } from '../public/grounds/barriers/format.js';
import { createAround } from './lib/grounds/barriers/around.mjs';
import { createTwins, piecesOf, rounded, runsOf } from './lib/grounds/barriers/clip.mjs';
import { createDrawn } from './lib/grounds/barriers/drawn.mjs';
import { createElsewhere } from './lib/grounds/barriers/elsewhere.mjs';
import { withGates } from './lib/grounds/barriers/gates.mjs';
import { decide } from './lib/grounds/barriers/kinds.mjs';
import { linesOf } from './lib/grounds/barriers/lines.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { lengthOf } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { cellOf } from './lib/korea-cells.mjs';

const LONGEST = 36;  // metres of a piece: its fine parts are drawn only near by
const SQUARE = 2000; // metres; lines are worked on square by square, so that the ground round them is read once
// what is there first when two lines are mapped at the same place
const ORDER = ['city_wall', 'wall', 'retaining_wall', 'fence', 'guard_rail', 'hedge'];

export const middle = P => [0, 1].map(k => (Math.min(...P.map(p => p[k])) + Math.max(...P.map(p => p[k]))) / 2);

/** Square by square, and in a square what comes first of two at the same place */
export function inOrder(lines) {
  const at = l => l.points[0].map(v => Math.floor(v / SQUARE));
  return lines.map(l => ({ l, q: at(l) }))
    .sort((a, b) => a.q[0] - b.q[0] || a.q[1] - b.q[1] || ORDER.indexOf(a.l.kind) - ORDER.indexOf(b.l.kind) || (a.l.id < b.l.id ? -1 : 1)).map(o => o.l);
}

/** { pieces: [{ kind, notes, high, wide, points }], stats } */
export function pieces(items) {
  const [around, elsewhere, drawn, twins] = [createAround(), createElsewhere(), createDrawn(), createTwins()];
  const lines = linesOf(items);
  const lost = {};
  const all = [];
  let whole = 0;
  for (const line of inOrder(lines)) {
    const old = line.kind === 'city_wall' || line.tags.wall === 'castle_wall';
    const what = decide(line, around);
    const why = (x, z) => elsewhere(x, z, old) || drawn(x, z) || (cellOf(Math.floor(x / 500), Math.floor(z / 500)).seoul ? 'tiles of Seoul' : null);
    const runs = line.tags.wall === 'no' ? [] : runsOf(line, around, { why, twins, lost, rail: KINDS[what.kind].name === 'rail' });
    if (!runs.length) whole++;
    for (const run of runs) {
      twins.add(run.points);
      for (const p of piecesOf(run, LONGEST)) all.push({ ...what, notes: what.notes + (p.start ? NOTE.start : 0) + (p.end ? NOTE.end : 0), points: rounded(p.points) });
    }
  }
  const { pieces: done, gates, taken } = withGates(all, around);
  return { pieces: done, stats: { mapped: items.length, lines: lines.length, linesLeftOut: whole, gates, piecesTakenAway: taken, lost } };
}

export function bake({ check = false } = {}) {
  const { items, source, release } = readGrounds('barriers');
  const { pieces: all, stats } = pieces(items);
  const rows = all.map(p => {
    const [x, z] = middle(p.points).map(v => Math.round(v * 10) / 10);
    return { x, z, row: packBarrier(p, x, z) };
  });
  const kinds = {};
  for (const p of all) {
    const k = kinds[KINDS[p.kind].name] ||= { pieces: 0, metres: 0, estimated: 0 };
    k.pieces++;
    k.metres += lengthOf(p.points);
    if (p.notes & NOTE.kind) k.estimated++;
  }
  return { ...writeGroup('barriers', rows, { source, release }, { check }), pieces: all.length, stats, kinds };
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  const check = process.argv.includes('--check');
  const { differ, tiles, bytes, pieces: n, stats, kinds } = bake({ check });
  const round = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)]));
  console.log(n, 'pieces in', tiles, 'tiles,', bytes, 'bytes');
  console.log({ ...stats, lost: round(stats.lost) });
  console.table(Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, round(v)])));
  if (check && differ.length) {
    console.error('differs from what is written:', differ.join(' '));
    process.exitCode = 1;
  }
}
