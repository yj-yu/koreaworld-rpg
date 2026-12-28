// Things in front of a village hall: the notice board, the pole with the loudspeakers of the village broadcast, and the recycling point, on Jeju a roofed 클린하우스.
// ESTIMATED: all shapes and sizes, after what is usual: a board 1.8 m wide under a small roof, two to four horns on a 7 m pole, a steel shelter of 3 by 1.2 m with sacks for
//   paper, cans, glass and plastic.
import { hash, tint } from '../../nature/kit.js';
import { LAYER, TURN, face, groundRange } from './forms.js';

const { cos, sin } = Math;
const STEEL = [.62, .64, .65];
const FRAME = [.34, .24, .16];
const CONCRETE = [.64, .63, .6];
const PAPER = [[.93, .92, .88], [.93, .9, .74], [.8, .87, .92], [.93, .82, .8]];

export function board(env, out, p) {
  const seed = Math.round(p.x) + Math.round(p.z) * 5;
  const { low, high } = groundRange(env.H, p.x, p.z, .9);
  const F = out.far.at(p.x, high, p.z, p.yaw);
  const N = out.near.at(p.x, high, p.z, p.yaw);
  const wood = hash(seed, 1) < .5;
  const col = wood ? FRAME : STEEL;
  for (const e of [-1, 1]) N.box(e * .95, low - high - .2, 0, .09, 2.15 - low + high + .2, .09, col);
  F.box(0, .85, 0, 1.81, 1.1, .07, tint(col, .9), { bottom: true });
  const slope = tint(wood ? [.3, .2, .16] : [.2, .36, .42], 1);
  for (const e of [-1, 1]) {
    face(F, [[-1.15, 2.05, e * .36], [1.15, 2.05, e * .36], [1.15, 2.3, 0], [-1.15, 2.3, 0]], slope, [0, 1, e]);
    face(F, [[-1.15, 2.05, e * .36], [1.15, 2.05, e * .36], [1.15, 2.28, 0], [-1.15, 2.28, 0]], tint(slope, .6), [0, -1, -e]);
  }
  N.box(0, .92, .04, 1.68, .8, .08, [.2, .36, .28], { bottom: true });
  // notices, the older ones faded and askew
  for (let i = 0; i < 7; i++) {
    const w = i % 3 ? .19 : .21;
    const h = i % 3 ? .3 : .21;
    const x = -.69 + i * .23;
    const y = .97 + (i % 2) * .36;
    const k = .08 + LAYER;
    const t = (hash(seed, i, 2) - .5) * .06;
    face(N, [[x - w / 2, y, k], [x + w / 2, y + t, k], [x + w / 2 - t, y + h + t, k], [x - w / 2 - t, y + h, k]], tint(PAPER[Math.floor(hash(seed, i, 3) * 4)], .9 + .1 * hash(seed, i, 4)), [0, 0, 1]);
  }
  const nx = sin(p.yaw);
  const nz = cos(p.yaw);
  out.text('마을 게시판', p.x + nx * (.035 + LAYER), p.z + nz * (.035 + LAYER), nx, nz, .36, high + 1.77, .13, wood ? [.93, .9, .8] : [.1, .14, .16]);
  const c = nz;
  const s = nx;
  for (const u of [-.8, -.27, .27, .8]) out.solid(p.x + c * u, p.z - s * u, .16, high + 2);
}

/** The inside of a horn, a cone seen from its open end: from the rim round p to the throat q */
function mouth(S, p, q, a, r, col) {
  const rim = i => {
    const t = i / 6 * TURN;
    return [p[0] + cos(a) * cos(t) * r, p[1] + sin(t) * r, p[2] - sin(a) * cos(t) * r];
  };
  for (let i = 0; i < 6; i++) face(S, [rim(i), rim(i + 1), q], tint(col, .8 + .4 * (i % 2)), [sin(a), 0, cos(a)]);
}

/** Horn of a loudspeaker at a height, its mouth to the angle a and a little down */
function horn(F, N, y, a, r) {
  const at = q => [sin(a) * q, y - q * .12, cos(a) * q];
  N.bar(at(.06), at(.3), .06, .07, 5, [.5, .52, .54], 1);
  F.bar(at(.3), at(.62), .06, r, 6, [.76, .77, .76]);
  // the mouth is open: its inside is seen as a dark cone
  mouth(N, at(.6), at(.34), a, r, [.32, .33, .34]);
}

