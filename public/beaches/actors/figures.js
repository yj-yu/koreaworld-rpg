// The people, boards and gulls that move on a beach as stiff parts of one mesh (public/visit/rig.js, one draw call for all of them). Nobody in particular:
// sizes and colours are drawn by eye. A swimmer is one bone from the water line up, a guest on the sand is one bone, a surfer six and a gull three.
import { surfboard, FOAM } from '../shapes/surfing.js';

const { PI, cos, sin } = Math;
const SKIN = [0xf0c8a8, 0xe6b592, 0xd8a27e];
const HAIR = [0x17130f, 0x2a1d16, 0x3a2a20];
const SWIM = [0x1d3a5c, 0xc23b3b, 0x1b1b20, 0xe0a63a, 0x2f7f86, 0xd9608a, 0xf0ede2];
const COATS = [0x23262d, 0x1d2b45, 0x5b5f63, 0x7a1f24, 0xc8bda6, 0x3d4a35, 0x8c6b4a];
const TUBE = [0xf2c33a, 0xef7390, 0x4fb0d6, 0xef6a1c];
const pick = (list, i) => list[((i % list.length) + list.length) % list.length];

export const SURFER = 6; // bones: board, body, left arm, right arm, left leg, right leg
export const GULL = 3; // body, left wing, right wing
export const HIP = .82;
export const SHOULDER = 1.36;

function head(T, b, y, i) {
  T.skin(b, [[0, y - .1, 0, .05, .05, pick(SKIN, i)], [0, y, .012, .066, .08, pick(SKIN, i)], [0, y + .1, .01, .075, .09, pick(SKIN, i)], [0, y + .19, 0, .05, .06, pick(SKIN, i)]], 6);
  T.skin(b, [[0, y + .02, -.03, .08, .08, pick(HAIR, i)], [0, y + .13, -.015, .09, .1, pick(HAIR, i)], [0, y + .22, 0, .045, .05, pick(HAIR, i)]], 6);
}

/** Head and shoulders over the water; every second one in a tube, every third in a life jacket */
export function swimmer(T, b, i) {
  const vest = i % 3 === 1;
  const col = vest ? 0xef6a1c : i % 2 ? pick(SKIN, i) : pick(SWIM, i);
  T.skin(b, [[0, -.3, 0, .17, .11, col], [0, 0, 0, .18, .115, col], [0, .1, 0, .16, .1, col], [0, .17, 0, .06, .06, pick(SKIN, i)]], 6);
  head(T, b, .3, i);
  for (const e of [-1, 1]) T.skin(b, [[e * .18, .07, 0, .045, .045, pick(SKIN, i)], [e * .3, -.02, .16, .04, .04, pick(SKIN, i)], [e * .24, -.02, .36, .035, .035, pick(SKIN, i)]], 4, false);
  if (i % 2 === 0) {
    const n = 8;
    for (let k = 0; k < n; k++) {
      const at = q => [cos(q / n * 2 * PI) * .36, .02, sin(q / n * 2 * PI) * .36];
      const [p, q] = [at(k - .06), at(k + 1.06)]; // a little longer than its share, so that no gap opens at the outside
      T.skin(b, [[...p, .1, .1, k % 2 ? pick(TUBE, i) : 0xf4f2ea], [...q, .1, .1]], 4, false);
    }
  }
}

/** Somebody on the sand as seen from some way off: sitting with the knees up or standing. warm: summer clothes */
export function guest(T, b, i, { sit, warm }) {
  const coat = pick(warm ? SWIM : COATS, i * 3 + 1);
  const legs = warm ? pick(SKIN, i) : pick([0x20222a, 0x2b3a52, 0x4b4a48], i);
  const drop = sit ? .74 : 0;
  const w = warm ? 1 : 1.14;
  T.skin(b, [[0, .84 - drop, 0, .17 * w, .12 * w, coat], [0, 1.1 - drop, 0, .18 * w, .125 * w, coat], [0, 1.36 - drop, -.01, .19 * w, .115 * w, coat], [0, 1.45 - drop, -.01, .07, .065, coat]], 6);
  head(T, b, 1.57 - drop, i, warm && i % 3 === 0 ? 0xe8e0c8 : 0);
  for (const e of [-1, 1]) {
    if (sit) T.skin(b, [[e * .09, .1, .02, .07, .07, warm ? pick(SWIM, i + 2) : legs], [e * .13, .4, .36, .055, .055, legs], [e * .13, .04, .56, .045, .045, legs]], 4, false);
    else T.skin(b, [[e * .085, .86, 0, .078, .085, warm ? pick(SWIM, i + 2) : legs], [e * .085, .45, .01, .055, .06, legs], [e * .085, .02, 0, .045, .05, legs]], 4);
    const reach = sit ? [[e * .22, 1.32 - drop, 0], [e * .26, 1.08 - drop, .12], [e * .16, 1.0 - drop, .34]] : [[e * .21, 1.32, 0], [e * .24, 1.05, .02], [e * .2, .8, .08]];
    T.skin(b, reach.map(([x, y, z], k) => [x, y, z, k ? .038 : .05 * w, k ? .038 : .05 * w, k && warm ? pick(SKIN, i) : coat]), 4, false);
  }
}

