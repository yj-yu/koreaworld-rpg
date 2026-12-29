// Figures and things of stone: a girl who reads (she stands before many a school and is nobody in particular), a stone with a blank face, a lantern, a small pagoda and a basin
// of a temple, the grotto of a Catholic church with a plain figure of Mary. ESTIMATED: all of it; none copies a real work.
import { hash, tint } from '../../nature/kit.js';
import { plinth } from '../points/art.js';
import { blockRect, level } from '../stand.js';
import { GRANITE, WATER, pick } from '../standing/colours.js';

const PALE = [.78, .77, .73];

export function* reader(site, f, out) {
  const at = level(f, out, .65);
  const { far, near } = at;
  const y = .8;
  plinth(at, 1, y, site.look);
  blockRect(f, out, 0, 0, 1.2, 1.2, at.high + 1.7);
  yield;
  const c = site.look & 1 ? PALE : [.4, .37, .3];
  far.box(0, y, -.12, .5, .38, .42, tint(c, .85)); // the stump she sits on
  far.box(0, y + .36, .05, .4, .16, .6, c, { taper: .92, bottom: true }); // skirt
  far.bar([0, y + .45, -.08], [0, y + .95, -.05], .17, .12, 7, c);
  far.rock(0, y + .98, -.02, .115, .14, .125, tint(c, 1.05), { rough: 0, sunk: 0, rows: 2, sides: 7, smooth: true });
  for (const e of [-1, 1]) {
    far.bar([e * .1, y + .42, .33], [e * .1, y + .04, .36], .06, .05, 5, tint(c, .97), 1);
    far.bar([e * .17, y + .88, -.03], [e * .2, y + .64, .1], .05, .045, 5, c).bar([e * .2, y + .64, .1], [e * .07, y + .66, .3], .045, .035, 5, c);
  }
  yield;
  for (const e of [-1, 1]) near.quad([0, y + .64, .4], [e * .16, y + .69, .4], [e * .16, y + .76, .24], [0, y + .71, .24], tint(c, 1.2)).quad([0, y + .71, .24], [e * .16, y + .76, .24], [e * .16, y + .69, .4], [0, y + .64, .4], tint(c, .8));
  near.box(0, y + 1.05, -.1, .25, .2, .14, tint(c, .8), { taper: .8, bottom: true }); // hair
  for (const e of [-1, 1]) near.box(e * .1, y, .42, .09, .06, .2, tint(c, .75));
}

/** A boulder set on edge with a smoothed field where words would be */
export function* stone(site, f, out) {
  const { look, seed } = site;
  const at = level(f, out, 1.1, .5);
  const c = tint(GRANITE, .8 + .05 * (look & 3));
  at.far.box(0, -at.drop, 0, 2.2, at.drop + .22, 1, tint(c, .85));
  yield;
  at.far.rock(0, .15, 0, .95, .85, .32, c, { seed, rough: .22, sunk: .12, sides: 9, rows: 3 });
  at.near.slab([[-.5, .27], [.5, .27], [.5, .33], [-.5, .33]], .5, 1.05, tint(c, 1.25));
  blockRect(f, out, 0, 0, 2.1, .9, at.high + 1.5);
}

/** The common lantern of a temple, 2.2 m: eight sides, a lotus stone under and a wide roof over the box for the light */
export function* lantern(site, f, out) {
  const at = level(f, out, .5);
  const { far, near, drop } = at;
  const c = i => tint(GRANITE, .92 + .14 * hash(site.seed, i, 43));
  const part = (y0, y1, r0, r1, i, top = 0) => far.bar([0, y0, 0], [0, y1, 0], r0, r1, 8, c(i), top);
  part(-drop, .16, .52, .5, 0, 1);
  part(.16, .36, .4, .22, 1);
  part(.36, 1.02, .15, .15, 2);
  part(1.02, 1.2, .16, .36, 3, 1);
  part(1.2, 1.58, .23, .23, 4);
  part(1.58, 1.62, .28, .5, 5);
  part(1.62, 1.86, .5, .14, 6, 1);
  part(1.86, 2.08, .08, .03, 7, 1);
  yield;
  for (let i = 0; i < 4; i++) { // the openings to four sides
    const t = i * Math.PI / 2;
    const [s, q] = [Math.sin(t), Math.cos(t)];
    const p = (u, y) => [q * u + s * .236, y, -s * u + q * .236];
    near.quad(p(-.075, 1.27), p(.075, 1.27), p(.075, 1.51), p(-.075, 1.51), tint(GRANITE, .35));
  }
  for (let i = 0; i < 8; i++) {
    const t = (i + .5) * Math.PI / 4;
    near.rock(.4 * Math.sin(t), 1.12, .4 * Math.cos(t) * .9, .07, .08, .07, c(8), { rough: 0, sides: 4, rows: 1 });
  }
  blockRect(f, out, 0, 0, .8, .8, at.high + 2);
}

