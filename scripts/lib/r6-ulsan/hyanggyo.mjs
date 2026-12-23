// Ulsan Hyanggyo, the Confucian school of old Ulsan: study court in front, shrine court behind.
// Sources: shrine hall 3 by 3 bays with a gable roof, lecture hall 5 by 2 and entrance pavilion
// Cheongwonnu 5 by 2 bays with hip and gable roofs, two side halls of 4 bays in each court, inner gate:
// https://encykorea.aks.ac.kr/Article/E0040488 . Position: https://www.ktriptips.com/kor/tourspot/128188 .
// Places, sizes and angle of the three main halls: OpenStreetMap footprints (ODbL). Places of the side
// halls, gate and walls, all heights and colours are estimated.
import { addBox, createLeveled, ribbon, slab } from '../leveled-kit.mjs';
import { doors, frame, gateTower, yardWall, FLOOR, GREEN, PLASTER, RED, STONE, STONE2 } from './hanok.mjs';
import { giwaRoof, lerp, part, post, prism, range, stair } from './shared.mjs';

export const ANGLE = -.184;
export const SIDE = 13.6, WALLX = 18;

function brackets(L, xs, hx, hz, cap) {
  const { b, d } = L;
  for (const s of [-1, 1]) {
    addBox(b, -hx - .35, hx + .35, cap + .3, cap + .52, s * hz - .12, s * hz + .12, 0x5c7f70, 0, { bottom: true });
    for (const x of xs) { addBox(s > 0 ? b : d, x - .07, x + .07, cap - .05, cap + .32, s * hz - .1, s * (hz + .55), 0x4a6b86); if (s > 0) addBox(d, x - .36, x + .36, cap + .1, cap + .26, hz - .1, hz + .1, 0xa8674e); }
  }
}

/** Shrine hall: 3 by 3 bays, front row of bays open as a porch. */
function shrine(L) {
  const { b, d } = L, hx = 5.1, hz = 3.7, base = 1.15, cap = 4.5, xs = range(4).map(i => -hx + i * 3.4), zf = -hz + 5;
  prism(b, [[-hx - 1.3, -hz - 1.2], [hx + 1.3, -hz - 1.2], [hx + 1.3, hz + 1.5], [-hx - 1.3, hz + 1.5]], -3, base, STONE2, { top: STONE });
  for (const y of [.4, .78]) ribbon(d, [[-hx - 1.3, y, hz + 1.52], [hx + 1.3, y, hz + 1.52]], .03, 0x857f74);
  for (const x of [-3.4, 3.4]) stair(b, x, hz + 1.5, [0, 1], 1.8, 0, base, 1.7, STONE, { cheek: .2 });
  frame(L, xs, [-hz, zf, hz], base, cap, .21, { back: false, stones: false, sides: 6 });
  addBox(b, -hx, hx, base, cap - .3, -hz + .06, zf, PLASTER, 0, { top: false });
  for (let i = 0; i < 3; i++) doors(L, xs[i] + .45, xs[i + 1] - .45, base + .12, cap - .55, zf, 1, 2);
  for (const s of [-1, 1]) { ribbon(b, [[s * (hx + .02), 2.7, -hz], [s * (hx + .02), 2.7, zf]], .17, RED); addBox(b, s * hx - .07, s * hx + .07, base, 1.9, -hz, zf, 0xa39a89); }
  ribbon(d, [[-hx, 2.7, -hz + .04], [hx, 2.7, -hz + .04]], .17, RED);
  brackets(L, xs, hx, hz, cap);
  addBox(b, -.9, .9, cap - .1, cap + .5, hz + .5, hz + .58, 0x2c3030, 0, { bottom: true });
  giwaRoof(L, { kind: 'matbae', ex: 6.95, ez: 5.6, rx: 6.9, hx, hz, eave: cap + .35, ridge: 8.7, lift: .35, nx: 6, seg: 3, rows: .68, rise: .4, ridgeH: .6, gable: 0xcfc8b6 });
}

/** Lecture hall: 5 by 2 bays, three open floor bays between two rooms. */
function lecture(L) {
  const { b, d } = L, hx = 6.9, hz = 3.2, base = .85, fl = 1.4, cap = 4.2, xs = range(6).map(i => -hx + i * 2.76);
  prism(b, [[-hx - 1.2, -hz - 1.2], [hx + 1.2, -hz - 1.2], [hx + 1.2, hz + 1.2], [-hx - 1.2, hz + 1.2]], -3, base, STONE2, { top: STONE });
  ribbon(d, [[-hx - 1.2, .45, hz + 1.22], [hx + 1.2, .45, hz + 1.22]], .03, 0x857f74);
  for (const s of [-1, 1]) for (const x of [-2.76, 2.76]) stair(b, x, s * (hz + 1.2), [0, s], 1.7, 0, base, 1.2, STONE);
  frame(L, xs, [-hz, 0, hz], base, cap, .19, { stones: false, sides: 6 });
  addBox(b, -hx, hx, fl - .3, fl, -hz, hz, FLOOR, 0, { bottom: true });
  for (const s of [-1, 1]) {
    const x0 = Math.min(s * 4.14, s * hx), x1 = Math.max(s * 4.14, s * hx);
    addBox(b, x0, x1, fl, cap - .3, -hz + .06, hz - .06, PLASTER, 0, { top: false });
    doors(L, x0 + .4, x1 - .4, fl + .1, cap - .7, hz - .06, 1, 2);
    ribbon(b, [[s * (hx + .02), 2.5, -hz], [s * (hx + .02), 2.5, hz]], .16, RED); ribbon(d, [[x0, 2.5, -hz + .04], [x1, 2.5, -hz + .04]], .14, RED);
  }
  // Board doors behind the open floor, shut in winter.
  for (let i = 1; i < 4; i++) { b.pushQuad(0, [xs[i] + .15, fl, -hz + .03], [xs[i + 1] - .15, fl, -hz + .03], [xs[i + 1] - .15, cap - .4, -hz + .03], [xs[i] + .15, cap - .4, -hz + .03], 0x7d5a45, [0, 0, 1]); for (const k of [.33, .5, .67]) for (const o of [.05, .01]) ribbon(d, [[lerp(xs[i], xs[i + 1], k), fl, -hz + o], [lerp(xs[i], xs[i + 1], k), cap - .4, -hz + o]], k === .5 ? .06 : .03, 0x4b3a34, { across: [1, 0, 0] }); }
  brackets(L, xs, hx, hz, cap);
  slab(b, [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]], cap + .55, 0x5b4a3e, { down: true });
  addBox(b, -1.1, 1.1, cap - .15, cap + .5, hz + .5, hz + .58, 0x2c3030, 0, { bottom: true });
  giwaRoof(L, { ex: 8.75, ez: 5.2, rx: 6.1, hx, hz, eave: cap + .35, ridge: 8, split: .5, lift: .5, nx: 6, seg: 3, rows: .68, ridgeH: .55, rise: .4 });
}

