// Robed bodies of Buddhist stone figures, one unit from the foot (or the seat) to the top of the head: standing, seated with crossed legs, seated
// with one leg down (banga) and the plain pillar of the large country Buddhas. The gestures are the usual ones:
//   'ease' right hand raised, left hand held out (standing); 'earth' right hand on the knee, left in the lap; 'fist' the joined fists of Vairocana;
//   'jar' the medicine jar in the left hand; 'lap' both hands in the lap; 'breast' both hands before the chest.
// Proportions are estimates after common examples: the head is a quarter to a fifth of a standing figure and more than a quarter of a seated one.
import { tint } from '../../nature/kit.js';
import { ball, frontOf, limb, oval, pen, skin, weathered } from './skin.js';
import { arc, ribbon } from './line.js';
import { head } from './head.js';

const HEAD_TOP = { knot: 1.25, crown: 1.12, tall: 1.6, hood: 1.38, bald: 1, hat: 1 };

/**
 * Draws a figure into the pens. o: { pose, mudra, top, col, seed, worn, folds, sides, detail, headShare, broad, light }. light: for one of many, the
 * arms go to the near pen and feet and sleeves are left out.
 * Returns { crown, headHalf }.
 */
export function figure(far, near, o) {
  const { pose = 'standing', top = 'knot', col, sides = 10, broad = 1 } = o;
  const share = o.headShare ?? (pose === 'standing' ? .185 : pose === 'pillar' ? .2 : .25), h = share, chin = 1 - h * HEAD_TOP[top];
  const ctx = { ...o, sides, broad, chin, h, tone: weathered(col, o.seed, 9) };
  const forward = POSES[pose](far, near, ctx);
  const place = { y: chin, z: forward, k: h };
  head(pen(far, place), pen(near, place), { col, seed: o.seed, top, worn: o.worn, sides, detail: o.detail !== false });
  return { crown: chin + h, headHalf: h * .45 };
}

const draw = (P, stack, n, tone, pow = 2.2) => skin(P, stack.map(([y, a, b, z]) => oval(y, a, b, n, { cz: z || 0, pow })), tone, { smooth: true });

/** Folds of the robe over the front of a body: wide hanging arcs, evenly spaced from the chest to the hem. */
function folds(P, stack, from, to, count, width, drop, col) {
  const front = frontOf(stack), z = (x, v) => front(x, v) + .008;
  for (let i = 0; i < count; i++) {
    const y = from + (to - from) * i / Math.max(1, count - 1);
    ribbon(P, arc(0, y + drop, width, -drop, -1.5, 1.5, 6), .012, tint(col, .74), { z });
  }
}

/** Edge of a robe that leaves the right shoulder bare: from the left side of the neck under the right arm, with folds along it. */
function sash(P, stack, top, low, width, count, col) {
  const front = frontOf(stack), z = (x, v) => front(x, v) + .01;
  for (let i = 0; i < count; i++) {
    const d = i * (top - low) * .2, a = [width * .5 + d * .5, top - d * .35], b = [-width, low - d * .45];
    const line = Array.from({ length: 6 }, (_, k) => { const t = k / 5; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .035 * Math.sin(t * Math.PI)]; });
    ribbon(P, line, i ? .01 : .02, tint(col, i ? .78 : .68), { z });
  }
}

function hand(P, at, to, col, size = 1) {
  const mid = at.map((v, i) => v + (to[i] - v) * .5);
  limb(P, [at, mid, to], [[.024 * size, .017 * size], [.032 * size, .015 * size], [.018 * size, .01 * size]], 5, tint(col, 1.03));
}

