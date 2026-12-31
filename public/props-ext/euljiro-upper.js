// Chungmu-ro 11-gil, an elbow of the Euljiro 3-ga Nogari Alley.
// Map line a051f932-19ce-47d9-ab84-0b48267138b2, Overture Maps 2026-11-18.0
// (OpenStreetMap contributors, ODbL), data/gwanghwamun/overture-euljiro.json.
// Looked at the Visit Seoul architectural walk KON038780 (tool and print
// streets, OB Bear facade) and KON031283 (Nogari Alley at dusk), 2026-12-28.
// Rusted cladding, glazed tiles, steel brackets and ducts are estimates.
// Retain the workers' glazing and all the existing shop signs and shutters.
import { S, rgb } from './storefront-kit.js';
import { atSill, onSlope } from './upper-grid.js';
import { obstructions } from './upper-clearance.js';

// Midpoint, bearing, wall length, base and top are in the c_2_-1 frame.
// Opening count and clear masonry at each end follow faceWindows, including
// clipped upper rows over sloping shops. Heights are relative to each shop.
const face = (x, z, bearing, length, base, top, style, n, jamb, ...lights) =>
  ({ at: [x, z], face: bearing, length, base, top, style, n, jamb, lights, estimated: true });
// onSlope adds the raised shop base, then sill/head pairs above it.
const walls = [
  face(1162.8, -90.7, 176, 17.748, 33.545, 6.663, 'iron', 5, .238, 4.440, 5.617),
  onSlope(face(1187, -77.5, 354, 6.935, 33.236, 11.487, 'mosaic', 2, .059, 5.064, 7.087, 8.491, 10.020),
    33.430, 5.017, 6.933, 8.296, 9.826),
  onSlope(face(1197, -81.6, 330, 15.232, 32.690, 12.032, 'mosaic', 5, .051, 4.536, 5.350, 6.291, 7.821, 9.036, 10.566),
    32.801, 5.168, 7.431, 8.926, 10.455),
  onSlope(face(1207.2, -100.3, 242, 4.876, 32.660, 6.295, 'return', 0, 0),
    32.824),
  face(1207.5, -85.7, 355, 6.120, 32.244, 10.521, 'ochre', 2, .265, 4.635, 6.077, 7.052, 9.119),
  onSlope(face(1207.7, -75.5, 356, 7.723, 32.298, 12.424, 'yard', 3, .041, 4.630, 5.659, 6.683, 8.213, 9.428, 10.958),
    32.373, 4.612, 5.600, 6.608, 8.138, 9.353, 10.883),
  onSlope(face(1212.5, -100.4, 152, 9.394, 31.970, 6.986, 'corner', 3, .648, 4.624, 5.719),
    32.002, 4.616, 5.693),
  // The north return is only .10 to .24 m from building 438. Leave it bare.
  face(1224.2, -70, 85, 8.230, 30.700, 7.128, 'brick', 2, .278, 4.514, 6.035),
  face(1229.2, -96.7, 266, 12.625, 31.491, 9.456, 'flue', 4, .653, 5.192, 7.695),
  onSlope(face(1230.3, -85, 261, 11.048, 31.249, 13.596, 'cooler', 3, .064, 4.704, 5.903, 7.096, 8.863, 10.272, 12.039),
    31.263, 4.701, 5.892, 7.082, 8.849, 10.258, 12.025),
  face(1233.3, -53.9, 266, 6.213, 30.018, 7.205, 'galvanised', 2, .270, 4.611, 5.978),
  onSlope(face(1235.7, -68.3, 263, 20.850, 30.573, 17.396, 'press', 7, .199, 4.572, 6.357, 7.104, 9.568, 10.407, 12.872, 13.711, 16.176),
    30.809, 4.534, 6.145, 6.868, 9.333, 10.172, 12.637, 13.476, 15.940),
  face(1241.4, -58.4, 174, 8.945, 29.899, 18.070, 'end', 3, .199, 4.679, 6.963, 7.778, 10.242, 11.081, 13.546, 14.385, 16.850),
];

const tile = rgb(0x885e50), ochre = rgb(0xb38961), steel = rgb(0x787f7f);
const enamel = rgb(0xb3b4a4), iron = rgb(0x464a48), rust = rgb(0x884f39);
const concrete = rgb(0xaba394), soot = rgb(0x4b4741), cream = rgb(0xc4bda9);
const blue = rgb(0x537580), red = rgb(0x834536), mortar = rgb(0x86786c);
const wire = rgb(0x353734), zinc = rgb(0x999e99), louvre = rgb(0x33393a);

