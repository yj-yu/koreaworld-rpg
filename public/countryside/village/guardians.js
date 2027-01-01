// Guardian posts (장승), man and woman, and bird poles (솟대) at the entrance of a few villages.
// Sources: Encyclopedia of Korean Culture E0048619 (a pair, 천하대장군 most often on the man, 지하여장군 on the woman; the body of the man at times red, that of the woman blue,
//   her cheeks with red dots; the stone post of Tongyeong is 2.01 m high; wood lasts hardly ten years and is renewed), E0030608 (names and use of the bird poles);
//   the pole beside the cairn of Cheongma-ri in Okcheon is about 5 m high (hangyo.com 66473), most birds are ducks, one to three.
// ESTIMATED: faces, thickness, height of the wooden posts, how often they are painted.
import { hash, mix, tint } from '../../nature/kit.js';
import { LAYER, textDown } from './forms.js';

const { cos, sin } = Math;
const PINE = [.6, .46, .31];
const GREY = [.52, .48, .43];
const GRANITE = [.6, .59, .56];
const WHITE = [.92, .9, .84];
const INK = [.1, .09, .08];
const RED = [.62, .2, .14];
const BLUE = [.25, .38, .5];

/** Carved face on the front of a post of radius r, its middle at y */
function visage(S, r, y, male, stone, col) {
  const dark = tint(col, .62);
  const z = r * .93;
  for (const e of [-1, 1]) {
    S.rock(e * r * .46, y + .1, z - .02, .07, .065, .07, stone ? tint(col, 1.12) : WHITE, { rough: 0, sunk: .5, sides: 6, rows: 1, smooth: true });
    if (!stone) S.rock(e * r * .46, y + .1, z + .05, .035, .035, .03, INK, { rough: 0, sunk: .5, sides: 4, rows: 1 });
    S.bar([e * r * .1, y + (male ? .17 : .19), z + .02], [e * r * .95, y + (male ? .25 : .2), z - .05], .034, .026, 3, stone ? dark : INK, 1);
    S.bar([e * r * .96, y + .02, 0], [e * r * 1.16, y + .04, .01], .06, .035, 4, dark, 1);
    if (!male && !stone) S.box(e * r * .66, y - .07, z - .03, .06, .06, .08, RED, { bottom: true });
  }
  // a long flat nose, broader at the foot
  S.bar([0, y + .15, z], [0, y - .04, z + .06], .03, .06, 5, tint(col, 1.08), 1);
  S.box(0, y - .2, z, r * 1.15, .1, .08, stone ? dark : RED, { bottom: true });
  if (stone) return;
  for (let i = 0; i < 3; i++) S.box((i - 1) * r * .3, y - .18, z + .05, r * .24, .06, .08, WHITE, { bottom: true });
}

