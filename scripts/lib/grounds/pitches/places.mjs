// Places outside Seoul where the game already has a pitch of its own: models of stadiums and other sights, the campuses of public/props/regional-campuses.js,
// and the pitches and school yards that were baked into the chunks round Seoul.
import { readFileSync } from 'node:fs';
import { CAMPUSES } from '../../../../public/props/campus-data.js';
import { seoulChunk, xz } from '../../korea-cells.mjs';

const read = f => JSON.parse(readFileSync(new URL('../../../../public/' + f, import.meta.url)));
const SQUARE = 500;

function grid(items) {
  const of = new Map();
  for (const s of items) {
    const k = Math.floor(s.x / SQUARE) + ',' + Math.floor(s.z / SQUARE);
    of.set(k, [...(of.get(k) || []), s]);
  }
  return (x, z) => {
    const out = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...(of.get((Math.floor(x / SQUARE) + i) + ',' + (Math.floor(z / SQUARE) + j)) || []));
    return out;
  };
}

export function readPlaces() {
  // the circles are drawn generously round a model: its own ground is taken as three quarters of them
  const models = grid(read('data/landmark-tree-clear.json').circles.map(([lat, lon, r]) => {
    const [x, z] = xz(lon, lat);
    return { x, z, r: r * .75 };
  }));
  const names = read('chunks/bake-meta.json').names;
  const slots = new Map(names.map((n, i) => [i, n]).filter(([, n]) => /^(?:pitch-|school-yard)/.test(n)));
  const baked = grid(read('chunks/bake.json').filter(r => slots.has(r[0]) && Math.hypot(r[1], r[3]) > 10000).map(r => ({ x: r[1], z: r[3], r: slots.get(r[0]).startsWith('school') ? 45 : 12 })));
  const fields = CAMPUSES.flatMap(c => c.fields.map(([x, z, , , long, wide]) => ({ x, z, r: Math.hypot(long, wide) })));
  return {
    models,
    /** The game has its own ground here */
    own(x, z, r) {
      if (models(x, z).some(c => c.r > 40 && Math.hypot(c.x - x, c.z - z) < c.r)) return 'model';
      if (fields.some(f => Math.hypot(f.x - x, f.z - z) < Math.max(f.r, r))) return 'campus';
      if (seoulChunk(Math.floor(x / 500), Math.floor(z / 500)) && baked(x, z).some(b => Math.hypot(b.x - x, b.z - z) < b.r + r)) return 'chunk';
      return null;
    },
  };
}
