#!/usr/bin/env node
// Footbridges outside Seoul: data/skywalks/footbridges.json (facts and where they come from) -> public/data/skywalks/footbridges.json (what the game reads)
// and the list of places in public/skywalks/places.js, and the clearings under them in public/data/landmark-tree-clear.json. A bridge over water gets its line here, from the ESA WorldCover classes of the game's own land
// cover (public/korea/lc_*.bin, CC BY 4.0): it has to reach from shore to shore with the published length at the published place. A bridge over a gorge
// gets its line in the game, from the ground itself (public/skywalks/fit.js).   node scripts/bake-footbridges.mjs [--check]
import fs from 'node:fs';
import { fitWater, onLine } from '../public/skywalks/fit.js';
import { lcAt } from './lib/korea-landcover.mjs';

const root = new URL('../', import.meta.url), WATER = 13;
const { origin: O } = JSON.parse(fs.readFileSync(new URL('public/chunks/manifest.json', root)));
const { bridges, known } = JSON.parse(fs.readFileSync(new URL('data/skywalks/footbridges.json', root)));
const round = (v, k) => Math.round(v * k) / k;

const seen = new Map();
export function wet(x, z) {
  const k = Math.round(x / 5) + ',' + Math.round(z / 5);
  if (!seen.has(k)) seen.set(k, lcAt(x, z) === WATER);
  return seen.get(k);
}

/** What the game needs of one bridge. Its line only when the water settles it */
export function bakeBridge({ id, ko, lat, lon, at, src, fit, reach = 60, ...facts }) {
  const x = (lon - O.lon) * O.kx, z = -(lat - O.lat) * O.kz;
  const row = { id, ko, x: round(x, 10), z: round(z, 10), ...facts };
  if (fit !== 'water') return { row: fit === 'ground' ? { ...row, reach } : row, fit: null };
  const line = fitWater({ x, z, len: facts.len }, wet, { reach });
  return { row: { ...row, x: round(line.x, 10), z: round(line.z, 10), yaw: round(line.yaw, 1000), lake: 1 }, fit: line };
}

const TREES = 'public/data/landmark-tree-clear.json', tail = fs.readFileSync(new URL(TREES, root), 'utf8').endsWith('\n') ? '\n' : '';
const FOREST = 1, CLEARED = '출렁다리 자리 ';
/** Circles [x, z, r] without trees, as real bridges have them: under the deck and round both ends. Where the game finds the bearing of a short bridge
 *  over a gorge itself, the whole span is one circle; a long one keeps its trees */
export function clearings({ x, z, yaw, len }) {
  const half = len / 2, out = [];
  if (yaw === undefined) return len <= 110 ? [[x, z, half + 6]] : [];
  for (let t = -half - 11; t <= half + 11; t += 11) { const p = onLine({ x, z, yaw }, t); if (lcAt(...p) === FOREST) out.push([...p, 8]); }
  return out;
}

/** A bridge that stands as a model: its place and the direction of its longest side, from the outline or the walkway that the model comes with */
export function bakeKnown({ at, src, ...facts }, heroes, metas) {
  const hero = heroes.find(h => h.id === facts.id), meta = metas.find(m => m.id === facts.id);
  const pts = meta.plat ? meta.plat.flatMap(p => p.pts) : hero.exclusionOutline || meta.coll.flatMap(c => c.pts);
  let far = [0, 0, 0];
  for (const [ax, az] of pts) for (const [bx, bz] of pts) { const d = Math.hypot(ax - bx, az - bz); if (d > far[0]) far = [d, bx - ax, bz - az, (ax + bx) / 2, (az + bz) / 2]; }
  const yaw = (Math.atan2(far[1], far[2]) + Math.PI) % Math.PI;
  return { ...facts, x: round((hero.lon - O.lon) * O.kx + far[3], 10), z: round(-(hero.lat - O.lat) * O.kz + far[4], 10), yaw: round(yaw, 1000) };
}

/** Metres from the middle at which a bridge is fetched: it is seen from farther away the longer it is */
export const reachOf = len => Math.round(500 + len * .9);

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const baked = bridges.map(bakeBridge);
  for (const { row, fit } of baked) if (fit) console.log(row.id.padEnd(9), `${row.len} m, ${Math.round(fit.off)} m from the source, ${Math.round(fit.over * 100)} % over water, ends ${fit.dry ? 'on land' : 'WET'}`);
  const heroes = JSON.parse(fs.readFileSync(new URL('public/data/world-static.json', root))).heroLandmarks;
  const metas = JSON.parse(fs.readFileSync(new URL('public/data/landmarks-meta.json', root))).meta;
  const models = known.map(k => bakeKnown(k, heroes, metas)), rows = [...baked.map(b => b.row), ...models];
  const files = {
    'public/data/skywalks/footbridges.json': '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n',
    'public/skywalks/places.js': '// scripts/bake-footbridges.mjs output, do not edit: id, x, z, metres from which the bridge is fetched\nexport const PLACES = [\n'
      + rows.map(({ id, x, z, len }, i) => `  ['${id}', ${Math.round(x)}, ${Math.round(z)}, ${i < baked.length ? reachOf(len) : Math.round(len / 2 + 250)}],\n`).join('') + '];\n',
  };
  const trees = JSON.parse(fs.readFileSync(new URL(TREES, root)));
  const rest = trees.circles.filter(c => !String(c[3]).startsWith(CLEARED)), at = trees.circles.findIndex(c => String(c[3]).startsWith(CLEARED));
  const ours = baked.flatMap(({ row }) => clearings(row).map(([x, z, r]) => [round(O.lat - z / O.kz, 1e6), round(O.lon + x / O.kx, 1e6), round(r, 10), CLEARED + row.ko]));
  rest.splice(at < 0 ? rest.length >> 1 : at, 0, ...ours); // in the middle: other tables grow at the end of the list
  files[TREES] = JSON.stringify({ ...trees, circles: rest }, null, 2) + tail;
  for (const [name, text] of Object.entries(files)) {
    const f = new URL(name, root);
    if (!process.argv.includes('--check')) fs.writeFileSync(f, text);
    else if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) { console.error(name, 'differs from the bake'); process.exitCode = 1; }
  }
}