// A long course can stop at a sign. A bracket, pipe or piece of machinery
// is one assembly. If there is no room for the whole of it, leave it out.
function prepare(site, f, signs, F) {
  site = atSill(site, f[6]);
  const { style, n, jamb, lights, top } = site;
  const L = f[8] * f[11];
  if (Math.abs(site.length - L) > .035 || Math.abs(site.base - f[6]) > .055 || Math.abs(f[7] - 4.2) > .035) return [];
  const parts = [], busy = obstructions(f, signs, F);
  const piece = (type, a, b, lo, hi, options, split = false) => {
    if (hi - lo < .031 || lo <= f[7] + .02 || hi >= top - .072) return;
    let spans = [[a, b]];
    for (const [l, r, sill, head] of busy) {
      if (lo >= head || hi <= sill || b <= l || a >= r) continue;
      if (!split) return;
      const next = [];
      for (const [u, v] of spans) {
        if (v <= l || u >= r) next.push([u, v]);
        else {
          if (l - u > .42) next.push([u, l]);
          if (v - r > .42) next.push([r, v]);
        }
      }
      spans = next;
    }
    for (const [u, v] of spans) if (v - u > .04)
      parts.push({ type, a: u, b: v, lo, hi, ...options });
  };
  const strip = (lo, hi, color, finish, depth, lip, a = .055, b = L - .055) =>
    piece('strip', a, b, lo, hi, { color, finish, depth, lip }, true);
  const piers = (lo, hi, color, finish, depth, skip = -1) => {
    for (let k = 0; k <= n; k++) {
      if (k === skip) continue;
      const t = L * k / n, w = jamb - .044;
      const a = Math.max(.058, t - w), b = Math.min(L - .058, t + w);
      if (b - a > .07) piece('pier', a, b, lo, hi, { color, finish, depth });
    }
  };
  const head = lights.at(-1), high = top - .135;
  if (style === 'mosaic' || style === 'cooler' || style === 'yard') {
    // The old brown tile continues across the oblique wall and the return.
    // At the rear there are plain unglazed bands facing the service court.
    const rear = style === 'yard', color = rear ? concrete : style === 'cooler' ? mortar : tile;
    const finish = rear ? S.stucco : S.tile;
    if (style === 'cooler') {
      const x = L * 2 / 3;
      piece('unit', x - .58, x + .58, 6.015, 6.972);
      busy.push([x - .63, x + .63, 5.91, 7.04]);
    }
    for (let k = 1; k < lights.length; k += 2) {
      const lo = lights[k] + .103, hi = k + 1 < lights.length ? lights[k + 1] - .124 : high;
      strip(lo, hi, color, finish, rear ? .051 : .077, rear ? 0 : k + 1 === lights.length ? .232 : .136);
    }
  } else if (style === 'end') {
    // Only a folded top course and the exposed end of this return can
    // be seen from the street. Building 459 is .26 m from the west end.
    strip(head + .085, high, enamel, S.corrugated, .085, .161);
    piece('pier', L - jamb + .044, L - .058, 4.30, head + .085,
      { color: concrete, finish: S.stucco, depth: .118 });
  } else if (style === 'press') {
    // On the long east wall the original steel sash lights are nearly
    // full width. Reserve the fifth narrow pier for one downspout.
    const x = L * 5 / n;
    piece('pipe', x - .125, x + .125, 4.315, high);
    busy.push([x - .148, x + .148, 4.21, top]);
    piers(4.30, high, concrete, S.stucco, .118, 5);
    strip(4.32, lights[0] - .125, soot, S.steel, .133, 0);
    for (let k = 1; k < lights.length; k += 2) {
      const lo = lights[k] + .085, hi = k + 1 < lights.length ? lights[k + 1] - .12 : high;
      const lip = k === 1 ? .405 : k === 7 ? .263 : .155;
      strip(lo, hi, k === 1 ? blue : enamel, S.corrugated, .128, lip);
    }
  } else if (style === 'flue') {
    // A folded steel duct against the wide blind pier at the elbow.
    piece('flue', L / 2 - .52, L / 2 + .52, 4.37, high);
    busy.push([L / 2 - .561, L / 2 + .561, 4.21, top]);
    piers(5.022, 7.82, red, S.brick, .115, 2);
    strip(4.375, 5.01, mortar, S.stucco, .119, .29);
    strip(7.82, high, concrete, S.stucco, .139, .218);
  } else if (style === 'ochre') {
    piers(4.398, high, ochre, S.tile, .084);
    strip(6.196, 6.927, cream, S.tile, .105, .174);
    strip(head + .132, high, ochre, S.tile, .109, .285);
  } else if (style === 'brick') {
    piers(4.40, high, red, S.brick, .072);
    strip(head + .112, high, red, S.brick, .094, .187);
  } else if (style === 'corner' || style === 'return') {
    // Two facets of the same low shop share a cornice elevation, even
    // though their entrances differ by .69 m on the descending lane.
    const turn = style === 'return';
    if (turn) strip(4.33, top - 1.184, concrete, S.stucco, .046, 0);
    else piers(4.33, top - 1.184, mortar, S.stucco, .073);
    piece('bend', turn ? .04 : 0, turn ? L : L - .04, top - 1.176, high, { turn });
  } else {
    const west = style === 'iron';
    piers(4.34, head + .088, west ? steel : rust, S.steel, .087);
    strip(head + .088, high, west ? enamel : zinc, S.corrugated, .094, west ? .439 : .283);
  }
  return parts;
}