/** Three storeys, about 3.4 m: the size of many that temples have set up in our time */
export function* pagoda(site, f, out) {
  const { seed } = site;
  const at = level(f, out, 1.2);
  const { far, near, drop } = at;
  const tone = i => tint(GRANITE, .9 + .16 * hash(seed, i, 41));
  far.box(0, -drop, 0, 2.3, drop + .18, 2.3, tone(0));
  far.box(0, .18, 0, 1.55, .5, 1.55, tone(1)).box(0, .68, 0, 1.75, .12, 1.75, tone(2), { bottom: true, taper: .94 });
  let y = .8;
  [[1, .72, 1.75], [.86, .3, 1.5], [.72, .26, 1.28]].forEach(([w, h, eave], i) => {
    far.box(0, y, 0, w, h, w, tone(3 + i));
    y += h;
    far.box(0, y, 0, eave, .09, eave, tone(6 + i), { bottom: true });
    far.box(0, y + .09, 0, eave, .22, eave, tone(9 + i), { taper: .5 });
    for (let k = 0; k < 3; k++) near.box(0, y - .05 * (3 - k), 0, w + .1 + k * .13, .05, w + .1 + k * .13, tone(12 + k), { bottom: true });
    for (const a of [-1, 1]) for (const b of [-1, 1]) near.box(a * w * .44, y - h, b * w * .44, w * .13, h, w * .13, tint(tone(3 + i), 1.05));
    y += .31;
  });
  yield;
  far.box(0, y, 0, .34, .14, .34, tone(15)).bar([0, y + .14, 0], [0, y + .75, 0], .05, .02, 5, tint(GRANITE, .7), 1);
  for (let i = 0; i < 3; i++) near.bar([0, y + .25 + i * .14, 0], [0, y + .31 + i * .14, 0], .13 - .025 * i, .13 - .025 * i, 7, tone(16 + i), 2);
  near.box(0, .98, .505, .36, .42, .02, tint(GRANITE, .7), { bottom: true });
  blockRect(f, out, 0, 0, 1.8, 1.8, at.high + 3.4);
}

/** A trough of stone with water that runs in through a pipe of bamboo, and dippers */
export function* basin(site, f, out) {
  const at = level(f, out, 1.1, .6);
  const { far, near, drop } = at;
  const c = tint(GRANITE, .88);
  const [w, d, h] = [1.9, 1, .75];
  for (const e of [-1, 1]) far.box(0, -drop, e * (d / 2 - .08), w, drop + h, .16, c).box(e * (w / 2 - .08), -drop, 0, .16, drop + h, d - .32, c);
  far.mark(1).quad([-w / 2, h - .1, d / 2], [w / 2, h - .1, d / 2], [w / 2, h - .1, -d / 2], [-w / 2, h - .1, -d / 2], WATER).mark();
  far.box(-.5, -drop, -.75, .3, drop + 1.15, .3, tint(c, .85));
  yield;
  near.bar([-.5, 1.05, -.62], [-.5, .95, -.2], .035, .03, 5, [.6, .55, .33], 1);
  near.bar([-.5, .94, -.2], [-.5, h - .1, -.16], .012, .018, 4, tint(WATER, 1.5));
  for (const [i, col] of [[0, [.75, .35, .3]], [1, [.35, .55, .65]], [2, [.8, .72, .4]]]) {
    const x = .15 + i * .26;
    near.box(x, h, .4, .13, .07, .13, col, { taper: 1.2 }).box(x, h + .03, .58, .025, .02, .3, col, { bottom: true });
  }
  blockRect(f, out, 0, -.1, w, d + .3, at.high + h);
}

/** Boulders round a niche, in it a figure in a long veil, before it a low ledge with lights */
export function* grotto(site, f, out) {
  const { seed } = site;
  const at = level(f, out, 1.8, 1.2);
  const { far, near, drop } = at;
  const c = pick([[.5, .48, .44], [.56, .53, .48], [.45, .45, .43]], site.look);
  far.box(0, -drop, -.1, 3.6, drop + .2, 2.2, tint(c, .8));
  far.box(0, .2, -.95, 1.7, 2.2, .35, tint(c, .55)); // the dark behind her
  yield;
  for (const [x, y, z, r, h] of [[-1.25, .1, -.5, .7, .85], [1.25, .1, -.5, .7, .8], [-1.05, 1.2, -.65, .6, .65], [1.05, 1.15, -.65, .62, .7], [0, 2.15, -.7, 1.05, .5], [-1.45, .1, .4, .42, .4], [1.4, .1, .45, .45, .36]]) {
    far.rock(x, y, z, r, h, r * .75, tint(c, .85 + .3 * hash(seed, Math.round(x * 9), Math.round(y * 9))), { seed: seed + Math.round(x * 7 + y * 31), sides: 6, rows: 2, rough: .3, sunk: .15 });
    yield;
  }
  mary(far, near, .75, -.45);
  far.box(0, .2, -.45, .7, .55, .6, tint(c, 1.15));
  near.box(0, .2, .55, 1.7, .4, .35, tint(c, 1.2));
  for (let i = 0; i < 6; i++) near.mark(0, .45).box(-.6 + i * .24, .6, .55, .07, .11, .07, [.86, .4 + .3 * (i % 2), .3]).mark();
  blockRect(f, out, 0, -.3, 3.5, 1.9, at.high + 2.4);
}

function mary(far, near, y, z) {
  far.bar([0, y, z], [0, y + .85, z], .2, .13, 8, [.9, .9, .88]);
  far.bar([0, y + .8, z - .02], [0, y + 1.12, z - .02], .15, .07, 8, [.62, .72, .82], 1);
  far.rock(0, y + .92, z + .045, .065, .085, .06, [.88, .8, .72], { rough: 0, sunk: 0, rows: 2, sides: 6, smooth: true });
  for (const e of [-1, 1]) near.bar([e * .14, y + .72, z + .02], [e * .03, y + .66, z + .17], .035, .025, 4, [.9, .9, .88]);
  for (const e of [-1, 1]) near.bar([e * .16, y + .8, z - .03], [e * .2, y + .08, z - .02], .03, .045, 4, [.62, .72, .82]);
}

