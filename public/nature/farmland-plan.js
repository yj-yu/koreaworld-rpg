// Where the farms of the mainland stand: pure rules without three.js, used by farmland.js and tests/nature-farmland.mjs.
// The land is cut into blocks of CELL metres. Every block of farmland is one farm: its kind comes from the county (public/data/nature/farmland.json), its slope
// and a fixed draw, so the same place always looks the same. Rows follow the nearest road, as consolidated fields do.
// A piece is a straight thing of constant section: { kind, x, z, yaw, l, w, h, far, near }. l runs along the piece, w across. It shows between near and far metres.
// ESTIMATED: which block is what, sizes within the usual range of Korean farms, gaps.
import { hash } from './kit.js';
import { layPans } from './salt-pans.js';
import { layRacks } from './drying-racks.js';
import { GREENS, laySheds } from './drying-sheds.js';

export const CELL = 240;
/** Kinds of a piece: the order of the sections in farmland-shapes.js */
export const TUNNEL = 0;
export const BALE = 1;
export const SHED = 2;
export const SHADE = 3;
export const DIKE = 4;
export const FILM = 5;
export const TUNNELS = 6; // a whole rank of tunnels seen from further away
export const SPAN = 7;
export const HEDGE = 8; // a row of fruit trees seen from further away; 9 and 10 are in salt-pans.js, 11 in drying-racks.js, 12 and 13 in drying-sheds.js

/** Farms a block can hold */
export const FARMS = ['rice', 'tunnels', 'spans', 'orchard', 'ginseng', 'film', 'cattle', 'salt', 'racks', 'sheds', 'plain'];

const COLS = 11;
const FLAT = .035; // steeper blocks are no rice fields
const STEEP = .22; // and here nobody farms with machines
const HALF = CELL / 2 - 14; // the edge of a block stays free: tracks and ditches

/** Use the district containing this block, falling back to nearby centres for gaps along the coast. */
export function regionAt(data, x, z, districtAt) {
  const line = data.line;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const [bx, bz] = line[i];
    if (x >= ax && x < bx && z < az + (bz - az) * (x - ax) / (bx - ax || 1)) return null;
  }
  const index = districtAt?.(x, z) ?? -1;
  const best = index >= 0 ? index * COLS : nearestRegion(data, x, z);
  if (best < 0) return null;
  // Yards can annotate their own profile. Never share mutable block state.
  const a = data.at;
  return {
    name: data.names[best / COLS], tunnels: a[best + 2], spans: a[best + 3],
    orchard: a[best + 4], fruit: a[best + 5], ginseng: a[best + 6],
    film: a[best + 7], cattle: a[best + 8], straw: a[best + 9], lit: a[best + 10],
  };
}

function nearestRegion(data, x, z) {
  let best = -1;
  let least = 42000 ** 2;
  for (let i = 0; i < data.at.length; i += COLS) {
    const d = (data.at[i] - x) ** 2 + (data.at[i + 1] - z) ** 2;
    if (d < least) {
      least = d;
      best = i;
    }
  }
  return best;
}

// Compare source rows, as several districts share a short name.
export function changedDistrict(data, districtAt, x, z) {
  const index = districtAt(x, z);
  return index >= 0 && index * COLS !== nearestRegion(data, x, z);
}

/** What stands on block i, j of a county with this slope (metres per metre) */
export function farmOf(i, j, region, slope) {
  if (!region || slope > STEEP) return 'plain';
  const level = slope < FLAT;
  // greenhouses gather: the draw is mostly shared by 3 by 3 blocks
  const wide = hash(Math.floor(i / 3), Math.floor(j / 3), 41);
  const own = hash(i, j, 42);
  const draw = wide * .65 + own * .35;
  // a sum of two even draws is not even itself: its share below a value maps it back
  let left = draw < .35 ? draw * draw / .455 : draw > .65 ? 1 - (1 - draw) ** 2 / .455 : (draw - .175) / .65;
  const share = level
    ? [['tunnels', region.tunnels], ['spans', region.spans], ['film', region.film], ['ginseng', region.ginseng * .7], ['orchard', region.orchard * .6]]
    : [['orchard', region.orchard * 1.9], ['ginseng', region.ginseng * 1.6], ['film', region.film * 1.3], ['tunnels', region.tunnels * .35]];
  for (const [farm, s] of share) {
    if (left < s) return farm;
    left -= s;
  }
  if (hash(i, j, 43) < region.cattle) return 'cattle';
  return level ? 'rice' : 'plain';
}

