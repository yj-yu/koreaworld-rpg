// What stands beside a training course: signals, signs, the yellow cars, the booth of those who watch, the beam before the place where the others wait.
//   READ from 도로교통법 시행규칙 별표 23: signals 3 to 4 m high with lamps of 300 mm on posts of 150 mm, which sign stands where. ESTIMATED: the rest. No name of a school.
import { tint } from '../../nature/kit.js';
import { DARK, GLASS, STEEL, WHITE, prism, rim, sideField, wheel } from '../../countryside/town/forms.js';
import { office } from '../../countryside/works/concrete.js';
import { SIGNS } from './format.js';

const YELLOW = [.86, .68, .12];
const RED = [.72, .12, .1];
const BLUE = [.12, .28, .55];
const LAMPS = [[.32, .08, .07], [.35, .28, .1], [.12, .3, .2], [.1, .3, .2]]; // dark: red, amber, arrow to the left, green
const BRIGHT = [[.9, .12, .1], [.95, .66, .12], [.2, .85, .5], [.15, .85, .45]];
const { PI, cos, sin } = Math;

/** Flat disc or polygon that faces +z */
function plate(S, x, y, z, r, sides, turn, colour) {
  const at = i => [x + r * cos(turn + i / sides * 2 * PI), y + r * sin(turn + i / sides * 2 * PI), z];
  for (let i = 1; i + 1 < sides; i++) S.tri(at(0), at(i), at(i + 1), colour);
}

const LENS = .15; // radius
/** One lamp of a signal: red, amber, arrow to the left, green. lit: it shines */
export function lamp(S, i, lit) {
  if (lit) S.mark(0, .7);
  plate(S, -.655 + i * .37, 3.5, lit ? .15 : .14, LENS, 8, PI / 8, lit ? BRIGHT[i] : LAMPS[i]);
  S.mark();
}

/** changes: what draws the lit lamps where they change with time, else red is lit */
export function* signal(h, changes = null) {
  const { far, near, drop } = h;
  const y = 3.3;
  far.bar([.6, -drop, 0], [.6, y + .55, 0], .075, .075, 7, STEEL, 1);
  far.box(-.1, y, .02, 1.5, .4, .2, DARK, { bottom: true });
  LAMPS.forEach((_, i) => {
    lamp(far, i, false);
    near.bar([-.655 + i * .37, y + .3, .12], [-.655 + i * .37, y + .36, .3], .1, .1, 5, DARK);
  });
  if (changes) yield* changes();
  else lamp(far, 0, true);
  near.box(.6, .8, .1, .24, .4, .16, [.7, .71, .68], { bottom: true });
  h.solid(.6, 0, .15, y);
}

// the face of each sign: speed limit, least speed, parking, junctions, slopes, slow
const FACE = {
  224: S => { plate(S, 0, 2.15, .04, .3, 12, 0, RED); plate(S, 0, 2.15, .055, .23, 12, 0, WHITE); },
  225: S => plate(S, 0, 2.15, .04, .3, 12, 0, BLUE),
  319: S => S.box(0, 1.85, .02, .55, .6, .03, BLUE, { bottom: true }),
  226: S => { plate(S, 0, 2.1, .04, .36, 3, -PI / 2, RED); plate(S, 0, 2.11, .055, .24, 3, -PI / 2, WHITE); },
};
const warning = S => { plate(S, 0, 2.05, .04, .36, 3, PI / 2, RED); plate(S, 0, 2.04, .055, .25, 3, PI / 2, [.9, .74, .2]); };
const mark = (S, bars) => bars.forEach(([a, b]) => S.quad([a[0] - .025, a[1], .07], [a[0] + .025, a[1], .07], [b[0] + .025, b[1], .07], [b[0] - .025, b[1], .07], DARK));
const MARKS = {
  101: S => { mark(S, [[[0, 1.93], [0, 2.17]]]); S.box(0, 2.0, .062, .2, .05, .012, DARK, { bottom: true }); },
  102: S => { mark(S, [[[0, 1.93], [0, 2.12]]]); S.box(0, 2.08, .062, .2, .05, .012, DARK, { bottom: true }); },
  116: S => mark(S, [[[-.1, 1.94], [.08, 2.1]]]),
  117: S => mark(S, [[[.1, 1.94], [-.08, 2.1]]]),
};
const WORDS = { 224: ['20', DARK], 225: ['20', WHITE], 319: ['P', WHITE] };

