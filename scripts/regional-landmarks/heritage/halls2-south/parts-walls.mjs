// Wall bays that the shared halls lack: boarded walls and an adapter for the bay fillings of ../halls-south.
import { quad } from '../halls-chungcheong/parts-doors.mjs';
import { leaves, panel } from '../halls-south/parts-doors.mjs';

const { round, max } = Math;
/** Filling of ../halls-south/parts-doors.mjs for the draw field of a bay of ../halls-chungcheong. */
export const fill = spec => ({ draw: (k, w, y0, y1) => panel(k, -w / 2, w / 2, y0, y1, spec) });

/** Wide upright planks in a frame: rails at shares of the height, posts at shares of the half width, joints left dark. */
export const planks = ({ board = .42, rails = [.4], posts = [0], hex, wood } = {}) => ({
  draw(k, w, y0, y1, p) {
    const x = w / 2, n = max(2, round(w / board)), beam = wood ?? p.beam;
    quad(k, -x, x, y0, y1, -.02, '#2f251d');
    for (let i = 0; i < n; i++) quad(k, -x + w * i / n + .008, -x + w * (i + 1) / n - .008, y0, y1, 0, k.v(hex ?? p.panel, .12));
    for (const v of [0, ...rails, 1]) { const y = y0 + (y1 - y0) * v; k.box(-x, x, max(y0, y - .08), y + (v === 1 ? 0 : .1), 0, .075, beam, { skip: 'new', low: .75 }); }
    for (const v of posts) k.box(v * x - .07, v * x + .07, y0, y1, 0, .065, beam, { skip: 'ntb' });
  },
});

/** Lattice leaves with a row of small lattice windows (gyochang) above them. */
export const transomDoor = ({ n = 4, split = .78, kind = 'diag', wood, leaf, paper, lit = false, foot = .2 } = {}) => ({
  draw(k, w, y0, y1, p) {
    const a = w / 2 - .1, m = y0 + (y1 - y0) * split, frame = wood ?? p.beam, o = { kind, wood: leaf ?? p.door, paper: paper ?? p.paper };
    quad(k, -w / 2, w / 2, y0, y1, 0, k.v(frame, .04));
    leaves(k, -a, a, y0 + .24, m, { n, foot, lit, ...o }); leaves(k, -a, a, m + .14, y1 - .1, { n: 2, foot: 0, ...o });
    for (const [y, h, d] of [[y0, .2, .11], [m, .14, .1], [y1 - .1, .1, .08]]) k.box(-w / 2, w / 2, y, y + h, 0, d, frame, { skip: 'new', low: .75 });
    for (const s of [-1, 1]) k.box(s > 0 ? a : -a - .1, s > 0 ? a + .1 : -a, y0 + .2, y1, 0, .09, frame, { skip: 'ntb' });
  },
});