function standing(far, near, { col, tone, chin, h, sides, broad, mudra = 'ease', folds: count = 6, detail, light }) {
  const armPen = light ? near : far;
  const s = chin - h * .16, w = broad;
  const stack = [[light ? -.01 : .015, .125 * w, .085], [.1, .118 * w, .08], [.35, .128 * w, .088], [.52, .135 * w, .092], [s - .1, .155 * w, .098], [s - .02, .165 * w, .085], [s + .015, .12 * w, .065], [s + .035, .06, .055]];
  draw(far, stack, sides + 2, tone);
  if (!light) for (const e of [-1, 1]) limb(far, [[e * .055, .012, .05], [e * .06, .012, .135]], [[.036, .018], [.042, .012]], 5, col);
  const joint = e => [e * .08 * w, s - .02, 0], shoulder = e => [e * .152 * w, s - .05, 0], elbow = e => [e * (mudra === 'breast' ? .178 : .192) * w, s - .25, .012];
  const sleeve = e => limb(far, [[e * .19 * w, s - .22, .03], [e * .195 * w, s - .36, .05], [e * .18 * w, s - .5, .045]], [[.02, .05], [.022, .055], [.01, .035]], 5, tint(col, .94));
  const raised = [-.165 * w, s - .13, .125], low = [.165 * w, s - .29, .13];
  const wrists = mudra === 'breast' ? [[-.045, s - .15, .12], [.045, s - .17, .12]] : mudra === 'fist' ? [[-.015, s - .13, .125], [.015, s - .19, .125]] : mudra === 'jar' ? [raised, [.05, s - .2, .13]] : [raised, low];
  [-1, 1].forEach((e, i) => { limb(armPen, [joint(e), shoulder(e), elbow(e), wrists[i]], [.035, .054, .048, .032], 6, tone(3, i)); if (!light && mudra !== 'breast' && mudra !== 'fist') sleeve(e); });
  hands(near, mudra, wrists, col, { raise: [-.165 * w, s - .045, .135], open: [.165 * w, s - .375, .135] });
  if (detail !== false && count) folds(near, stack, s - .13, .09, count, .122 * w, .075, col);
  return 0;
}

function hands(near, mudra, [r, l], col, { raise, open }) {
  if (mudra === 'fist') { ball(near, r, [.027, .03, .025], 6, 4, col); ball(near, l, [.027, .03, .025], 6, 4, tint(col, .95)); return; }
  if (mudra === 'breast') { hand(near, r, [.02, r[1] + .07, r[2] + .01], col); hand(near, l, [-.02, l[1] + .08, l[2] + .02], tint(col, .96)); return; }
  hand(near, r, raise, col);
  if (mudra === 'jar') { hand(near, l, [-.02, l[1], l[2] + .01], col); jar(near, 0, l[1] + .035, l[2], col); } else hand(near, l, open, col);
}

const jar = (P, x, y, z, col) => ball(P, [x, y, z], [.032, .03, .032], 7, 4, tint(col, 1.08));

/** Torso and arms shared by the seated poses. Returns nothing; y is the height of the lap. */
function seatedTorso(far, near, { col, tone, chin, h, sides, broad: w, mudra = 'earth', folds: count = 3, detail, light }, lap) {
  const s = chin - h * .13, reach = s - lap;
  const stack = [[lap - .1, .215 * w, .15], [lap + reach * .2, .195 * w, .14], [lap + reach * .62, .23 * w, .15], [s - .04, .25 * w, .135], [s, .19 * w, .1], [s + .035, .09, .08]];
  draw(far, stack, sides + 2, tone);
  const arm = (e, wrist, i) => limb(light ? near : far, [[e * .13 * w, s - .025, -.01], [e * .235 * w, s - .085, -.01], [e * .3 * w, lap + reach * .32, .01], wrist], [.05, .083, .078, .05], 6, tone(3, i));
  const high = [-.2 * w, s - .13, .2], palm = [.05, lap + .035, .215], knee = [-.265 * w, lap + .06, .2];
  if (mudra === 'fist') {
    const r = [-.02, s - .13, .2], l = [.02, s - .21, .2];
    arm(-1, r, 0); arm(1, l, 1); ball(near, r, [.04, .045, .038], 7, 4, tint(col, 1.04)); ball(near, l, [.04, .045, .038], 7, 4, col);
  } else {
    const r = mudra === 'lap' ? [-.06, lap + .035, .2] : mudra === 'ease' || mudra === 'jar' ? high : knee;
    arm(-1, r, 0); arm(1, palm, 1);
    hand(near, palm, [-.09, lap + .04, .235], col, 1.5);
    if (mudra === 'lap') hand(near, r, [.08, lap + .06, .235], tint(col, 1.04), 1.5); else if (r === high) hand(near, r, [-.2 * w, s - .005, .22], col, 1.5); else hand(near, r, [-.27 * w, lap - .05, .3], col, 1.5);
    if (mudra === 'jar') jar(near, -.03, lap + .085, .225, col);
  }
  if (detail === false || !count) return;
  if (mudra === 'earth') sash(near, stack, s - .01, lap + reach * .42, .19 * w, 3, col);
  else folds(near, stack, s - .1, lap + .17, 3, .19 * w, .11, col);
}

