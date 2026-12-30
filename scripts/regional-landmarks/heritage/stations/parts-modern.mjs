// White concrete of the 1960s: slab stages of a stepped tower with full height slots, a canopy of folded plates, screen blocks.
import { box, pierce } from '../churches-east/parts-walls.mjs';
import { glaze } from '../churches-east/parts-openings.mjs';
import { range } from './parts-site.mjs';

const { PI, floor, max, round } = Math;
/**
 * One stage of a tower: a block of half width X, z0..z1, up to y1. Slots of width w at +-slots from `sill` to just below the top, ribs
 * between them. The part of the front nearer to the axis than `inner` is hidden by the next stage and left out.
 * side = [[z from the middle, y, width, height], ...] are windows on both flanks.
 */
export function slabStage(k, { X, z0, z1, y0, y1, inner, slots, w, sill, side = [], rib = .32, white, shade, frame, glass }) {
  const zm = (z0 + z1) / 2, hz = (z1 - z0) / 2, high = y1 - 1.05, f = k.at(0, z1);
  for (const s of inner ? [-1, 1] : [0]) {
    const H = (s ? slots.map(u => s * u) : slots.flatMap(u => [-u, u])).map(u => box(u, sill, w, high - sill)), P = s ? box(s * (X + inner) / 2, y0, X - inner, y1 - y0) : box(0, y0, 2 * X, y1 - y0);
    pierce(f, P, H, white, { t: .45, reveal: shade }); H.forEach((h, i) => glaze(f, h, { frame, glass: i % 3 === 1 ? '#8fa79f' : glass, nv: 1, nh: max(4, round((high - sill) / 1.5)), d: .38, lit: i % 3 === 1, bar: .08, edge: 0 }));
  }
  const us = [...slots].sort((a, b) => a - b), mids = us.slice(1).map((u, i) => (u + us[i]) / 2); // ribs stand proud between the slots and run up to the top
  for (const u of [...mids, X - .1]) for (const s of [-1, 1]) f.box(s * u - (u > X - .2 ? .1 : .07), s * u + (u > X - .2 ? .1 : .07), sill - .9, y1, 0, u > X - .2 ? rib * .7 : rib, white, { skip: 'n' }); if (!inner) f.box(-.17, .17, sill - .9, y1, 0, rib, white, { skip: 'n' });
  for (const s of [-1, 1]) { const g = k.at(s * X, zm, s * PI / 2), H = side.map(([u, y, a, b]) => box(-s * u, y, a, b)); pierce(g, box(0, y0, 2 * hz, y1 - y0), H, white, { t: .3, reveal: shade }); H.forEach(h => glaze(g, h, { frame, glass, nv: 2, nh: 2, d: .24, bar: .06 })); }
  if (y0 > 0) k.poly([[-X, y0, z0], [X, y0, z0], [X, y0, z1], [-X, y0, z1]], shade); // underside over the entrance
  k.at(0, z0, PI).poly([[-X, y0, 0], [X, y0, 0], [X, y1, 0], [-X, y1, 0]], white); k.box(-X - .12, X + .12, y1, y1 + .24, z0 - .12, z1 + rib + .1, white, { skip: '' });
}
/** Canopy of folded plates: `folds` ridges across the front between x0 and x1, the free edge lifted by `rise` at each ridge and hanging by `drop` at the wall. */
export function foldedCanopy(k, { x0, x1, z0, z1, y, folds, rise, drop, t, edge, soffit, top }) {
  const n = folds * 2, at = i => { const u = i / n, x = x0 + (x1 - x0) * u, mid = 1 - Math.abs(2 * u - 1), z = z1 - (1 - mid) * 1.1 + (i % 2 ? .45 : 0); return { f: [x, y + (i % 2 ? rise : 0), z], b: [x * .96, y - drop + (i % 2 ? rise * .8 : 0), z0] }; }, up = p => [p[0], p[1] + t, p[2]];
  range(n, i => {
    const a = at(i), c = at(i + 1), q = k.v(top, .04), lo = k.v(soffit, .03).map(v => v * (i % 2 ? .82 : .95));
    k.poly([up(a.f), up(c.f), up(c.b), up(a.b)], q); k.poly([a.b, c.b, c.f, a.f], lo); k.poly([a.f, c.f, up(c.f), up(a.f)], edge);
  });
  for (const [p, s] of [[at(0), -1], [at(n), 1]]) { const Q = [p.b, p.f, up(p.f), up(p.b)]; k.poly(s < 0 ? Q : Q.reverse(), edge); }
}
/** Wall of pierced blocks: a dark ground behind a grid of pale bars, with small squares in the crossings. */
export function screen(f, u0, u1, y0, y1, { hex, dark, cell = .3, d = .02 } = {}) {
  f.poly([[u0, y0, d], [u1, y0, d], [u1, y1, d], [u0, y1, d]], dark); const n = max(1, round((u1 - u0) / cell)), m = max(1, floor((y1 - y0) / cell)), w = (u1 - u0) / n, h = (y1 - y0) / m, c = f.v(hex, .02);
  range(n + 1, i => { const u = u0 + w * i; f.poly([[u - .045, y0, d + .03], [u + .045, y0, d + .03], [u + .045, y1, d + .03], [u - .045, y1, d + .03]], c); });
  range(m + 1, j => { const y = y0 + h * j; f.poly([[u0, y - .045, d + .032], [u1, y - .045, d + .032], [u1, y + .045, d + .032], [u0, y + .045, d + .032]], c); });
}
