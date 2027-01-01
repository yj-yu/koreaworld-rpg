// 도림로131길, illustrative workshops and shop windows. Overture Maps
// 2026-11-18.0 (OSM contributors, ODbL) supplies the lane, not the individual
// elevations. Anchors, order and widths come from the c_-15_11 shop quads.
// Every use, colour, fold, light and piece of machinery below is an estimate.
// No new business, logo, opening hour or entrance is inferred from these scenes.
import { S, doorOf, rgb, rnd } from './storefront-kit.js';
import { createSheds } from './folded-sheds.js';

const LINTEL = 2.135, TRIM = .075;
const grey = 0x707d83, blue = 0x436783, slate = 0x515e65, red = 0x8d5543, green = 0x54736a;
// Left to right as seen from the alley. M lathe, R steel rack, A art, G glazed
// shop, C dining. The second side of a building shares the first one's folds.
const site = (x, z, face, row, roof) => ({
  at: [x, z], face, roof, estimated: true,
  bays: Array.from(row, style => ({ k: style === 'C' ? 'cafe' : 'shop', style, estimated: true })),
});
export const walls = [
  site(-7431.05, 5818.55, 34, 'RMRA', [2, 1.22, grey]),
  site(-7408.60, 5825.95, 212, 'MAGG', [2, 1.10, blue]),
  site(-7393.95, 5802.20, 31, 'MRRM', [2, 1.24, slate]),
  site(-7393.65, 5842.15, 32, 'AGCC'), // two storeys, keep its existing upper floor
  site(-7392.05, 5836.35, 212, 'GCA', [2, .94, green]),
  site(-7384.40, 5837.75, 121, 'A'),
  site(-7380.75, 5849.75, 31, 'AC', [1, .97, red]),
  site(-7375.75, 5813.10, 31, 'ARMM', [2, 1.29, blue]),
  site(-7373.25, 5854.10, 29, 'RM', [1, 1.26, grey]),
  site(-7373.10, 5848.20, 212, 'MGA', [2, 1.24, slate]),
  site(-7358.60, 5824.05, 32, 'AGG', [2, 1.17, red]),
  site(-7351.60, 5860.60, 209, 'AGG', [2, 1.40, blue]),
  site(-7337.15, 5836.90, 32, 'MRM'),
  site(-7340.65, 5873.15, 29, 'GG', [1, 1.11, slate]),
  site(-7333.85, 5877.10, 31, 'CC', [1, .95, green]),
  site(-7326.85, 5881.25, 30, 'CG', [1, .9, grey]),
  site(-7301.40, 5843.85, 300, 'GCCC', [2, 1.05, red]),
];
const iron = rgb(0x38403e), scale = rgb(0x545857), soot = rgb(0x242828), zinc = rgb(0xb3b5ad);
const rust = rgb(0x954b27), amber = rgb(0xd1923a), paper = rgb(0xe5dabf), cork = rgb(0x986449);
const enamel = [0x547068, 0x4e6a78, 0x818269, 0x49665b].map(rgb);
const masonry = [0x9a543b, 0x82523e, 0x804536, 0x79503e].map(rgb);
const plaster = [0xcac0a9, 0xbfbbaa, 0xb4babc, 0xcebea6].map(rgb);
const swatch = (a, s) => a[Math.floor(rnd(s, 1) * a.length)];
const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];

// An open steel ring. The hollow bore remains open when seen at an angle.
// The same section is used for handwheels and for welded display pieces.
function ring(W, x, y, z, radius, thickness, c, n) {
  for (let j = 0; j < n; j++) {
    const a = j * 2 * Math.PI / n, b = (j + 1) * 2 * Math.PI / n;
    const p = (theta, r, d) => [x + Math.cos(theta) * r, y + Math.sin(theta) * r, z + d];
    const i = radius - thickness, u = Math.cos((a + b) / 2), v = Math.sin((a + b) / 2);
    W.quad([p(a, radius, 0), p(b, radius, 0), p(b, i, 0), p(a, i, 0)], [0, 0, 1], c, S.steel, uv);
    W.quad([p(a, radius, -.027), p(b, radius, -.027), p(b, radius, 0), p(a, radius, 0)], [u, v, 0], c, S.steel, uv);
    W.quad([p(b, i, -.027), p(a, i, -.027), p(a, i, 0), p(b, i, 0)], [-u, -v, 0], scale, S.steel, uv);
  }
}

