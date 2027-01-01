// The people and things of a ground as stiff parts of one mesh (public/visit/rig.js): one draw for all. Nobody in particular, and no kit of any real side: plain colours.
import { hash } from '../nature/kit.js';

const SKIN = [0xf0c8a8, 0xe6b592, 0xd8a27e];
const HAIR = [0x17130f, 0x2a1d16, 0x1d1b1a];
const COATS = [0x23262d, 0x1d2b45, 0x5b5f63, 0x7a1f24, 0xc8bda6, 0x3d4a35, 0x8c6b4a, 0xb9bec4];
const SHIRTS = [0xe8e6df, 0x9db7cf, 0xd9c08a, 0x5d7f9a, 0xc98d86, 0x3f4a55, 0xb7c7a7, 0xf1efe8];
const pick = (list, i) => list[((i % list.length) + list.length) % list.length];

export const LIMBS = 5; // bones of an athlete: body, two legs, two arms
export const HIP = .9;
export const SHOULDER = 1.4;
/** Pairs of colours that are easy to tell apart: [shirt, shorts] of the two sides, then keepers */
export const KITS = [[[0xc9362f, 0x7d1f1c], [0xf0eee6, 0x2b3a5c]], [[0x2456a4, 0x1b3766], [0xf2c53a, 0x2a2a2a]], [[0x23754a, 0xe9e7df], [0xe8e6df, 0x3b3f45]], [[0x2a2d33, 0x2a2d33], [0x7fb4dc, 0xeeeeea]]];
export const KEEPERS = [[0xe07b2c, 0x33261c], [0x9bcf3c, 0x26301a]];
export const OFFICIAL = [0x16181c, 0x16181c];

/** An athlete from bone b on. head: 'cap' | 'helmet' | ''; long: trousers instead of shorts */
export function athlete(T, b, i, [shirt, shorts], { head = '', long = false, sleeves = false } = {}) {
  const skin = pick(SKIN, i);
  T.skin(b, [[0, .86, 0, .16, .11, shorts], [0, .99, 0, .15, .105, shorts], [0, 1.0, 0, .155, .11, shirt], [0, 1.28, 0, .195, .12, shirt], [0, 1.46, -.01, .13, .085, shirt], [0, 1.5, 0, .055, .055, skin]], 6);
  T.skin(b, [[0, 1.5, .01, .05, .055, skin], [0, 1.6, .015, .075, .09, skin], [0, 1.72, .01, .07, .085, skin]], 6);
  const hat = head === 'helmet' ? shirt : head === 'cap' ? shorts : pick(HAIR, i);
  T.skin(b, [[0, head ? 1.67 : 1.62, -.02, .083, .1, hat], [0, 1.74, -.01, .08, .095, hat], [0, 1.8, 0, .035, .045, hat]], 6);
  if (head) T.box(b, hat, 0, 1.69, .12, .13, .015, .1);
  for (const e of [0, 1]) {
    T.skin(b + 1 + e, [[0, .02, 0, .085, .09, shorts], [0, -.3, 0, .085, .085, shorts], [0, -.32, 0, .062, .065, long ? shorts : skin], [0, -.84, 0, .045, .05, long ? shorts : pick([0xf0eee6, shirt], i >> 1)]], 4);
    T.box(b + 1 + e, 0x1c1c20, 0, -.86, .05, .085, .07, .25);
    T.skin(b + 3 + e, [[0, .03, 0, .06, .06, shirt], [0, sleeves ? -.5 : -.2, 0, .055, .055, shirt], [0, sleeves ? -.5 : -.2, 0, .04, .04, skin], [0, -.58, 0, .032, .035, skin]], 4);
  }
}

const linear = hex => [hex >> 16, hex >> 8 & 255, hex & 255].map(v => ((v / 255 + .055) / 1.055) ** 2.4);
/** Whoever sits in the stands, as seen from the grass or from the next block: 8 triangles, coat and head each folded round the front. The open back is turned to the row behind.
 *  yaw: the way they look */
export function spectator(T, b, [x, y, z], yaw, i, cold) {
  const tall = .92 + .14 * hash(i, 82);
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const [pos, nor, rgb] = [[], [], []];
  const fold = (y0, y1, wide, deep, ahead, low, high) => {
    for (const e of [-1, 1]) {
      const n = [(e * .7) * c + .7 * s, .1, -(e * .7) * s + .7 * c];
      const at = (side, front, h) => [x + c * side + s * front, y + h * tall, z - s * side + c * front];
      const [p, q, r, t] = [at(0, ahead + deep, y0), at(e * wide, ahead - deep, y0), at(e * wide * .9, -deep, y1), at(0, deep, y1)];
      for (const [corner, hue] of [[p, low], [q, low], [r, high], [p, low], [r, high], [t, high]]) { pos.push(...corner); nor.push(...n); rgb.push(...hue); }
    }
  };
  const coat = linear(pick(cold ? COATS : SHIRTS, Math.floor(hash(i, 81) * 64)));
  fold(.4, 1, .23, .12, .16, coat, coat);
  fold(.98, 1.25, .1, .09, 0, linear(pick(SKIN, i)), linear(pick(HAIR, i)));
  T.raw(b, pos, nor, rgb);
}