const square = [[0, 0], [.1, 0], [.1, .1], [0, .1]];
function strip(W, { a, b, lo, hi, color, finish, depth, lip }, level) {
  const tin = finish === S.corrugated, edge = tin ? iron : steel;
  W.box(a, b, lo, hi, 0, depth, color, finish);
  if (lip) {
    // The lower, folded drip remains visible from the far end of the alley.
    W.slope(a + .009, b - .009, lo + .154, depth - .01, lo + .060, lip, .047, edge, S.steel, soot);
    if (level) W.box(a + .017, b - .017, lo + .005, lo + .053, lip - .014, lip + .014, tin ? rust : zinc, S.steel, 't');
  }
  if (level && hi - lo > .3)
    W.box(a + .011, b - .011, hi - .063, hi - .011, depth - .006, depth + .031, edge, S.steel);
  if (level !== 2 || !tin || hi - lo < .38) return;
  // Short oxide runs under the seams of the zinc sheets.
  const pieces = Math.ceil((b - a) / 2.25);
  for (let j = 1; j < pieces; j++) {
    const u = a + (b - a) * j / pieces, y = hi - .061, d = depth + .006;
    W.quad([[u - .01, y - .128, d], [u + .009, y - .185, d], [u + .041, y, d], [u - .026, y, d]],
      [0, 0, 1], rust, S.stucco, square);
  }
}

// The two eaves meet around the measured corner (1208.4, -98.2). An
// octagonal return closes the wedge between the two sloping sheets.
function bend(W, { a, b, lo, hi, turn }, level) {
  const high = lo + .193, low = lo + .064, thick = .043, r = .418;
  W.box(turn ? a + .009 : a, turn ? b : b - .009, lo + .153, hi, 0, .063, blue, S.corrugated, turn ? 'r' : 'l');
  W.slope(a, b, high, 0, low, r, thick, steel, S.steel, iron);
  if (level) W.box(a + .017, b - .017, hi - .089, hi - .022, .061, .106, zinc, S.steel);
  if (!turn) return;
  const angle = Math.acos(.003716);
  const p = (t, y, d = r) => [b + d * Math.sin(angle * t), y, d * Math.cos(angle * t)];
  const row = h => [[b, high - h, 0], p(0, low - h), p(.5, low - h), p(1, low - h)];
  W.quad(row(0), [.208, .955, .208], steel, S.steel, square);
  W.quad(row(thick).reverse(), [-.208, -.955, -.208], iron, S.steel, square);
  const join = (l, r, y, Y, d) => {
    const t = angle * (l + r) / 2;
    W.quad([p(l, y, d), p(r, y, d), p(r, Y, d), p(l, Y, d)], [Math.sin(t), 0, Math.cos(t)], zinc, S.steel, square);
  };
  join(0, .5, low - thick, low, r);
  join(.5, 1, low - thick, low, r);
  join(0, 1, lo + .153, hi, .063);
}

