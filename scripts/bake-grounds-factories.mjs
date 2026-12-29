#!/usr/bin/env node
// The yards of factories outside Seoul: data/grounds/factories.json.gz -> public/data/grounds/factories_*.bin, one row for each thing that stands there (format in
// public/grounds/factories/format.js).
// MEASURED (OpenStreetMap landuse=industrial, landuse=garages, man_made=works through Overture, ODbL): the outlines, and for some 630 what is made there. Halls, roads and
//   rails are those of the game. ESTIMATED: everything that stands in the yards. scripts/lib/grounds/factories:
//   uses.mjs what is made and what that yard holds    yard.mjs free ground and lanes    others.mjs what the game has there already    halls.mjs buildings and their walls
//   entrance.mjs gate and fence    things.mjs sizes    fill.mjs what goes where
// Baked after all other groups of open grounds, whose tiles it reads. Usage: node scripts/bake-grounds-factories.mjs [--check]
import { hash } from '../public/nature/kit.js';
import { NAMES, pack } from '../public/grounds/factories/format.js';
import { createOthers, boxOf } from './lib/grounds/factories/others.mjs';
import { fill } from './lib/grounds/factories/fill.mjs';
import { groundIn } from './lib/grounds/factories/halls.mjs';
import { USES, useOf } from './lib/grounds/factories/uses.mjs';
import { MARGIN, createYard } from './lib/grounds/factories/yard.mjs';
import { simple } from './lib/grounds/golf/outline.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { area, centroid } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { cellOf } from './lib/korea-cells.mjs';

const LEAST = 250;    // square metres of a site
const PART = 600;     // metres of one part of a large site
const WHOLE = 760;    // metres up to which a site is one part
const SEOUL = 13000;  // metres round City Hall that belong to the city
const SQUARE = 1000;

const grown = ([a, b, c, d], m) => [a - m, b - m, c + m, d + m];
const meet = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** What was put down, by squares, so that the next site keeps off it */
function createPlaced() {
  const squares = new Map();
  const key = (x, z) => Math.floor(x / SQUARE) + ',' + Math.floor(z / SQUARE);
  return {
    add(t) {
      const k = key(t.x, t.z);
      if (!squares.has(k)) squares.set(k, []);
      squares.get(k).push(t);
    },
    paint(yard, all) {
      for (let i = Math.floor(all[0] / SQUARE); i <= Math.floor(all[2] / SQUARE); i++) {
        for (let j = Math.floor(all[1] / SQUARE); j <= Math.floor(all[3] / SQUARE); j++) {
          for (const t of squares.get(i + ',' + j) || []) if (t.x > all[0] && t.x < all[2] && t.z > all[1] && t.z < all[3]) yard.take(t, { ahead: t.lane });
        }
      }
    },
  };
}

/** Sites of the source, the smallest first: where one lies in another, each has its own ground */
export function readSites() {
  const { items, source, release } = readGrounds('factories');
  const count = { mapped: items.length, 'in Seoul': 0, small: 0, 'no factory': 0, 'no room': 0 };
  const sites = items.map(s => {
    const [x, z] = centroid(s.points);
    const size = Math.abs(area(s.points));
    const seed = Math.floor(hash(Math.round(x), Math.round(z), 120) * 1e6);
    const found = useOf(s, x, z, seed);
    const why = Math.hypot(x, z) < SEOUL || cellOf(Math.floor(x / 500), Math.floor(z / 500)).seoul ? 'in Seoul' : size < LEAST ? 'small' : !found ? 'no factory' : null;
    if (why) count[why]++;
    const ring = simple(s.points, 1, 120);
    return { id: s.id, ring, box: boxOf(ring), size, seed, why, ...found };
  }).filter(s => s.ring.length > 2);
  sites.sort((a, b) => a.size - b.size || (a.id < b.id ? -1 : 1));
  return { sites, count, meta: { source, release } };
}

/** Boxes over a site that are filled one by one */
function* partsOf([x0, z0, x1, z1]) {
  const [n, m] = [x1 - x0, z1 - z0].map(l => (Math.max(x1 - x0, z1 - z0) <= WHOLE ? 1 : Math.ceil(l / PART)));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) yield [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * j / m, x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (j + 1) / m];
}

/** only(site): for a test, which of the sites are filled */
export function plan({ only = () => true } = {}) {
  const { sites, count, meta } = readSites();
  const others = createOthers();
  const placed = createPlaced();
  const things = [];
  const uses = {};
  sites.forEach((site, i) => {
    if (site.why || !only(site)) return;
    const holes = sites.slice(0, i).filter(o => meet(o.box, site.box));
    const parts = [...partsOf(site.box)];
    const shift = Number(site.size > 8000 && hash(site.seed, 9, 120) < USES[site.use].shift);
    const before = things.length;
    for (const part of parts) {
      const all = grown(part, MARGIN);
      const yard = createYard(part, site.ring, holes.map(o => o.ring));
      if (yard.empty) continue;
      const ground = groundIn(all);
      others.paint(yard, all);
      placed.paint(yard, all);
      for (const t of fill({ ...site, shift, whole: parts.length === 1 }, part, ground, yard, others)) {
        placed.add(t);
        things.push({ ...t, of: site.use });
      }
    }
    if (things.length === before) count['no room']++;
    else (uses[site.use] ||= { sites: 0, said: 0, things: 0 }, uses[site.use].sites++, uses[site.use].said += site.said, uses[site.use].things += things.length - before);
  });
  count.kept = Object.values(uses).reduce((s, u) => s + u.sites, 0);
  return { things, uses, count, sites, meta };
}

export function bake({ check = false } = {}) {
  const planned = plan();
  const rows = planned.things.map(t => ({ x: t.x, z: t.z, row: pack(t) }));
  return { ...planned, ...writeGroup('factories', rows, planned.meta, { check }) };
}

if (process.argv[1] === import.meta.filename) {
  const check = process.argv.includes('--check');
  const { things, uses, count, tiles, bytes, differ } = bake({ check });
  console.log('[factories]', count);
  console.table(uses);
  const by = Map.groupBy(things, t => t.kind);
  console.log(NAMES.map(name => `${name} ${by.get(name)?.length || 0}`).join(', '));
  console.log(`${things.length} things in ${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