// Equipment sits in the window reveal. The room and all the glass behind it
// belong to the original shop. No stock, hose or stand extends onto the road.
function lathe(W, a, b, seed, near) {
  const w = Math.min(2.18, b - a - .14), x = (a + b - w) * .5, paint = swatch(enamel, seed);
  const part = (l, r, y, h, d, c, m = 0) => W.box(x + l * w, x + r * w, y, y + h, .028, d, c, m, 'b');
  part(0, .29, .35, .51, .091, paint, S.corrugated);
  part(.76, .99, .35, .51, .085, paint);
  part(0, 1, .82, .14, .104, iron, S.steel);
  part(.02, .985, .927, .041, .115, zinc, S.steel);
  part(.005, .265, .97, .43, .105, paint);
  part(.27, .342, 1.023, .31, .096, scale, S.steel);
  part(.342, .89, 1.15, .06, .067, zinc, S.steel);
  part(.795, .95, .97, .29, .083, paint);
  part(.44, .635, .78, .25, .123, paint);
  part(.47, .59, 1.03, .09, .09, zinc, S.steel);
  if (!near) return;
  // Uneven dark cutting-fluid tracks under the gearbox and carriage.
  for (let i = 0; i < 7; i++) {
    const h = rnd(seed, 13 + i), u = x + w * (.03 + i * .034), y = .83 - .29 * h;
    W.quad([[u, y, .094], [u + .009, y + .002, .094], [u + .028, .82, .094], [u - .005, .82, .094]], [0, 0, 1], h < .3 ? rust : iron, S.paint, uv);
  }
  part(.028, .187, 1.23, .127, .109, soot);
  for (let i = 0; i < 3; i++) part(.05 + .045 * i, .07 + .045 * i, 1.27, .055, .123, i === 0 ? amber : zinc);
  for (const [u, y, r, c] of [[.15, 1.105, .093, zinc], [.54, .828, .122, soot]]) {
    const cx = x + u * w;
    W.box(cx - .012, cx + .012, y - r, y + r, .102, .147, c, S.steel, 'bt');
    W.box(cx - r, cx + r, y - .011, y + .011, .103, .148, c, S.steel, 'lr');
    ring(W, cx, y, .153, r, .024, c, 12);
  }
}

function rack(W, a, b, s, near) {
  const n = Math.max(2, Math.floor((b - a) / .17));
  for (const x of [a + .04, b - .04]) W.box(x - .026, x + .026, .35, 1.51, .046, .098, iron, S.steel, 'b');
  // Short sawn lengths stacked by size. Cut ends show the square hollow section.
  for (let j = 0; j < 3; j++) {
    const y = .365 + .32 * j, end = n - Math.floor(3 * rnd(s, j));
    W.box(a, b, y, y + .045, .03, .143, scale, S.steel);
    if (!near) { W.box(a + .08, b - .08, y + .046, y + .244, .04, .121, j === 1 ? rust : iron, S.corrugated, 'b'); continue; }
    const step = (b - a - .18) / n;
    for (let i = 0; i < end; i++) {
      const x = a + .09 + i * step, h = rnd(i + j * 13, s), y0 = y + .046;
      const r = x + step - .014, t = y0 + step * (1 + .28 * h), d = .112 + .022 * h;
      W.box(x, r, y0, t, .047, d, h < .22 ? rust : zinc, S.steel, 'blr');
      W.box(x + .017, r - .017, y0 + .017, t - .017, d, d + .004, soot, 0, 'btlr');
    }
  }
  if (near) W.box(a + .12, a + .31, .947, 1.032, .143, .149, amber, S.paint, 'btlr');
}

