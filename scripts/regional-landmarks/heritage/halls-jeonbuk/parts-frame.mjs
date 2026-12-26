// The timber frame of a hall: posts on natural stones, tie beams, bracket rows, the space under the gables, eaves and roof.
// Every size comes from the caller. The tiled roof is the one of wonju-hanok.
import { C, roof } from '../../gangwon/wonju-hanok.mjs';
import { plinth } from './parts-base.mjs';
import { bracketRow, cornerSet, spots } from './parts-brackets.mjs';

const { PI, abs, min, max, round, SQRT1_2 } = Math;
const total = a => a.reduce((s, v) => s + v, 0);
const marks = (b, h) => b.reduce((a, v) => [...a, a.at(-1) + v], [-h]);

// Painted ends of a beam (meoricho): bands next to both posts.
function bands(f, a, c, y0, y1, z, list, w = .11) {
  for (const [e, s] of [[a, 1], [c, -1]]) list.forEach((h, j) => { const p = e + s * w * j, q = p + s * w * .82; f.poly([[min(p, q), y0, z], [max(p, q), y0, z], [max(p, q), y1, z], [min(p, q), y1, z]], h); });
}
/**
 * bx, bz bay widths, y floor, H post height, r post radius at the foot. kind 'paljak' or 'matbae' (brackets on the long sides only).
 * sets: { n, step, th, front, side, back } bracket options, between: sets between posts per bay, for the long and the short sides.
 * A third entry is for the back. wing: a function drawing a simple wing bracket on each post instead of the sets.
 * over overhang at the eaves, end overhang of a gable roof. walls: { s, e, n, w } one function (frame, width, y0, y1) per bay.
 * Returns the measures a site needs for boards, props and collision.
 */