/** p: { male, stone }; its front looks along p.yaw */
export function jangseung(env, out, p) {
  const y = env.H(p.x, p.z);
  const seed = Math.round(p.x * 4) + Math.round(p.z * 4);
  const F = out.far.at(p.x, y, p.z, p.yaw);
  const N = out.near.at(p.x, y, p.z, p.yaw);
  const old = hash(seed, 1);
  const r = p.stone ? .25 : .2;
  const h = (p.stone ? 1.9 : 2.35) + (p.male ? .12 : 0) - .15 * hash(seed, 2);
  const painted = !p.stone && old < .45;
  const raw = p.stone ? GRANITE : mix(PINE, GREY, old);
  const col = painted ? mix(raw, p.male ? RED : BLUE, .7) : raw;
  const head = h - (p.male ? .42 : .34);
  F.bar([0, -.4, 0], [0, head - .3, 0], r * 1.04, r, 7, col);
  F.bar([0, head - .3, 0], [0, head + .22, 0], r * 1.12, r * 1.06, 7, raw, 1);
  if (p.male) {
    // hat of an official, with its two wings
    F.bar([0, head + .2, 0], [0, head + .27, 0], r * 1.45, r * 1.35, 7, p.stone ? tint(raw, .85) : INK, 2);
    F.bar([0, head + .27, 0], [0, h, 0], r * .92, r * .74, 7, p.stone ? tint(raw, .9) : tint(INK, 1.6), 1);
    if (!p.stone) for (const e of [-1, 1]) N.box(e * r * 1.5, head + .3, -.06, .22, .08, .05, INK, { bottom: true });
  } else {
    F.rock(0, head + .2, 0, r * 1.02, .15, r * 1.02, p.stone ? tint(raw, .85) : tint(INK, 1.4), { rough: .05, sunk: .4, sides: 8, rows: 2, smooth: true });
    if (!p.stone) N.bar([-r * 1.7, head + .24, -.05], [r * 1.7, head + .24, -.05], .035, .035, 4, tint(PINE, 1.1), 2);
  }
  visage(N, r * 1.09, head, p.male, p.stone, raw);
  if (!p.stone) {
    const nx = sin(p.yaw);
    const nz = cos(p.yaw);
    // a flat strip is cut into the round post for the letters
    N.box(0, .42, r - .02, .24, head - .8, .08, tint(PINE, 1.25), { bottom: true });
    textDown(out, p.male ? '천하대장군' : '지하여장군', p.x + nx * (r + .02 + LAYER), p.z + nz * (r + .02 + LAYER), nx, nz, y + head - .42, .2, INK);
  }
  // stones round the foot, where the earth was filled in
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + old;
    N.rock(cos(a) * (r + .1), 0, sin(a) * (r + .1), .1, .08, .09, tint(GRANITE, .8 + .3 * hash(seed, i, 3)), { seed: seed + i, sides: 5, rows: 1, sunk: .3 });
  }
  out.solid(p.x, p.z, r + .04, y + h);
}

/** A duck of wood on the top of a pole, looking along +z of the turn a */
function duck(F, N, x, y, z, a, col) {
  const s = sin(a);
  const c = cos(a);
  const at = (u, h, v) => [x + c * u + s * v, y + h, z - s * u + c * v];
  F.bar(at(0, .06, -.2), at(0, .07, .02), .025, .075, 5, col, 1);
  F.bar(at(0, .07, .02), at(0, .08, .17), .075, .04, 5, col, 1);
  N.bar(at(0, .08, .13), at(0, .22, .2), .03, .026, 4, col, 1);
  N.bar(at(0, .2, .15), at(0, .22, .27), .04, .035, 5, tint(col, .9), 2);
  N.bar(at(0, .215, .26), at(0, .2, .36), .034, .02, 3, tint(col, .65), 1);
}

export function sotdae(env, out, p) {
  const y = env.H(p.x, p.z);
  const seed = Math.round(p.x * 4) - Math.round(p.z * 4);
  const h = 4.9 - .55 * p.nth - .4 * hash(seed, 1);
  const col = mix(PINE, GREY, .3 + .7 * hash(seed, 2));
  const F = out.far.at(p.x, y, p.z, p.yaw);
  const N = out.near.at(p.x, y, p.z, p.yaw);
  const lean = [(hash(seed, 3) - .5) * .3, (hash(seed, 4) - .5) * .3];
  const bend = [lean[0] * .2, h * .5, lean[1] * .9];
  F.bar([0, -.4, 0], bend, .06, .047, 5, col);
  F.bar(bend, [lean[0], h, lean[1]], .047, .032, 5, col, 1);
  // the birds of the poles in one group look the same way
  const two = hash(seed, 5) < .3;
  if (two) {
    F.bar([lean[0] - .3, h + .16, lean[1]], [lean[0], h - .06, lean[1]], .032, .036, 3, col, 2);
    F.bar([lean[0], h - .06, lean[1]], [lean[0] + .3, h + .16, lean[1]], .036, .032, 3, col, 2);
    for (const e of [-1, 1]) duck(F, N, lean[0] + e * .3, h + .13, lean[1], .15 * e, tint(col, 1.08));
  } else duck(F, N, lean[0], h - .02, lean[1], .1, tint(col, 1.08));
  out.solid(p.x, p.z, .1, y + h);
}