function seated(far, near, ctx) {
  const { col, tone, sides, broad: w } = ctx, lap = .2, legs = [[0, .39 * w, .25, .07], [.07, .43 * w, .275, .08], [.15, .37 * w, .24, .07], [.215, .2 * w, .15, .02]];
  draw(far, legs, sides + 2, (k, i) => tint(tone(k, i), .97), 2.5);
  // shins crossed in front, the sole of the upper foot turned up
  limb(far, [[.35 * w, .11, .15], [.12, .13, .3], [-.12, .15, .3]], [.075, .062, .042], 6, tone(2, 1));
  limb(far, [[-.35 * w, .1, .15], [-.13, .085, .31], [.1, .07, .33]], [.075, .062, .04], 6, tone(2, 2));
  if (ctx.detail !== false) for (const e of [-1, 1]) for (const i of [0, 1]) ribbon(near, arc(e * .23 * w, .02 + i * .03, .13, .09, -1.1, 1.1, 3), .011, tint(col, .7), { z: (x, y) => .335 - 1.1 * (Math.abs(x) - .1) ** 2 - (y > .12 ? (y - .12) * .5 : 0) });
  seatedTorso(far, near, ctx, lap);
  return 0;
}

// Right ankle on the left knee, left leg down: the lower fifth of the height is the hanging leg.
function banga(far, near, ctx) {
  const { col, tone, sides, broad: w } = ctx, lap = .36;
  draw(far, [[0, .25, .13, -.03], [.2, .26, .15, -.02], [.27, .3 * w, .2, .04], [.35, .27 * w, .18, .03], [.38, .16, .12, 0]], sides, (k, i) => tint(tone(k, i), .95), 2.8);
  limb(far, [[.17, .31, .1], [.17, .28, .27], [.15, .04, .26]], [.08, .075, .045], 6, tone(2, 1));
  limb(far, [[-.2, .32, .1], [-.27, .31, .25], [.12, .36, .29]], [.08, .075, .045], 6, tone(2, 2));
  limb(far, [[.15, .015, .24], [.15, .015, .36]], [[.05, .03], [.045, .015]], 5, col);
  seatedTorso(far, near, ctx, lap);
  return 0;
}

// One long squared stone: hands and folds only just stand out from it.
function pillar(far, near, { col, tone, chin, sides, broad: w, h, folds: count = 7, mudra = 'breast', detail }) {
  const s = chin - h * .06, stack = [[0, .15 * w, .115], [.3, .148 * w, .112], [.55, .152 * w, .112], [s - .06, .16 * w, .108], [s - .01, .135 * w, .09], [s + .02, .075, .07]];
  draw(far, stack, sides + 2, tone, 3.2);
  const y = s - .19;
  [-1, 1].forEach((e, i) => limb(far, [[e * .148 * w, s - .06, .02], [e * .155 * w, y - .04, .05], [e * .035, y + (i ? -.045 : .02), .122]], [[.035, .045], [.035, .045], [.024, .02]], 5, tone(3, i)));
  hand(near, [-.045, y + .02, .122], [.05, y + .055, .13], col); hand(near, [.045, y - .045, .122], [-.055, y - .035, .13], tint(col, .96));
  if (mudra === 'jar') jar(near, 0, y + .01, .145, col);
  if (detail !== false && count) folds(near, stack, s - .32, .1, count, .138 * w, .085, col);
  for (const e of [-1, 1]) limb(far, [[e * .06, .01, .08], [e * .065, .01, .15]], [[.04, .018], [.045, .012]], 5, col);
  return 0;
}

const POSES = { standing, seated, banga, pillar };