export function speaker(env, out, p) {
  const y = env.H(p.x, p.z);
  const seed = Math.round(p.x) * 3 + Math.round(p.z);
  const F = out.far.at(p.x, y, p.z, p.yaw);
  const N = out.near.at(p.x, y, p.z, p.yaw);
  const h = 6.4 + hash(seed, 1);
  F.bar([0, -.3, 0], [0, h, 0], .07, .05, 5, STEEL);
  const n = 2 + Math.floor(hash(seed, 2) * 3);
  for (let i = 0; i < n; i++) horn(i < 2 ? F : N, N, h - .25 - .3 * (i % 2), i / n * TURN + hash(seed, 3), .2);
  N.box(0, 1.35, .12, .34, .48, .18, [.7, .71, .7], { bottom: true });
  N.box(0, -.2, 0, .42, .32, .42, CONCRETE, { taper: .9 });
  out.solid(p.x, p.z, .15, y + h);
}

const SORTS = [['종이', [.35, .5, .68]], ['캔', [.68, .62, .3]], ['유리병', [.35, .55, .4]], ['플라스틱', [.68, .42, .34]]];

/** p.islands: on Jeju, a closed shelter with a sign and bins; elsewhere a steel frame with sacks */
export function bins(env, out, p) {
  const seed = Math.round(p.x) - Math.round(p.z);
  const { low, high } = groundRange(env.H, p.x, p.z, 1.6);
  const F = out.far.at(p.x, high, p.z, p.yaw);
  const N = out.near.at(p.x, high, p.z, p.yaw);
  const w = 2.9;
  const d = 1.15;
  const foot = low - high - .1;
  const roof = p.islands ? [.32, .5, .36] : [.4, .5, .56];
  F.box(0, foot, 0, w + .1, .1 - foot, d + .1, CONCRETE);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) N.bar([a * w / 2, .1, b * d / 2], [a * w / 2, b < 0 ? 1.95 : 2.15, b * d / 2], .035, .035, 3, STEEL);
  const q = d / 2 + .2;
  const roofAt = (y, col, up) => face(F, [[-w / 2 - .15, 1.93 + y, -q], [w / 2 + .15, 1.93 + y, -q], [w / 2 + .15, 2.19 + y, q], [-w / 2 - .15, 2.19 + y, q]], col, [0, up, 0]);
  roofAt(.05, roof, 1);
  roofAt(0, tint(roof, .6), -1);
  F.box(0, .1, -d / 2, w, p.islands ? 1.8 : 1.15, .03, p.islands ? [.78, .8, .76] : tint(STEEL, .9));
  const nx = sin(p.yaw);
  const nz = cos(p.yaw);
  const c = nz;
  const s = nx;
  SORTS.forEach(([name, col], i) => {
    const u = (i - 1.5) * .7;
    const full = .55 + .45 * hash(seed, i, 1);
    if (p.islands) {
      N.box(u, .1, 0, .56, .86, .62, col, { taper: 1.08, bottom: false });
      N.box(u, .96, 0, .64, .06, .7, tint(col, .75), { bottom: true });
    } else {
      // a sack in a ring, bulging with what is in it
      N.rock(u, .1, 0, .29, .52 * full, .29, [.82, .83, .8], { seed: seed + i, sides: 7, rows: 2, sunk: 0, rough: .12 });
      N.bar([u - .3, 1.02, .34], [u + .3, 1.02, .34], .03, .03, 3, STEEL);
    }
    const front = p.islands ? .34 + LAYER : .39 + LAYER;
    const y = p.islands ? .55 : .86;
    if (!p.islands) N.box(u, y - .02, .36, .5, .17, .06, col, { bottom: true });
    out.text(name, p.x + c * u + s * front, p.z - s * u + c * front, nx, nz, name.length * .055, high + y, .12, [.95, .95, .92], 'near');
    out.solid(p.x + c * u, p.z - s * u, .36, high + 1);
  });
  // flattened boxes lean at the side
  for (let i = 0; i < 2; i++) N.box(w / 2 + .12 + i * .09, foot + .1, -.1 + i * .12, .05, .75 - .1 * i - foot, .6, tint([.66, .5, .33], .9 + .15 * i));
}
