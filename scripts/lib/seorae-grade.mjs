// Local metres. Approximate shore from aerial imagery and the islet
// outline (OpenStreetMap way 25979109). The pale band in the aerial
// image is ambiguous. Use the tree line around the eastern bay.
// All proposed grades are estimates. For sources,
// the original bank grids and a repeatable bake see docs/places/seorae.md.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeChunk, fineHeight, RFLAG_BRIDGE } from '../../src/chunk-format.js';
import { BRIDGES, WY } from '../../public/nature/banpo.js';

const edge = [
  [756,6608],[773,6597],[785,6602],[796,6607],[823,6613],[846,6619],[859,6621],
  [869,6620],[879,6615],[886,6608],[889,6597],[891,6582],[894,6574],[900,6570],
  [910,6569],[925,6573],[944,6587],[957,6594],[985,6599],[999,6599],[1009,6596],
  [1020,6587],[1031,6578],[1044,6561],[1055,6537],[1062,6523],[1071,6514],
  [1082,6509],[1101,6507],[1115,6505],[1128,6501],[1139,6495],[1152,6482],
  [1162,6469],[1172,6458],[1186,6446],[1196,6441],[1211,6436],[1222,6432],
  [1235,6425],[1251,6409],[1266,6394],[1289,6372],[1312,6350],[1318,6342],[1320,6320],
  [1341,6325],[1333,6350],[1303,6380],[1283,6402],[1267,6425],[1249,6443],
  [1231,6468],[1209,6502],[1195,6531],[1175,6551],[1144,6564],[1105,6582],
  [1073,6599],[1040,6616],[1014,6620.5],[994,6627],[955,6636],[920,6640],
  [878,6644],[838,6640],[803,6637],[775,6630],[753,6623]
];
const { min, max } = Math;

// Positive inside. The longest blend reaches less than 12 metres.
function distances(vertices) {
  const lines = vertices.map(([x, z], i) => {
    const [u, v] = vertices[(i + 1) % vertices.length];
    const dx = u - x, dz = v - z;
    return { x, z, dx, dz, v, lo: min(x, u), hi: max(x, u), y0: min(z, v), y1: max(z, v), den: dx * dx + dz * dz };
  });
  return (x, z) => {
    let inside = false, best = 144;
    for (const line of lines) {
      if (line.y1 < z - 12 || line.y0 > z + 12) continue;
      const u = x - line.x, v = z - line.z;
      if ((line.z > z) !== (line.v > z) && u < v * line.dx / line.dz) inside = !inside;
      if (line.hi < x - 12 || line.lo > x + 12) continue;
      const t = max(0, min(1, (u * line.dx + v * line.dz) / line.den));
      best = min(best, (u - t * line.dx) ** 2 + (v - t * line.dz) ** 2);
    }
    return (inside ? 1 : -1) * Math.sqrt(best);
  };
}
const inlet = distances(edge);

const fade = d => {
  const t = max(0, min(1, d));
  return 1 - t * t * (3 - 2 * t);
};

// The 10 m water mask used by the step generator still runs across
// the narrow channel. Do not bridge it with a strip of concrete.
export function inSeoraeChannel(x, z) {
  return x > 745 && x < 1350 && z > 6308 && z < 6655 && inlet(x, z) >= -2.5;
}

