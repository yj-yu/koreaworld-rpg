// What floats where on the sea farms: pure layout, no three.js. Drawn by sea-farms.js.
//   The coast is cut into blocks of CELL metres. A block within reach of a region of public/data/nature/sea-farms.json draws its farm by chance, always the same one.
//   Sizes from the rules for fish farms (Ministry of Oceans and Fisheries, 양식산업발전법 시행규칙 별표 3 and its predecessor): a laver net is 2.2 x 40 m, a long line
//   100 m. Nets lie 6 to 8 m apart with lanes of 15 to 20 m for the boats (National Assembly Library, CLIKC17909293015359914).
//   ESTIMATED: the regions, their shares and distances from the shore, every single raft.
import { MAINLAND_KEEP } from '../props/mainland-beach-keep.js';
const { floor, hypot, cos, sin, PI, min, max, abs } = Math;

export const CELL = 300;
export const NET = 0; // laver on floats
export const POLES = 1; // laver between poles, on flats
export const LINES = 2; // long lines under floats: oysters, mussels, sea squirts, kelp, scallops
export const RAFT = 3; // abalone cages, 2.4 m each
export const CAGES = 4; // fish cages, 11 m each
export const HUT = 5;
export const TRAP = 6; // set net
export const MARK = 7; // yellow marker with a light
export const WEIR = 8; // bamboo weir of the strait of Jijok: two wings of poles and a round trap
export const KINDS = 9;

/** Colour of the floats of long lines */
export const FLOATS = { oyster: 0, mussel: 1, squirt: 2, kelp: 3, scallop: 4 };

/** Fixed draw from 0 to 1 for whole numbers */
export function chance(i, j, k = 0) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Regions with their places in game metres */
export function placed(regions, xz) {
  return regions.map(([name, lat, lon, km, kind, share, from, to]) => {
    const [x, z] = xz(lat, lon);
    return { name, x, z, r: km * 1000, kind, share, from, to };
  });
}
/** Laver grows from October to April, kelp from November to June. The rest stays all year */
export function inSeason(kind, day) {
  if (kind === 'laver' || kind === 'poles') return day > 272 || day < 115;
  if (kind === 'kelp') return day > 304 || day < 170;
  return true;
}
/** Water off a bathing beach stays free of farms: swimmers, boards and tour boats use it (the distance is an estimate) */
export const FREE = 700;
export function bathing(x, z) {
  // Most beach points are on another coast. Keep the circular cutoff
  // for nearby points, including beaches on the other side of a bay.
  for (const p of MAINLAND_KEEP) {
    const dx = p[0] - x;
    if (abs(dx) >= FREE) continue;
    const dz = p[1] - z;
    if (abs(dz) < FREE && hypot(dx, dz) < FREE) return true;
  }
  return false;
}
/** The region whose farm a block carries, or null. shore: metres to the shore */
export function farmAt(regions, i, j, shore, day) {
  const x = (i + .5) * CELL;
  const z = (j + .5) * CELL;
  let k = 0;
  for (const region of regions) {
    k++;
    if (abs(region.x - x) > region.r || abs(region.z - z) > region.r) continue;
    const d = hypot(region.x - x, region.z - z) / region.r;
    if (d > 1 || shore < region.from || shore > region.to || !inSeason(region.kind, day)) continue;
    // farms stand in groups: a draw for four blocks together, then one for the block
    const group = .65 * chance(floor(i / 2), floor(j / 2), k) + .35 * chance(i, j, k + 50);
    if (group < region.share * (1 - .5 * d * d)) return bathing(x, z) ? null : region;
  }
  return null;
}

/** Turns block coordinates (a along the shore, b out to sea) into pieces */
function frame(i, j, angle) {
  const cx = (i + .5) * CELL;
  const cz = (j + .5) * CELL;
  const c = cos(angle);
  const s = sin(angle);
  return (kind, a, b, l, w, more = {}) => ({ kind, x: cx + a * c + b * s, z: cz - a * s + b * c, yaw: angle, l, w, h: 1, seed: chance(floor(a) + i * 131, floor(b) + j * 137, kind), tint: 0, near: 0, far: 1700, ...more });
}
/** All pieces of a block. angle: direction of the shore. They stay inside the circle of the block, so blocks never meet */
export function layBlock(i, j, kind, angle) {
  const put = frame(i, j, angle);
  const out = [];
  const draw = k => chance(i, j, 200 + k);
  if (kind === 'laver') {
    for (const a of [-54, 54]) for (const b of [-87, -29, 29, 87]) if (draw(a + b) > .12) out.push(put(NET, a, b, 98, 40));
  } else if (kind === 'poles') {
    for (const a of [-54, 54]) for (const b of [-60, 0, 60]) if (draw(a + b) > .15) out.push(put(POLES, a, b, 92, 40, { h: 3.4 }));
  } else if (kind in FLOATS) {
    const tint = FLOATS[kind];
    for (const a of [-54, 54]) for (const b of [-70, 0, 70]) if (draw(a + b) > .12) out.push(put(LINES, a, b, 100, 54, { tint }));
  } else if (kind === 'abalone') {
    for (const a of [-66, 0, 66]) for (const b of [-72, -36, 0, 36, 72]) if (draw(a * 3 + b) > .2) out.push(put(RAFT, a, b, 57.6, 9.6));
    out.push(put(HUT, 33, 18, 5, 3.6, { h: 2.6 }));
  } else if (kind === 'cages') {
    for (const [a, b] of [[-40, -30], [40, -30], [-40, 30], [40, 30]]) if (draw(a + b) > .25) out.push(put(CAGES, a, b, 66, 33));
    out.push(put(HUT, 0, -30, 7, 5, { h: 2.9 }));
  } else if (kind === 'weir') {
    // ten metre poles in the current between the islands, the mouth open to it (한국의 죽방렴: some 300 oak poles in a V, a round trap of bamboo at the point)
    out.push(put(WEIR, 0, 40 * draw(1) - 20, 96, 58, { h: 4.2 }));
    return out;
  } else if (kind === 'setnet') {
    // the leader runs out from the shore to the chamber, so the trap lies across the coast
    out.push({ ...put(TRAP, 0, 0, 250, 62), yaw: angle - PI / 2 });
  }
  // a yellow light at two corners, as the rules ask
  if (out.length) for (const e of [-1, 1]) out.push(put(MARK, e * 112, e * 78, 1.4, 1.4, { h: 2.6 }));
  return out;
}
/** Points that must lie on open water: corners and middle */
export function probes(p) {
  const c = cos(p.yaw);
  const s = sin(p.yaw);
  const out = [[p.x, p.z]];
  for (const a of [-.5, .5]) for (const b of [-.5, .5]) out.push([p.x + a * p.l * c + b * p.w * s, p.z - a * p.l * s + b * p.w * c]);
  return out;
}
/** Metres that a pole stands above the water: more at low tide. share: 0 lowest to 1 highest water */
export const stands = share => 3.4 - 2.5 * max(0, min(1, share));