/** Straw is baled after the harvest in October and fed until April. Day of the year, 0 to 365 */
export const baled = day => day > 285 || day < 100;
/** Garlic and onion under film from October to June; the rest of the year the rows are bare */
export const filmed = day => day > 280 || day < 165;
/** Leaves on fruit trees, 0 to 1 */
export function leaves(day) {
  if (day < 98 || day > 325) return 0;
  if (day < 135) return (day - 98) / 37;
  if (day > 295) return (325 - day) / 30;
  return 1;
}
/** Blossom, 0 to 1, about ten days in April */
export const blossom = day => Math.max(0, 1 - Math.abs(day - 106) / 8);
/** Ripe fruit, 0 to 1. Persimmons hang longest */
export function ripe(day, fruit) {
  const [from, to] = [[255, 312], [245, 295], [185, 240], [280, 335], [225, 280]][fruit];
  return day > from && day < to ? 1 : 0;
}

/** The rows of a block: u runs along them, v across. Only what lies inside its own block counts, so farms of neighbours never meet */
export function frame(i, j, angle) {
  const cx = (i + .5) * CELL;
  const cz = (j + .5) * CELL;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const world = (u, v) => [cx + c * u + s * v, cz - s * u + c * v];
  const inside = (u, v) => Math.abs(c * u + s * v) < HALF && Math.abs(c * v - s * u) < HALF;
  /** The longest stretch of the line v inside the block: [from, to] or null. across: the line runs along v at this u instead */
  const reach = (at, across = false) => {
    // Clip the line to the two strips |a*t+b| < HALF, |d*t+e| < HALF.
    // The intersection is contiguous. Only its endpoints need the original
    // strict test, including rows lying exactly on a four-metre sample.
    const a = across ? s : c, b = (across ? c : s) * at;
    const d = across ? c : -s, e = (across ? -s : c) * at;
    let from = -CELL * .75, to = CELL * .75;
    // Near-parallel strips can magnify rounding at their boundary.
    // Leave those to the endpoint tests, rejecting only a definite miss.
    if (Math.abs(a) > 1e-8) {
      const edge = a > 0 ? HALF : -HALF;
      from = Math.max(from, (-edge - b) / a);
      to = Math.min(to, (edge - b) / a);
    } else if (Math.abs(b) - Math.abs(a) * CELL > HALF) return null;
    if (Math.abs(d) > 1e-8) {
      const edge = d > 0 ? HALF : -HALF;
      from = Math.max(from, (-edge - e) / d);
      to = Math.min(to, (edge - e) / d);
    } else if (Math.abs(e) - Math.abs(d) * CELL > HALF) return null;
    from = Math.floor(from / 4) * 4;
    to = Math.ceil(to / 4) * 4;
    while (to - from > 24 && !(across ? inside(at, from) : inside(from, at))) from += 4;
    while (to - from > 24 && !(across ? inside(at, to) : inside(to, at))) to -= 4;
    return to - from > 24 ? [from || 0, to || 0] : null;
  };
  return { cx, cz, c, s, world, inside, reach };
}

/** Rows and distances of the usual planting in metres, height of a grown tree: apple, pear, peach, persimmon; grapes stand under low roofs of film */
export const PLANTING = [[4, 2, 3.4], [6, 5, 2.5], [6, 4, 2.9], [6, 5, 3.6], [2.9, 0, 0]];