function readPaths() {
  const cache = new Map();
  function path(tile, a, b, c, d, type = 7, bridge = false) {
    if (!cache.has(tile)) {
      const data = readFileSync(new URL('../../public/chunks/c_' + tile + '.bin', import.meta.url));
      cache.set(tile, decodeChunk(Uint8Array.from(data).buffer).roads);
    }
    const matches = cache.get(tile).filter(({ c: kind, flags, pts: p }) =>
      type === kind && flags === (bridge ? RFLAG_BRIDGE : 0) &&
      Math.hypot(p[0] - a, p[1] - b) < 1 && Math.hypot(p.at(-2) - c, p.at(-1) - d) < 1);
    assert.equal(matches.length, 1, 'Check the path from ' + [a, b] + ' to ' + [c, d]);
    return matches[0];
  }
  // Each turn on the island follows the interior of the existing loop.
  // Find paths by their ends so an unrelated new road cannot move it.
  const loop = [];
  for (const { pts } of [
    path('1_13', 1001, 6591, 793, 6565), path('1_13', 793, 6565, 804, 6559),
    path('1_13', 804, 6559, 963, 6496), path('1_12', 963, 6496, 978, 6490),
    path('2_12', 978, 6490, 1097, 6503), path('2_13', 1097, 6503, 1001, 6591),
  ]) {
    for (let i = 0; i < pts.length - 2; i += 2) loop.push([pts[i], pts[i + 1]]);
  }
  // Heights in path vertex order. Keep the junctions on the tile line
  // at one height, even where two different road chunks own the ends.
  const paths = [
    profile(path('1_13', 489, 6769, 999, 6646), 800, 6696,
      [9.25, 9.30, 10.55, 11.18, 12.17, 13.56, 12.4, 11.97, crossing, 10.33]),
    profile(path('2_13', 999, 6646, 1199, 6561), 999, 6646,
      [10.33, 9.65, 8.7, join, 9.41, 8.83, 6.95, 6.99, 7.3, 7.43]),
    profile(path('1_13', 692, 6664, 1001, 6653, 5), 811, 6669,
      [6.98, 8.44, 9.38, 9.57, 9.71, 11.35, 10.75, 10.40, crossing, 11.31]),
    profile(path('2_13', 1001, 6653, 1310, 6502, 5), 1001, 6653,
      [11.31, 11.55, 11.25, 9.67, 8.6, 7.65, 8.18]),
    profile(path('2_13', 1002, 6593, 1024, 6642, 7, true), 1016, 6628, [ramp[2], join]),
  ];
  return { island: distances(loop), paths };
}

// The paths cross west of the middle bridge, then part and follow
// different levels of the embankment. The ramp only joins the lower one.
const ramp = [1016.2, 6628.3, 6.52], join = 8.24, crossing = 10.88;
const verge = x => min(6659.25 - .259 * (x - 1000), 6660.32 - .228 * (x - 1000));
function profile({ pts: p, w }, fromX, fromZ, heights) {
  const start = p.findIndex((x, i) => i % 2 === 0 && Math.hypot(x - fromX, p[i + 1] - fromZ) < 1);
  assert(start >= 0 && start + heights.length * 2 <= p.length, 'Recheck the path at ' + [fromX, fromZ]);
  const parts = [];
  for (let i = 1; i < heights.length; i++) {
    const j = start + i * 2;
    const x = p[j - 2], z = p[j - 1], dx = p[j] - x, dz = p[j + 1] - z;
    const den = dx * dx + dz * dz;
    // Keep 2.75 m level where the bridge turns into the path.
    const landing = k => Math.hypot(p[k] - 1023.9, p[k + 1] - 6642.2) < .15 ? 2.75 / Math.sqrt(den) : 0;
    const a = landing(j - 2), span = 1 - a - landing(j);
    assert(den > 0 && span > 0);
    parts.push({ x, z, dx, dz, den, a, span, y: heights[i - 1], dy: heights[i] - heights[i - 1] });
  }
  return { parts, w };
}

// Projected asphalt from the elevated lanes appears on the grass as
// one-metre steps. Follow the B2 centre divider (B223AD001637, 831)
// and allow a metre beyond the outer lines for the last tinted cell.
// On the northern approach only clear the strip next to the cut wall.
// The road surfaces, markings and barriers have their own meshes.
function belowRoad(x, z) {
  if (x < 840 || x > 1140) return false;
  if (x <= 1000 && Math.abs(z - verge(x)) <= 6) return true;
  const centre = x < 945 ? 6708.3 + (945 - x) * .265 :
    x < 1030 ? 6708.3 - (x - 945) * .334 : 6679.91 - (x - 1030) * .391;
  return Math.abs(z - centre) <= 9.5;
}

// The metre grid also paints a cycle lane from N1L_A003. Here it
// wandered up the bank between the two paths. Keep a narrow underlay
// beneath the rendered lane, allowing for interpolation across 1 m cells.
function surfacePaint(segments, x, z, grid, i) {
  const word = 2601 + (i >> 3), shift = (i & 7) * 2;
  const old = grid[word] >> shift & 3;
  if (old === 1) {
    if (belowRoad(x, z)) grid[word] &= ~(3 << shift);
    return;
  }
  if (old === 2 || x < 851 || x > 1152 || z < 6570 || z > 6695) return;
  let d = Infinity;
  for (const p of segments) {
    const u = x - p.x, v = z - p.z;
    const t = max(0, min(1, (u * p.dx + v * p.dz) / p.den));
    d = min(d, (u - p.dx * t) ** 2 + (v - p.dz * t) ** 2);
  }
  if (d > 10 * 10) return;
  const tint = d <= .75 ** 2 ? 3 : 0;
  grid[word] = (grid[word] & ~(3 << shift)) | (tint << shift);
}

