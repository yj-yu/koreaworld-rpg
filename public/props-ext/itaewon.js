// 이태원로27가길 and its two entrances. Lane from Overture Maps
// 2026-11-18.0 (OpenStreetMap contributors, ODbL). Coordinates, azimuths,
// bay widths and door hands follow the game's c_2_6 and c_2_7 shop quads.
// All finishes and uses are estimates. No sign, name or opening hours added.
// Leave the food stands, stairs, forecourts and memorial in itaewon-hill.js
// alone. Dots retain the original bay, including its props and pedestrians.
import { apron, aprons } from './incline.js';
import { S, doorOf, rgb } from './storefront-kit.js';

// Only three downhill bays lack a housing. Wait for the raised walk at the two west doors.
const site = (x, z, face, row, lower, edge) => ({
  at: [x, z], face, estimated: true,
  bays: Array.from(row, (style, i) => style === '.' ? null : { k: 'shop', style, estimated: true, threshold: i === lower && edge }),
});
export const walls = [
  // West bend into Itaewon-ro 19-gil. Both sides climb towards the north.
  site(1217.7, 3504.2, 82, 'CT', 0, 'walk'),
  site(1219.4, 3519.8, 81, 'AB', 0, 'walk'),
  site(1226.5, 3517.2, 266, 'B'),
  site(1227.5, 3502.7, 207, 'A'),
  site(1232.3, 3503.5, 177, 'A'),
  site(1234.2, 3510.9, 357, 'TC'),
  site(1235.1, 3501.1, 89, 'C'),
  site(1253.7, 3497.2, 260, 'T.'),
  site(1254.8, 3510.7, 9, 'B.'),
  site(1263.0, 3509.0, 355, 'A'),
  site(1267.6, 3506.1, 354, 'C'),
  site(1274.9, 3499.5, 174, 'BT'),
  // Downhill bend. The middle of F26 in itaewon-hill.js keeps its sign.
  site(1438.4, 3490.2, 175, '..C', 2, 'ground'),
  site(1454.5, 3503.2, 263, 'T'),
  site(1455.0, 3499.2, 304, 'B'),
];

const iron = rgb(0x302f30), brass = rgb(0xb88b53), milk = rgb(0xffdeb1), stone = rgb(0x958e85);
const finishes = {
  // Arched brick transoms, glazed tile and striped cloth, cedar screens,
  // bottle green timber and oxblood canvas. No trade is inferred.
  A: [S.brick, 0x995442, 0x4d3c34, 0xa26144],
  T: [S.tile, 0x38626b, 0x253b40, 0x305465],
  C: [S.wood, 0xa16a48, 0x4b372b, 0x755238],
  B: [S.planks, 0x30544b, 0x213733, 0x833932],
};
for (const p of Object.values(finishes)) for (let k = 1; k < 4; k++) p[k] = rgb(p[k]);
const face = (W, p, c, s, n = [0, 0, 1]) => W.quad(p, n, c, s, p.map(([x, y]) => [x, y]));

// A scribed plinth. Sample each stone at street level. Its head is level
// and its foot follows the slope, including pavement over the bare DEM.
function foot(W, a, b, top, grade, c, s) {
  const d = .114, n = Math.ceil((b - a) / .52);
  const edge = x => Math.min(top - .05, grade(x, d) - .019);
  let x = a, y = edge(a);
  for (let i = 1; i <= n; i++) {
    const u = a + (b - a) * i / n, v = edge(u);
    face(W, [[x, y, d], [u, v, d], [u, top, d], [x, top, d]], c, s);
    x = u; y = v;
  }
  for (const [x, sign] of [[a, -1], [b, 1]]) {
    const z = sign < 0 ? 0 : d, t = d - z, lo = edge(x);
    W.quad([[x, lo, z], [x, lo, t], [x, top, t], [x, top, z]], [sign, 0, 0], c, s, [[z, lo], [t, lo], [t, top], [z, top]]);
  }
  W.box(a, b, top - .012, top + .045, 0, .137, stone, S.stone);
}

// Flat arch with splayed joints, a full-depth soffit and a proud keystone.
function arch(W, a, b, h, color, level) {
  const n = level ? 11 : 7, span = (b - a) / 2;
  const at = (i, r, d) => {
    const t = (i / n - .5) * 2.46;
    return [(a + b) / 2 + (span / .945 + r) * Math.sin(t), h + (.49 + r) * Math.cos(t), d];
  };
  for (let i = 0; i < n; i++) {
    const key = i === (n - 1) / 2, c = key ? stone : i & 1 ? color : rgb(0x8e4939);
    const d = key ? .153 : .132, r = key ? .176 : .132;
    const p = at(i, 0, d), q = at(i + 1, 0, d);
    face(W, [p, q, at(i + 1, r, d), at(i, r, d)], c, S.stucco);
    const u = q[0] - p[0], v = q[1] - p[1], L = Math.hypot(u, v);
    W.quad([at(i, 0, 0), at(i + 1, 0, 0), q, p], [v / L, -u / L, 0], c, S.stucco, [[0, 0], [L, 0], [L, d], [0, d]]);
    face(W, [at(i, r, d), at(i + 1, r, d), at(i + 1, r, 0), at(i, r, 0)], c, S.stucco, [-v / L, u / L, 0]);
    for (const sign of [-1, 1]) {
      if (!key && (sign < 0 ? i > 0 : i < n - 1)) continue;
      const k = sign < 0 ? i : i + 1, z = sign < 0 ? 0 : d, t = d - z;
      face(W, [at(k, 0, z), at(k, 0, t), at(k, r, t), at(k, r, z)], c, S.stucco, [sign * u / L, sign * v / L, 0]);
    }
  }
}

