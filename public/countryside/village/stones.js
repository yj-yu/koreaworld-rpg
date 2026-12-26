// The stone with the name at the entrance of a village: a tall natural stone, a broad boulder or a cut pillar on a plinth. It carries the name of the eup or myeon
// and its county, which are in the data; the names of the villages themselves are not.
// ESTIMATED: shapes, sizes (1.2 to 2.1 m), colours of stone and letters, the shrubs at the foot.
import { hash, tint } from '../../nature/kit.js';
import { LAYER, TURN, face, groundRange, textDown } from './forms.js';

const { cos, sin, min } = Math;
const GREY = [[.55, .54, .51], [.47, .48, .49], [.58, .53, .46]];
const BASALT = [.3, .3, .31];
const PLINTH = [.63, .62, .59];
const BLACK = [.09, .1, .1];
const WHITE = [.93, .92, .87];

/** Upright slab with an uneven outline, flat in front: half width hw, height h, thickness d, foot at y */
function slabStone(S, { hw, h, d, y, col, seed, round }) {
  const n = 13;
  // a super ellipse, broad at the foot; what is below it would stand in the plinth
  const outline = Array.from({ length: n }, (_, i) => {
    const a = (i + .5) / n * TURN - Math.PI / 2;
    const k = .95 + .1 * hash(seed, i, 1);
    const q = v => Math.sign(v) * Math.abs(v) ** round;
    return [q(cos(a)) * hw * k * (sin(a) > 0 ? 1 - .16 * sin(a) : 1), y + h * .5 * (1 + (sin(a) > 0 ? q(sin(a)) * k : q(sin(a))))];
  });
  const mid = y + h * .5;
  const ringAt = (z, s) => outline.map(([x, v]) => [x * s, mid + (v - mid) * s, z]);
  const front = ringAt(d / 2, .9);
  const belt = ringAt(0, 1);
  const back = ringAt(-d / 2, .84);
  face(S, front, tint(col, 1.1), [0, 0, 1]);
  face(S, back, col, [0, 0, -1]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const to = [belt[i][0] + belt[j][0], belt[i][1] + belt[j][1] - 2 * mid, 0];
    const c = tint(col, .8 + .3 * hash(seed, i, 2));
    face(S, [front[i], front[j], belt[j], belt[i]], c, [to[0], to[1], .3]);
    face(S, [belt[i], belt[j], back[j], back[i]], tint(c, .92), [to[0], to[1], -.3]);
  }
}

/** p: { shape, basalt }, town: names, flowers: whether the azaleas bloom */
export function nameStone(env, out, p, town, flowers) {
  const seed = Math.round(p.x) * 5 + Math.round(p.z);
  const { low, high } = groundRange(env.H, p.x, p.z, 1.1);
  const F = out.far.at(p.x, high, p.z, p.yaw);
  const N = out.near.at(p.x, high, p.z, p.yaw);
  const col = p.basalt ? BASALT : GREY[Math.floor(hash(seed, 3) * 3)];
  const county = town.county?.split(' ')[0]; // the city without its ward
  const ink = p.basalt || hash(seed, 4) < .4 ? WHITE : BLACK;
  const nx = sin(p.yaw);
  const nz = cos(p.yaw);
  const c = nz;
  const s = nx;
  const foot = low - high - .15;
  const pw = p.shape === 'wide' ? 2.1 : p.shape === 'pillar' ? 1 : 1.35;
  const pd = p.shape === 'pillar' ? .9 : .85;
  F.box(0, foot, 0, pw, .22 - foot, pd, p.basalt ? tint(BASALT, 1.3) : PLINTH, { taper: .96 });
  let h;
  let front; // distance of the letters from the middle
  if (p.shape === 'pillar') {
    h = 1.95;
    front = .21 + LAYER;
    F.box(0, .22, 0, .42, h - .22, .42, tint(PLINTH, 1.08));
    F.box(0, h, 0, .42, .1, .42, tint(PLINTH, 1.12), { taper: .3 });
  } else {
    const wide = p.shape === 'wide';
    h = wide ? 1.35 : 1.9 + .2 * hash(seed, 5);
    const d = wide ? .5 : .42;
    front = d / 2 + LAYER;
    slabStone(F, { hw: wide ? .95 : .48, h: h - .16, d, y: .16, col, seed, round: wide ? .62 : .72 });
  }
  const x = p.x + s * front;
  const z = p.z + c * front;
  if (p.shape === 'wide') {
    out.text(town.town, x, z, nx, nz, min(.68, town.town.length * .17), high + .66, .36, ink);
    if (county) out.text(county, x, z, nx, nz, min(.4, county.length * .075), high + .43, .16, ink);
  } else {
    const size = min(.3, 1.15 / town.town.length / 1.12);
    textDown(out, town.town, x, z, nx, nz, high + h - .28, size, ink);
    if (county && p.shape === 'upright') out.text(county, x, z, nx, nz, min(.27, county.length * .05), high + .32, .11, ink);
  }
  // clipped azaleas at the foot
  for (let i = 0; i < 4; i++) {
    const u = (i < 2 ? -1 : 1) * (pw / 2 + .16 + .1 * (i % 2));
    const v = i % 2 ? -.2 : .22;
    const gx = p.x + c * u + s * v;
    const gz = p.z - s * u + c * v;
    const leaf = flowers ? [.8, .3, .5] : env.winter ? [.36, .3, .2] : [.24, .36, .17];
    N.rock(u, env.H(gx, gz) - high, v, .24, .22, .22, tint(leaf, .85 + .3 * hash(seed, i, 6)), { seed: seed + i, sides: 6, rows: 2, sunk: .3, smooth: true, top: tint(leaf, 1.15) });
  }
  out.solid(p.x, p.z, p.shape === 'wide' ? .6 : .42, high + h);
}
