#!/usr/bin/env node
// Caves open to visitors outside Seoul: data/caves/caves.json (facts and their sources) -> public/data/caves/caves.json (what the game reads) and the list of
// gates in public/caves/places.js. A gate stands at the entrance of the model the game already has (public/models/heroes/cave-*.glb), or where the map of
// the game has the cave; it then has to be wooded or built ground with a road in reach.   node scripts/bake-caves.mjs [--check]
import fs from 'node:fs';
import { createGround } from './lib/retreats/ground.mjs';

const root = new URL('../', import.meta.url), read = f => JSON.parse(fs.readFileSync(new URL(f, root)));
const { origin: O } = read('public/chunks/manifest.json');
const round = v => Math.round(v * 100) / 100;
const REACH = 260;       // metres from a gate within which its module is awake
const PORTAL = 7;        // free radius of an entrance that is built here

export function gateOf({ gate }, heroes, metas) {
  if (gate.hero) {
    const h = heroes.find(q => q.id === gate.hero), m = metas.find(q => q.id === gate.hero), ry = m.ry || 0;
    const x = (h.lon - O.lon) * O.kx, z = -(h.lat - O.lat) * O.kz;
    if (gate.world) { const [a, b] = gate.world, [c, d] = gate.away; return { x: x + a + c, z: z + b + d, yaw: Math.atan2(c, d) }; }
    const [u, v] = gate.local;
    return { x: x + Math.cos(ry) * u + Math.sin(ry) * v, z: z - Math.sin(ry) * u + Math.cos(ry) * v, yaw: ry + gate.turn };
  }
  // the nearest free spot to the point of the map, looking down at the nearest road
  const [x, z] = gate.poi, G = createGround(x, z);
  for (let k = 0; k < 900; k++) {
    const d = 60 * Math.sqrt(k / 900), a = k * 2.39996, px = x + d * Math.cos(a), pz = z + d * Math.sin(a);
    if (G.fits(px, pz, PORTAL)) return { x: px, z: pz, yaw: G.toRoad(px, pz, 400), off: d, mouth: gate.mouth };
  }
  throw Error('no free ground for a gate at ' + gate.poi);
}

/** Months become MMDD, so that seasons may begin in the middle of a month */
const season = ([from, to, ...rest]) => [from > 12 ? from : from * 100 + 1, to > 12 ? to : to * 100 + 31, ...rest];

export function bake() {
  const { caves } = read('data/caves/caves.json'), heroes = read('public/data/world-static.json').heroLandmarks, metas = read('public/data/landmarks-meta.json').meta;
  return caves.map(({ at, est, gate, hours, ...cave }) => {
    const g = gateOf({ gate }, heroes, metas);
    return { ...cave, hours: hours.map(season), gate: { x: round(g.x), z: round(g.z), yaw: round(g.yaw), ...(g.mouth && { mouth: g.mouth }), ...(gate.ride && { ride: gate.ride }) } };
  });
}

if (process.argv[1] === import.meta.filename) {
  const rows = bake(), files = {
    'public/data/caves/caves.json': '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n',
    'public/caves/places.js': '// scripts/bake-caves.mjs output, do not edit: id, x, z of the gate, metres from which the cave is awake\nexport const PLACES = [\n'
      + rows.map(({ id, gate: g }) => `  ['${id}', ${Math.round(g.x)}, ${Math.round(g.z)}, ${REACH}],\n`).join('') + '];\n',
  };
  for (const [name, text] of Object.entries(files)) {
    const f = new URL(name, root);
    if (!process.argv.includes('--check')) fs.writeFileSync(f, text);
    else if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) { console.error(name, 'differs from the bake'); process.exitCode = 1; }
  }
}