/** The trees of an orchard within r metres of (px, pz). Nothing is kept: an apple block alone holds five thousand */
export function treesNear(i, j, fruit, angle, px, pz, r) {
  const { cx, cz, c, s, world, reach } = frame(i, j, angle);
  const [pitch, step, tall] = PLANTING[fruit];
  const out = [];
  if (!step) return out;
  const pu = c * (px - cx) - s * (pz - cz);
  const pv = s * (px - cx) + c * (pz - cz);
  for (let k = Math.ceil((pv - r + CELL * .7) / pitch); k * pitch - CELL * .7 < pv + r; k++) {
    const v = k * pitch - CELL * .7;
    if (k < 0 || v > CELL * .7) continue;
    const span = reach(v);
    if (!span) continue;
    for (let n = Math.max(0, Math.ceil((pu - r - span[0]) / step)); span[0] + n * step <= Math.min(span[1], pu + r); n++) {
      const [x, z] = world(span[0] + n * step, v);
      out.push({ x, z, yaw: angle, fruit, tall, seed: hash(Math.round(x * 5), Math.round(z * 5), 55) });
    }
  }
  return out;
}

/** Everything on a block but its trees. angle: direction of the nearest road in radians */
export function layBlock(i, j, farm, region, angle, day) {
  const { world, inside, reach } = frame(i, j, angle);
  const pieces = [];
  const add = (kind, u, v, l, w, h, show = {}) => {
    const [x, z] = world(u, v);
    pieces.push({ kind, x, z, yaw: angle, l, w, h, near: 0, far: 420, seed: hash(Math.round(x * 3), Math.round(z * 3), 44), ...show });
    return pieces.at(-1);
  };
  /** Rows of equal pieces, cut into lengths with a gap for the tractor between them */
  const rows = (kind, pitch, w, h, longest, gap, show) => {
    for (let v = -CELL * .7; v <= CELL * .7; v += pitch) {
      const span = reach(v);
      if (!span) continue;
      const n = Math.max(1, Math.round((span[1] - span[0]) / longest));
      const l = (span[1] - span[0]) / n;
      for (let k = 0; k < n; k++) add(kind, span[0] + (k + .5) * l, v, l - gap, w, h, show);
    }
  };

  if (farm === 'tunnels') {
    const w = 6.6 + 1.6 * hash(i, j, 45);
    const h = 2.7 + .7 * hash(i, j, 46);
    const pitch = w + 1.4;
    rows(TUNNEL, pitch, w, h, 100, 7, { near: 0, far: 230 });
    // further away five tunnels are one piece
    const bundle = 5;
    let k = 0;
    for (let v = -CELL * .7; v <= CELL * .7; v += pitch) {
      if (k++ % bundle !== bundle >> 1) continue;
      const span = reach(v);
      if (!span) continue;
      const n = Math.max(1, Math.round((span[1] - span[0]) / 100));
      const l = (span[1] - span[0]) / n;
      for (let q = 0; q < n; q++) add(TUNNELS, span[0] + (q + .5) * l, v, l - 7, bundle * pitch - 1.4, h, { near: 230, far: 1300, count: bundle });
    }
  }

  if (farm === 'spans') {
    const w = 8;
    const n = 6 + Math.floor(6 * hash(i, j, 47));
    const l = 70 + 50 * hash(i, j, 48);
    for (let k = 0; k < n; k++) add(SPAN, 0, (k - (n - 1) / 2) * w, l, w, 5.6, { far: 1300 });
  }

  if (farm === 'ginseng') rows(SHADE, 1.95, 1.4, 1.75, 100, 5, { far: 260 });

  if (farm === 'film' && filmed(day)) rows(FILM, 1.9, 1.35, .24, 100, 4, { far: 130, seed: hash(i, j, 56) }); // one roll of film for the whole field

  if (farm === 'rice') {
    // paddies of 100 by 30 m, a low dike round each
    const dike = { far: 300 };
    for (let v = -CELL * .7 + 6; v <= CELL * .7; v += 30) {
      const span = reach(v);
      if (span) add(DIKE, (span[0] + span[1]) / 2, v, span[1] - span[0], 1.5, .26, dike);
    }
    for (let u = -200; u <= 200; u += 100) {
      const span = reach(u, true);
      if (span) add(DIKE, u, (span[0] + span[1]) / 2, span[1] - span[0], 1.5, .26, { ...dike, yaw: angle + Math.PI / 2 });
    }
    if (baled(day)) {
      let row = 0;
      for (let v = -CELL * .7 + 21; v <= CELL * .7; v += 30) {
        row++;
        const span = reach(v);
        if (!span || hash(i * 7 + row, j, 49) > region.straw) continue;
        // three bales on every tenth of a hectare, dropped where the baler was full
        for (let u = span[0] + 8; u < span[1] - 6; u += 24) {
          const du = 10 * (hash(Math.round(u), row, i + j) - .5);
          const dv = 14 * (hash(row, Math.round(u), i - j) - .5);
          const onDike = Math.abs(((u + du + 250) % 100) - 50) < 2.4;
          if (!onDike && inside(u + du, v + dv)) add(BALE, u + du, v + dv, 1.2, 1.25, 1.25, { far: 520, yaw: angle + (hash(row, Math.round(u), 50) - .5) * 1.2 });
        }
      }
    }
  }

  if (farm === 'salt') layPans(i, j, reach, add);

  if (farm === 'racks') layRacks(i, j, region.fish || 0, day, reach, add);

  if (farm === 'sheds') laySheds(i, j, region.fish || GREENS, day, inside, add);

  if (farm === 'cattle') {
    const l = 45 + 25 * hash(i, j, 51);
    const w = 16 + 6 * hash(i, j, 52);
    const sheds = hash(i, j, 53) < .55 ? 1 : 2;
    for (let k = 0; k < sheds; k++) add(SHED, 0, (k - (sheds - 1) / 2) * (w + 9), l, w, 6.4, { far: 1300 });
    // the winter feed, wrapped and stacked in a row at the end of the shed
    const n = 6 + Math.floor(9 * hash(i, j, 54));
    for (let k = 0; k < n; k++) {
      add(BALE, l / 2 + 7 + Math.floor(k / 5) * 1.35, (k % 5 - 2) * 1.32, 1.25, 1.25, 1.25, { far: 520, yaw: angle + Math.PI / 2 });
    }
  }

  if (farm === 'orchard') {
    const [pitch, , tall] = PLANTING[region.fruit];
    if (region.fruit === 4) rows(TUNNEL, pitch, 2.5, 2.35, 60, 4, { far: 230 });
    // beyond the single trees a row is one sheet
    else rows(HEDGE, pitch < 5 ? 8 : 6, 1, tall, 100, 6, { near: 56, far: 330, count: region.fruit });
  }
  return pieces;
}

