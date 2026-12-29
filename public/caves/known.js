// The formations that the sources name, each built where the plan of the cave puts it and in its published height.
import { stalactite, stalagmite, straws, column, flowstone, curtain, rimstone, disc, coral, flowLines, raft, lavaColumn, pillar, CALCITE } from './forms.js';
import { bed, roof } from './rock.js';
import { sideOf } from './lamps.js';
import { waterfall } from './water.js';
import { dice } from './builder.js';
const { max, min, PI } = Math;

/** Lateral place beside the trail for something of radius r, clear of trail and wall */
const beside = (R, s, r, want = 2.4) => max(1.15 + r, min(R.w(s) / 2 - r * .6, want + r));

const BUILD = {
  mite(B, R, { at, h, girth }, e) { const r = girth ? girth / (2 * PI) : .16 + h * .06; stalagmite(B, R, at, e * beside(R, at, r), h, r, at); },
  mites(B, R, { at, h }, e) { for (let i = 0; i < 46; i++) { const s = at + (dice(i, at) - .5) * 9, r = .07 + .1 * dice(i, at, 1); stalagmite(B, R, s, e * (1.25 + r + dice(i, at, 2) * max(.2, R.w(s) / 2 - 1.8)), h * (.4 + .6 * dice(i, at, 3)), r, at + i); } },
  tites(B, R, { at, h }, e) { for (let i = 0; i < 7; i++) stalactite(B, R, at + (i - 3) * 2.1, e * (2.2 + (i % 3) * 1.5), h * (i === 3 ? 1 : .35 + .5 * dice(i, 5)), .3 + .16 * dice(i, 6), at + i); },
  straw(B, R, { at, h }, e) { for (let i = 0; i < 9; i++) straws(B, R, at + (i % 3 - 1) * 1.1, e * (.5 + (i / 3 | 0) * .7), h, 16, at + i); },
  column(B, R, { at }, e) { const w = R.w(at) / 2; for (const [d, u, r] of [[0, 2.2, .42], [1.7, 3.1, .26], [-1.6, 2.9, .2]]) if (u < w + .4) column(B, R, at + d, e * min(u, max(1.5, w - .3)), r, at + d); },
  throne(B, R, { at, h }, e) { // a broad seat of flowstone with a hollow middle
    const u = e * beside(R, at, 2.6, 3), y = R.y(at) + bed(R, at, u), [x, z] = R.side(at, u);
    B.as(1).turned(x, z, [[y - .4, 3.1], [y + h * .3, 2.8], [y + h * .7, 2.2], [y + h, 1.75], [y + h * .96, 1.45], [y + h * .72, 1.1], [y + h * .7, .01]], 30, (i, j) => CALCITE[(i + (j >> 1)) % 2], { rough: .2, seed: at, folds: 13 });
    for (let i = 0; i < 9; i++) stalagmite(B, R, at + (i - 4) * .8, u + e * 2.4, .4 + dice(i, at) * .9, .13, i);
  },
  rim(B, R, { at }, e) { rimstone(B, R, at, e, 7, .95, at); },
  pearl(B, R, { at, h }, e) { // low stalagmites with a yellow core, and a nest of pearls in a pool
    for (let i = 0; i < 7; i++) {
      const s = at + (i - 3) * .55, u = e * (1.5 + .5 * (i % 2)), y = R.y(s) + bed(R, s, u), [x, z] = R.side(s, u);
      B.as(1).turned(x, z, [[y - .1, .24], [y + h * .6, .22], [y + h * .8, .15]], 10, () => [.8, .78, .7]).turned(x, z, [[y + h * .75, .1], [y + h, .07], [y + h * 1.08, .005]], 8, () => [.85, .55, .16]);
    }
    const u = e * 2.1, s = at + 3, [x, z] = R.side(s, u), y = R.y(s) + bed(R, s, u) + .08;
    B.turned(x, z, [[y - .3, .5], [y, .46], [y - .05, .4]], 12, () => CALCITE[1], { rough: .2, seed: 3 });
    for (let i = 0; i < 22; i++) { const a = i * 2.4, d = .07 * Math.sqrt(i); B.turned(x + d * Math.cos(a), z + d * Math.sin(a), [[y - .04, .005], [y, .028], [y + .03, .005]], 5, () => [.86, .82, .74]); }
  },
  flow(B, R, { at, h }, e) { flowstone(B, R, at, e, h, min(14, 3 + h * .5), at); for (let i = 0; i < 5; i++) stalagmite(B, R, at + (i - 2) * 1.3, e * 1.55, .3 + .3 * dice(i, at), .1, i); },
  curtain(B, R, { at, h }, e) { for (const [d, u] of [[0, 2], [1.4, 3]]) curtain(B, R, at + d, e * min(u, R.w(at) / 2 - .5), h, min(6, 2.5 + h * .3), at + d); },
  bacon(B, R, { at, h }, e) { for (const [d, u] of [[0, 1.5], [1.2, 2]]) curtain(B, R, at + d, e * min(u, R.w(at) / 2 - .4), h, 2.6, at + d, true); },
  coral(B, R, { at, h }, e) { coral(B, R, at, e, 90, h * .3, at); },
  flower(B, R, { at, h }, e) { coral(B, R, at, e, 120, h * .22, at, [.92, .9, .86]); },
  channel(B, R, { at }) { // the groove of an old stream along the roof: two hanging lips
    for (const u of [-.55, .55]) for (let i = 0; i < 14; i++) { const s = at - 7 + i, a = R.side(s, u), b = R.side(s + 1, u), y = q => R.y(q) + roof(R, q, u) + .05; B.as(1).bar([a[0], y(s), a[1]], [b[0], y(s + 1), b[1]], .24, [.46, .39, .31]); }
  },
  falls(B, R, f, e) { waterfall(B, R, f, e); },
  drowned(B, R, { at, h }, e) { for (let i = 0; i < 8; i++) stalagmite(B, R, at + (i - 4) * 1.4, e * (1.7 + (i % 3) * .9), h * (.45 + .3 * dice(i, at)), .2, i, [.42, .5, .46]); },
  soot(B, R, { at, h }, e) { // a hearth of stones under a black wall
    const u = e * 1.55, [x, z] = R.side(at, u), y = R.y(at) + bed(R, at, u);
    for (let i = 0; i < 9; i++) B.as(0).box(x + .42 * Math.cos(i * .7), y - .05, z + .42 * Math.sin(i * .7), .2, .2, .16, i * .7, [.2, .18, .17]);
    disc(B, x, y + .03, z, .34, 9, [.05, .05, .05]);
    coral(B, R, at, e, 70, h * .05, at, [.045, .04, .04]);
  },
  lines(B, R, { at }, e) { for (const q of [e, -e]) flowLines(B, R, at, q, 26, [.7, 1.05, 1.3, 1.75, 2.1]); },
  shelf(B, R, { at, h }, e) { for (const q of [e, -e]) flowLines(B, R, at, q, 22, [h], min(.9, R.w(at) * .08)); },
  raft(B, R, { at, h }, e) { raft(B, R, at, e * beside(R, at, 1.5), 3, h, at); },
  toes(B, R, { at, h }, e) { for (let i = 0; i < 60; i++) stalactite(B, R, at + (dice(i, 1) - .5) * 8, e * dice(i, 2) * R.w(at) * .4, h * (.4 + .6 * dice(i, 3)), .035, i, [.3, .28, .27]); },
  lavacolumn(B, R, { at, h }, e) { lavaColumn(B, R, at, e * beside(R, at, 2.6, 1.4), h, at); },
  pillar(B, R, { at }, e) { pillar(B, R, at, e * 1.8, .55, at); },
  lake() {}, // the water of the part itself, water.js
  vein(B, R, { at, h }, e) { // a dyke of quartz with gold across the wall
    for (let i = 0; i < 10; i++) { const s = at - 4 + i * .8, p = q => { const [x, z] = R.side(q, e * (R.w(q) / 2 - .06)); return [x, R.y(q) + .5 + h * (q - at + 4) / 8, z]; }; B.as(1).bar(p(s), p(s + .85), .09 + .05 * dice(i, 2), i % 3 ? [.8, .78, .72] : [.82, .6, .2]); }
  },
  cart(B, R, { at }, e) { // an ore cart on a siding beside the trail
    const u = e * min(R.w(at) / 2 - .42, 1.4), yaw = R.yaw(at), [x, z] = R.side(at, u), y = R.y(at);
    B.as(2).box(x, y + .28, z, .7, .65, 1.3, yaw, [.26, .22, .2]).box(x, y + .9, z, .58, .14, 1.15, yaw, [.33, .3, .26]);
    for (const q of [-.42, .42]) for (const v of [-.28, .28]) { const [a, b] = R.side(at + q, u + v); B.box(a, y, b, .08, .28, .28, yaw, [.12, .11, .11]); }
  },
  seats(B, R, { at }, e) { // rows of seats before a white rock face
    for (let row = 0; row < 7; row++) for (let i = 0; i < 9; i++) { const s = at - 7 + i * .62, u = e * (1.8 + row * .85); if (Math.abs(u) > R.w(s) / 2 - .6) continue; const [x, z] = R.side(s, u), y = R.y(s) + bed(R, s, u); B.as(0).box(x, y, z, .46, .44, .46, R.yaw(s), [.35, .08, .09]).box(...((q) => [q[0], y + .4, q[1]])(R.side(s - .22, u)), .46, .5, .07, R.yaw(s), [.35, .08, .09]); }
  },
  casks(B, R, { at }, e) {
    for (let i = 0; i < 12; i++) { const s = at - 5 + i * .85, u = e * (R.w(s) / 2 - .42), [x, z] = R.side(s, u), y = R.y(s); B.as(0).turned(x, z, [[y, .24], [y + .2, .29], [y + .42, .31], [y + .64, .29], [y + .84, .24], [y + .84, .01]], 12, r => (r === 1 || r === 3 ? [.2, .2, .2] : [.4, .25, .13])); }
  },
};
export const KINDS = Object.keys(BUILD);

export function* buildKnown(B, R, from, to) {
  for (const f of R.cave.sights) if (f.at >= from && f.at < to) { BUILD[f.k](B, R, f, sideOf(f)); yield; }
  B.as(0);
}
