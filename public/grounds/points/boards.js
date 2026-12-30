// What is there to read: notices, maps, the plates of plants and animals, boards at trail heads and of places with a history. They look to +z.
// MEASURED: the title, where the map has a name. ESTIMATED: the forms and the pictures, which show no real place; the letters below a title are strokes.
// The board at a trail head calls for care with fire in the two seasons in which the Forest Service watches for forest fires (countryside/hill/seasons.js).
import { hash, tint } from '../../nature/kit.js';
import { fireSeason } from '../../countryside/hill/seasons.js';
import { board as slab, field } from '../../countryside/town/forms.js';
import { board as notice } from '../../heritage-kr/board.js';
import { strip } from '../barriers/lay.js';
import { blockRect, level } from '../stand.js';
import { DARK, INK, RED, STEEL, WHITE, WOOD, YELLOW, pick } from '../standing/colours.js';

const PAPER = [.86, .85, .8];
const GREEN = [.25, .4, .3];

/** Two posts and between them a panel, its front at z = .04: { y, h, w } of the panel */
function frame({ far, near, drop }, w, y, h, colour, roof) {
  const top = y + h;
  for (const e of [-1, 1]) {
    far.box(e * (w / 2 + .05), -drop, 0, .1, drop + top + (roof ? .16 : .06), .1, colour);
    near.box(e * (w / 2 + .05), -drop, 0, .2, drop + .05, .2, tint(DARK, 1.6));
  }
  slab(far, 0, y, 0, w, h, .06, tint(colour, .85));
  if (!roof) return;
  const [a, r, z] = [w / 2 + .28, top + .14, .36];
  for (const e of [-1, 1]) {
    const Q = [[-a, r, e * z], [a, r, e * z], [a, r + .17, 0], [-a, r + .17, 0]];
    far.quad(...(e > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]]), tint(colour, .75));
    far.quad(...(e > 0 ? [Q[1], Q[0], Q[3], Q[2]] : Q).map(([x, q, v]) => [x, q - .025, v]), tint(colour, .5));
  }
}

/** Strokes that stand for lines of small letters */
function lettering(S, x, w, top, n, z, colour, seed, step = .06) {
  for (let i = 0; i < n; i++) {
    const long = w * (i === n - 1 ? .55 : .85 + .15 * hash(seed, i, 51));
    S.quad([x, top - i * step - .022, z], [x + long, top - i * step - .022, z], [x + long, top - i * step, z], [x, top - i * step, z], colour);
  }
}

/** A map of nowhere: ground, water, woods and paths */
function chart(S, x, w, y, h, z, seed) {
  const q = k => hash(seed, k, 57);
  field(S, x, y, z, w, h, [.74, .8, .62]);
  const px = t => x + (t - .5) * w;
  const line = (P, half, colour, up) => {
    for (let i = 1; i < P.length; i++) {
      const [[a, b], [c, d]] = [P[i - 1], P[i]].map(([s, t]) => [px(s), y + h * t]);
      S.quad([a, b - half, z + up], [c, d - half, z + up], [c, d + half, z + up], [a, b + half, z + up], colour);
    }
  };
  for (let i = 0; i < 3; i++) {
    const [s, r] = [.18 + .3 * i, .1 + .05 * q(i)];
    S.tri([px(s - r), y + h * .62, z + .003], [px(s + r), y + h * .62, z + .003], [px(s), y + h * (.8 + .14 * q(i + 3)), z + .003], tint([.45, .58, .4], .9 + .2 * q(i + 6)));
  }
  line([[0, .15 + .2 * q(9)], [.35, .3 + .1 * q(10)], [.7, .15 + .2 * q(11)], [1, .3]], .025, [.5, .66, .78], .004);
  line([[.05, .5], [.3, .45 + .15 * q(12)], [.55, .6], [.95, .42 + .2 * q(13)]], .009, [.8, .4, .25], .006);
  line([[.3, .45], [.42, .85]], .007, [.85, .65, .25], .006);
  const [s, t] = [px(.55), y + h * .58];
  S.quad([s - .025, t, z + .008], [s + .025, t, z + .008], [s + .025, t + .05, z + .008], [s - .025, t + .05, z + .008], RED);
}

/** The title on the panel, letters no wider than w. Answers whether there is one */
function title(site, f, out, ground, y, z, size, w, colour, words = site.name) {
  if (!words) return false;
  const [x, zz] = f.world(0, z);
  out.text(words, x, zz, Math.sin(site.yaw), Math.cos(site.yaw), Math.min(w / 2, words.length * size * .3), ground + y, size, colour, 'near');
  return true;
}

export function* board(site, f, out) {
  const { wide, look } = site;
  const w = wide - .2;
  const at = level(f, out, wide / 2, .2);
  const colour = pick([STEEL, tint(WOOD, .85), DARK, [.3, .36, .4]], look);
  const [y, h, z] = [.8, 1.02, .036];
  frame(at, w, y, h, colour, look & 8);
  field(at.far, 0, y + .04, z, w - .08, h - .08, PAPER);
  blockRect(f, out, 0, 0, wide, .16, at.high + y + h);
  yield;
  field(at.near, 0, y + h - .26, z + .004, w - .08, .22, tint(colour, .8));
  title(site, f, out, at.high, y + h - .21, z + .01, .12, w - .2, WHITE);
  if (look & 16) {
    lettering(at.near, -w / 2 + .12, w - .24, y + h - .34, 9, z + .004, [.4, .4, .38], look);
    return;
  }
  field(at.near, -w * .25, y + .14, z + .004, w * .38, .52, tint([.52, .62, .6], .85 + .3 * hash(look, 2)));
  lettering(at.near, .04, w * .42, y + h - .36, 8, z + .004, [.4, .4, .38], look);
}