// Hand-folded steel or ceramic work on plinths, with an original print alongside.
// Each profile starts exactly at the top of its support.
function exhibit(W, x, r, s, near) {
  if (s % 3 === 1) {
    const patina = swatch(enamel, s);
    for (const [x0, x1, x2, x3, y0, y1, d, c] of [
      [-.8, -.3, .78, .37, .66, 1.4, .088, rust],
      [.34, .78, -.52, -.76, .66, 1.12, .109, patina],
      [-.76, -.52, -.18, -.38, 1.12, 1.56, .109, amber],
    ]) {
      const p = (u, y) => [x + u * r, y, d];
      W.quad([p(x0, y0), p(x1, y0), p(x2, y1), p(x3, y1)], [0, 0, 1], c, S.steel, uv, true);
    }
  } else if (s % 3 === 2) {
    for (let i = -1; i <= 1; i++) {
      const u = x + i * r * .59, h = i === 0 ? .66 : .33 + .14 * rnd(s, i), c = i < 0 ? rust : i ? paper : swatch(enamel, s);
      const section = [[0, .053], [.23, .077], [.72, .062], [.84, .036], [1, .035]];
      for (let j = 1; j < section.length; j++) {
        const [y, l] = section[j - 1], [z, m] = section[j];
        W.cyl(u, .081, .66 + h * y, .66 + h * z, l, m, near ? 10 : 6, c, S.paint, j === section.length - 1);
      }
    }
  } else {
    W.box(x - .022, x + .022, .66, .84, .059, .103, soot, S.steel);
    ring(W, x, .80 + r, .118, r, .044, rust, near ? 18 : 10);
    if (near) {
      W.box(x - .015, x + .015, .8, .87 + .4 * r, .076, .138, iron, S.steel);
      ring(W, x + .19 * r, .80 + .85 * r, .149, r * .59, .026, amber, 14);
    }
  }
}

function display(W, a, b, style, s, near) {
  const m = (a + b) * .5, w = b - a;
  if (style === 'A') {
    const side = s & 1 ? 1 : -1, x = m + w * .22 * side, r = Math.min(w * .19, .37), v = m - w * .22 * side;
    W.box(x - r, x + r, .35, .66, .016, .135, paper, S.stucco, 'b');
    exhibit(W, x, r, s, near);
    const u = Math.min(.36, w * .16);
    W.box(v - u, v + u, .69, 1.61, .02, .06, iron);
    W.box(v - u + .036, v + u - .036, .725, 1.575, .06, .067, paper, S.cloth);
    W.quad([[v - .7 * u, .8, .07], [v + .7 * u, .8, .07], [v + .7 * u, 1.48, .07], [v + .38 * u, 1.48, .07]], [0, 0, 1], s & 1 ? rust : swatch(enamel, s), S.paint, uv);
    if (near && s % 3 !== 1) ring(W, v - .18 * u, 1.255, .075, .46 * u, .04, amber, 14);
    else W.box(v - .69 * u, v - .31 * u, 1, 1.43, .07, .074, swatch(enamel, s), S.paint, 'btlr');
  } else if (style === 'C') {
    // A dining window with turned bowls and narrow pendant shades.
    W.box(a, b, .72, .79, .02, .152, cork, S.wood);
    if (near) for (let i = 0; i < 4; i++) {
      const x = m + (i - 1.5) * .22;
      W.cyl(x, .087, .79, .88 + .042 * (i % 2), .041, .072, 8, i & 1 ? paper : swatch(enamel, s));
    }
  } else if (near) {
    W.box(a, b, .66, .715, .034, .118, iron, S.steel);
    for (let i = 0; i < 3; i++) {
      const x = m + (i - 1) * .26;
      W.box(x - .112, x + .112, .715, .935 + .128 * rnd(s, i), .028, .082, i & 1 ? paper : rust, S.print);
    }
  }
}

