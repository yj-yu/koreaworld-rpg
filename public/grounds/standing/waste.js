// Where waste is sorted: the bin for old clothes, a rack with sacks for each kind, and the roofed place of an estate or village with a bay for each kind.
// ESTIMATED: forms and sizes. The kinds are those that households sort in Korea (재활용가능자원의 분리수거 등에 관한 지침): paper, glass, cans, plastics, film.
import { tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { blockRect, level } from '../stand.js';
import { BLUE, CONCRETE, DARK, GREEN, INK, RED, STEEL, WHITE, YELLOW, pick } from './colours.js';

const KINDS = [['종이', BLUE], ['캔', STEEL], ['유리', GREEN], ['플라스틱', YELLOW], ['비닐', RED], ['스티로폼', WHITE]];
const UP = [0, 1, 0];

/** Letters on a face that looks to the front, u, v in the frame of the site */
const words = (site, f, out, text, u, v, half, y, tall, colour, near = 'near') => {
  const [x, z] = f.world(u, v);
  out.text(text, x, z, Math.sin(site.yaw), Math.cos(site.yaw), half, y, tall, colour, near);
};

/** The bin for clothes: a steel box with a hood over its flap */
export function* bins(site, f, out) {
  const { wide: w, deep: d, high, look } = site;
  const { far, near, high: ground, drop } = level(f, out, w / 2, d / 2);
  const colour = pick([GREEN, [.62, .62, .58], BLUE, [.66, .42, .24], [.35, .45, .32]], look);
  far.box(0, -drop, 0, w * .95, drop + .1, d * .95, DARK);
  far.box(0, .1, 0, w, high - .35, d, colour);
  // the hood slopes to the front
  const [a, b, y] = [w / 2, d / 2, high - .25];
  far.quad([-a, y, b], [a, y, b], [a, high, 0], [-a, high, 0], tint(colour, 1.08)).quad([-a, high, 0], [a, high, 0], [a, high, -b], [-a, high, -b], tint(colour, 1.12));
  far.quad([a, y, -b], [-a, y, -b], [-a, high, -b], [a, high, -b], colour);
  for (const e of [-1, 1]) {
    const P = [[e * a, y, b], [e * a, y, -b], [e * a, high, -b], [e * a, high, 0]];
    far.quad(...(e > 0 ? P : P.reverse()), tint(colour, .92));
  }
  yield;
  near.box(0, y - .32, b + .02, w * .7, .24, .03, tint(colour, .6), { bottom: true });
  near.box(0, .45, b + .01, w * .75, .32, .01, WHITE, { bottom: true });
  words(site, f, out, '의류수거함', 0, b + .025, w * .34, ground + .53, .16, INK);
  blockRect(f, out, 0, 0, w, d, ground + high);
}

/** Sacks for four kinds hang in a steel frame */
export function* rack(site, f, out) {
  const { wide: w, deep: d, high, look } = site;
  const { far, near, high: ground, drop } = level(f, out, w / 2, d / 2);
  const n = 4;
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) far.bar([x, -drop, z], [x, z < 0 ? high + .35 : high * .7, z], .025, .025, 4, STEEL);
  for (const z of [-d / 2, d / 2]) strip(far, [-w / 2, high * .68, z], [w / 2, high * .68, z], .025, UP, STEEL);
  far.box(0, high, -d / 2, w, .3, .03, pick([GREEN, BLUE, [.5, .52, .5]], look), { bottom: true });
  yield;
  for (let i = 0; i < n; i++) {
    const [name, colour] = KINDS[(i + look) % 5];
    const x = ((i + .5) / n - .5) * w;
    far.box(x, .04, 0, w / n - .12, high * .62, d * .8, i % 2 ? [.72, .73, .7] : [.63, .68, .66], { taper: 1.08 });
    near.box(x, high * .45, d / 2 + .02, w / n - .2, .2, .012, colour, { bottom: true });
    words(site, f, out, name, x, d / 2 + .035, w / n * .3, ground + high * .45 + .04, .12, colour === WHITE || colour === YELLOW ? INK : WHITE);
  }
  words(site, f, out, '재활용 분리배출', 0, -d / 2 + .025, w * .36, ground + high + .06, .18, WHITE);
  blockRect(f, out, 0, 0, w, d, ground + high * .7);
}

/** Posts and a roof over bays that are parted by mesh, a bin or heap in each */
export function* station(site, f, out) {
  const { wide: w, deep: d, high, look } = site;
  const { far, near, high: ground, drop } = level(f, out, w / 2, d / 2);
  const frame = pick([GREEN, STEEL, [.4, .32, .26]], look);
  far.box(0, -drop, 0, w + .2, drop + .06, d + .3, CONCRETE);
  for (const x of [-w / 2, w / 2]) {
    far.bar([x, 0, -d / 2], [x, high - .1, -d / 2], .04, .04, 4, frame);
    far.bar([x, 0, d / 2], [x, high + .15, d / 2], .04, .04, 4, frame);
  }
  // the roof falls to the back
  const [a, b] = [w / 2 + .3, d / 2 + .4];
  const colour = pick([[.45, .5, .52], [.36, .46, .4], [.6, .62, .6]], look >> 2);
  const P = [[-a, high + .22, b], [a, high + .22, b], [a, high - .16, -b], [-a, high - .16, -b]];
  far.quad(...P, colour).quad(...P.map(([x, y, z]) => [x, y - .06, z]).reverse(), tint(colour, .75));
  strip(far, [-a, high + .16, b], [a, high + .16, b], .09, UP, frame);
  yield;
  const n = Math.max(2, Math.round(w / 1.3));
  far.box(0, .06, -d / 2, w, 1.1, .05, tint(frame, 1.1));
  for (let i = 0; i <= n; i++) {
    const x = (i / n - .5) * w;
    for (const y of [.5, 1.1]) strip(i % n ? near : far, [x, y, -d / 2], [x, y, d / 2 - .2], .03, UP, frame);
  }
  yield;
  for (let i = 0; i < n; i++) {
    const [name, col] = KINDS[(i + look) % KINDS.length];
    const x = ((i + .5) / n - .5) * w;
    far.box(x, .06, -.05, Math.min(.85, w / n - .25), .95, Math.min(.75, d * .5), tint(col, .85), { top: tint(col, .6) });
    near.box(x, 1.35, -d / 2 + .05, Math.min(.8, w / n - .3), .24, .02, WHITE, { bottom: true });
    words(site, f, out, name, x, -d / 2 + .075, Math.min(.32, w / n * .3), ground + 1.4, .14, INK);
  }
  blockRect(f, out, 0, -.05, w, Math.min(1, d * .6), ground + 1.1);
}
