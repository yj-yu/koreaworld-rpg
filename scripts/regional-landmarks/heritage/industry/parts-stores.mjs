// Parts of grain stores: painted sheet metal covers, sliding plank doors on a rail, canopies on brackets, high shuttered openings,
// plastered gables on a boarded body. Frames are Kit frames with the wall at z 0, looking along +z.
import { COVER, slope } from '../modern-east/parts-roofs.mjs';
import { range } from '../works/parts-site.mjs';
import { strut } from '../works/parts-steel.mjs';
import { uprightBoards } from '../works/parts-timber.mjs';

export const BLUE = { ...COVER.tin, step: .7, round: .34, lo: '#3b7cab', hi: '#4d93c2', ridge: '#3673a0', under: '#6d6455', edge: '#2d6791', rw: .34, rh: .1 };
export const RUSTY = ['#6e4a35', '#5d4032', '#7b5a43', '#4e3a30', '#866a52', '#59463a'];
export const DARK = ['#3b342f', '#443b35', '#332d2a', '#4b423b'];

/** Upright boards with cover strips up to a height or a roof line. */
export const planks = (k, x0, x1, y0, high, opt) => uprightBoards(k, x0, x1, y0, typeof high === 'function' ? high : () => high, opt);

/** Sliding plank door hanging on a rail: opening w by h around x, the leaf pushed aside by `open` of its width. */
export function railDoor(k, x, w, h, { y = 0, open = 0, tones = RUSTY, rail = '#3a3531', dark = '#191614', leaves = 1 } = {}) {
  k.poly([[x - w / 2, y, .015], [x + w / 2, y, .015], [x + w / 2, y + h, .015], [x - w / 2, y + h, .015]], dark);
  k.box(x - w * (.55 + open), x + w * (leaves > 1 ? .55 + open : .55), y + h + .08, y + h + .18, 0, .16, rail, { skip: 'n' });
  range(leaves, i => {
    const W = w / leaves, a = x - w / 2 + i * W + (leaves > 1 && i ? 1 : -1) * open * W, n = Math.max(3, Math.round(W / .24));
    range(n, j => k.box(a + W * j / n, a + W * (j + 1) / n - .01, y + .04, y + h + .1, .05, .1, tones[k.rng() * tones.length | 0], { skip: 'nbt', amt: .14 }));
    for (const v of [.2, .8]) k.box(a, a + W, y + h * v - .06, y + h * v + .06, .1, .13, rail, { skip: 'n' });
    for (const u of [.18, .82]) k.box(a + W * u - .03, a + W * u + .03, y + h + .02, y + h + .26, .1, .14, rail, { skip: 'n' });
  });
}

/** Sheet canopy on slanting brackets: x0..x1, wall height y1, front edge y0, depth d. posts: stand it on posts instead. */
export function canopy(k, x0, x1, y1, y0, d, { cover = BLUE, wood = '#4b3f36', posts = 0, thick = .08 } = {}) {
  slope(k, [x0, y0, d], [x1, y0, d], [x0, y1, .01], [x1, y1, .01], cover, { t: thick });
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const q = [[x, y1 - thick, 0], [x, y0 - thick, d], [x, y0, d], [x, y1, 0]]; k.poly(s < 0 ? q : q.reverse(), cover.edge); }
  const n = posts || Math.max(1, Math.round((x1 - x0) / 2.6));
  range(n + 1, i => {
    const x = x0 + .15 + (x1 - x0 - .3) * i / n;
    if (posts) { k.box(x - .08, x + .08, -1.5, y0 - .06, d - .3, d - .14, wood, { skip: 'bt' }); strut(k, [x, y0 - .7, d - .22], [x, y0 - .05, d - .85], .08, wood); } else strut(k, [x, y0 - .9, .04], [x, y0 - .02, d * .8], .09, wood);
    k.beam([x, y1 - .14, .02], [x, y0 - .14, d - .06], .08, .1, wood, { ends: 'q', top: false });
  });
  k.box(x0 + .05, x1 - .05, y0 - .24, y0 - .1, d - .3, d - .16, wood, { skip: 't' });
}

/** Small shuttered opening high in the wall, the flap half raised. */
export function highFlap(k, x, y, w, h, { frame = '#574a3e', flap = '#6c5a48' } = {}) {
  k.poly([[x - w / 2, y, .012], [x + w / 2, y, .012], [x + w / 2, y + h, .012], [x - w / 2, y + h, .012]], '#1c1a18');
  for (const [a, b, c, d] of [[-w / 2 - .07, -w / 2, -.07, h + .07], [w / 2, w / 2 + .07, -.07, h + .07], [-w / 2, w / 2, -.07, 0], [-w / 2, w / 2, h, h + .07]]) k.box(x + a, x + b, y + c, y + d, 0, .07, frame, { skip: 'n' });
  for (const u of [-.25, 0, .25]) k.box(x + u * w - .015, x + u * w + .015, y, y + h, .02, .04, '#8b8578', { skip: 'nbt' });
  const o = h * .5; k.poly([[x - w / 2, y + h * .35, o], [x + w / 2, y + h * .35, o], [x + w / 2, y + h, .06], [x - w / 2, y + h, .06]], flap);
  k.poly([[x + w / 2, y + h * .35, o], [x - w / 2, y + h * .35, o], [x - w / 2, y + h, .06], [x + w / 2, y + h, .06]], '#3a3029');
}

/** Buttress of a masonry wall with a sloping head. */
export function pier(k, x, w, h, d, hex, { deep = 3, cap = .5 } = {}) {
  const a = x - w / 2, b = x + w / 2, c = k.v(hex, .05), t = c.map(v => v * 1.08), s = c.map(v => v * .86);
  k.poly([[a, -deep, d], [b, -deep, d], [b, h - cap, d], [a, h - cap, d]], c); k.poly([[a, h - cap, d], [b, h - cap, d], [b, h, 0], [a, h, 0]], t);
  k.poly([[b, -deep, d], [b, -deep, 0], [b, h, 0], [b, h - cap, d]], s); k.poly([[a, -deep, 0], [a, -deep, d], [a, h - cap, d], [a, h, 0]], s);
}
