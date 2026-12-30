// Hospitals: the roof over the way in for emergencies, the sign of the taxi rank, the pen of the oxygen tank, the sign that nobody smokes. ESTIMATED: sizes and forms.
import { tint } from '../../nature/kit.js';
import { field } from '../../countryside/town/forms.js';
import { FENCES } from '../barriers/fences.js';
import { solid } from '../barriers/lay.js';
import { blockRect, blockRound, level } from '../stand.js';
import { CONCRETE, DARK, STEEL, WHITE, YELLOW } from '../standing/colours.js';

const RED = [.76, .13, .12];
const HIGH = 3.6; // metres under the roof: an ambulance has 2.4 to 2.8 m

const say = (f, out, words, u, v, half, y, tall, colour, turn = 0, near = undefined) => {
  const [x, z] = f.world(u, v);
  out.text(words, x, z, Math.sin(f.yaw + turn), Math.cos(f.yaw + turn), half, y, tall, colour, near);
};

/** A flat roof of 8.4 by 5.6 m on four posts, a red band with the word on the front */
export function* canopy(site, f, out) {
  const at = level(f, out, 4, 2.6);
  const { far, near, high, drop } = at;
  const [w, d] = [8.4, 5.6];
  for (const x of [-3.8, 3.8]) for (const z of [-2.3, 2.4]) {
    far.box(x, -drop, z, .32, drop + HIGH, .32, tint(WHITE, .92));
    blockRect(f, out, x, z, .34, .34, high + HIGH);
  }
  far.box(0, HIGH, 0, w, .7, d, WHITE, { bottom: true, top: tint(CONCRETE, .9) });
  const lit = site.version === 1;
  far.mark(0, lit ? .6 : 0);
  field(far, 0, HIGH + .05, d / 2 + .012, w - .1, .6, RED);
  far.mark();
  yield;
  say(f, out, '응급의료센터', 0, d / 2 + .03, 2, high + HIGH + .13, .44, WHITE);
  near.mark(0, lit ? .8 : .1);
  for (const x of [-2.4, 0, 2.4]) near.box(x, HIGH - .03, 0, 1.2, .04, .3, [.95, .94, .88], { bottom: true });
  near.mark();
  for (const x of [-3.8, 3.8]) for (const z of [-2.3, 2.4]) near.box(x, 0, z, .36, .9, .36, YELLOW);
  far.quad([-3.6, .06, d / 2 - .2], [3.6, .06, d / 2 - .2], [3.6, .06, -d / 2 + .2], [-3.6, .06, -d / 2 + .2], tint(CONCRETE, .95));
}

/** A post with a lit box */
export function* rank(site, f, out) {
  const { far, near, high, drop } = level(f, out, .2);
  far.bar([0, -drop, 0], [0, 2.3, 0], .05, .05, 5, STEEL);
  far.mark(0, .35).box(0, 2.3, 0, .74, .34, .2, [.88, .7, .2], { bottom: true }).mark();
  blockRound(f, out, 0, 0, .1, high + 2.5);
  yield;
  for (const turn of [0, Math.PI]) say(f, out, '택시', .0, turn ? -.115 : .115, .3, high + 2.36, .22, [.1, .1, .1], turn, 'near');
  near.box(0, 1.2, .05, .4, .55, .02, WHITE, { bottom: true });
}

/** White tank on legs with its vaporiser, in a pen of mesh 4.4 by 3.4 m with an open side for the lorry closed by a chain */
export function* oxygen(site, f, out, env) {
  const at = level(f, out, 2.2, 1.7);
  const { far, near, drop, high } = at;
  far.box(0, -drop, 0, 4.4, drop + .15, 3.4, CONCRETE);
  for (const t of [.8, 2.9, 5]) far.bar([-.8 + .7 * Math.cos(t), .15, .7 * Math.sin(t)], [-.8 + .7 * Math.cos(t), 1, .7 * Math.sin(t)], .08, .08, 4, STEEL);
  far.bar([-.8, .9, 0], [-.8, 4.6, 0], .85, .85, 10, WHITE);
  far.bar([-.8, 4.6, 0], [-.8, 4.95, 0], .85, .3, 10, WHITE, 1);
  yield;
  for (let i = 0; i < 4; i++) far.box(.75 + .3 * i, .15, -.5, .05, 2.3, 1.1, tint(STEEL, 1.2));
  near.bar([-.8, .6, .2], [1.2, .6, -.2], .04, .04, 5, STEEL).bar([-.8, .5, .3], [-.8, .9, .3], .05, .05, 5, STEEL);
  near.box(-.8, 2, .87, .8, .5, .02, [.2, .45, .32], { bottom: true });
  yield;
  for (const [a, b] of [[[-2.2, -1.7], [2.2, -1.7]], [[-2.2, -1.7], [-2.2, 1.7]], [[2.2, -1.7], [2.2, 1.7]]]) {
    const pen = { ...site, name: 'mesh', high: 1.9, wide: .1, points: [f.world(...a), f.world(...b)] };
    yield* FENCES.mesh(pen, env, out);
    solid(pen, env, out);
  }
  blockRect(f, out, 0, 1.7, 4.4, .1, high + .9);
  for (const S of [f.zero(out.near)]) for (const y of [.5, .9]) {
    const [p, q] = [-2.2, 2.2].map(u => [u, f.ground(u, 1.7) + y, 1.7]);
    S.bar(p, q, .02, .02, 4, YELLOW);
  }
}

export function* quiet(site, f, out) {
  const { far, near, high, drop } = level(f, out, .3, .1);
  far.bar([0, -drop, 0], [0, 1.25, 0], .03, .03, 4, STEEL);
  far.box(0, 1.2, .03, .56, .4, .03, WHITE, { bottom: true });
  yield;
  near.box(0, 1.5, .048, .56, .1, .008, RED, { bottom: true });
  say(f, out, '금연구역', 0, .056, .24, high + 1.28, .13, DARK, 0, 'near');
  f.solid(out, 0, 0, .1, 1.6);
}