/** Side hall of four bays, doors to the court on its front. */
function sideHall(L, open) {
  const { b } = L, hx = 4.8, hz = 1.75, base = .5, cap = 3, xs = range(5).map(i => -hx + i * 2.4), zf = open ? hz - .9 : hz - .05;
  addBox(b, -hx - .6, hx + .6, -2.5, base, -hz - .6, hz + .6, STONE2);
  frame(L, xs, [-hz, hz], base, cap, .13, { back: false, stones: false, sides: 5 });
  addBox(b, -hx, hx, base, cap - .1, -hz + .05, zf, PLASTER, 0, { top: false });
  if (open) addBox(b, -hx, hx, .75, .95, zf, hz, FLOOR, 0, { bottom: true });
  for (let i = 0; i < 4; i++) doors(L, xs[i] + .55, xs[i + 1] - .55, base + (open ? .5 : .15), cap - .5, zf, 1, 2, false);
  giwaRoof(L, { kind: 'matbae', ex: 5.75, ez: 3, rx: 5.7, hx, hz, eave: cap + .05, ridge: 5, lift: .18, nx: 2, seg: 1, plain: true, rows: .72, rise: .25, ridgeH: .4, gable: 0xcfc8b6 });
}

/** Three-door inner gate. */
function innerGate(L) {
  const { b, d } = L, hx = 3.6, hz = 1.2, cap = 2.9;
  addBox(b, -hx - .5, hx + .5, -2.5, .25, -hz - .4, hz + .4, STONE2);
  frame(L, range(4).map(i => -hx + i * 2.4), [-hz, hz], .25, cap, .14, { stones: false, sides: 5 });
  for (const i of [-1, 0, 1]) for (const v of [-1, 1]) { const x = i * 2.4 + v * .54; addBox(b, x - .5, x + .5, .35, 2.5, -.05, .05, 0x74493a); for (const y of [.8, 1.4, 2]) for (const s of [-1, 1]) ribbon(d, [[x - .48, y, s * .07], [x + .48, y, s * .07]], .08, 0x4b3a34); }
  addBox(b, -hx, hx, 2.5, cap, -.07, .07, GREEN);
  stair(b, 0, hz + .4, [0, 1], 4, -.6, .25, 1.4, STONE);
  giwaRoof(L, { kind: 'matbae', ex: 4.5, ez: 2.4, rx: 4.45, hx, hz, eave: cap + .05, ridge: 4.6, lift: .16, nx: 2, seg: 1, plain: true, rows: .72, rise: .25, ridgeH: .38, gable: 0xcfc8b6 });
}

/** Heights of the ground along the axis, from the terrain model, over the lecture hall's ground. */
export const LEVEL = { shrine: 3, side: 2, gate: 1.3, study: -1.5, front: -2.8 };

function school(L) {
  part(L, shrine, 0, .5, -39.8, LEVEL.shrine);
  part(L, lecture, 0, 0, 0, 0);
  part(L, K => gateTower(K, { n: 5, hx: 6.25, hz: 2.6, ex: 8, ez: 4.75, rx: 5.3, ridge: 9.7, open: [1, 2, 3] }), 0, -.7, 32.9, LEVEL.front);
  part(L, innerGate, 0, .2, -14.5, LEVEL.gate);
  for (const s of [-1, 1]) {
    part(L, K => sideHall(K, false), s * Math.PI / 2, s * SIDE, -25.6, LEVEL.side);
    part(L, K => sideHall(K, true), s * Math.PI / 2, s * SIDE, 15.5, LEVEL.study);
  }
  // Walls step down with the slope.
  const w = (p, q, y) => part(L, K => yardWall(K, p, q), 0, 0, 0, y);
  w([-WALLX, -48.6], [WALLX, -48.6], 4);
  for (const s of [-1, 1]) {
    w([s * WALLX, -48.6], [s * WALLX, -31], 3.1); w([s * WALLX, -31], [s * WALLX, -14.5], 1.8);
    w([s * WALLX, -14.5], [s * WALLX, 9], .1); w([s * WALLX, 9], [s * WALLX, 32.9], -2);
    w([s * WALLX, -14.5], [s * 4.3 + .2, -14.5], LEVEL.gate - .1);
    w([s * WALLX, 32.9], [s * 7.3 - .7, 32.9], -2.9);
  }
}

export function build() {
  const L = createLeveled({ flat: true, seed: 70 });
  part(L, school, ANGLE, 0, 0);
  return L;
}