/** Points along a piece where the ground has to be free, about every 12 m, and the corners of wide ones */
export function everyProbe(p, accept) {
  const n = Math.max(1, Math.round(p.l / 12));
  const c = Math.cos(p.yaw);
  const s = Math.sin(p.yaw);
  const sides = p.w > 4 ? 1 : 0;
  for (let k = 0; k <= n; k++) {
    const u = (k / n - .5) * p.l * .98;
    for (let side = -sides; side <= sides; side++) {
      const a = side * .42;
      if (!accept(p.x + c * u + s * a * p.w, p.z - s * u + c * a * p.w, p)) return false;
    }
  }
  return true;
}

export function probes(p) {
  const out = [];
  everyProbe(p, (x, z) => out.push([x, z]));
  return out;
}

// Reed marsh of Suncheon Bay, which the land cover map takes for farmland: [x0, z0, x1, z1] round the rings of public/props/wetlands-data.js
export const MARSH = [[46930, 297279, 47137, 297519], [47164, 297575, 47503, 297908], [47207, 297000, 47620, 297611], [47187, 296745, 47526, 297283]];
export function inMarsh(x, z) {
  for (let i = 0; i < MARSH.length; i++) {
    const r = MARSH[i];
    if (x > r[0] && x < r[2] && z > r[1] && z < r[3]) return true;
  }
  return false;
}
