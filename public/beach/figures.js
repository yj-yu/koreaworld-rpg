// People on a beach from further off, as small models: whoever has no full body at the moment. 0 across some 25 to 60 m, 1 beyond.
//   In a shirt or a rash guard and shorts, as most people wear here. No faces.
import { shapes } from '../props-ext/site-kit.js';
import { ring, board, BED } from './pieces.js';

const TOP = [0x23262d, 0xe9e6df, 0x2d5f8a, 0xc6503f, 0x3f8f83, 0xe3b44a, 0x7a4f7d, 0x8fb4c9], LOW = [0x22262e, 0x33526e, 0x8a3f3a, 0x5b6470, 0x2e6b62], SKIN = [0xc99b78, 0xb98a66, 0xd7ab88], HAIR = [0x17130f, 0x241b14, 0x3a2a1d], RING = [0xf2c437, 0xe2572b, 0x3f9fd0, 0xef8fae, 0xf4f1ea];
const { sin, cos } = Math;
function body(K, kind, g, seed) {
  const top = TOP[seed % 8], low = LOW[seed * 3 % 5], skin = SKIN[seed % 3], hair = HAIR[(seed >> 1) % 3], n = g ? 3 : 5, limb = (a, b, r, c) => K.tube([a, b], r, c, { n }), trunk = (a, b) => K.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], g ? .15 : .14, top, { n: g ? 4 : 6 });
  const head = (x, y, z) => { if (g) K.ball(x, y, z, .115, hair, { n: 4, m: 3, sy: 1.15 }); else { K.ball(x, y, z, .095, skin, { n: 6, m: 4, sy: 1.2 }); K.ball(x, y + .035, z - .02, .107, hair, { n: 6, m: 3, sy: 1.05 }); } };
  if (kind === 'lounge' || kind === 'lie') {
    const lean = kind === 'lounge' ? BED.lean : .06, y = .11, c = cos(lean), s = sin(lean), sh = [0, y + .5 * s, -.5 * c]; trunk([0, y, .05], sh); head(0, y + .7 * s + .04, -.7 * c); if (!g) limb([0, y, .02], [0, y, .22], .15, low);
    for (const k of [-1, 1]) { const bent = kind === 'lie' && k > 0; if (g && k > 0) { K.box(0, y - .07, .5, .28, .13, .85, skin); break; } if (bent) { limb([k * .09, y, .1], [k * .09, .47, .33], .07, low); limb([k * .09, .47, .33], [k * .09, .05, .55], .05, skin); } else { limb([k * .09, y, .1], [k * .1, y, .5], .07, low); limb([k * .1, y - .01, .48], [k * .11, y - .02, .92], .05, skin); } if (!g) limb([k * .2, sh[1], sh[2] + .04], [k * .12, y + .14, .0], .04, skin); }
  } else if (kind === 'sit') {
    trunk([0, .12, 0], [0, .58, .1]); head(0, .78, .13); for (const k of [-1, 1]) { limb([k * .09, .13, .04], [k * .11, .47, .33], .07, low); limb([k * .11, .47, .33], [k * .1, .04, .5], .05, skin); if (!g) limb([k * .2, .56, .1], [k * .1, .4, .42], .04, skin); }
  } else if (kind === 'ring' || kind === 'swim' || kind === 'tread') { // the origin is the surface
    if (kind === 'swim') { K.tube([[0, -.1, -.45], [0, .0, .1], [0, .02, .3]], .13, top, { n: g ? 4 : 6 }); head(0, .14, .5); limb([.16, .02, .3], [.42, -.03, .55], .045, skin); limb([-.16, .02, .3], [-.42, -.03, .55], .045, skin); return; }
    trunk([0, -.3, 0], [0, .16, 0]); head(0, .38, .02); if (kind === 'ring') { ring(K, 0, .02, 0, RING[seed % 5], .36, g ? 7 : 12); for (const k of [-1, 1]) limb([k * .18, .15, 0], [k * .2, .11, .36], .045, skin); } else for (const k of [-1, 1]) limb([k * .18, .1, 0], [k * .45, -.02, .25], .045, skin);
  } else {
    for (const k of [-1, 1]) { limb([k * .09, 0, 0], [k * .09, .48, 0], .05, skin); limb([k * .09, .46, 0], [k * .09, .86, 0], .075, low); limb([k * .21, 1.36, 0], [k * .26, .85, .1], .042, skin); } trunk([0, .84, 0], [0, 1.4, 0]); head(0, 1.58, .01); if (!g) limb([0, 1.38, 0], [0, 1.52, 0], .055, skin);
  }
  if (kind === 'surf') K.at(0, -.72, 0, 0, () => board(K, RING[seed % 5], 2.4, false, g ? 3 : 6));
}
const made = new Map();
/** A figure as flat lists, made once: { P, N, C, I, tris }. kind: a kind of guests.js */
export function figure(kind, grade, seed) {
  const k = { wade: 'stand', walk: 'stand', guard: 'stand', sup: 'stand', surf: 'stand' }[kind] || kind, key = `${k} ${grade} ${seed %= 24}`; let m = made.get(key);
  if (!m) { const K = shapes(0, 0); body(K, k, grade, seed); const L = K.lists.far; made.set(key, m = { P: Float32Array.from(L.P), N: Float32Array.from(L.N), C: Float32Array.from(L.C), I: Uint32Array.from(L.I), tris: L.I.length / 3 }); }
  return m;
}
export const forget = () => made.clear();