function approach(paths, x, z, y) {
  if (x < 799 || x > 1198 || z < 6554 || z > 6704) return y;
  // Keep the height samples used by Olympic-daero, including both
  // triangles around the nearest edge of the carriageway.
  const border = verge(x) - z;
  if (border <= 0) return y;
  let sum = 0, weights = 0, nearest = Infinity;
  for (const line of paths) {
    let best = 100, h = 0;
    for (const p of line.parts) {
      const u = x - p.x, v = z - p.z;
      const t = max(0, min(1, (u * p.dx + v * p.dz) / p.den));
      const dist = (u - p.dx * t) ** 2 + (v - p.dz * t) ** 2;
      if (dist < best) { best = dist; h = p.y + p.dy * max(0, min(1, (t - p.a) / p.span)); }
    }
    const d = Math.sqrt(best) - line.w / 2 - 1;
    if (d >= 7) continue;
    const weight = fade(d / 7) / (.23 + max(0, d)) ** 2.5;
    sum += weight * h;
    weights += weight;
    nearest = min(nearest, d);
  }
  if (!weights) return y;
  const end = fade((831 - x) / 32) * fade((x - 1177) / 21);
  const scale = (border + .34) / (border + .34 + max(0, nearest));
  return y + end * min(scale, fade(nearest / 7)) * (sum / weights - y);
}

// A path vertex is usually between grid points. Bound both the rise
// along the path and the crossfall at the heights the renderer will
// actually interpolate, including the turn and the crossing of the paths.
function finishPaths(banks, paths) {
  const points = new Map(), rules = [];
  function node(x, z) {
    const key = x * 10000 + z;
    if (points.has(key)) return points.get(key);
    const h = fineHeight(banks[Math.floor(x / 1000)].tile, x, z);
    assert(Number.isFinite(h));
    const free = x > 820 && x < 1187 && z < verge(x) && !(x > 1010 && x < 1021 && z < 6629);
    const point = { x, z, h, free };
    points.set(key, point);
    return point;
  }
  // Each row holds a weighted difference of up to three samples. At the
  // common corner of four patches the same node belongs to all of them.
  function rule(limit, ...samples) {
    const weights = new Map();
    for (const [x, z, s] of samples) {
      const a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b;
      function add(i, j, w) {
        if (!w) return;
        const p = node(i, j);
        weights.set(p, (weights.get(p) || 0) + w * s);
      }
      if (u + v <= 1) {
        add(a, b, 1 - u - v); add(a + 1, b, u); add(a, b + 1, v);
      } else {
        add(a + 1, b + 1, u + v - 1); add(a + 1, b, 1 - v); add(a, b + 1, 1 - u);
      }
    }
    let den = 0;
    for (const [p, w] of weights) if (p.free) den += w * w;
    if (den > .12) rules.push({ den, limit, weights: [...weights] });
  }

  for (const { parts, w } of paths) {
    for (const { x: ox, z: oz, dx, dz } of parts) {
      const l = Math.hypot(dx, dz), u = dx / l, v = dz / l;
      for (let s = 0; s < l; s += .25) {
        const x = ox + s * u, z = oz + s * v;
        if (x < 822 || x > 1184) continue;
        const at = (d, a, k) => [x + u * d - v * w * a, z + v * d + u * w * a, k];
        rule(.031 * w, at(0, .5, 1), at(0, -.5, -1));
        for (let m = -4; m <= 4; m++) {
          const side = m / 8;
          rule(.107, at(.5, side, 1), at(-.5, side, -1));
          if (Math.abs(m) < 4) rule(.022, at(0, side, 1), at(0, .5, -.5 - side), at(0, -.5, -.5 + side));
        }
      }
    }
  }
  // Project back onto the grade, crossfall and crown limits. Only the
  // bake does this work. Both the worker and the player read the result.
  for (let pass = 0; pass < 56; pass++) for (const { weights, limit, den } of rules) {
    let value = 0;
    for (const [p, w] of weights) value += p.h * w;
    if (Math.abs(value) <= limit) continue;
    const step = .86 * (value - Math.sign(value) * limit) / den;
    for (const [p, w] of weights) if (p.free) p.h -= step * w;
  }
  // Smooth the uncovered ground between the two paths and the highway.
  // Leave every grid point touched by their pavement in place.
  const held = new Set(points.keys()), slope = [];
  for (let x = 835; x <= 1110; x++) for (let z = Math.floor(verge(x)) - 18; z < verge(x); z++) {
    if (held.has(x * 10000 + z)) continue;
    const p = node(x, z);
    if (p.free) slope.push([p, node(x, z - 1), node(x, z + 1), node(x - 1, z), node(x + 1, z)]);
  }
  for (let n = 0; n < 30; n++) for (const [p, a, b, c, d] of slope) p.h = (a.h + b.h) * .43 + (c.h + d.h) * .07;
  // The four metre link to Seoraeseom underpass meets the cycleway
  // at 11.18 m. Leave a landing across the whole 3.6 m mouth before
  // returning to the steep bank. Keep the road's support intact.
  for (let x = 906; x <= 918; x++) for (let z = 6676; z <= 6681; z++) {
    const p = node(x, z);
    if (!p.free || held.has(x * 10000 + z)) continue;
    const u = x - 911.9, v = z - 6679.1;
    const s = .184 * u + .983 * v, d = .983 * u - .184 * v;
    // Keep the last triangle below the 11.20 m floor. Its uphill
    // corner (913,6680) reaches 1.09 m into the angled entrance.
    // Keep the old slope outside the walls and the road support.
    const reach = .8 + .32 * fade((Math.abs(d) - 1) / .8);
    const weight = fade((Math.abs(d) - 2.4) / 3) * fade(max((-s - 1.4) / 1.4, (s - reach) / (2.3 - reach)));
    p.h += weight * (11.16 - p.h);
  }
  for (const { tile } of banks) for (const [key, data] of tile.fine) {
    const a = Math.floor(key / 2048) * 50, b = key % 2048 * 50;
    if (a < 800 || a > 1150 || b < 6550 || b > 6700) continue;
    for (let i = 0; i < 51 * 51; i++) {
      const point = points.get((a + i % 51) * 10000 + b + Math.floor(i / 51));
      if (point?.free) data[i] = Math.round(point.h * 100);
    }
  }
}