export function* sign(h) {
  const { far, near, drop } = h;
  const name = SIGNS[h.look % SIGNS.length];
  far.bar([0, -drop, 0], [0, 2.45, 0], .03, .03, 5, STEEL, 1);
  (FACE[name] || warning)(far);
  MARKS[name]?.(near);
  if (WORDS[name]) h.text(WORDS[name][0], 0, .08, .16, 2.04, .24, WORDS[name][1]);
  h.solid(0, 0, .08, 2.4);
}

/** Car with a sign on its roof, or the lorry of 1 t with a flat bed. +z is the way it drives */
export function* car(h) {
  const { far, near, look } = h;
  const lorry = look & 1;
  if (lorry) {
    prism(far, [[2.46, .42], [2.5, 1.1], [2.2, 1.92], [.78, 1.94], [.62, .42]], -.86, .86, YELLOW);
    far.box(0, .5, -.8, .8, .3, 3.3, DARK, { bottom: true });
    far.box(0, .8, -1, 1.7, .1, 3.1, tint(STEEL, .8), { bottom: true });
    for (const e of [-1, 1]) far.box(e * .84, .88, -1, .05, .36, 3.1, YELLOW, { bottom: true });
    for (const z of [-2.55, .5]) far.box(0, .88, z, 1.66, z > 0 ? .95 : .36, .05, YELLOW, { bottom: true });
    near.quad([-.75, 1.18, 2.5], [.75, 1.18, 2.5], [.68, 1.8, 2.28], [-.68, 1.8, 2.28], GLASS);
    for (const e of [-1, 1]) sideField(near, e * .9, 1.18, 1.55, 1.1, .58, GLASS);
  } else {
    prism(far, [[-2.2, .32], [2.2, .32], [2.25, .7], [1.2, .95], [-2.2, 1]], -.88, .88, YELLOW);
    prism(far, [[-1.95, .97], [1.15, .93], [.35, 1.43], [-1.35, 1.44]], -.78, .78, GLASS);
    far.box(0, 1.43, -.5, 1.42, .05, 1.65, YELLOW, { bottom: true });
    for (const e of [-1, 1]) for (const z of [-.45, .5]) near.box(e * .79, .97, z, .04, .47, .09, YELLOW, { bottom: true });
  }
  yield;
  far.box(0, lorry ? 1.95 : 1.48, lorry ? 1.4 : -.4, .7, .24, .22, WHITE);
  for (const x of [-.74, .74]) for (const z of lorry ? [1.6, -1.6] : [1.35, -1.35]) {
    wheel(far, x, z, .32, .2, 8);
    rim(near, x, z, .32, .2, .55, [.7, .71, .7]);
  }
  const [nose, tail] = lorry ? [2.52, -2.6] : [2.24, -2.22];
  for (const x of [-.62, .62]) near.box(x, .62, nose, .34, .14, .06, [.92, .92, .86], { bottom: true }).box(x, .72, tail, .3, .14, .06, RED, { bottom: true });
  near.box(0, .4, nose + .01, 1.6, .16, .08, DARK, { bottom: true });
  for (const x of [-.98, .98]) near.box(x, 1.02, lorry ? 2.2 : .75, .14, .12, .08, YELLOW, { bottom: true });
  for (const z of [-1.7, 0, 1.7]) h.solid(0, z, .85, lorry ? 1.9 : 1.4);
}

/** Two containers, one on the other: the upper one looks over the whole course */
export function* booth(h) {
  yield* office(h, { w: 8, d: 4.3 });
  h.text('기능교육장', .5, 1.5, 1.7, 4.55, .42, [.14, .22, .34]);
}
