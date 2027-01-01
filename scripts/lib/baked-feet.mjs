// Where the feet of baked props belong today: the height each row of public/chunks/bake.json would get if it were baked on the present ground.
// The rows keep the height of the day they were baked. Every later terrain step leaves some of them in the air or under the ground.
// No history is needed here: each kind of prop is measured with the rule its own bake script uses.
//   WALL   awnings, glass canopies, shop fronts, hanok gates and villa entrances: six ground points under the piece (street-props-place.mjs)
//   GANTRY the lowest of the middle and the two legs
//   PAD    wide flat pieces: the highest ground under them
//   CROSS  church crosses: the top of their building, from the building record
//   rest   the ground or paving under the middle. A piece that stands on a bridge, a deck or a raised pavement is measured against that.
import fs from 'node:fs';
import { decodeChunk, decodeTerrainTile, TERRAIN_TILE_SIZE } from '../../src/chunk-format.js';
import { dryHanBank } from '../../src/streamer.js';
import { bridgeSurfaceAt } from '../../src/han-geo.js';
import { setHanRiverData } from '../../src/hanriver.js';
import { FILES, heightAt as stored } from '../bake-props.mjs';
import { roadSurface } from './prop-surface.mjs';
import { roadWorker, terrainY } from './seoul-road-worker.mjs';

const { min, max, abs, sin, cos, floor, round } = Math;
const PUB = new URL('../../public/', import.meta.url);
const meta = JSON.parse(fs.readFileSync(new URL('data/rooftop-props-meta.json', PUB), 'utf8'));
const buf = f => new Uint8Array(fs.readFileSync(new URL(f, PUB))).buffer;
export const OFF = .5, WALL_OFF = .3, STEEP = 1; // a foot this far off counts as wrong (the plinth of a wall piece is .2 to .45 m deep)
const BESIDE = 3, WET = 3.7; // how far a kerbside piece may stand from its deck, and the level of the Han: what stands in it is left alone
// [distance of the front edge, half width, how far the plinth reaches down]
const SINK = { 'building-glass-canopy': .2, 'commercial-awning': .15, 'hanok-gate': .4, 'villa-stair-entry': .35, 'seoul-convenience-front': .35 };
const WALL = new Map(meta.fac.map(([slot, , dep, hw]) => [slot, [dep, hw, SINK[FILES[slot]]]]));
const at = name => FILES.indexOf(name);
const GANTRY = at('highway-gantry'), CROSS = at('church-cross');
// half size of the flat pieces (a pitch or fountain brings its scale along)
const PAD = new Map(Object.entries({ 'apt-gate': [3.85, .95], 'apt-playground': [4, 3], 'school-yard': [8, 5], 'school-yard-turf': [8, 5], 'parking-lot': [6, 5], 'public-toilet': [2, 1.5],
  'gas-canopy-sk': [6, 4], 'gas-canopy-gs': [6, 4], 'gas-canopy-soil': [6, 4], 'gas-canopy-hd': [6, 4], 'gas-canopy-etc': [6, 4],
  'pitch-tennis': [12, 6], 'pitch-basketball': [12, 7], 'pitch-badminton': [7, 3], 'pitch-soccer': [40, 24], 'plaza-fountain-round': [3, 3], 'plaza-fountain-rect': [3, 3] }).map(([k, v]) => [at(k), v]));
// baked on the paving (bake-street-props.mjs LIFTED, bake-bike-parks.mjs), the others on the soil
const PAVED = new Set(['seoul-bollard-fence', 'seoul-hydrant', 'seoul-tree-grate', 'ddareungi-station', 'apt-gate', 'seoul-subway-totem', 'seoul-crosswalk-shade', 'bike-rack', 'parcel-locker', 'sedge-planter',
  'seoul-vent-illustrative-side-louvers-drip-groove', 'seoul-signal-box', 'seoul-postbox'].map(at));
const ROOF = new Set([0, 1, 2, 3, 19]);
// The game refines the 10 m grid where surveyed steps and lots are known. The bakes read the plain grid, up to 4 m off in a few hundred places.
const heightAt = (x, z) => terrainY(x, z) ?? stored(x, z);

// The Han banks are drawn lower than the tiles say (dryHanBank). Props there were set on the drawn bank (resnap-han-bank.mjs).
setHanRiverData(JSON.parse(fs.readFileSync(new URL('data/han-river.json', PUB), 'utf8')));
const banks = new Map();
function bank(x, z) {
  const tx = floor(x / TERRAIN_TILE_SIZE), tz = floor(z / TERRAIN_TILE_SIZE), key = tx + '_' + tz;
  if (!banks.has(key)) {
    const f = `chunks/height_${key}.bin`; let v = null;
    if (fs.existsSync(new URL(f, PUB))) {
      const was = decodeTerrainTile(buf(f), 1), now = dryHanBank(decodeTerrainTile(buf(f), 1));
      const d = now.heights.map((h, i) => h - was.heights[i]);
      if (d.some(h => abs(h) > .15)) v = { d, n: was.n, x0: was.x0, z0: was.z0, cell: was.cell };
    }
    banks.set(key, v);
  }
  const t = banks.get(key);
  if (!t) return 0;
  const u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = min(t.n - 2, floor(u)), j = min(t.n - 2, floor(v)), a = u - i, b = v - j, q = j * t.n + i;
  return a + b <= 1 ? t.d[q] + (t.d[q + 1] - t.d[q]) * a + (t.d[q + t.n] - t.d[q]) * b
    : t.d[q + t.n + 1] + (t.d[q + t.n] - t.d[q + t.n + 1]) * (1 - a) + (t.d[q + 1] - t.d[q + t.n + 1]) * (1 - b);
}
const drawn = (x, z) => heightAt(x, z) + bank(x, z);