// The metre DEM rides on the centre strip of the west approach but
// drops by 60 cm at its edges. Carry that longitudinal grade across
// the road where the cut opens, then blend back into both banks.
const westRun = Math.hypot(106.2, 23.7);
function outlet(before, x, z, y) {
  const a = 606.2 - x, b = z - 6840.8;
  const t = (106.2 * a + 23.7 * b) / westRun;
  const d = Math.abs(106.2 * b - 23.7 * a) / westRun;
  const blend = fade((d - 11) / 5) * fade(max((-t - 3) / 10, (t - 18) / 10));
  if (!blend) return y;
  const centre = before(606.2 - 106.2 * t / westRun, 6840.8 + 23.7 * t / westRun);
  assert(Number.isFinite(centre));
  return y + blend * (centre - y);
}

// South of the cut the metre grid included parts of a second deck,
// up to 4.5 m above the pavement. Follow its 12.5 m footprint in the
// game and the grade of A223AD000985 and A223AD000381. The clearance
// below the surveyed lanes and the blends on the banks are estimates.
const viaduct = [
  [[595.5,6799.3,19.43], [667,6780.72,19.59]],
  [[931,6711.69,18.50], [960,6704.01,17.96], [1022.4,6687.5,16.64],
    [1103,6651.62,14.92], [1140.1,6635.1,14.22]],
];
function underDeck(x, z, y) {
  const path = viaduct[x < 800 ? 0 : 1];
  const start = path[0][0], end = path.at(-1)[0];
  if (x <= start || x >= end) return y;
  let k = 1;
  while (x > path[k][0]) k++;
  const [a,b,h] = path[k-1], [c,d,g] = path[k];
  const t = (x-a)/(c-a), across = Math.abs(z-b-t*(d-b)) * (c-a) / Math.hypot(c-a,d-b);
  const weight = fade((across-7.5)/6.5) * fade(1-min(x-start,end-x)/8);
  return y + weight * min(0,h+(g-h)*t-.22-y);
}