// All dimensions in metres. Keep the actual glazed room, door, landing,
// shutter and 3.22 to 4.06 m sign tray. No objects on the footway.
export function front(W, o, width, bay, level, can, open, height, grade = () => 0, entry) {
  const style = o.style, [s, fallback, trim, cloth] = finishes[style];
  const wall = o.c ? rgb(o.c) : fallback;
  const [l, r] = doorOf(width, bay), left = l < .5;
  const a = left ? r + .127 : .17, b = left ? width - .17 : l - .127;
  const end = left ? width - .022 : .022, top = height - 1.02;
  const high = Math.max(0, grade(.02, .12), grade(width - .02, .12));
  const sill = Math.max(style === 'B' ? .64 : style === 'A' ? .48 : .31, high + .2);
  const doorTop = Math.max(2.40, 2.24 + high);
  W.closed = !open;
  if (entry) apron(W, l, r, trim, stone, open, doorTop, entry);
  for (const [x, u] of [[.022, l - .015], [r + .015, width - .022]]) {
    foot(W, x, u, sill, grade, wall, s);
    for (const [p, q] of [[x, Math.min(x + .117, u)], [Math.max(x, u - .10), u]]) {
      W.box(p, q, sill + .045, top, 0, .123, wall, s, 'bt');
      W.box(p + .021, q - .021, sill + .045, top, .123, .149, trim, S.steel, 'bt');
    }
  }
  W.box(l - .114, r + .114, doorTop, doorTop + .081, 0, .152, trim, S.steel);
  W.box(l - .118, r + .118, doorTop + .081, doorTop + .107, 0, .156, brass, S.steel);
  W.box(.02, width - .02, top - .088, top, 0, .159, trim, S.steel);
  W.box(.035, width - .035, top, height - .025, 0, .043, wall, s);
  if (open) {
    const n = Math.max(2, Math.round((b - a) / (style === 'B' ? .56 : .92)));
    for (let i = 1; i < n; i++) {
      const x = a + (b - a) * i / n;
      const barTop = style === 'A' ? 2.38 + .49 * Math.sqrt(1 - ((2 * i / n - 1) * .945) ** 2) : top - .088;
      W.box(x - .021, x + .021, sill + .045, barTop, 0, .069, trim, S.steel, 'bt');
    }
    W.box(a, b, 2.17, 2.219, 0, .081, trim, S.steel, 'lr');
    if (level && style === 'B') W.box(a, b, 1.39, 1.427, 0, .077, trim, S.wood, 'lr');
  }
  if (style === 'A') arch(W, a, b, 2.37, wall, level);
  if (style === 'C') {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const x = left ? b - i * .11 : a + .043 + i * .11;
      W.box(x - .042, x, sill + .045, top - .088, 0, .143, wall, S.wood, 'bt');
    }
    W.slope(a, b, 3.065, 0, 2.966, .239, .082, trim, S.steel);
    if (level) for (let i = 0; i < 3; i++) W.box(a, b, 2.56 + .129 * i, 2.61 + .129 * i, .02, .179, wall, S.wood, 'lr');
  }
  if (style === 'T' || style === 'B') {
    // Only shade the window. The high side of a steep door stays clear.
    // A downhill outer corner can hide the bottom of the next sign
    // in an oblique view from the footway. Retract the cloth and its arms.
    const d = high > .4 ? .36 : grade(left ? b : a, .12) < -.4 ? .42 : .61;
    const h = Math.max(2.77, high + 2.23);
    W.slope(a, b, 3.12, 0, h, d, .036, cloth, style === 'T' ? S.stripes : S.cloth);
    W.box(a, b, h - .12, h - .036, d - .04, d, cloth, style === 'T' ? S.stripes : S.cloth);
    if (level) {
      W.box(a, b, h - .129, h - .113, d - .041, d + .008, stone, S.cloth, 'lr');
      for (const u of [a + .018, b - .049]) {
        W.slope(u, u + .031, 2.57, 0, h - .052, d - .026, .031, iron, S.steel);
        W.box(u - .014, u + .045, 2.515, 2.605, 0, .067, brass, S.steel);
      }
    }
  }
  const m = (l + r) / 2;
  W.box(m - .32, m + .32, doorTop + .121, doorTop + .176, 0, .128, open ? milk : iron, S.lamp);
  if (level === 2) {
    const x = left ? end - .066 : end + .066;
    for (const y of [sill + .14, 1.75, 2.52]) W.box(x - .041, x + .041, y, y + .035, .12, .152, brass, S.steel);
    W.box(a + .04, b - .04, sill + .05, sill + .071, 0, .106, brass, S.steel);
    if (style === 'T') {
      // An inlaid row of ceramic diamonds just below the stone lip.
      const n = Math.floor((b - a) / .19), c = rgb(0xd4bb84);
      for (let i = 0; i < n; i++) {
        const u = a + (b - a) * (i + .5) / n, v = sill - .103;
        face(W, [[u, v - .056, .118], [u + .054, v, .118], [u, v + .056, .118], [u - .054, v, .118]], i & 1 ? c : stone, S.paint);
      }
    }
  }
}

export function create() { return { walls, front, ...aprons() }; }
