#!/usr/bin/env node
// Quarries, landfills and brownfields outside Seoul for the game: data/grounds/pits.json.gz to public/data/grounds/pits_*.bin, one row for each thing that
// stands there (format in public/grounds/pits/format.js).
//   MEASURED: position and outline (OpenStreetMap landuse=quarry, landfill, brownfield through Overture, ODbL), the heights of the ground
//   (data/grounds/relief.json.gz), its cover (ESA WorldCover). ESTIMATED: everything that stands there.
//   lib/grounds/pits/: plot.mjs what is free, taken.mjs what is drawn already, quarry.mjs, landfill.mjs, brownfield.mjs what goes where
// Baked after pitches, playgrounds and barriers. Run: node scripts/bake-grounds-pits.mjs [--check]     --check: only compare with what is written
import { hash } from '../public/nature/kit.js';
import { NAMES, pack } from '../public/grounds/pits/format.js';
import { cellOf } from './lib/korea-cells.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { brownfield, builtOver } from './lib/grounds/pits/brownfield.mjs';
import { landfill } from './lib/grounds/pits/landfill.mjs';
import { createPlot, gateOf, spots } from './lib/grounds/pits/plot.mjs';
import { quarry } from './lib/grounds/pits/quarry.mjs';
import { reliefOf } from './lib/grounds/pits/relief.mjs';
import { createTaken } from './lib/grounds/pits/taken.mjs';
import { area, centroid, inside } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';

const FILL = { quarry, landfill, brownfield };
const LEAST = { quarry: 1500, landfill: 400, brownfield: 250 }; // square metres. A smaller landfill of the map is a place where refuse is collected

/** Whether the boxes round two outlines meet */
const touch = (P, Q) => [0, 1].every(k => {
  const [p, q] = [P, Q].map(R => R.map(o => o[k]));
  return Math.min(...p) < Math.max(...q) && Math.min(...q) < Math.max(...p);
});

/** Whether half of it or more lies in another one that comes before it */
function doubled(points, larger) {
  const all = spots(points, { x: 0, z: 0 }, { step: 4, most: 200 });
  return all.filter(p => larger.some(P => inside(p.x, p.z, P))).length > all.length / 2;
}

export function plan() {
  const { items, source, release } = readGrounds('pits');
  // building sites are drawn by another group
  const taken = createTaken(readGrounds('construction').items.filter(i => i.points.length > 2).map(i => i.points));
  const count = {};
  const things = [];
  const before = [];
  for (const { id, kind, points } of [...items].sort((a, b) => Math.abs(area(b.points)) - Math.abs(area(a.points)) || (a.id < b.id ? -1 : 1))) {
    const c = count[kind] ||= { mapped: 0, kept: 0, small: 0, double: 0, 'in tiles of Seoul': 0, 'built over': 0, 'nothing free': 0 };
    c.mapped++;
    const [mx, mz] = centroid(points);
    const over = before.filter(P => touch(P, points)); // where two of them overlap the larger one has the ground
    const why = Math.abs(area(points)) < LEAST[kind] ? 'small' : over.length && doubled(points, over) ? 'double' : cellOf(Math.floor(mx / 500), Math.floor(mz / 500)).seoul ? 'in tiles of Seoul'
      : kind === 'brownfield' && builtOver(points) ? 'built over' : null;
    if (why) {
      c[why]++;
      continue;
    }
    before.push(points);
    const plot = createPlot({ ring: points, relief: reliefOf(id), taken: (x, z) => over.some(P => inside(x, z, P)) || taken(x, z) });
    const seed = Math.floor(hash(Math.round(mx), Math.round(mz), 91) * 1e6);
    const made = FILL[kind]({ plot, gate: gateOf(points), seed });
    c[made.length ? 'kept' : 'nothing free']++;
    things.push(...made.map(t => ({ ...t, of: kind })));
  }
  return { things, count, source, release };
}

export function bake({ check = false } = {}) {
  const { things, count, source, release } = plan();
  const rows = things.map(t => ({ x: t.x, z: t.z, row: pack(t) }));
  return { ...writeGroup('pits', rows, { source, release }, { check }), things, count };
}

if (process.argv[1] === import.meta.filename) {
  const check = process.argv.includes('--check');
  const { things, count, tiles, bytes, differ } = bake({ check });
  console.table(count);
  console.log(NAMES.map(name => `${name} ${things.filter(t => t.kind === name).length}`).join(', '));
  console.log(`${things.length} things in ${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
