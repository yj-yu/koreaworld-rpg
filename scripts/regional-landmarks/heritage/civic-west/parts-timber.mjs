// Timber fronts of the two Japanese style inns: boarded storeys with a plaster band, hooded windows, glazed shop doors, struts.
// Every part lies in the plane z 0 of its Kit frame, facing +z.
import { slope } from '../modern-east/parts-roofs.mjs';
import { sash, weatherboards } from '../works/parts-timber.mjs';

const { max, round } = Math;

/** Sloping board over a window on two shaped cheeks. */
export function hood(f, x0, x1, y, { out = .42, hex = '#8a5038', drop = .16 } = {}) {
  const a = x0 - .16, c = x1 + .16;
  f.poly([[a, y, out], [c, y, out], [c, y + drop, 0], [a, y + drop, 0]], f.v(hex, .08));
  f.poly([[c, y - .05, out], [a, y - .05, out], [a, y + drop - .05, 0], [c, y + drop - .05, 0]], f.v(hex, .08).map(v => v * .6));
  f.box(a, c, y - .06, y + .01, out - .03, out + .01, hex, { skip: 'n' });
  for (const x of [a, c - .05]) for (const s of [1, -1]) { const q = [[x + (s > 0 ? .05 : 0), y - .42, 0], [x + (s > 0 ? .05 : 0), y - .02, out * .9], [x + (s > 0 ? .05 : 0), y + drop - .05, 0]]; f.poly(s > 0 ? q.reverse() : q, f.v(hex, .08).map(v => v * .8)); }
}

/**
 * Storey of lapped boards from y0 to band, white plaster from band to y1, posts at the given x, thin battens between them.
 * openings: { x, w, y, h, hood, leaves, grid, lit, panel }.
 */
export function boardedStorey(f, x0, x1, y0, band, y1, { posts, openings = [], tones, batten = .95, timber = '#2f2a27', plaster = '#e6e2d6', frame = '#7d4a33', bar = '#8f573c', post = .16, row = .24 } = {}) {
  const holes = openings.map(o => [o.x - o.w / 2, o.x + o.w / 2, o.y, o.y + o.h]), clear = (x, w = .1) => !holes.some(h => x > h[0] - w && x < h[1] + w);
  weatherboards(f, x0, x1, y0, band, { row, holes, ...(tones && { tones }) });
  if (y1 > band) { f.poly([[x0, band, .01], [x1, band, .01], [x1, y1, .01], [x0, y1, .01]], plaster); f.box(x0, x1, band - .07, band + .07, 0, .08, timber, { skip: 'new' }); f.box(x0, x1, y1 - .12, y1, 0, .09, timber, { skip: 'new' }); }
  for (const x of posts) { if (clear(x, 0)) f.box(x - post / 2, x + post / 2, y0, y1, 0, .1, timber, { skip: 'nbt' }); else if (y1 > band) f.box(x - post / 2, x + post / 2, band, y1, 0, .1, timber, { skip: 'nbt' }); }
  const n = round((x1 - x0) / batten);
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; if (clear(x) && posts.every(p => Math.abs(p - x) > .25)) f.box(x - .03, x + .03, y0, band, .04, .08, timber, { skip: 'nbt' }); }
  for (const o of openings) {
    sash(f, o.x - o.w / 2, o.x + o.w / 2, o.y, o.y + o.h, { leaves: o.leaves ?? 2, grid: o.grid ?? [1, 3], bar: o.bar ?? bar, frame, lit: o.lit, panel: o.panel ?? 0 });
    if (o.hood) hood(f, o.x - o.w / 2, o.x + o.w / 2, o.y + o.h + .14, { hex: frame, ...(o.hood === true ? {} : o.hood) });
  }
}

/** Glazed shop doors between two posts: board panels below, panes above, some of them papered. */
export function shopBay(f, x0, x1, y0, y1, { leaves = 4, grid = [2, 3], wood = '#5d3a28', paper = .5, foot = .3, lit = false } = {}) {
  sash(f, x0 + .05, x1 - .05, y0, y1, { leaves, grid, bar: wood, frame: wood, panel: foot, lit });
  const Y = y0 + (y1 - y0) * foot, w = (x1 - x0 - .1) / leaves / grid[0], h = (y1 - Y) / grid[1];
  for (let i = 0; i < leaves * grid[0]; i++) for (let j = 0; j < grid[1]; j++) if ((i + j) % 2 === 0 ? f.rng() < paper * 1.6 : f.rng() < paper * .4) {
    const a = x0 + .05 + i * w + .02, y = Y + j * h + .02;
    f.poly([[a, y, .026], [a + w - .04, y, .026], [a + w - .04, y + h - .04, .026], [a, y + h - .04, .026]], f.v('#e4dfd0', .05), lit ? 2 : 0);
  }
  for (let i = 0; i < leaves; i++) { const W = (x1 - x0 - .1) / leaves, a = x0 + .05 + i * W; f.box(a + .1, a + W - .1, y0 + .08, Y - .1, .03, .06, f.v(wood, .12), { skip: 'nb' }); }
}

/** Slanting struts from the wall to the edge of a pent roof at the given x. */
export function struts(f, X, yLow, yHigh, out, hex, w = .1) {
  for (const x of X) { f.beam([x, yLow, .04], [x, yHigh, out], w, w, hex, { ends: '' }); f.beam([x, yHigh - .02, .04], [x, yHigh - .02, max(out, .2) + .06], w, w, hex); }
}

/** Square posts on the corners [[x, z], ...], where two boarded walls meet. */
export function cornerPosts(k, points, y0, y1, hex, w = .2) {
  for (const [x, z] of points) k.box(x - w / 2, x + w / 2, y0, y1, z - w / 2, z + w / 2, hex, { skip: 'bt' });
}

/**
 * Pent roof round a building: falls from yIn at the wall to yOut at distance d. `mitre` names the ends ('l', 'r') that turn a
 * corner and are cut at 45 degrees with a small ridge, the others are closed flat.
 */
export function skirtRoof(f, x0, x1, yOut, yIn, d, { cover, mitre = '' }) {
  const L = mitre.includes('l') ? d : 0, R = mitre.includes('r') ? d : 0, E = [[x0 - L, yOut, d], [x1 + R, yOut, d]], T = [[x0, yIn, 0], [x1, yIn, 0]];
  slope(f, ...E, ...T, cover, { t: .08 });
  if (L) f.beam(T[0], E[0], .1, .07, cover.ridge); else f.poly([[x0, yIn - .08, 0], [x0, yOut - .08, d], E[0], T[0]], cover.edge);
  if (!R) f.poly([[x1, yOut - .08, d], [x1, yIn - .08, 0], T[1], E[1]], cover.edge);
}
