// Dorim-ro 131-gil. Overture Maps 2026-11-18.0 (OSM contributors, ODbL),
// polygon 5a18cfb3-efa0-4ff6-ba79-cd5f72358fb0 identifies the L-shaped lot.
// Workshop conversions in the district: Visit Seoul, Mullae-dong, KONs32zvj.
// The brick piers, painted steel and tilted roof lights are estimates. Keep
// the game's 16 upper windows, their lights, the roof and the shops below.
import { S, rgb } from './storefront-kit.js';
import { obstructions } from './upper-clearance.js';

// c_-15_11/126. Wall centres and bearings, length, floor datum, upper
// window count, jamb width and the half-angle tangents at both returns.
const wall = (x, z, face, length, base, n, jamb, left, right) =>
  ({ at: [x, z], face, length, base, n, jamb, left, right, estimated: true });
const walls = [
  wall(-7358.25, 5863.90, 31, 8.078, 15.182, 2, .353, 0, 1.00289),
  wall(-7368.05, 5872.30, 301, 24.541, 15.281, 6, .357, 1.00289, .42611),
  wall(-7373.65, 5885.60, 255, 5.798, 15.300, 1, .511, .42611, .41051),
  wall(-7366.50, 5892.15, 210, 14.835, 15.300, 4, .323, .41051, 0),
  // Leave room for the wider of the two opening grids in the courtyard.
  wall(-7360.75, 5886.45, 31, 10.804, 15.300, 3, .313, 0, 0),
];

function prepare(site, f, signs, faces) {
  const y = f[6], length = f[8] * f[11], bay = length / site.n;
  if (Math.abs(length - site.length) > .025 || Math.abs(y - site.base) > .025 || Math.abs(f[7] - 4.2) > .01) return [];
  const parts = [], busy = obstructions(f, signs, faces);
  // Use the same world heights on all five walls. The shop floors under
  // the north and south ends differ by 12 cm. The roof is at 22.262 m.
  const rail = 21.14 - y, bottom = 4.266;
  function add(type, a, b, lo, hi) {
    const reach = hi + (type === 'sill' ? .025 : type === 'post' ? .01 : 0);
    for (const [u, v, sill, head] of busy) {
      if (a >= v || b <= u || lo >= head || reach <= sill) continue;
      if (type !== 'post') return;
      lo = head + .012; // a blade can hang in front of the lower web
    }
    if (hi - lo > (type === 'post' ? .18 : .11)) parts.push({ type, a, b, lo, hi, site });
  }
  add('light', 0, length, rail, 22.07 - y);
  for (let j = 0; j <= site.n; j++) {
    const m = j * bay, w = site.jamb - .035;
    add('post', Math.max(.023, m - w), Math.min(length - .023, m + w), bottom, rail - .007);
    if (j < site.n) add('sill', m + w, m + bay - w, bottom, 4.454);
  }
  return parts;
}

const oxide = rgb(0x894b38), web = rgb(0x2e4446), zinc = rgb(0x698683), soot = rgb(0x273031);
const lights = [0x91aca9, 0x739694, 0xa2b3a9, 0x7f9b94].map(rgb);

// Fold a continuous steel section round the chamfer. Only its slanted
// face takes the pale daylight colour. Use reflection, no extra lamps.
function light(W, { site, b, lo, hi }, level) {
  const { left, right, n } = site;
  const rib = b / n, foot = lo + .175, head = hi - .115;
  const panel = (a, end, y0, d0, y1, d1, c) => {
    const p = (t, y, d) => [t + d * (t === 0 ? -left : t === b ? right : 0), y, d];
    const len = Math.hypot(y1 - y0, d1 - d0);
    W.quad([p(a, y0, d0), p(end, y0, d0), p(end, y1, d1), p(a, y1, d1)],
      [0, (d0 - d1) / len, (y1 - y0) / len], c, S.steel, [[a, 0], [end, 0], [end, len], [a, len]]);
  };
  panel(0, b, lo, 0, lo, .285, soot);
  panel(0, b, lo, .285, foot, .285, web);
  panel(0, b, foot, .285, foot, .248, zinc);
  for (let i = 0; i < n; i++) panel(i * rib, i + 1 === n ? b : (i + 1) * rib, foot, .248, head, .046, lights[i % 4]);
  panel(0, b, head, .046, head, .115, soot);
  panel(0, b, head, .115, hi, .115, zinc);
  panel(0, b, hi, .115, hi, 0, web);
  // Recess the end plates very slightly. Each return can be culled alone.
  for (const sign of [-1, 1]) {
    const k = sign < 0 ? left : right, x = sign < 0 ? .004 : b - .004, len = Math.hypot(k, 1);
    const p = (h, d) => [x + sign * k * d, h, d];
    for (const [y0, d0, y1, d1] of [[lo, .285, foot, .285], [foot, .248, head, .046], [head, .115, hi, .115]]) {
      const cap = [p(y0, 0), p(y0, d0), p(y1, d1), p(y1, 0)];
      W.quad(sign < 0 ? cap : cap.reverse(), [sign / len, 0, -k / len], web, S.steel, cap.map(q => [q[2], q[1]]));
    }
  }
  const divisions = level ? (n === 1 ? 5 : 3) : 1;
  for (let i = 0; i <= n * divisions; i++) {
    const main = i % divisions === 0, w = main ? .036 : .014;
    const x = Math.max(.065, Math.min(b - .065, i * rib / divisions));
    W.slope(x - w, x + w, head + .015, .073, foot + .022, .276, .088, main ? web : zinc, S.steel);
  }
  if (level) W.box(.025, b - .025, lo + .02, lo + .054, .28, .316, zinc, S.steel);
}

function draw(W, part, length, level) {
  const { a, b, lo, hi, type } = part;
  if (type === 'light') return light(W, part, level);
  if (type === 'sill') {
    W.box(a, b, lo, hi, 0, .09, web, S.steel);
    if (level) W.slope(a, b, hi + .025, .008, hi + .002, .148, .03, zinc, S.steel);
    return;
  }
  const mid = (a + b) / 2;
  W.box(a, b, lo, hi, 0, .065, oxide, S.brick);
  W.box(mid - .067, mid + .067, lo, hi, .062, .149, web, S.steel, 'bt');
  if (level) W.box(mid - .091, mid + .091, lo, hi, .145, .172, zinc, S.steel, 'bt');
  if (level === 2) {
    W.box(mid - .12, mid + .12, hi - .174, hi + .01, .169, .194, web, S.steel);
    for (const x of [mid - .074, mid + .074])
      W.box(x - .017, x + .017, hi - .122, hi - .088, .19, .212, zinc, S.steel);
  }
}

const faces = slot => slot === '-15,11' ? globalThis.__reliefStats?.of?.(slot) : null;
export const upper = { walls, prepare, draw, faces };