/** One surfer. wear: suit() of sea-state.js */
export function surfer(T, b, i, wear) {
  const at = (u, v, w) => [v, w, u];
  // a board is modelled for the sculpt of the shared mesh: its faces are handed on as raw corners
  const board = triangles(S => surfboard(S, at, 2.75, pick(FOAM, i)));
  T.raw(b, board.pos, board.nor, board.rgb);
  const suit = wear.mm ? pick([0x14161a, 0x1b2430, 0x20201f], i) : pick(SWIM, i);
  const limb = wear.long ? suit : pick(SKIN, i);
  const hand = wear.gloves ? 0x101114 : pick(SKIN, i);
  T.skin(b + 1, [[0, HIP, 0, .16, .115, suit], [0, 1.08, 0, .165, .115, suit], [0, 1.33, 0, .19, .115, suit], [0, 1.45, 0, .07, .065, suit]], 7);
  head(T, b + 1, 1.57, i, wear.hood ? 0x15171b : 0);
  for (const k of [2, 3]) T.skin(b + k, [[0, .02, 0, .05, .05, suit], [0, -.27, 0, .042, .042, limb], [0, -.52, .02, .034, .034, limb], [0, -.6, .03, .036, .028, hand]], 5, false);
  for (const k of [4, 5]) T.skin(b + k, [[0, .03, 0, .08, .085, suit], [0, -.4, .02, .058, .062, limb], [0, -.76, 0, .042, .045, limb], [0, -.8, .06, .045, .09, wear.mm > 3 ? 0x101114 : pick(SKIN, i)]], 5, false);
}

export function gull(T, b, i) {
  const young = i % 5 === 3;
  const back = young ? 0x8a7a68 : 0x8f979f;
  T.skin(b, [[0, 0, -.2, .02, .012, young ? 0x4a4038 : 0x1b1c1e], [0, .01, -.08, .05, .045, back], [0, 0, .06, .055, .06, 0xeceae4], [0, .03, .17, .035, .04, young ? 0xa89c8c : 0xf2f0ea], [0, .02, .24, .008, .01, 0xd8b03a]], 5, false);
  for (const [k, e] of [[1, 1], [2, -1]]) {
    const pos = [0, 0, .05, e * .3, 0, .07, 0, 0, -.07, e * .3, 0, .07, e * .3, 0, -.03, 0, 0, -.07, e * .3, 0, .07, e * .62, 0, -.05, e * .3, 0, -.03];
    const grey = [.28, .31, .34];
    const tip = [.02, .02, .025];
    T.raw(b + k, pos, pos.map((_, q) => (q % 3 === 1 ? 1 : 0)), [grey, grey, grey, grey, grey, grey, grey, tip, grey].flat());
  }
}

/** Rod with a grip and the flat coil at its foot, held in front of the walker */
export function detector(T, b) {
  T.skin(b, [[-.2, .98, .12, .016, .016, 0x202225], [-.16, .5, .62, .014, .014, 0x8d9296], [-.12, .1, 1.02, .012, .012, 0x202225]], 5, false);
  T.skin(b, [[-.12, .05, 1.06, .13, .13, 0x202225], [-.12, .085, 1.06, .12, .12, 0x202225], [-.12, .09, 1.06, .01, .01, 0x33373b]], 9);
}
export const loose = (T, b) => {
  const board = triangles(S => surfboard(S, (u, v, w) => [v, w, u], 2.75, FOAM[0]));
  T.raw(b, board.pos, board.nor, board.rgb);
};

const linear = v => v ** 2.2;
/** Runs a drawing made for sculpt() and gives its corners: positions, normals and linear colours */
function triangles(draw) {
  const out = { pos: [], nor: [], rgb: [] };
  const S = {
    tri(p, q, r, col) {
      const [u, v] = [q.map((c, k) => c - p[k]), r.map((c, k) => c - p[k])];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n) || 1;
      for (const c of [p, q, r]) {
        out.pos.push(...c);
        out.nor.push(...n.map(w => w / l));
        out.rgb.push(...col.map(linear));
      }
    },
    quad(p, q, r, s, col) {
      S.tri(p, q, r, col);
      S.tri(p, r, s, col);
      return S;
    },
  };
  draw(S);
  return out;
}