// Height of a wall piece on ground g, as street-props-place.mjs sets it. The bake only used level spots. Where a later step left a bank against
// the wall, the lowest point would bury the piece, so it goes to the ground before its door.
function wallY([slot, x, , z, yaw], g, sink = WALL.get(slot)[2]) {
  const [dep, hw] = WALL.get(slot), nx = sin(yaw), nz = cos(yaw), fx = x + nx * dep, fz = z + nz * dep, wx = nz * hw, wz = nx * hw;
  const S = [g(x, z), g(fx, fz), g(x - wx, z + wz), g(x + wx, z - wz), g(fx - wx, fz + wz), g(fx + wx, fz - wz)];
  return [min(max(...S), min(...S) + sink), max(...S) - min(...S) > STEEP ? g(fx, fz) : null];
}
function padSpan([slot, x, , z, yaw, sx = 1, , sz = 1], g) {
  const [hx, hz] = PAD.get(slot), c = cos(yaw), s = sin(yaw); let lo = 1e9, hi = -1e9;
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const u = a * hx * sx, v = b * hz * sz, h = g(x + u * c + v * s, z - u * s + v * c); lo = min(lo, h); hi = max(hi, h); }
  return [lo, hi];
}
const gantryY = ([, x, , z, yaw, sx = 1], g) => { const r = 10.5 * sx, nx = cos(yaw), nz = -sin(yaw); return min(g(x, z), g(x + nx * r, z + nz * r), g(x - nx * r, z - nz * r)); };

const chunks = new Map();
const buildings = (tx, tz) => {
  const k = tx + '_' + tz, f = `chunks/c_${k}.bin`;
  if (!chunks.has(k)) chunks.set(k, fs.existsSync(new URL(f, PUB)) ? decodeChunk(buf(f)).buildings : []);
  return chunks.get(k);
};
const inside = (x, z, p) => { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const a = p[i * 2], b = p[i * 2 + 1], d = p[j * 2], e = p[j * 2 + 1]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
// Top of the building under a cross, as bake-church-crosses.mjs works it out. null: no building there any more
function roofY([, x, , z]) {
  const tx = floor(x / 500), tz = floor(z / 500);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of buildings(tx + a, tz + b)) {
    if (q.pts.length < 6 || !inside(x, z, q.pts)) continue;
    const P = q.pts, n = P.length / 2; let sum = 0, hi = -1e9;
    for (let i = 0; i < n; i++) { const g = heightAt(P[i * 2], P[i * 2 + 1]); sum += g; hi = max(hi, g); }
    return max(min(sum / n, heightAt(x, z)) + q.h, hi + 2.6);
  }
  return null;
}

// -> [{ row, y }] for every row whose foot is off today's ground, y = where it belongs
export async function offGround(rows) {
  const out = [], look = new Map();
  for (const row of rows) {
    const [slot, x, y, z] = row;
    if (ROOF.has(slot)) continue;
    if (slot === CROSS) { const t = roofY(row); if (t !== null && abs(y - t) > OFF) out.push({ row, y: t }); continue; }
    if (WALL.has(slot)) {
      const fits = spots => spots.some(h => h !== null && abs(y - h) <= WALL_OFF);
      if (fits(wallY(row, heightAt))) continue;
      const spots = wallY(row, drawn); // an awning on a villa has the deeper plinth allowed for
      if (!fits(spots) && !fits(wallY(row, drawn, .35))) out.push({ row, y: spots[1] ?? spots[0] });
      continue;
    }
    if (slot === GANTRY) { const t = gantryY(row, drawn); if (abs(y - t) > OFF) out.push({ row, y: t }); continue; }
    const pad = PAD.get(slot) && padSpan(row, drawn), paved = PAVED.has(slot) ? .2 : 0;
    if (pad ? y > pad[0] - .1 && abs(y - paved - pad[1]) <= OFF : abs(y - paved - heightAt(x, z)) <= OFF) continue;
    const key = floor(x / 500) + ',' + floor(z / 500);
    (look.get(key) || look.set(key, []).get(key)).push([row, pad, paved]);
  }
  // Few rows are left. Only now build the roads, pavements and decks round them.
  const build = look.size && await roadWorker({ observePavement() {} });
  for (const [key, list] of look) {
    const surface = roadSurface(), [tx, tz] = key.split(',').map(Number), built = await build(tx, tz, true);
    if (built?.road) surface.add(built.road);
    for (const [row, pad, paved] of list) {
      const [, x, y, z] = row, ground = pad ? pad[1] : drawn(x, z);
      if (ground < WET || bridgeSurfaceAt(x, z, 2) != null) continue;
      const faces = r => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].flatMap(([a, b]) => surface.faces(x + a, z + b)), feet = faces(.4);
      if (abs(y - ground) <= OFF || [...feet, ...faces(BESIDE / 2), ...faces(BESIDE)].some(h => abs(h - y) <= OFF)) continue;
      const near = paved ? feet.filter(h => h > ground - .3 && h < ground + .8) : []; // the pavement beside it, not the bridge above it
      out.push({ row, y: near.length ? max(...near) : ground });
    }
  }
  for (const o of out) o.y = round(o.y * 10) / 10;
  return out.filter(o => o.y !== o.row[2]);
}