export function hall(k, o) {
  const { bx, bz, y, H, r = .24, kind = 'paljak', over = 2.6, end = 1.7, rise, sets = {}, between = [2, 1], walls = {}, post = C.red, beam = C.green, plate2 = C.red, ends = null, band = null, stone = .2, roofOpt = {}, droop = .13, panel = {}, shift = 0, sides = 9, dots = '#d9d6cb', gableWall = C.plaster } = o;
  const X = total(bx) / 2, Z = total(bz) / 2, xs = marks(bx, X), zs = marks(bz, Z), yc = y + H, yb = yc + .2, gable = kind === 'matbae', S = { n: 3, step: .31, th: .25, ...sets.all };
  for (const [i, x] of xs.entries()) for (const [j, z] of zs.entries()) {
    if (i && i < xs.length - 1 && j && j < zs.length - 1) continue;
    if (stone) plinth(k, x, z, y, r * 1.55, stone); k.cyl(x, z, y + stone - .03, yc + .02, r, r * .86, sides, post, { low: .8 });
    if (band) for (const [h, a, c] of [[band[0], .62, .3], [band[1], .3, .24]]) k.cyl(x, z, yc - a, yc - c, r * .885 + .012, r * .88 + .012, sides, h);
  }
  const reach = S.n * S.step, top = yb + .2 + (S.n + 1) * S.th, drop = droop * over, plate = top + .12 + (drop + .44) * reach / over, eave = plate - drop;
  for (const [s, r0, half, dist, bays] of [['s', 0, X, Z, bx], ['e', PI / 2, Z, X, [...bz].reverse()], ['n', PI, X, Z, [...bx].reverse()], ['w', -PI / 2, Z, X, bz]]) {
    const f = k.at(0, 0, r0), g = k.at(0, 0, r0).at(0, dist), P = marks(bays, half), long = s === 's' || s === 'n';
    bays.forEach((w, i) => walls[s]?.[i]?.(f.at((P[i] + P[i + 1]) / 2, dist - .02), w - r * 1.7, y, yc - .34));
    g.beam([-half - (gable && !long ? .1 : .42), yc - .17, 0], [half + (gable && !long ? .1 : .42), yc - .17, 0], .24, .34, beam, { ends: 'both', endCol: ends });
    if (o.paint && (s === 's' || !gable && s !== 'n')) bays.forEach((w, i) => bands(g, P[i] + r, P[i + 1] - r, yc - .32, yc - .02, .135, o.paint));
    if (gable && !long) {
      g.poly([[-half, yc, -.03], [half, yc, -.03], [half, plate + .4, -.03], [-half, plate + .4, -.03]], k.v(gableWall, .04));
      g.beam([-half - reach * .8, yb + .5, 0], [half + reach * .8, yb + .5, 0], .2, .3, beam, { ends: 'both' });
      continue;
    }
    g.box(-half - .36, half + .36, yc, yb, -.2, .2, plate2, { skip: 'n', amt: .04 });
    const m = s === 'n' && between.length > 2 ? between[2] : between[long ? 0 : 1];
    if (o.wing) { P.forEach(p => o.wing(g.at(p, 0), yb)); g.box(-half, half, yb, top + .02, -.05, .05, panel.back || beam, { skip: 'tb' }); }
    else bracketRow(g, spots(bays, Array.isArray(m) && (s === 'n' || s === 'e') ? [...m].reverse() : m), half, yb, { ...S, ...(s === 's' ? sets.front : { sparse: true, ...(s === 'n' ? { every: 2, ...sets.side, ...sets.back } : sets.side) }) }, { ...panel, over: gable ? end - .9 : 0, ...(s === 's' ? {} : { motif: null }) });
    g.beam([-half - (gable ? end - .35 : reach + .3), top + .12, reach], [half + (gable ? end - .35 : reach + .3), top + .12, reach], .22, .24, o.purlin || plate2, { ends: 'both', top: false, endCol: ends });
  }
  if (!gable && !o.wing) for (const sx of [1, -1]) for (const sz of [1, -1]) cornerSet(k, sx, sz, X, Z, yb, { ...S, ...(sz > 0 ? sets.front : sets.side) });
  const EX = X + (gable ? end : over), EZ = Z + over, fr = k.at(0, shift), opt = { EX, EZ, eave, rise, kind, plate, wallX: gable ? X : X, wallZ: Z, rows: 4, pitch: .45, rafters: .5, double: true, lift: gable ? .32 : .75, split: .46, ...roofOpt };
  const rf = roof(fr, opt);
  if (gable) for (const s of [1, -1]) { // boarded ceiling and purlin ends between the end wall and the barge boards
    const a = s * X, b = s * (EX - .32), f = fr; f.poly(s > 0 ? [[a, plate + .33, -Z], [b, plate + .33, -Z], [b, plate + .33, Z], [a, plate + .33, Z]] : [[b, plate + .33, -Z], [a, plate + .33, -Z], [a, plate + .33, Z], [b, plate + .33, Z]], k.v(C.soffit, .05).map(v => v * .45));
    // close the wedge between the eave boards and the tiles beyond the barge boards
    const under = z => plate + .32 - (plate + .45 - eave) * (z - Z) / (EZ - Z), over = z => { const t = 1 - z / EZ; return eave + rise * (.62 * t + .38 * t * t) - .1; };
    for (const q of [1, -1]) for (let i = 0, z0 = Z + .3, d = (EZ - .05 - z0) / 3; i < 3; i++) { const u = z0 + i * d, v = u + d, P = [[b, under(u), q * u], [b, under(v), q * v], [b, over(v), q * v], [b, over(u), q * u]]; f.poly(q * s < 0 ? P : P.reverse(), k.v(C.gableEnd || C.board, .08)); }
    for (const z of [-Z, -Z / 2, 0, Z / 2, Z]) f.beam([a, plate + .18, z], [b, plate + .18, z], .22, .26, o.purlin || beam, { ends: 'q', top: false, endCol: ends });
  }
  // the kit's ridge curves up more than the tiles below it: fill the wedge
  const RL = rf.GX - .05, base = eave + rise - .06, up = x => eave + rise + (x / RL) ** 2 * opt.lift * .55 + .02;
  for (const s of [1, -1]) for (let i = 0, f = fr.at(0, 0, s > 0 ? 0 : PI), d = RL / 2; i < 4; i++) { const a = -RL + i * d; f.poly([[a, base, .15], [a + d, base, .15], [a + d, up(a + d), .15], [a, up(a), .15]], '#565b61'); }
  // round lime or clay ends of the cover tiles along the front eaves
  const n = round(2 * EX / opt.pitch), L = opt.lift;
  if (dots) for (let i = 0; i < n; i++) {
    const x = -EX + 2 * EX * (i + .5) / n, h = eave + L * abs(x / EX) ** 5 - .01, q = .085;
    fr.poly([[x - q, h, EZ + .02], [x - q * .5, h - q, EZ + .02], [x + q * .5, h - q, EZ + .02], [x + q, h, EZ + .02], [x + q * .5, h + q, EZ + .02], [x - q * .5, h + q, EZ + .02]], k.v(dots, .06));
  }
  return { X, Z, xs, zs, yc, yb, plate, eave, reach, top: rf.top, EX, EZ, tip: eave + L };
}
// Thin props under the hips (hwalju) on tall stones.
export function props(k, h, G, { r = .085, color = C.red, stone = .6, inset = .55 } = {}) {
  const d = inset * SQRT1_2 * 1.4;
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const x = sx * (h.EX - d), z = sz * (h.EZ - d), g = G(x, z); k.cyl(x, z, g - 1.2, g + stone, .17, .13, 6, C.stoneHi, { cap: true }); k.cyl(x, z, g + stone, h.tip - .5, r, r, 6, color);
  }
}
