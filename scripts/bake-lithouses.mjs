#!/usr/bin/env node
// Literature houses outside Seoul that can be entered: data/lithouses/houses.json (facts, sources, what is estimated) -> public/data/lithouses/*.json (what the game
// reads near each) and the list of doors in public/lithouses/places.js. Pieces of a garden take the nearest open ground before the door on which neither the map
// nor the game has anything.   node scripts/bake-lithouses.mjs [--check]
import fs from 'node:fs';
import { GARDEN } from '../public/lithouses/season.js';
import { isFree } from './lib/country/town-ground.mjs';
import { doorAt, round } from './lib/house-doors.mjs';
import { inPoly } from './lib/korea-cells.mjs';
import { lcAt } from './lib/korea-landcover.mjs';
import { roadsRound } from './lib/country/ground.mjs';

const root = new URL('../', import.meta.url), read = f => JSON.parse(fs.readFileSync(new URL(f, root)));
const REACH = 200, WALL = 5, FAR = 70; // metres: a door within which its house is awake; the shortest wall with a door; the farthest a piece of the garden stands
const SHUT = new Set([1, 3, 10, 13]);  // land cover: wood, water
const { cos, hypot, sin } = Math;

/** Outlines of a model's walls, floors and stairs round (hero.lat, hero.lon) as they lie on the map */
export function modelOutlines({ hero, ry }) {
  const { origin: O } = read('public/chunks/manifest.json'), { coll = [] } = read('public/data/landmarks-meta.json').meta.find(q => q.id === hero.id), x = (hero.lon - O.lon) * O.kx, z = -(hero.lat - O.lat) * O.kz;
  return coll.map(c => (Array.isArray(c) ? [[c[0], c[2]], [c[1], c[2]], [c[1], c[3]], [c[0], c[3]]] : c.pts).flatMap(([u, v]) => [x + cos(ry) * u + sin(ry) * v, z - sin(ry) * u + cos(ry) * v]));
}
const round8 = (x, z, r) => [[0, 0], ...Array.from({ length: 8 }, (_, i) => [r * sin(i * Math.PI / 4), r * cos(i * Math.PI / 4)])].map(([a, b]) => [x + a, z + b]);
/** Whether a piece of radius r may stand at (x, z); walls: outlines of the model beside it */
export function openAt(x, z, r, walls) {
  const spots = round8(x, z, r + 1.2);
  if (spots.some(p => SHUT.has(lcAt(...p)) || walls.some(P => inPoly(...p, P)))) return false;
  for (const road of roadsRound(x, z, r + 1.5)) if (road.d < r + 1.5) return false;
  return isFree(x, z, r + .8);
}

function plant(g, garden, id) {
  const walls = g.hero ? modelOutlines(g) : [], taken = [{ x: g.x, z: g.z, r: 2.5 }];
  return garden.map(q => {
    const { r } = GARDEN[q.k];
    for (let k = 1; k < 3000; k++) {
      const d = FAR * Math.sqrt(k / 3000), a = k * 2.39996, x = round(g.x + d * cos(a)), z = round(g.z + d * sin(a));
      if (taken.some(t => hypot(t.x - x, t.z - z) < t.r + r + 1) || !openAt(x, z, r, walls)) continue;
      taken.push({ x, z, r });
      return { ...q, x, z, yaw: round(Math.atan2(g.x - x, g.z - z)) };
    }
    throw Error(`${id}: no open ground for ${q.ko}`);
  });
}

export const bake = () => read('data/lithouses/houses.json').houses.map(({ at, est, gate, garden, ...h }, i) => {
  const g = doorAt(gate, WALL);
  return { ...h, side: i % 2 ? 1 : -1, gate: { x: round(g.x), z: round(g.z), yaw: round(g.yaw), ...(!g.hero && { portal: true }) }, garden: plant(g, garden, h.id) };
});

if (process.argv[1] === import.meta.filename) {
  const rows = bake(), out = {
    ...Object.fromEntries(rows.map(r => [`public/data/lithouses/${r.id}.json`, JSON.stringify(r) + '\n'])),
    'public/lithouses/places.js': '// scripts/bake-lithouses.mjs output, do not edit: id, x, z of the door, metres from which the house is awake\nexport const PLACES = [\n'
      + rows.map(({ id, gate: g }) => `  ['${id}', ${Math.round(g.x)}, ${Math.round(g.z)}, ${REACH}],\n`).join('') + '];\n',
  };
  fs.mkdirSync(new URL('public/data/lithouses/', root), { recursive: true });
  for (const [name, text] of Object.entries(out)) {
    const f = new URL(name, root);
    if (!process.argv.includes('--check')) fs.writeFileSync(f, text);
    else if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) { console.error(name, 'differs from the bake'); process.exitCode = 1; }
  }
}
