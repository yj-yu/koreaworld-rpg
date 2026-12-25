// Solar farms and wind turbines of South Korea for public/nature/energy.js.
// Input: raw/global-renewables-kr.json (scripts/fetch-global-renewables.py: Global Renewables Watch 2024 Q2, MIT; outlines of its "osm"
//   layer OpenStreetMap, ODbL), the building, road and land cover tiles of the game, world-static.json.
// Output: public/nature/energy-index.js (turbines and the list of tiles), public/data/energy/e_{gx}_{gz}.bin (deflate-raw, 16 km tiles,
//   format in public/nature/energy-tiles.js). A farm is written into every tile it touches.
// Positions and outlines are detections in satellite images, not a survey. ESTIMATED: height and rotor of a turbine (typical machine of
//   its building year). Left out: turbines on a building or a carriageway and lone detections in a town (mistaken masts), turbines and
//   farms on the ground of a landmark model, farms mostly covered by buildings (roofs and greenhouses).
// Run: node scripts/bake-energy.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createKoreaTiles } from './lib/korea-tiles.mjs';
import { encode, decode, inside, MACRO } from '../public/nature/energy-tiles.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check');
const RAW = path.join(ROOT, 'raw/global-renewables-kr.json'), DIR = path.join(ROOT, 'public/data/energy'), INDEX = path.join(ROOT, 'public/nature/energy-index.js');
if (!fs.existsSync(RAW)) { console.log('[energy] raw/global-renewables-kr.json missing (skipped; scripts/fetch-global-renewables.py gets it)'); process.exit(0); }
const { hypot, abs, min, max, floor, round } = Math;
const T = createKoreaTiles(ROOT), J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const half = v => round(v * 2) / 2;
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const inSeoul = (x, z) => !!manifest.chunks[floor(x / 500) + ',' + floor(z / 500)];
const marks = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).heroLandmarks
  .filter(l => l.exclusionRadius).map(l => [...T.xz(l.lon, l.lat), l.exclusionRadius]);
const onMark = (x, z, pad) => marks.some(([a, b, r]) => hypot(a - x, b - z) < r + pad);