export function gradeSeorae(banks) {
  const { island, paths } = readPaths();
  const cycles = paths.filter(p => Math.abs(p.w - 3.1) < .01);
  assert.equal(cycles.length, 2);
  const segments = cycles.flatMap(p => p.parts);
  const original = banks.map(({ tile }) => ({
    ...tile, fine: new Map([...tile.fine].map(([key, data]) => [key, data.slice()])),
  }));
  const before = (x, z) => fineHeight(original[Math.floor(x / 1000)], x, z);
  const patches = new Set(banks.flatMap(({ tile }) => [...tile.fine.keys()]));
  const ends = [];
  for (const [a, b, c, d] of BRIDGES) {
    const length = Math.hypot(c - a, d - b);
    for (const [x, z, sign] of [[a, b, 1], [c, d, -1]]) {
      const u = sign * (c - a) / length, v = sign * (d - b) / length;
      const centre = x === ramp[0] && z === ramp[1];
      const level = centre ? ramp[2] : max(WY + 1.09, before(x, z));
      const slope = centre ? .098 : max(-.025, min(.087, (before(x - 8 * u, z - 8 * v) - level) / 7.6));
      ends.push({ x, z, u, v, level, slope });
    }
  }

  function bed(x, z, y) {
    if (x < 740 || x > 1355 || z < 6307 || z > 6662) return approach(paths, x, z, y);
    const d = inlet(x, z);
    // Keep the existing submerged shelf. A 1 in 10 grade from the
    // waterline reaches the bed in five metres without cutting the
    // surveyed shallows at the mouth of the eastern bay.
    const lowered = max(WY - .5, WY - d * (d > 0 ? .10 : .265));
    let h = y + fade((-d - 2) / 5) * min(0, lowered - y);
    if (h < 4.52) h += .982 * fade((-island(x, z) - 1.96) / 5.49) * (4.52 - h);
    h = approach(paths, x, z, h);
    for (const end of ends) {
      const dx = x - end.x, dz = z - end.z;
      if (Math.abs(dx) > 12 || Math.abs(dz) > 12) continue;
      const along = dx * end.u + dz * end.v, across = dz * end.u - dx * end.v;
      const w = fade((Math.abs(across) - 2.15) / 4.6) * fade(max((along - .6) / 4.3, (-along - 2.1) / 6));
      h += w * (end.level + end.slope * max(0, -along - .4) - h);
    }
    return h;
  }

  for (const { tile } of banks) for (const [key, grid] of tile.fine) {
    const i = Math.floor(key / 2048), j = key % 2048;
    const west = i >= 11 && i <= 13 && j >= 135 && j <= 137;
    if (!west && (i < 14 || i > 27 || j < 126 || j > 134)) continue;
    // HBM1 stores another 326 words after its 51 by 51 height field.
    assert.equal(grid.length, 2601 + 326);
    for (let k = 0; k < 51 * 51; k++) {
      const a = k % 51, b = Math.floor(k / 51);
      const x = i * 50 + a, z = j * 50 + b;
      surfacePaint(segments, x, z, grid, k);
      const y = grid[k] * .01;
      const g = underDeck(x, z, west ? outlet(before, x, z, y) : bed(x, z, y));
      if (Math.abs(g - y) < .005) continue;
      // All exposed edges still meet their original 10 m triangles.
      let side = min(patches.has(key + 1) ? 9 : 50 - b, patches.has(key - 1) ? 9 : b,
        patches.has(key + 2048) ? 9 : 50 - a, patches.has(key - 2048) ? 9 : a);
      for (const u of [-1, 1]) for (const v of [-1, 1]) {
        if (!patches.has(key + 2048 * u + v)) side = min(side, Math.hypot(u > 0 ? 50 - a : a, v > 0 ? 50 - b : b));
      }
      grid[k] = Math.round((y + (g - y) * (1 - fade(side / 8))) * 100);
    }
  }
  finishPaths(banks, paths);
  // Leave the shallows alone. At the ends of the island the path
  // is dry even where the 10 m shoreline curves across the loop.
  for (const { tile, dryCover } of banks) {
    const { heights, cover, wf, n, x0, z0, cell } = tile;
    for (let i = 0; i < cover.length; i++) {
      if (cover[i] !== 3 || (heights[i] <= WY && !(wf?.[i] >= .5))) continue;
      const x = x0 + i % n * cell, z = z0 + Math.floor(i / n) * cell;
      if (x < 750 || x > 1320 || z < 6300 || z > 6650) continue;
      if (fineHeight(tile, x, z) > WY + .45) dryCover(i);
    }
  }
}
