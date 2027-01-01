#!/usr/bin/env node
// Driving schools and dog parks outside Seoul for the game: data/grounds/yards.json.gz to public/data/grounds/training_*.bin, one row for each piece of a course and
// each thing that stands there (format in public/grounds/training/format.js).
//   MEASURED: position and outline (OpenStreetMap landuse and amenity=driving_school, leisure=dog_park through Overture, ODbL). READ: the sizes of the test course,
//   도로교통법 시행규칙 별표 23. ESTIMATED: how it lies in the outline, what stands in a dog park.
//   lib/grounds/training/: course.mjs the course by itself, fit.mjs where it fits, school.mjs, dogs.mjs what goes where. Shared with the pits: lib/grounds/pits/plot.mjs, taken.mjs
// A school whose own roads are in the game already has no second course. Baked after pitches, playgrounds and barriers.
// Run: node scripts/bake-grounds-training.mjs [--check]     --check: only compare with what is written
import { hash } from '../public/nature/kit.js';
import { NAMES, pack } from '../public/grounds/training/format.js';
import { cellOf } from './lib/korea-cells.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { createPlot, gateOf } from './lib/grounds/pits/plot.mjs';
import { reliefOf } from './lib/grounds/pits/relief.mjs';
import { createFenced, createTaken } from './lib/grounds/pits/taken.mjs';
import { area, centroid, inside } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { dogPark } from './lib/grounds/training/dogs.mjs';
import { school } from './lib/grounds/training/school.mjs';

const FILL = { driving_school: school, dog_park: dogPark };
/** The outlines of a kind that lie in this one with most of their corners: a dog park mapped as a whole and in its parts */
const partsOf = (whole, items) => items.filter(o => o.points !== whole.points && o.kind === whole.kind && Math.abs(area(o.points)) < Math.abs(area(whole.points))
  && o.points.filter(p => inside(...p, whole.points)).length > o.points.length / 2);

const LEAST = 90; // square metres: a smaller one has no room for its gates

export function plan() {
  const { items, source, release } = readGrounds('yards');
  const [taken, fenced] = [createTaken(), createFenced()];
  const count = {};
  const things = [];
  const courses = [];
  const before = [];
  for (const { id, kind, points } of [...items].sort((a, b) => Math.abs(area(b.points)) - Math.abs(area(a.points)) || (a.id < b.id ? -1 : 1))) {
    const c = count[kind] ||= { mapped: 0, kept: 0, small: 0, 'mapped in parts': 0, 'in tiles of Seoul': 0, 'nothing free': 0, 'with a course': 0 };
    c.mapped++;
    const [mx, mz] = centroid(points);
    const why = Math.abs(area(points)) < LEAST ? 'small' : partsOf({ kind, points }, items).length ? 'mapped in parts' : cellOf(Math.floor(mx / 500), Math.floor(mz / 500)).seoul ? 'in tiles of Seoul' : null;
    if (why) {
      c[why]++;
      continue;
    }
    const over = before.filter(P => points.some(p => inside(...p, P)) || P.some(p => inside(...p, points))); // where two overlap the larger one has the ground
    before.push(points);
    const plot = createPlot({ ring: points, relief: reliefOf(id), taken: (x, z) => over.some(P => inside(x, z, P)) || taken(x, z) });
    const whole = !items.some(o => o.kind === kind && partsOf(o, [{ kind, points }]).length); // not itself a part of one
    const made = FILL[kind]({ plot, gate: gateOf(points), seed: Math.floor(hash(Math.round(mx), Math.round(mz), 91) * 1e6), whole, fenced });
    c[made.things.length ? 'kept' : 'nothing free']++;
    if (made.courses.length) c['with a course']++;
    things.push(...made.things);
    courses.push(...made.courses.map(q => ({ ...q, id })));
  }
  return { things, courses, count, source, release };
}

export function bake({ check = false } = {}) {
  const { things, courses, count, source, release } = plan();
  const rows = things.map(t => ({ x: t.x, z: t.z, row: pack(t) }));
  return { ...writeGroup('training', rows, { source, release }, { check }), things, courses, count };
}

if (process.argv[1] === import.meta.filename) {
  const check = process.argv.includes('--check');
  const { things, courses, count, tiles, bytes, differ } = bake({ check });
  console.table(count);
  console.log(NAMES.map(name => `${name} ${things.filter(t => t.kind === name).length}`).join(', '));
  const long = courses.map(c => Math.round(c.long)).sort((a, b) => a - b);
  console.log(`${courses.length} courses of ${long[0]} to ${long.at(-1)} m of road, ${long.filter(l => l >= 300).length} of 300 m or more, ${courses.filter(c => c.b < 41).length} without a road across`);
  console.log(`${things.length} things in ${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