export function ball(T, b, r, hex) {
  T.skin(b, [[0, -r, 0, .01, .01, hex], [0, -r * .7, 0, r * .7, r * .7, hex], [0, 0, 0, r, r, hex], [0, r * .7, 0, r * .7, r * .7, hex], [0, r, 0, .01, .01, hex]], 6);
}
export const bat = (T, b) => T.skin(b, [[0, 0, 0, .017, .017, 0xb98a55], [0, .4, 0, .02, .02, 0xb98a55], [0, .84, 0, .034, .034, 0xc79a63]], 5);

/** Flags at the four corners of the pitch, 1.5 m high (Law 1) */
export function cornerFlags(T, b, spots) {
  for (const [x, z] of spots) {
    T.box(b, 0xe9e7df, x, .75, z, .035, 1.5, .035);
    T.box(b, 0xe0672c, x + .2, 1.36, z, .4, .28, .012);
  }
}

/** A ride-on mower with its driver, looking to z */
export function ridingMower(T, b) {
  const body = 0x2f6b3a;
  T.box(b, body, 0, .62, .55, .8, .42, .95);
  T.box(b, 0x23262a, 0, .5, -.35, .9, .2, 1.1);
  T.box(b, 0x1f2226, 0, .78, -.62, .5, .5, .1);
  T.box(b, 0xc9a227, 0, .24, .1, 2.2, .16, .75);
  for (const [x, z, r] of [[.5, .75, .28], [-.5, .75, .28], [.55, -.6, .42], [-.55, -.6, .42]]) T.skin(b, [[x - .11, r, z, r, r, 0x18191b], [x + .11, r, z, r, r, 0x18191b]], 9, false);
  T.box(b, 0x3b5a7a, 0, 1.02, -.4, .42, .6, .26);
  T.box(b, SKIN[1], 0, 1.45, -.38, .17, .24, .2);
  T.box(b, 0xd8c79a, 0, 1.59, -.36, .3, .06, .34);
  for (const e of [-1, 1]) {
    T.box(b, 0x3b5a7a, e * .24, 1.06, -.12, .1, .1, .5);
    T.box(b, 0x2b2f38, e * .13, .76, -.1, .14, .14, .55);
  }
}

/** A rider bent over a track bicycle: bone b carries all but the legs, b + 1 and b + 2 are the legs (they turn round the bottom bracket) */
export const RIDER = 3;
export function trackRider(T, b, i) {
  const suit = pick([0xc9362f, 0x2456a4, 0xf0eee6, 0x23754a, 0xf2c53a, 0x2a2d33], i);
  for (const z of [-.5, .5]) T.skin(b, [[-.012, .335, z, .335, .335, 0x1b1c1f], [.012, .335, z, .335, .335, 0x1b1c1f]], 12, false);
  const tube = (y0, z0, y1, z1) => T.skin(b, [[0, y0, z0, .02, .02, 0x3a4048], [0, y1, z1, .02, .02]], 4, false);
  tube(.29, 0, .84, -.18);
  tube(.29, 0, .8, .38);
  tube(.8, -.17, .82, .38);
  tube(.335, -.5, .29, 0);
  tube(.86, .38, .335, .5);
  T.box(b, 0x1b1c1f, 0, .9, -.2, .13, .05, .26);
  T.skin(b, [[0, .98, -.22, .15, .12, 0x23262d], [0, 1.16, .02, .16, .13, suit], [0, 1.28, .3, .17, .12, suit]], 6, false);
  T.skin(b, [[0, 1.3, .38, .06, .07, SKIN[1]], [0, 1.42, .47, .075, .09, SKIN[1]]], 5, false);
  T.skin(b, [[0, 1.4, .42, .1, .13, suit], [0, 1.5, .4, .08, .13, suit], [0, 1.55, .36, .03, .05, suit]], 6);
  for (const e of [-1, 1]) T.skin(b, [[e * .17, 1.24, .28, .045, .045, suit], [e * .2, .98, .42, .035, .035, SKIN[1]], [e * .17, .8, .56, .03, .03, SKIN[1]]], 4, false);
  for (const e of [0, 1]) T.skin(b + 1 + e, [[e ? -.09 : .09, .62, -.16, .075, .075, 0x23262d], [e ? -.1 : .1, .34, .16, .055, .055, SKIN[1]], [e ? -.09 : .09, -.02, .0, .04, .04, SKIN[1]], [e ? -.09 : .09, -.03, .13, .035, .035, 0xe9e7df]], 4, false);
}