// One condenser on angle brackets, set into the blank space between
// the two rows of windows. No lit panel or false opening in the wall.
function cooler(W, { a, b, lo }, level) {
  const x = (a + b) / 2, y = lo + .193, u = x - .136, v = y + .313;
  W.box(x - .463, x + .463, y, y + .621, 0, .371, cream, S.steel);
  for (const p of [x - .342, x + .342]) {
    W.box(p - .035, p + .035, y - .037, y, 0, .413, iron, S.steel, 't');
    W.slope(p - .023, p + .023, lo + .051, 0, y - .025, .328, .042, steel, S.steel);
  }
  const n = level === 2 ? 16 : 8;
  const point = i => [u + .253 * Math.cos(i * 2 * Math.PI / n), v + .253 * Math.sin(i * 2 * Math.PI / n), .377];
  for (let i = 0; i < n; i += 2)
    W.quad([[u, v, .377], point(i), point(i + 1), point(i + 2)], [0, 0, 1], louvre, S.steel, square);
  W.box(x + .173, x + .194, y + .024, y + .597, .37, .39, zinc, S.steel);
  if (!level) return;
  W.box(x + .457, x + .511, y + .10, y + .201, 0, .16, steel, S.steel);
  W.box(u - .051, u + .051, v - .05, v + .05, .375, .388, steel, S.steel, 'bt');
  for (let j = -3; j <= 3; j++) {
    const ry = j * .069, half = Math.sqrt(.267 ** 2 - ry * ry);
    W.box(u - half, u + half, v + ry, v + ry + .015, .375, .401, zinc, S.steel, 'lr');
  }
}

// A single steel flue with a wider fan box and a weather hood. Its
// collars are tied back to solid brick, away from either glazed bay.
function flue(W, { a, b, lo, hi }, level) {
  const x = (a + b) / 2, y = lo + .68;
  W.box(x - .456, x + .456, lo, y, 0, .342, steel, S.steel);
  W.box(x - .338, x + .338, lo + .104, y - .086, .333, .355, louvre, S.steel, 'lr');
  W.box(x - .193, x + .193, y, hi - .263, 0, .296, zinc, S.steel, 'bt');
  W.box(x - .232, x + .232, hi - .368, hi - .076, 0, .388, steel, S.steel);
  W.slope(x - .281, x + .281, hi, 0, hi - .057, .463, .046, zinc, S.steel, iron);
  W.box(x - .194, x + .194, hi - .31, hi - .133, .385, .403, louvre, S.steel);
  if (!level) return;
  for (const h of [y + .206, y + 1.664, y + 3.281])
    W.box(x - .25, x + .25, h, h + .066, 0, .326, iron, S.steel);
  W.box(x + .119, x + .14, y + .007, hi - .382, .29, .305, steel, S.steel, 'bt');
  if (level === 2) for (let i = 0; i < 5; i++) {
    const h = lo + .13 + i * .091;
    W.slope(x - .322, x + .322, h + .04, .351, h + .012, .401, .017, zinc, S.steel);
  }
}

function pipe(W, { a, b, lo, hi }, level) {
  const x = (a + b) / 2;
  W.cyl(x, .129, lo + .114, hi - .089, .056, .056, level === 2 ? 8 : 6, steel, S.steel, false);
  W.box(x - .118, x + .118, hi - .213, hi, 0, .211, iron, S.steel);
  W.slope(x - .065, x + .065, lo + .091, 0, lo + .179, .194, .080, steel, S.steel);
  for (const y of [6.727, 9.86, 13.225]) {
    W.box(x - .089, x + .089, y, y + .066, 0, .204, wire, S.steel);
    if (level) W.cyl(x, .129, y + .066, y + .184, .071, .063, 6, zinc, S.steel, false);
  }
}

function draw(W, part, length, level) {
  if (part.type === 'strip') return strip(W, part, level);
  if (part.type === 'bend') return bend(W, part, level);
  if (part.type === 'unit') return cooler(W, part, level);
  if (part.type === 'flue') return flue(W, part, level);
  if (part.type === 'pipe') return pipe(W, part, level);
  const { a, b, lo, hi, color, finish, depth } = part;
  W.box(a, b, lo, hi - .008, 0, depth, color, finish);
  if (level && b - a > .19 && finish === S.steel)
    W.box(b - .058, b - .025, lo + .025, hi - .032, depth - .004, depth + .035, iron, S.steel, 'bt');
}

const faces = slot => slot === '2,-1' ? globalThis.__reliefStats?.of?.(slot) : null;
export const upper = { walls, prepare, draw, faces };
