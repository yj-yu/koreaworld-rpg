// What the halls of this group have in common: frame, roof, column heads and ridge tiles in one call, walls set back behind a porch,
// and the painted bands on the lintels.
import { headRow } from '../gwana-west/parts-heads.mjs';
import { rangeHall } from '../gwana-west/parts-frame.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { quad } from './parts-site.mjs';

/** frame and roof as in rangeHall(). heads: { front: sides with full heads, back: sides with one plain tongue, ...options of headRow } or null. crest: height of the end tiles of the ridge. */
export function office(k, frame, roof, { heads = null, crest = 0.55 } = {}) {
  const h = rangeHall(k, frame, roof), hipped = (roof.ends ?? ['hip'])[0] === 'hip', split = hipped ? roof.split ?? 0.44 : 0;
  if (heads) { const { front = 's', back = '', corners, ...o } = heads; headRow(k, h, { ...o, sides: front, corners }); if (back) headRow(k, h, { ...o, sides: back, wings: 1, fine: false, between: 0, corners: [] }); }
  if (crest) ridgeEnds(k.at(h.mid, 0), { EX: h.L, GX: h.L - split * h.EZ, eave: h.eave, rise: h.rise, lift: roof.lift ?? 0.4 }, { size: crest });
  return h;
}

/** Fills between the lines xs on the plane z 0 of frame f, one spec a stretch; null leaves it open. */
export const run = (f, xs, y0, y1, specs, r = 0.14) => xs.slice(1).forEach((b, i) => { const s = specs[i % specs.length]; if (s) panel(f, xs[i] + r, b - r, y0, y1, s); });

/** Bands of colour at both ends of the lintel of every bay on one side of hall().S. */
export function bands({ f, d, P }, y, H = 0.26, hues = ['#c9693f', '#e3d9b8', '#34567f'], w = 0.08, from = 0.24) {
  P.slice(1).forEach((b, i) => hues.forEach((c, j) => { const u = from + j * w * 1.35; for (const x of [P[i] + u, b - u - w]) quad(f, x, x + w, y, y + H, d + 0.106, c); }));
}

/** Post rows on a line inside the hall, up to the plate. */
export const innerPosts = (k, points, y0, y1, r, hex, n = 7) => points.forEach(([x, z]) => k.cyl(x, z, y0, y1, r, r * 0.94, n, hex, { low: 0.8 }));

/** Low boarded band under a window (meoreum): n panels between short posts on the plane z 0 of frame f. */
export function band(f, x0, x1, y0, y1, { n = 4, wood, hex }) {
  quad(f, x0, x1, y0, y1, 0.005, hex);
  for (const y of [y0, y1]) f.box(x0, x1, y - 0.05, y + 0.05, 0, 0.07, wood, { skip: 'new' });
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; f.box(x - 0.045, x + 0.045, y0, y1, 0, 0.055, wood, { skip: 'nbt' }); }
}