export function front(W, o, w, bay, level, can, open, height, grade, leaf, lintel = LINTEL) {
  const { s, style } = o, work = style === 'M' || style === 'R', near = level > 1;
  const [l, r] = doorOf(w, bay), a = l < w / 2 ? r + .09 : .18, b = l < w / 2 ? w - .18 : l - .09;
  const brick = style === 'C' || s % 3 === 0, wall = swatch(brick ? masonry : plaster, s);
  const coat = brick ? S.brick : S.stucco, frame = work ? swatch(enamel, s + 7) : iron;
  const head = Math.min(height > 3.6 ? 3.06 : 1.845, height - 1.02), cap = Math.min(height + .17, 4.28);
  W.closed = !open;
  W.box(0, .16, -.4, head, 0, .126, wall, coat, 'bt');
  W.box(w - .16, w, -.4, head, 0, .126, wall, coat, 'bt');
  // Even a tray shared by adjoining bays must remain clear. Restrict the entire
  // sign band to 35 mm including the low trays of single-storey shops.
  W.box(0, l - .03, head, cap, 0, .033, wall, coat, 'blr');
  W.box(r + .03, w, head, cap, 0, .033, wall, coat, 'blr');
  W.box(l - .03, r + .03, lintel, cap, 0, .033, wall, coat, 'lr');
  for (const x of [l - .035, r + .035]) W.box(x - .029, x + .029, -.24, lintel, 0, .049, frame, S.steel, 'bt');
  if (leaf) {
    // A short threshold closes the gap below a swinging door on sloping paving.
    W.box(l, r, Math.min(grade(l, .04), grade(r, .04)) - .015, leaf.sill - .002, .003, .052, frame, S.steel, 'blr');
  } else if (level && height < 3.6) {
    // A closed shop or an obstruction can leave no room for a moving leaf.
    // Tie the pull to the jamb on the window side, clear of the opening.
    const x = l < w / 2 ? r + .037 : l - .037;
    W.box(x - .016, x + .016, .8, 1.24, .095, .119, zinc, S.steel);
    for (const y of [.845, 1.17]) W.box(x - .012, x + .012, y, y + .027, .042, .106, scale, S.steel, 'lr');
    W.box(l, r, -.06, .087, .003, .026, frame, S.steel, 'blr');
  }
  W.box(a, b, -.38, .33, 0, .104, work ? frame : wall, work ? S.corrugated : coat, 'b');
  W.box(a - .012, b + .012, .33, .35, 0, .156, zinc, S.steel);
  // Folded drip above the lettering, never a low awning in front of a name.
  const reach = level && can(.14, .36) && can(w / 2, .36) && can(w - .14, .36) ? .36 : .148;
  W.slope(.01, w - .01, cap + .04, .012, cap - .02, reach, .048, frame, S.corrugated);
  if (!level) return;
  W.box(a, b, head - .1, head, .02, .13, frame, S.steel);
  if (!open) {
    // A roll-down curtain only over the display. Leave the original door usable.
    // Roll-up slats run horizontally. The shop shader supplies the matching
    // daylight and closing state behind the curtain.
    W.quad([[a, .35, .057], [b, .35, .057], [b, head - .10, .057], [a, head - .10, .057]], [0, 0, 1], scale, S.corrugated,
      [[.35, a], [.35, b], [head - .10, b], [head - .10, a]]);
    for (let y = .425; y < head - .12; y += near ? .087 : .165) W.box(a, b, y, y + .012, .057, .067, iron, S.steel, 'btlr');
    W.box(a, b, .35, .41, .06, .108, zinc, S.steel);
    return;
  }
  const clearA = a + .028, clearB = b - .028;
  if (style === 'M') lathe(W, clearA, clearB, s, near);
  else if (style === 'R') rack(W, clearA, clearB, s, near);
  else display(W, clearA, clearB, style, s, near);
  // Steel divisions sit behind the display objects. The shop shader still
  // provides parallax, reflections and each tenant's own room.
  const n = Math.max(2, Math.round((b - a) / (work ? .58 : 1.05)));
  for (let i = 0; i <= n; i++) {
    const x = a + (b - a) * i / n;
    W.box(x - .018, x + .018, .35, head - .1, 0, .021, frame, S.steel, near ? 'bt' : 'btlr');
  }
  if (head > 2.4) {
    W.box(a, b, 2.18, 2.245, 0, .063, frame, S.steel);
    W.box(l, r, lintel + .01, lintel + TRIM, 0, .057, frame, S.steel);
  }
  if (work) for (const y of [1.05, 1.49]) W.box(a, b, y, y + .027, 0, .024, frame, S.steel, 'lr');
  W.box(a + .1, b - .1, head - .147, head - .114, .044, .111, work ? rgb(0xc7e2dd) : rgb(0xf3bf7e), S.lamp, 't');
  if (!near) return;
  // Bolts, strap hinges and weathered guide channel. All have the same jamb
  // ownership as the display and leave the full 95 cm door leaf untouched.
  for (const x of [a, b]) {
    W.box(x - .023, x + .023, .36, head - .10, .024, .101, scale, S.steel, 'bt');
    for (const y of [.48, 1.57]) W.box(x - .014, x + .014, y, y + .034, .10, .125, zinc, S.steel);
  }
  if (!work) for (const x of [a + (b - a) * .28, b - (b - a) * .28]) {
    const drop = head > 2.4 ? 2.05 : 1.51;
    W.box(x - .008, x + .008, drop, head - .14, .061, .077, soot, S.steel, 'bt');
    W.cyl(x, .08, drop - .025, drop + .055, .073, .024, 8, frame, S.steel);
    W.bulb(x, drop - .034, .08, .045, rgb(0xffd7a1));
  }
}

export function create(THREE, scene) {
  return { walls, front, lintel: LINTEL, maxLintel: 2.20, trim: TRIM, ...createSheds(THREE, scene, '-15,11', walls) };
}
