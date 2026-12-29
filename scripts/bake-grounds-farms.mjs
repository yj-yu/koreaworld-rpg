#!/usr/bin/env node
// Greenhouse parks, farmyards and fish farms outside Seoul for the game: data/grounds/farms.json.gz to public/data/grounds/farms_*.bin, one row for each thing
// (format in public/grounds/farms/format.js).
//   MEASURED: which places and their outlines (OpenStreetMap landuse=greenhouse_horticulture, farmyard, aquaculture through Overture, ODbL), the heights of the ground
//   (data/grounds/farms-relief.json.gz). ESTIMATED: everything that stands there. Buildings of the map, among them many greenhouses, are drawn by the game: only the ground
//   that they leave is used.
//   lib/grounds/farms/: taken.mjs what is drawn already, region.mjs counties and crops, waters.mjs sea and lakes, lay.mjs rows and blocks, greenhouses.mjs, yards.mjs,
//   fishfarms.mjs what goes where
// Baked after all other groups that it keeps off. Then: node scripts/paint-farms-ground.mjs. Run: node scripts/bake-grounds-farms.mjs [--check]
import { NAMES, pack } from '../public/grounds/farms/format.js';
import { hash } from '../public/nature/kit.js';
import { besides, ponds } from './lib/grounds/farms/fishfarms.mjs';
import { greenhouses } from './lib/grounds/farms/greenhouses.mjs';
import { heightsOf } from './lib/grounds/farms/relief.mjs';
import { createFarmTaken } from './lib/grounds/farms/taken.mjs';
import { inSea, isWater } from './lib/grounds/farms/waters.mjs';
import { yard } from './lib/grounds/farms/yards.mjs';
import { gridOver, onBuilding } from './lib/grounds/clear.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { createPlot, gateOf, spots } from './lib/grounds/pits/plot.mjs';
import { around } from './lib/grounds/playgrounds/place.mjs';
import { area, centroid, inside, placer } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { cellOf } from './lib/korea-cells.mjs';

const LEAST = { greenhouse_horticulture: 90, farmyard: 90, aquaculture: 110 }; // square metres
const ORDER = ['greenhouse_horticulture', 'aquaculture', 'farmyard'];
const SQUARE = 1000;

/** Outlines that have been filled, by squares */
function createKept() {
  const squares = new Map();
  const keys = P => {
    const [xs, zs] = [0, 1].map(k => P.map(p => Math.floor(p[k] / SQUARE)));
    const out = [];
    for (let i = Math.min(...xs); i <= Math.max(...xs); i++) for (let j = Math.min(...zs); j <= Math.max(...zs); j++) out.push(i + ',' + j);
    return out;
  };
  return {
    add: P => keys(P).forEach(k => squares.set(k, [...(squares.get(k) || []), P])),
    near: P => [...new Set(keys(P).flatMap(k => squares.get(k) || []))],
  };
}

/** Share of an outline for which test(x, z) holds */
function share(points, test) {
  const all = spots(points, { x: 0, z: 0 }, { step: 4, most: 400 });
  return all.length ? all.filter(p => test(p.x, p.z)).length / all.length : 0;
}

/** The rooms of lib/grounds/playgrounds/place.mjs do not see halls of more than 400 m: whatever stands in one goes */
const inHall = t => {
  const at = placer(t);
  return [...gridOver({ long: t.w, wide: t.d }, 6)].some(p => onBuilding(...at(...p)));
};

function fill(item, others, taken) {
  const { id, kind, points } = item;
  const [x, z] = centroid(points);
  const near = around(points);
  const seed = Math.floor(hash(Math.round(x), Math.round(z), 509) * 1e6);
  const plot = createPlot({ ring: points, relief: heightsOf(id), taken: (a, b) => others.some(P => inside(a, b, P)) || taken(a, b) });
  const site = { plot, near, taken, buildings: near.buildings, seed, gate: gateOf(points), built: share(points, (a, b) => near.buildings.some(P => inside(a, b, P))) };
  if (kind === 'greenhouse_horticulture') return greenhouses(site);
  if (kind === 'farmyard') return yard(site);
  if (isWater(points)) return { things: besides(site), kind: 'beside water of the game' };
  const dug = ponds(site);
  return { things: [...dug, ...(dug.length ? besides(site) : [])], kind: dug[0]?.kind === 'tanks' ? 'tanks' : 'ponds' };
}

export function plan({ only = null } = {}) {
  const { items, source, release } = readGrounds('farms');
  const [taken, kept] = [createFarmTaken(), createKept()];
  const count = {};
  const forms = {};
  const things = [];
  const rings = [];
  const sorted = items.filter(i => !only || only(i)).map(i => ({ ...i, size: Math.abs(area(i.points)) }))
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || b.size - a.size || (a.id < b.id ? -1 : 1));
  for (const item of sorted) {
    const { kind, points, size } = item;
    const c = count[kind] ||= { mapped: 0, kept: 0, small: 0, 'mapped twice': 0, 'in tiles of Seoul': 0, 'in the sea': 0, 'nothing free': 0 };
    c.mapped++;
    const [mx, mz] = centroid(points);
    const others = kept.near(points);
    const why = size < LEAST[kind] ? 'small' : cellOf(Math.floor(mx / 500), Math.floor(mz / 500)).seoul ? 'in tiles of Seoul' : kind === 'aquaculture' && inSea(points) ? 'in the sea'
      : others.length && share(points, (x, z) => others.some(P => inside(x, z, P))) > .6 ? 'mapped twice' : null;
    if (why) {
      c[why]++;
      continue;
    }
    kept.add(points);
    const made = fill(item, others, taken);
    made.things = made.things.filter(t => t.kind === 'pond' || !inHall(t));
    if (!made.things.length) {
      c['nothing free']++;
      continue;
    }
    c.kept++;
    const form = `${kind}: ${made.kind}`;
    forms[form] = (forms[form] || 0) + 1;
    rings.push({ kind, points });
    things.push(...made.things.map(t => ({ ...t, of: kind, id: item.id })));
  }
  return { things, count, forms, rings, source, release };
}

export function bake({ check = false } = {}) {
  const { source, release, ...rest } = plan();
  const rows = rest.things.map(t => ({ x: t.x, z: t.z, row: pack(t) }));
  return { ...writeGroup('farms', rows, { source, release }, { check }), ...rest };
}

if (process.argv[1] === import.meta.filename) {
  const check = process.argv.includes('--check');
  const { things, count, forms, tiles, bytes, differ } = bake({ check });
  console.table(count);
  console.log(JSON.stringify(forms));
  console.log(NAMES.map(name => `${name} ${things.filter(t => t.kind === name).length}`).join(', '));
  console.log(`${things.length} things in ${tiles} tiles, ${bytes} bytes`);
  if (check && differ.length) {
    console.error('differ:', differ.join(' '));
    process.exit(1);
  }
}
