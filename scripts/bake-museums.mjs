#!/usr/bin/env node
// Museums outside Seoul that can be entered: data/museums/*.json (facts, sources, what is estimated) -> public/data/museums/*.json (what the game reads near each)
// and the list of doors in public/museums/places.js. A door stands before the entrance of the model that the game has (public/models/heroes/), or in the middle of
// the longest wall towards the nearest road of a building of the map.   node scripts/bake-museums.mjs [--check]
import fs from 'node:fs';
import { cellOf, inPoly } from './lib/korea-cells.mjs';
import { createGround } from './lib/retreats/ground.mjs';

const root = new URL('../', import.meta.url), read = f => JSON.parse(fs.readFileSync(new URL(f, root)));
const { origin: O } = read('public/chunks/manifest.json'), round = v => Math.round(v * 100) / 100, { hypot, sin, cos, atan2 } = Math;
const REACH = 240; // metres from a door within which its museum is awake
export const files = () => fs.readdirSync(new URL('data/museums/', root)).filter(f => f.endsWith('.json') && f !== 'sources.json').sort();

const local = (h, ry, [u, v]) => ({ x: (h.lon - O.lon) * O.kx + cos(ry) * u + sin(ry) * v, z: -(h.lat - O.lat) * O.kz - sin(ry) * u + cos(ry) * v });
/** The outline of the map's building that holds or is nearest to a point */
export function outline([x, z]) {
  let best = null, far = Infinity;
  for (let tx = -1; tx < 2; tx++) for (let tz = -1; tz < 2; tz++) for (const P of cellOf(Math.floor(x / 500) + tx, Math.floor(z / 500) + tz).b) {
    let mx = 0, mz = 0;
    for (let i = 0; i < P.length; i += 2) { mx += P[i] * 2 / P.length; mz += P[i + 1] * 2 / P.length; }
    const d = inPoly(x, z, P) ? 0 : hypot(mx - x, mz - z);
    if (d < far) { far = d; best = P; }
  }
  return best;
}
/** Two metres before the middle of the wall of at least 9 m that is nearest to a road */
function doorOf(P) {
  const G = createGround(P[0], P[1]), all = [];
  for (let i = 0; i < P.length; i += 2) {
    const [ax, az, bx, bz] = [P[i], P[i + 1], P[(i + 2) % P.length], P[(i + 3) % P.length]], l = hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (l < 9) continue;
    let [nx, nz] = [(bz - az) / l, -(bx - ax) / l];
    if (inPoly(mx + nx * .5, mz + nz * .5, P)) { nx = -nx; nz = -nz; }
    const x = mx + nx * 2, z = mz + nz * 2, [road] = G.roads(mx + nx * 6, mz + nz * 6, 220);
    if (road) all.push({ x, z, yaw: atan2(nx, nz), d: road.d - l * .2 });
  }
  return all.sort((a, b) => a.d - b.d)[0];
}

export function bake() {
  const heroes = read('public/data/world-static.json').heroLandmarks, metas = read('public/data/landmarks-meta.json').meta;
  return files().map(f => {
    const { at, est, gate, yard, ...m } = read('data/museums/' + f), hero = gate.hero && heroes.find(q => q.id === gate.hero), ry = gate.hero ? metas.find(q => q.id === gate.hero).ry || 0 : 0;
    const g = hero ? { ...local(hero, ry, gate.local), yaw: ry + gate.turn } : doorOf(outline(gate.building));
    const out = { ...m, gate: { x: round(g.x), z: round(g.z), yaw: round(g.yaw), ...(!hero && { portal: true }) } };
    if (yard) out.yard = yard.map(({ local: q, ...piece }) => {
      if (q) { const p = local(hero, ry, q); return { ...piece, x: round(p.x), z: round(p.z) }; }
      const G = createGround(g.x, g.z), r = 3; // free ground before the door, nearest first
      for (let k = 60; k < 1500; k++) { const d = 55 * Math.sqrt(k / 1500), a = k * 2.39996, x = g.x + d * cos(a), z = g.z + d * sin(a); if (d > 11 && G.fits(x, z, r)) return { ...piece, x: round(x), z: round(z), yaw: round(g.yaw) }; }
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
