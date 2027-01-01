// The clothes line: two posts with a cross arm, a prop in the middle, and on washing days shirts, work trousers, towels and a blanket over it.
// ESTIMATED: sizes from ordinary clothes. The clothes are a site of their own (index.js), so that they are taken in at night and before rain.
import { hash, tint } from '../../nature/kit.js';
import { sheet } from './parts.js';

const TALL = 1.8;
const ARM = .26; // the two lines are this far from the middle
const STEEL = [.55, .58, .6];
const CLOTH = [[.9, .9, .87], [.3, .38, .5], [.72, .5, .5], [.55, .62, .66], [.85, .78, .62], [.35, .36, .38], [.62, .68, .5]];
// loose work trousers with bright flowers, worn by grandmothers all over the country
const FLOWERS = [[.62, .2, .4], [.4, .25, .55], [.2, .4, .52]];

export function posts(out, at, t) {
  const { far, near } = out;
  far.at(at.x, at.y, at.z, at.yaw);
  near.at(at.x, at.y, at.z, at.yaw);
  for (const side of [-1, 1]) {
    const u = side * (t.l / 2 - .05);
    far.bar([u, at.ground(u, 0) - .15, 0], [u, TALL, 0], .03, .025, 4, STEEL, 1);
    far.bar([u, TALL - .02, -ARM - .04], [u, TALL - .02, ARM + .04], .018, .018, 3, STEEL, 2);
    out.solid(...at.world(u, 0), .06, at.y + TALL);
  }
  for (const v of [-ARM, ARM]) near.bar([-t.l / 2 + .05, TALL, v], [t.l / 2 - .05, TALL, v], .006, .006, 3, [.8, .8, .78]);
  // the bamboo prop leans on the front line
  const u = (t.draw - .5) * .8;
  near.bar([u + .2, at.ground(u + .2, ARM + .1) - .03, ARM + .1], [u, TALL + .12, ARM + .015], .016, .012, 4, [.66, .57, .34], 1);
}

/** One piece hanging from the line at local height 0; u: its middle, w: its width */
const PIECES = {
  towel(S, u, w, v, col) {
    for (const [z, h] of [[.012, .5], [-.012, .42]]) sheet(S, [u - w / 2, -h, v + z], [u + w / 2, -h, v + z], [u + w / 2, 0, v], [u - w / 2, 0, v], col);
  },
  shirt(S, u, w, v, col) {
    const b = w * .29;
    sheet(S, [u - b, -.66, v], [u + b, -.66, v], [u + b, 0, v], [u - b, 0, v], col);
    // sleeves hang down beside the body
    for (const s of [-1, 1]) {
      const [a, c] = [u + s * b, u + s * w / 2];
      sheet(S, [a, -.2, v], [a + s * .05, -.4, v + .02], [c, -.38, v + .02], [a, 0, v], tint(col, .92));
    }
  },
  trousers(S, u, w, v, col) {
    const b = w / 2;
    sheet(S, [u - b, -.3, v], [u + b, -.3, v], [u + b * .9, 0, v], [u - b * .9, 0, v], col);
    for (const s of [-1, 1]) sheet(S, [u + s * b * .3, -.88, v + .01], [u + s * b * .95, -.88, v + .01], [u + s * b, -.3, v], [u, -.3, v], tint(col, .94));
  },
  blanket(S, u, w, v, col) {
    for (const [z, h] of [[.02, .95], [-.02, .8]]) {
      const cut = -h * .3;
      sheet(S, [u - w / 2, cut, v + z], [u + w / 2, cut, v + z], [u + w / 2, 0, v], [u - w / 2, 0, v], tint(col, 1.1));
      sheet(S, [u - w / 2, -h, v + z], [u + w / 2, -h, v + z], [u + w / 2, cut, v + z], [u - w / 2, cut, v + z], col);
    }
  },
};
const WIDTH = { towel: .36, shirt: .74, trousers: .44, blanket: 1.4 };

/** What hangs on a line of l metres on a day: [{ kind, u, w, v, col }] */
export function wash(l, seed, day) {
  const out = [];
  const kinds = ['towel', 'shirt', 'trousers', 'towel', 'shirt', 'blanket'];
  for (const [k, v] of [-ARM, ARM].entries()) {
    let u = -l / 2 + .2;
    for (let i = 0; ; i++) {
      const q = n => hash(seed + day * 7, i + k * 20, n);
      // one blanket is enough
      const kind = kinds[Math.floor(q(101) * (out.some(p => p.kind === 'blanket') ? 5 : 6))];
      const w = WIDTH[kind];
      if (u + w > l / 2 - .2) break;
      const work = kind === 'trousers' && q(102) < .45;
      out.push({ kind, u: u + w / 2, w, v, col: work ? FLOWERS[Math.floor(q(103) * 3)] : CLOTH[Math.floor(q(103) * CLOTH.length)] });
      u += w + .06 + .3 * q(104);
    }
  }
  return out;
}

export function clothes(out, at, t, { seed, day }) {
  // the wind moves what is far below the line: heights are counted from there
  out.far.at(at.x, at.y + TALL, at.z, at.yaw).mark(0, 0, -1.8);
  for (const p of wash(t.l, seed, day)) PIECES[p.kind](out.far, p.u, p.w, p.v, p.col);
  out.far.mark();
}
