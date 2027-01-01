#!/usr/bin/env node
// Museums outside Seoul that can be entered: data/museums/*.json (facts, sources, what is estimated) -> public/data/museums/*.json (what the game reads near each)
// and the list of doors in public/museums/places.js. A door stands before the entrance of the model that the game has (public/models/heroes/), or in the middle of
// the longest wall towards the nearest road of a building of the map.   node scripts/bake-museums.mjs [--check]
import fs from 'node:fs';
import { doorAt, local, round } from './lib/house-doors.mjs';
import { createGround } from './lib/retreats/ground.mjs';

const root = new URL('../', import.meta.url), read = f => JSON.parse(fs.readFileSync(new URL(f, root)));
const REACH = 240; // metres from a door within which its museum is awake
export const files = () => fs.readdirSync(new URL('data/museums/', root)).filter(f => f.endsWith('.json') && f !== 'sources.json').sort();

export function bake() {
  return files().map(f => {
    const { at, est, gate, yard, ...m } = read('data/museums/' + f), g = doorAt(gate), { hero, ry } = g;
    const out = { ...m, gate: { x: round(g.x), z: round(g.z), yaw: round(g.yaw), ...(!hero && { portal: true }) } };
    if (yard) out.yard = yard.map(({ local: q, ...piece }) => {
      if (q) { const p = local(hero, ry, q); return { ...piece, x: round(p.x), z: round(p.z) }; }
      const G = createGround(g.x, g.z), r = 3; // free ground before the door, nearest first
      for (let k = 60; k < 1500; k++) { const d = 55 * Math.sqrt(k / 1500), a = k * 2.39996, x = g.x + d * Math.cos(a), z = g.z + d * Math.sin(a); if (d > 11 && G.fits(x, z, r)) return { ...piece, x: round(x), z: round(z), yaw: round(g.yaw) }; }
      throw Error(m.id + ': no free ground for ' + piece.ko);
    });
    return out;
  });
}

if (process.argv[1] === import.meta.filename) {
  const rows = bake(), out = {
    ...Object.fromEntries(rows.map(r => [`public/data/museums/${r.id}.json`, JSON.stringify(r) + '\n'])),
    'public/museums/places.js': '// scripts/bake-museums.mjs output, do not edit: id, x, z of the door, metres from which the museum is awake\nexport const PLACES = [\n'
      + rows.map(({ id, gate: g }) => `  ['${id}', ${Math.round(g.x)}, ${Math.round(g.z)}, ${REACH}],\n`).join('') + '];\n',
  };
  fs.mkdirSync(new URL('public/data/museums/', root), { recursive: true });
  for (const [name, text] of Object.entries(out)) {
    const f = new URL(name, root);
    if (!process.argv.includes('--check')) fs.writeFileSync(f, text);
    else if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) { console.error(name, 'differs from the bake'); process.exitCode = 1; }
  }
}