export function* map(site, f, out) {
  const { wide, look } = site;
  const w = wide - .2;
  const at = level(f, out, wide / 2, .2);
  const colour = pick([tint(WOOD, .85), [.34, .26, .2], STEEL, GREEN], look);
  const [y, h, z] = [.75, 1.3, .036];
  frame(at, w, y, h, colour, look & 4);
  field(at.far, 0, y + .05, z, w - .1, h - .1, [.74, .77, .64]);
  blockRect(f, out, 0, 0, wide, .16, at.high + y + h);
  yield;
  chart(at.near, -w * .13, w * .66, y + .1, h - .4, z + .004, look);
  field(at.near, 0, y + h - .24, z + .004, w - .1, .19, tint(colour, .75));
  title(site, f, out, at.high, y + h - .2, z + .01, .115, w - .2, WHITE);
  lettering(at.near, w * .235, w * .22, y + h - .34, 11, z + .006, [.36, .37, .35], look, .07);
}

/** Low and slanting, beside plants or a pond */
export function* nature(site, f, out) {
  const { wide: w, look } = site;
  const at = level(f, out, w / 2, .2);
  const { far, near, drop } = at;
  const colour = pick([tint(WOOD, .85), DARK, STEEL], look);
  for (const e of [-1, 1]) far.bar([e * w * .34, -drop, 0], [e * w * .34, .72, 0], .035, .035, 5, colour);
  const place = (a, b, lift) => [a * w / 2, .8 - b * .16 + lift * .92, b * .22 + lift * .39]; // b: -1 at the back, 1 at the front
  const lie = (S, x0, x1, b0, b1, lift, c) => S.quad(place(x0, b0, lift), place(x1, b0, lift), place(x1, b1, lift), place(x0, b1, lift), c);
  lie(far, -1, 1, 1, -1, 0, PAPER);
  lie(far, 1, -1, 1, -1, -.03, tint(colour, .7));
  for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) far.quad(place(...a, -.03), place(...b, -.03), place(...b, 0), place(...a, 0), colour);
  blockRect(f, out, 0, 0, w, .3, at.high + .9);
  yield;
  lie(near, -.9, -.05, .3, -.85, .006, tint([.42, .56, .38], .8 + .4 * hash(look, 5)));
  for (let i = 0; i < 6; i++) lie(near, .08, .9 - .3 * hash(look, i, 6), -.55 + i * .2, -.65 + i * .2, .006, [.42, .43, .4]);
  lie(near, -.9, .9, .8, .5, .006, GREEN);
}

/** At the foot of a trail: rules, and what holds this season */
export function* trail(site, f, out) {
  const { wide, look, watch } = site;
  const w = wide - .2;
  const at = level(f, out, wide / 2, .2);
  const colour = tint(WOOD, .78 + .05 * (look & 3));
  const [y, h, z] = [.8, 1.08, .036];
  frame(at, w, y, h, colour, true);
  field(at.far, 0, y + .04, z, w - .08, h - .08, PAPER);
  field(at.far, 0, y + h - .3, z + .006, w - .08, .26, watch ? RED : GREEN);
  blockRect(f, out, 0, 0, wide, .16, at.high + y + h);
  yield;
  title(site, f, out, at.high, y + h - .24, z + .013, .15, w - .2, watch ? WHITE : [.94, .93, .86], watch ? '산불조심' : site.name || '탐방로 안내');
  // four signs of what is not allowed
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * w * .22;
    const Q = Array.from({ length: 8 }, (_, k) => [x + .09 * Math.cos(k * Math.PI / 4), y + .58 + .09 * Math.sin(k * Math.PI / 4), z + .006]);
    for (let k = 1; k < 7; k++) at.near.tri(Q[0], Q[k], Q[k + 1], i === 3 ? YELLOW : RED);
    field(at.near, x, y + .53, z + .01, .1, .1, WHITE);
    strip(at.near, [x - .05, y + .53, z + .014], [x + .05, y + .63, z + .014], .01, [-.7, .7, 0], INK);
  }
  lettering(at.near, -w / 2 + .12, w - .24, y + .42, 5, z + .006, [.42, .42, .4], look);
}

/** Whether the trail boards warn of fires */
export const watchOn = day => fireSeason(day);

/** The board of the registered heritage (heritage-kr/board.js), without a class */
export function* heritage(site, f, out) {
  const { far, near, drop } = level(f, out, .5, .2);
  const at = { x: site.x, z: site.z, y: 0, yaw: site.yaw, ground: f.ground, at: f.world, normal: () => [Math.sin(site.yaw), Math.cos(site.yaw)] };
  near.box(0, -drop, 0, .9, drop + .05, .5, [.55, .54, .5]);
  notice(far, out, at, site.name || '문화유산 안내', '', site.look);
  yield;
}