/** Outline points a line may be dropped to within tol metres of (Douglas and Peucker), on a closed ring */
export function simplify(ring, tol) {
  const far = ring.reduce((b, p, i) => hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > hypot(ring[b][0] - ring[0][0], ring[b][1] - ring[0][1]) ? i : b, 0);
  const line = P => {
    if (P.length < 3) return P;
    const [ax, az] = P[0], [bx, bz] = P.at(-1), dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    let at = 0, d = tol;
    for (let i = 1; i < P.length - 1; i++) {
      const t = max(0, min(1, ((P[i][0] - ax) * dx + (P[i][1] - az) * dz) / L2)), e = hypot(P[i][0] - ax - dx * t, P[i][1] - az - dz * t);
      if (e > d) { d = e; at = i; }
    }
    return at ? [...line(P.slice(0, at + 1)).slice(0, -1), ...line(P.slice(at))] : [P[0], P.at(-1)];
  };
  return [...line(ring.slice(0, far + 1)).slice(0, -1), ...line([...ring.slice(far), ring[0]]).slice(0, -1)];
}
const area = R => abs(R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

// WorldCover class of a 40 m cell (13 water)
const covers = new Map();
function cover(x, z) {
  const gx = floor(x / MACRO), gz = floor(z / MACRO), k = gx + '_' + gz;
  if (!covers.has(k)) { const f = path.join(ROOT, `public/korea/lc_${k}.bin`); covers.set(k, fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null); }
  const u8 = covers.get(k);
  return u8 ? u8[8 + floor((z - gz * MACRO) / 40) * 400 + floor((x - gx * MACRO) / 40)] : 255;
}

const stat = { turbines: 0, twice: 0, onBuilding: 0, onRoad: 0, inTown: 0, model: 0, seoul: 0, farms: 0, roofs: 0, floating: 0, farmModel: 0, small: 0, points: 0, blocks: 0 };

// Turbines. Machines stand at least 100 m apart: two points closer than 60 m are one machine seen twice
const found = [];
for (const [lon, lat, year] of J.wind) {
  const [x, z] = T.xz(lon, lat);
  if (found.some(t => hypot(t.x - x, t.z - z) < 60)) { stat.twice++; continue; }
  found.push({ x, z, year });
}
const size = y => y >= 2020 ? [105, 68] : y >= 2018 ? [88, 52] : [78, 43]; // hub height and rotor radius: 4.2, 3 and 2 MW machines
const turbines = [];
for (const t of found) {
  const { x, z, year } = t;
  T.around(x, z);
  if (inSeoul(x, z)) { stat.seoul++; continue; }
  if (onMark(x, z, 30)) { stat.model++; continue; }
  if (T.inBld(x, z)) { stat.onBuilding++; continue; }
  if (T.inRoad(x, z)) { stat.onRoad++; continue; }
  const alone = !found.some(o => o !== t && hypot(o.x - x, o.z - z) < 1500);
  if (alone && T.bldsNear(x, z, 300).length > 40) { stat.inTown++; continue; }
  turbines.push([half(x), half(z), ...size(year)]);
}
turbines.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
stat.turbines = turbines.length;

// Solar farms
const tiles = new Map();
for (const { osm, year, rings } of J.solar) {
  const R = rings.map(r => r.map(p => T.xz(...p))), out = R[0], X = out.map(p => p[0]), Z = out.map(p => p[1]);
  const x0 = min(...X), x1 = max(...X), z0 = min(...Z), z1 = max(...Z), cx = half((x0 + x1) / 2), cz = half((z0 + z1) / 2);
  if (inSeoul(cx, cz)) { stat.seoul++; continue; }
  if (onMark(cx, cz, 0)) { stat.farmModel++; continue; }
  const keep = R.map((r, i) => ({ r: simplify(r, 3), i })).filter(({ r, i }) => r.length > 2 && (!i || area(r) > 600)).map(({ r }) => r.map(([x, z]) => [half(x - cx), half(z - cz)]));
  if (!keep.length || area(keep[0]) < 5000) { stat.small++; continue; }
  const P = keep.map(r => Float32Array.from(r.flat()));
  for (let x = floor(x0 / 500); x <= floor(x1 / 500); x++) for (let z = floor(z0 / 500); z <= floor(z1 / 500); z++) T.around(x * 500 + 250, z * 500 + 250);
  // what is under it, on a 10 m lattice
  let n = 0, wet = 0, built = 0;
  for (let x = x0 - cx + 5; x < x1 - cx; x += 10) for (let z = z0 - cz + 5; z < z1 - cz; z += 10) if (inside(x, z, P)) { n++; wet += cover(cx + x, cz + z) === 13; built += T.inBld(cx + x, cz + z); }
  if (!n || built / n > .15) { stat.roofs++; continue; }
  const blocks = [];
  for (const b of new Set([].concat(...grid(x0, x1).flatMap(x => grid(z0, z1).map(z => [...T.bldsNear(x, z, 130)]))))) {
    const x = (b.x0 + b.x1) / 2 - cx, z = (b.z0 + b.z1) / 2 - cz, r = hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + 1.5;
    if (r < 60 && x > x0 - cx - r && x < x1 - cx + r && z > z0 - cz - r && z < z1 - cz + r && blocks.length < 255) blocks.push([half(x), half(z), half(r)]);
  }
  const farm = { x: cx, z: cz, water: wet / n > .5, osm, year, rings: P, blocks };
  stat.farms++; stat.floating += farm.water; stat.points += P.reduce((s, r) => s + r.length / 2, 0); stat.blocks += blocks.length;
  for (let gx = floor(x0 / MACRO); gx <= floor(x1 / MACRO); gx++) for (let gz = floor(z0 / MACRO); gz <= floor(z1 / MACRO); gz++) {
    const k = gx + '_' + gz; if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(farm);
  }
}
function grid(a, b) { const o = []; for (let v = a; v < b + 200; v += 200) o.push(v); return o; }

const keys = [...tiles.keys()].map(k => k.split('_').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const files = new Map(keys.map(([gx, gz]) => [`e_${gx}_${gz}.bin`, encode(tiles.get(gx + '_' + gz).sort((a, b) => a.x - b.x || a.z - b.z))]));
for (const [f, raw] of files) if (decode(raw).length !== tiles.get(f.slice(2, -4)).length) throw Error('[energy] ' + f + ' does not read back');
const lines = (list, per) => { const o = []; for (let i = 0; i < list.length; i += per) o.push('  ' + list.slice(i, i + per).map(v => JSON.stringify(v)).join(', ') + ','); return o.join('\n'); };
const body = `// scripts/bake-energy.mjs output (do not edit by hand). Global Renewables Watch 2024 Q2 (MIT, Microsoft, The Nature Conservancy, Planet).
// Turbines: [x, z, hub height, rotor radius] in metres, places found in satellite images, sizes ESTIMATED from the building year
export const TURBINES = [
${lines(turbines, 6)}
];
// 16 km tiles with solar farms: [gx, gz]
export const TILES = [
${lines(keys, 14)}
];
`;
if (CHECK) {
  const same = fs.existsSync(INDEX) && fs.readFileSync(INDEX, 'utf8') === body && fs.readdirSync(DIR).length === files.size
    && [...files].every(([f, raw]) => fs.existsSync(path.join(DIR, f)) && zlib.inflateRawSync(fs.readFileSync(path.join(DIR, f))).equals(Buffer.from(raw)));
  if (!same) { console.error('[energy] --check: the files differ from the bake'); process.exit(1); }
  console.log('[energy] --check: same');
} else {
  fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
  let bytes = 0;
  for (const [f, raw] of files) { const z = zlib.deflateRawSync(raw, { level: 9 }); bytes += z.length; fs.writeFileSync(path.join(DIR, f), z); }
  fs.writeFileSync(INDEX, body);
  console.log(`[energy] ${files.size} tiles, ${(bytes / 1024).toFixed(0)} KB, largest ${(max(...[...files.keys()].map(f => fs.statSync(path.join(DIR, f)).size)) / 1024).toFixed(1)} KB, index ${(body.length / 1024).toFixed(1)} KB`);
}
console.log('[energy]', JSON.stringify(stat));
