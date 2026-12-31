// Models of Garak Market (가락시장) and Garak Mall (가락몰), drawn with garak-kit.js: forklift, electric flat cart, auction cart, parasols, meat case,
//   live fish tank, ice table, dried goods shelf, hanging signs. Shapes and colours follow press photos of 2018 to 2022 and road view of June 2026.
//   No maker's name. The boards of the shops with their real names: garak-signs.js. Which counter sells what is an estimate (추정).
import { L } from './garak-goods.js';
import { MESH } from './garak-kit.js';
import { CUTS, meatBoard, fishBoard, dryBoard } from './garak-signs.js';
const { sin, cos, PI, min, max, floor, abs, sqrt } = Math, rnd = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const STEEL = 0xb4babc, DARK = 0x24282a, RUBBER = 0x1d1e1f, WHITE = 0xe9ebe8;

/** the words of all boards: [word, face of the game's signs] */
export const WORDS = [
  ...['축산물', '수산물', '건어물', '비상구', '소화전'].map(w => [w, 9]), ...['광어', '우럭', '아나고', '한치', '도다리', '농어', '멍게', '생굴', '고등어', '갈치', '바지락', '꼬막'].map(w => [w, 2]), ...['3,000', '5,000', '7,000', '10,000', '2,500'].map(w => [w, 13]),
  ...['금연'].map(w => [w, 9]), ...Array.from({ length: 40 }, (_, i) => [String(i + 1), 0]), ...['A', 'B', 'C'].map(w => [w, 0]),
];

export function forklift(K, col = 0xc8501e, no = '3') {   // its front is +z; the driver sits at 0, .62, -.1
  K.paint({ d: .55 }); const Z = [[.5, .3], [.5, .5], [.2, .58], [-.42, .62], [-.5, .98], [-.72, 1.06], [-1.02, 1.02], [-1.16, .86], [-1.2, .52], [-1.12, .26]], side = s => { const m = K.v(s * .5, .55, -.35, s, 0, 0, C, 0, 0), I = Z.map(([z, y]) => K.v(s * .5, y, z, s, 0, 0, C, 0, 0)), J = [...I, K.v(s * .5, .26, .3, s, 0, 0, C, 0, 0)]; for (let i = 0; i < J.length; i++) { const a = J[i], b = J[(i + 1) % J.length]; s > 0 ? K.tri(m, a, b) : K.tri(m, b, a); } }, C = rgb(col); side(1); side(-1);
  for (let i = 0; i + 1 < Z.length; i++) K.quad([[-.5, Z[i][1], Z[i][0]], [.5, Z[i][1], Z[i][0]], [.5, Z[i + 1][1], Z[i + 1][0]], [-.5, Z[i + 1][1], Z[i + 1][0]]], col);
  K.block(DARK, 0, .24, -.95, .9, .16, .36, .03).block(0x2b2e30, 0, .28, .28, .84, .1, .5, .02).block(0x35393b, 0, .4, .55, .84, .52, .07, .03);                                     // chassis, step, front plate
  K.paint({ d: .3 }).block(0x1b1d1e, 0, .62, -.2, .5, .13, .48, .05).block(0x1b1d1e, 0, .74, -.46, .48, .46, .1, .05).block(0x2e3234, 0, .62, .34, .5, .34, .16, .04);                           // seat, dash
  K.tube([[0, .9, .3], [0, 1.06, .16]], .022, DARK).tube(Array.from({ length: 11 }, (_, i) => [cos(i * PI / 5) * .17, 1.07 + sin(i * PI / 5) * .11, .14 - sin(i * PI / 5) * .12]), .016, DARK, 5); for (const a of [.12, .19, .26]) K.tube([[a, .94, .36], [a, 1.1, .3]], .012, DARK, 4, true).block(a > .2 ? 0xc93426 : DARK, a, 1.09, .295, .03, .04, .03, .01);
  for (const a of [-1, 1]) {
    K.paint({ d: .5 }).tube([[a * .46, .52, .47], [a * .46, 1.2, .4], [a * .45, 2.06, .14], [a * .45, 2.12, .02]], .035, DARK, 5).tube([[a * .46, .95, -.98], [a * .45, 1.6, -.94], [a * .45, 2.12, -.84]], .035, DARK, 5).tube([[a * .45, 2.13, .02], [a * .45, 2.13, -.86]], .035, DARK, 5);
    K.block(0x3b4043, a * .33, .06, .68, .09, 2.12, .15, .012).block(0x565c60, a * .23, .1, .7, .06, 2.05, .1, .01);                                                                       // mast, outer and inner channel
    K.block(0x2d3133, a * .27, .12, .84, .12, .52, .05, .01); K.sheet(1, 1, (u, v) => [a * .27 + (u - .5) * (.12 - .03 * v), .125 - .012 * v, .86 + v * 1.06], 0x74797c, { flip: true }).sheet(1, 1, (u, v) => [a * .27 + (u - .5) * (.12 - .03 * v), .08 + .02 * v, .86 + v * 1.06], 0x4a4e51).quad([[a * .27 - .06, .08, 1.92], [a * .27 + .06, .08, 1.92], [a * .27 + .045, .113, 1.92], [a * .27 - .045, .113, 1.92]], 0x74797c); for (const s of [-1, 1]) K.quad([[a * .27 + s * .06, .08, .86], [a * .27 + s * .045, .1, 1.92], [a * .27 + s * .045, .113, 1.92], [a * .27 + s * .06, .125, .86]], 0x55595c, { back: true });
    K.tube([[a * .12, .2, .74], [a * .12, 2.08, .74]], .018, 0x202325, 4).wheel(a * .5, .29, .3, .29, .2, 0xd8d3c4).wheel(a * .46, .23, -.8, .23, .17, 0xd8d3c4);
    K.paint({ d: .3 }).tube([[a * .42, 1.72, .5], [a * .42, 1.72, .6]], .06, DARK, 8, true).paint({ g: 1 }).tube([[a * .42, 1.72, .6], [a * .42, 1.72, .61]], .05, 0xfff3d6, 8, true).paint({ g: 0 }).block(0xb0201a, a * .36, .9, -1.13, .1, .07, .04, .01);
  }
  K.paint({ d: .5 }); for (const y of [.18, .58]) K.block(0x2d3133, 0, y, .8, .78, .08, .05, .008); for (const y of [.35, 1.2, 2.1]) K.block(0x3b4043, 0, y, .66, .6, .07, .05, .008); for (let i = 0; i < 6; i++) K.tube([[-.38 + i * .152, .6, .84], [-.38 + i * .152, 1.16, .84]], .012, DARK, 4); K.tube([[-.38, 1.16, .84], [.38, 1.16, .84]], .016, DARK, 4);
  for (let i = 0; i < 7; i++) K.block(DARK, 0, 2.115, .02 - i * .145, .92, .035, .05, .006); K.paint({ g: 1 }).tube([[.36, 2.15, -.82], [.36, 2.27, -.82]], .05, 0xf08a1c, 8, true); K.paint({ d: .2 });
  return K.on(0, 0, 0, PI, k => k.text(FORK.ink, no, 0, .78, 1.165, .28, WHITE));
}
export const FORK = { ink: null };
const rgb = h => [h >> 16, h >> 8, h].map(v => { v = (v & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });

/** the yellow electric flat cart of the market; front +z. cage: with the roofed stand of the bigger ones */
export function ecart(K, cage, q) {
  const Y = [0xd9a514, 0xcf9a12, 0xe0b024][floor(q * 3)]; K.paint({ d: .75 }).block(Y, 0, .36, -.35, 1.12, .13, 1.75, .02).block(0x6f7577, 0, .485, -.35, 1.06, .02, 1.7, .006).block(DARK, 0, .24, -.3, .7, .14, 1.4, .02);
  K.block(Y, 0, .22, .78, .98, .07, .5, .015).block(Y, 0, .29, 1.02, .8, .72, .12, .04).block(DARK, 0, 1.0, 1.02, .72, .05, .16, .02).paint({ g: 1, d: .2 }); for (const a of [-1, 1]) K.tube([[a * .27, .72, 1.07], [a * .27, .72, 1.095]], .065, 0xfff0cf, 9, true); K.paint({ d: .6 });
  K.tube([[0, 1.02, 1.02], [0, 1.18, .96]], .024, DARK).tube([[-.24, 1.2, .9], [-.13, 1.2, .97], [.13, 1.2, .97], [.24, 1.2, .9]], .016, STEEL, 5).tube([[-.5, .5, -1.18], [-.5, 1.12, -1.2], [.5, 1.12, -1.2], [.5, .5, -1.18]], .022, Y, 5).tube([[-.5, .82, -1.19], [.5, .82, -1.19]], .018, Y, 5);
  if (cage) { for (const a of [-1, 1]) K.tube([[a * .5, .4, 1.04], [a * .5, 1.98, .98], [a * .5, 2.02, .3], [a * .5, .5, .3]], .024, Y, 5); K.sheet(4, 1, (u, v) => [(u - .5) * 1.12, 2.04 + sin(u * PI) * .06, 1.08 - v * .86], [Y, 0x3c7fb0, 0x2f7f63][floor(q * 29) % 3], { back: true, flip: true }); }
  for (const a of [-1, 1]) { K.wheel(a * .47, .19, .82, .19, .12, 0x8f9597).wheel(a * .45, .19, -.85, .19, .13, 0x8f9597); K.block(0xd0342a, a * .52, .4, -1.235, .1, .05, .02, .004); } K.stain(0, -.1, 1.7, 3, 0x0b0c0d, .5); return K;
}
/** hand pallet truck; its fork points to +z */
export function jack(K, q) { const c = [0xc4471c, 0xd8a01a, 0x2f66a8][floor(q * 3)]; K.paint({ d: .6 }); for (const a of [-1, 1]) K.block(c, a * .2, .08, .55, .15, .05, 1.12, .012).wheel(a * .2, .04, .98, .045, .1, 0x777777); K.block(c, 0, .1, -.06, .52, .34, .16, .03).wheel(-.09, .09, -.16, .09, .06, 0x777777).wheel(.09, .09, -.16, .09, .06, 0x777777).tube([[0, .35, -.14], [0, 1.12, -.48]], .02, DARK, 5).tube([[-.14, 1.18, -.5], [-.1, 1.1, -.47], [.1, 1.1, -.47], [.14, 1.18, -.5], [.1, 1.24, -.52], [-.1, 1.24, -.52], [-.14, 1.18, -.5]], .014, DARK, 5).stain(0, .3, 1, 1.8, 0x0b0c0d, .4); return K; }

const SETS = [[0xe3352c, 0xf2c81e, 0x2f9a4c, 0x3357b4], [0xe3352c, 0xf4d233, 0x2b9b62, 0x5a4fb0], [0xf0a6b4, 0xf3e6a0, 0xa7d8cf, 0xb9a9dc], [0xb9a3d6, 0xc7b4de, 0xb9a3d6, 0xc7b4de], [0xdc3a55, 0xf5efe2, 0x3a9d74, 0xf0cf33]];
/** a market umbrella: twelve gores that sag between the ribs, a hem that hangs down, one pole in a block of concrete */
export function parasol(K, r, h, q) {
  const S = SETS[floor(q * 5)], G = 12, rim = a => 1 - .035 * (1 - abs(cos(a * G / 2))), lean = (q - .5) * .1; K.paint({ d: .3 });
  for (let i = 0; i < G; i++) { const a0 = i / G * 2 * PI, a1 = (i + 1) / G * 2 * PI, P = (u, v) => { const a = a0 + (a1 - a0) * u, w = r * v * rim(a), y = h - .62 * v ** 1.25 * r / 1.7 - .05 * sin(u * PI) * v; return [cos(a) * w, y + cos(a) * w * lean, sin(a) * w]; };
    K.sheet(2, 2, P, S[i % 4], { back: true, flip: true, tint: (u, v) => .82 + .2 * sin(u * PI) + .06 * v }); K.sheet(1, 1, (u, v) => { const p = P(u, 1); return [p[0] * (1 + .01 * v), p[1] - v * (.13 + .03 * sin(u * PI)), p[2] * (1 + .01 * v)]; }, S[i % 4], { back: true, flip: true, tint: () => .86 }); K.tube([P(0, .08), P(0, .97)].map(p => [p[0], p[1] - .02, p[2]]), .008, STEEL, 3); }
  K.tube([[0, .1, 0], [0, h + .08, 0]], .022, 0xd5d8d6, 6).tube([[0, 0, 0], [0, .14, 0]], .22, 0x7f817c, 10, true); return K;
}

/** the cart the auctioneer calls from: a yellow truck bed with rails, a desk, a loudspeaker and the board of prices */
export function auctionCart(K) {
  K.paint({ d: .5 }).block(0xd9a514, 0, .34, 0, 1.4, .16, 2.5, .03).block(0x70777a, 0, .5, 0, 1.34, .02, 2.44, .005).block(DARK, 0, .2, 0, .9, .16, 1.9, .02); for (const a of [-1, 1]) for (const b of [-.85, .85]) K.wheel(a * .58, .24, b, .24, .16, 0xc9ccca);
  for (const a of [-1, 1]) K.tube([[a * .66, .5, -1.18], [a * .66, 1.42, -1.18], [a * .66, 1.42, .45]], .022, 0xd9a514, 6).tube([[a * .66, .96, -1.18], [a * .66, .96, .45]], .018, 0xd9a514, 5).tube([[a * .66, .5, .45], [a * .66, 1.42, .45]], .022, 0xd9a514, 6); K.tube([[-.66, 1.42, -1.18], [.66, 1.42, -1.18]], .022, 0xd9a514, 6);
  K.paint({ d: .25 }).block(0xd7dad6, 0, .52, .62, 1.16, .92, .42, .03, { top: 0x8a6f4c }).block(0x2b3032, -.25, 1.45, .6, .36, .025, .26, .008).block(0x2b3032, -.25, 1.5, .74, .36, .24, .02, .01).tube([[.3, 1.44, .56], [.3, 1.6, .56], [.27, 1.7, .48]], .009, DARK, 5).tube([[.27, 1.7, .48], [.26, 1.73, .44]], .02, DARK, 7, true);
  for (const a of [-1, 1]) K.tube([[a * .86, .5, .98], [a * .86, 3.3, .98]], .032, 0x5b6164, 6).block(0x2a2e30, a * 1.16, 2.5, .98, .28, .52, .3, .02); K.block(0x15191b, 0, 2.02, 1.0, 1.96, 1.3, .12, .02).tube([[-.86, .62, .98], [.86, .62, .98]], .03, 0x5b6164, 6);
  K.paint({ l: L.board, g: 2, d: 0 }).quad([[-.91, 2.08, 1.064], [.91, 2.08, 1.064], [.91, 3.26, 1.064], [-.91, 3.26, 1.064]], 0xffffff); K.paint(); return K.stain(0, 0, 2.4, 3.8, 0x0b0c0d, .5);
}

// ---- the shops of Garak Mall: 4.4 m wide, the front to +z, the back wall 3 m behind
const price = (K, ink, x, y, z, q) => { K.paint({ d: .1 }).on(x, y, z, (q - .5) * .3, k => { k.quad([[-.085, 0, 0], [.085, 0, 0], [.085, .12, -.03], [-.085, .12, -.03]], q < .3 ? 0xf4d94a : 0xf4f2ea, { back: true }); k.text(ink, ['3,000', '5,000', '7,000', '10,000', '2,500'][floor(q * 5)], 0, .062, -.01, .075, 0x1c1c1c); }); };
const hang = (K, ink, letter, no, col, y = 3.05) => { K.paint({ d: .15 }).on(1.7, y, 1.15, PI / 2, k => { k.block(col, 0, 0, 0, .92, .4, .07, .02).tube([[-.36, .4, 0], [-.36, 1.5, 0]], .008, DARK, 4).tube([[.36, .4, 0], [.36, 1.5, 0]], .008, DARK, 4); for (const b of [0, PI]) k.on(0, 0, 0, b, m => { m.text(ink, letter, -.24, .2, .037, .24, WHITE); m.text(ink, no, .16, .2, .037, .4, WHITE); }); }); };

export function butcher(K, ink, i, no, q, name) {
  const w = 4.3, C = [0xd9dcdb, 0xc9cdcd, 0xe6e4df][i % 3]; K.paint({ d: .3 }).block(0x3a3d3f, 0, 0, -.05, w, .12, .86, .01).block(C, 0, .12, 0, w, .6, .98, .03).block(STEEL, 0, .72, 0, w + .02, .06, 1.02, .02);
  for (const x of [-1.43, 0, 1.43]) { K.block(0xb9bfc0, x, .2, .485, 1.3, .3, .03, .01); for (let k = 0; k < 5; k++) K.quad([[x - .5, .25 + k * .046, .503], [x + .5, .25 + k * .046, .503], [x + .5, .268 + k * .046, .503], [x - .5, .268 + k * .046, .503]], 0x33383a); }
  // the slogan along the front, the meat on its trays, the light over it
  const [band, tone] = [[0xb4161f, 0xffe14a], [0xf0c91c, 0xa3121b], [0x17181a, 0xffd23a]][i % 3]; K.paint({ d: .1, g: 2 }).quad([[-w / 2, .55, .502], [w / 2, .55, .502], [w / 2, .72, .502], [-w / 2, .72, .502]], band); for (const [x, k] of [[-1.35, 0], [.75, 1]]) K.text(ink, ['꽃등심 안심 채끝', '삼겹살 목살 앞다리', '갈비 불고기 국거리', '국내산 암퇘지', '한우 암소 전문'][(i * 2 + k) % 5], x, .635, .508, .16, tone, { wide: 1.9 });
  K.paint({ g: 2, d: .1 }).quad([[-w / 2 + .05, .785, .46], [w / 2 - .05, .785, .46], [w / 2 - .05, .9, -.42], [-w / 2 + .05, .9, -.42]], 0xffb0d0);
  // packs in black trays in front, big cuts or loose pieces on a cloth of green behind them, or heaps the whole way (models of the Majang meat market)
  const kind = floor(q * 3), PACK = i % 2 ? ['beefsteak', 'beefthin', 'beefsirloin', 'beefcubes'] : ['porkbelly', 'porkneck', 'porkribs', 'porkshort'], CUT = ['cutsa', 'cutsb', 'cutsc', 'cutsd'], put = (name, x, z, w, d) => K.tray(name, x, .803 + (.46 - z) * .13, z, w, d, { tilt: .13, lit: .6, up: 1.15, col: name.startsWith('beef') || name === 'cutsa' || name === 'cutsc' ? [1, .72, .7] : [1, .86, .84] });
  for (let k = 0; k < 9; k++) put(PACK[(k + (k > 4 ? 1 : 0) + i) % 4], -1.84 + k * .46, .275, .45, .335);
  if (kind === 2) for (let k = 0; k < 6; k++) { K.paint({ g: 2, d: 0 }).block(0xe9ebea, -1.75 + k * .7, .865, -.12, .66, .02, .4, .01); K.tray(k % 3 === 1 ? 'offal' : 'meatheap', -1.75 + k * .7, .888, -.12, .6, .36, { tilt: .1, lit: .55, up: 1.1, col: k % 3 === 1 ? [1, .92, .86] : [1, .76, .74] }); } else for (let k = 0; k < 9; k++) put(kind ? CUT[(k + i) % 4] : k % 3 === 2 ? CUT[(k + i) % 4] : PACK[(k * 3 + i) % 4], -1.84 + k * .46, -.1, .45, .35);
  for (let k = 0; k < 6; k++) if (rnd(k, i + 60) < .7) price(K, ink, -1.72 + k * .69, .875, .085, rnd(k, i + 3));
  K.paint({ g: 3, d: 0 }).tube([[-w / 2 + .1, 1.27, -.2], [w / 2 - .1, 1.27, -.2]], .017, 0xff7fae, 5, true);
  const G = v => { const a = v * PI * .56; return [.8 + sin(a) * .5, .49 - (1 - cos(a)) * .56]; }; K.paint({ d: 0 }); for (const x of [-w / 2 + .02, -.72, .72, w / 2 - .02]) K.tube([0, .25, .5, .75, 1].map(v => [x, ...G(v)]), .013, 0xd4d9da, 5); K.tube([[-w / 2, ...G(1)], [w / 2, ...G(1)]], .016, 0xd4d9da, 5); K.block(0xd4d9da, 0, 1.3, -.3, w, .025, .34, .008);
  K.paint({ a: .17, d: 0 }).sheet(1, 7, (u, v) => [(u - .5) * w, ...G(v)], 0xf9e4ea); for (const s of [-1, 1]) K.quad([[s * w / 2, .8, .48], [s * w / 2, .8, -.45], [s * w / 2, 1.3, -.3], [s * w / 2, 1.2, .16]], 0xdfe9ec, { back: true });
  // on the case and behind it
  K.paint({ d: .15 }).block(0xe4e6e4, .9, 1.325, -.3, .34, .09, .3, .02).block(0x2c3032, .9, 1.42, -.42, .3, .17, .04, .01).paint({ g: 3 }).quad([[.79, 1.46, -.397], [1.01, 1.46, -.397], [1.01, 1.55, -.397], [.79, 1.55, -.397]], 0x3f8f5a).paint({ d: .2 }); for (let k = 0; k < 5; k++) K.block(0x1c1d1f, -1.3 + (k % 2) * .008, 1.325 + k * .035, -.3, .3, .03, .22, .006);
  K.block(0xaeb4b5, 0, 0, -2.45, 3.4, .86, .7, .02, { top: 0xe8e3d6 }).block(0xf0ead8, -.6, .86, -2.4, .7, .05, .45, .01).block(0xc9cfd0, 1.75, 0, -2.6, .75, 2.0, .7, .02).tube([[1.45, .7, -2.22], [1.45, 1.5, -2.22]], .014, 0x7d8385, 5);
  K.tube([[-1.9, 2.05, -2.1], [1.2, 2.05, -2.1]], .018, STEEL, 5, true); for (let k = 0; k < 4; k++) if (rnd(k, i + 40) < .75) { const x = -1.6 + k * .75, l = .6 + rnd(k, i) * .35; K.paint({ l: L.marble, d: 0, g: 2 }).sheet(6, 5, (u, v) => { const a = u * 2 * PI, r = (1 - abs(2 * v - 1) ** 5) ** .4 * (.42 + .1 * v + .05 * sin(v * 9 + k)); return [x + cos(a) * r * .3, 1.96 - v * l, -2.1 + sin(a) * r * .14]; }, k % 2 ? 0xe3b3aa : 0xb0484a, { flip: true, uv: [2, 2] }).paint({ d: 0 }).tube([[x, 2.05, -2.1], [x, 1.93, -2.1]], .007, STEEL, 4); }
  // the board with the prices on the back wall, meat on the block, trays waiting on the counter
  K.paint({ d: .15, g: 2 }).block(0xf1efe8, -1.15, 1.3, -2.9, 1.7, .82, .04, .008); K.quad([[-2, 1.94, -2.875], [-.3, 1.94, -2.875], [-.3, 2.12, -2.875], [-2, 2.12, -2.875]], 0xb4161f); K.text(ink, CUTS[7], -1.15, 2.03, -2.87, .16, 0xffffff); for (let k = 0; k < 4; k++) { K.text(ink, CUTS[(k + i) % 7], -1.62, 1.83 - k * .14, -2.87, .12, 0x2a2624); K.text(ink, ['10,000', '7,000', '5,000', '3,000'][(k * 3 + i) % 4], -.7, 1.83 - k * .14, -2.87, .11, 0xb4161f); }
  K.tray('meatheap', -.6, .915, -2.4, .62, .4, { lit: .4 }); for (let k = 0; k < 2; k++) K.tray(PACK[(k + i) % 4], .15 + k * .5, .87, -2.35, .44, .33, { lit: .4 });
  meatBoard(K, ink, name, q);
  K.paint({ l: MESH, d: 0 }).quad([[-2.2, 3.45, .1], [2.2, 3.45, .1], [2.2, 4.3, .1], [-2.2, 4.3, .1]], 0x6d7476, { back: true, uv: [0, 0, 55, 11] }); K.paint({ g: 3, d: 0 }).tube([[-2.1, 2.54, .1], [2.1, 2.54, .1]], .018, 0xffb3cb, 5, true); hang(K, ink, 'A', no, 0xb7141f);
}

const fishAt = (K, x, y, z, a, l, col) => K.on(x, y, z, a, k => k.sheet(6, 5, (u, v) => { const A = u * 2 * PI, t = v < .8 ? sin((v / .8) ** .7 * PI) * .16 + .02 : .02 + (v - .8) * .55; return [cos(A) * t * l * (v > .8 ? .15 : .55), sin(A) * t * l, (v - .5) * l]; }, col, { tint: (u) => .7 + .6 * (sin(u * 2 * PI) < 0 ? 1 : 0) }));
/** a tank in a yellow frame, w wide, standing on a painted base */
function tank(K, ink, x, z, w, d, y0, h, q, word) {
  const f = q < .7 ? 0xcfa62a : 0x2f74b8, H = y0 + h, e = .035; K.paint({ d: .5 }).block(q < .7 ? 0xbf9626 : 0x2c69a6, x, 0, z, w, y0, d, .02); K.paint({ d: .1, g: 2 }).block(0x4b7f88, x, y0, z, w - .06, .03, d - .06, .005);
  K.paint({ d: .35 }); for (const a of [-1, 1]) { for (const b of [-1, 1]) K.block(f, x + a * (w / 2 - e), y0, z + b * (d / 2 - e), .07, h, .07, .008); K.block(f, x, H, z + a * (d / 2 - e), w, .05, .07, .008).block(f, x + a * (w / 2 - e), H, z, .07, .05, d - .14, .008); }
  K.paint({ d: 0, g: 2 }); for (let k = 0; k < 6; k++) fishAt(K, x + (rnd(k, q * 9) - .5) * (w - .5), y0 + .08 + rnd(k, 3 + q) * (h - .22), z + (rnd(k, q * 5 + 1) - .5) * (d - .4), rnd(k, q) * 7, .26 + rnd(k, 7) * .16, [0x39444a, 0x5a5648, 0x2f3b3d, 0x7a5b4a][floor(q * 23) % 4]); K.tube([[x + w * .3, H + .3, z - d * .4], [x + w * .3, H - .15, z - d * .35]], .013, 0x9fb7bd, 5);
  K.paint({ a: .42, g: 2, d: 0 }).sheet(5, 4, (u, v) => [x + (u - .5) * (w - .1), H - .09 + .012 * sin(u * 17 + q * 9) * cos(v * 13), z + (.5 - v) * (d - .1)], 0x6fa3a6); K.paint({ a: .22, d: 0, g: 2 }).quad([[x - w / 2 + .06, y0 + .02, z + d / 2 - .02], [x + w / 2 - .06, y0 + .02, z + d / 2 - .02], [x + w / 2 - .06, H - .08, z + d / 2 - .02], [x - w / 2 + .06, H - .08, z + d / 2 - .02]], 0x7fb0b0);
  if (word) { K.paint({ d: .15 }).on(x - w * .12, H - .06, z + d / 2 + .012, 0, k => { k.quad([[-.27, 0, 0], [.27, 0, 0], [.27, .24, .01], [-.27, .24, .01]], q < .5 ? 0xf6dc2e : 0xf4f4ef, { back: true }); k.text(ink, word, 0, .12, .014, .2, q < .5 ? 0xb3141c : 0x1d4f9c, { wide: .5 }); }); }
}
const bulb = (K, x, y, z) => K.paint({ d: .2 }).tube([[x, y + .16, z], [x, y + 1.1, z]], .008, DARK, 4).tube([[x, y + .17, z], [x, y + .1, z], [x, y, z]], [.04, .06, .17], 0xc9cfcf, 9).paint({ g: 3 }).tube([[x, y + .07, z], [x, y - .02, z]], .045, 0xfff1cf, 7, true);
const SEA = ['광어', '우럭', '아나고', '한치', '도다리', '농어', '멍게', '생굴', '고등어', '갈치', '바지락', '꼬막'];

const CATCH = ['mackerel', 'hairtail', 'clam', 'clam'], FISH = ['mackerel', 'croaker', 'bream', 'hairtail', 'squid', 'octopus', 'shrimp', 'oyster', 'scallop', 'abalone', 'squirt', 'bluecrab', 'salmon'];
const DRY = ['anchovy', 'laver', 'seaweed', 'pollack', 'jujube', 'walnut', 'drychilli', 'bean', 'redbean', 'anchovy'], GREEN = ['spinach', 'garlic', 'potato', 'onion', 'cucumber', 'radish', 'lettuce', 'carrot', 'mushroom', 'greenchilli'];

export function fishmonger(K, ink, i, no, q, name) {
  const live = i % 3 !== 1; let k = 0; if (live) { for (const x of [-1.45, 0, 1.45]) tank(K, ink, x, .18, 1.38, .82, .28, .36, rnd(i, x + 3), SEA[(i * 5 + k++) % 6]); for (const x of [-1.05, 1.05]) tank(K, ink, x, -.68, 2.0, .74, .72, .42, rnd(i, x + 9), SEA[(i * 5 + k++) % 6]); }
  else { // the ice table: steel, a yellow sheet hanging over the edge, boxes of fish on crushed ice
    K.paint({ d: .35 }).quad([[-2.1, .74, .55], [2.1, .74, .55], [2.1, .98, -.7], [-2.1, .98, -.7]], 0xc7a02c); K.sheet(24, 2, (u, v) => [(u - .5) * 4.2, .74 - v * (.2 + .05 * sin(u * 21)), .56 + v * .03 * sin(u * 60)], 0xc7a02c, { flip: true, back: true }); for (const x of [-2, 0, 2]) for (const z of [-.6, .42]) K.tube([[x, 0, z], [x, .8, z]], .025, STEEL, 5); K.block(0xaab1b3, 0, .22, -.1, 4, .03, 1.05, .008);
    for (let r = 0; r < 2; r++) for (let n = 0; n < 6; n++) { const x = -1.72 + n * .69, z = .28 - r * .6, y = .79 + r * .115, l = !r && n < 5 && n !== 2 ? CATCH[(i + (n > 2)) % 4] : FISH[floor(rnd(n + i * 7, r + 3) * FISH.length)]; K.paint({ d: .12 }).block(0xeef1ef, x, y, z, .64, .13, .52, .02, { top: 0xdfe9ec }); K.tray(l, x, y + .1, z, .58, .46, { tilt: .03, lit: .3 }); if (rnd(n, i + r) < .5) price(K, ink, x, y + .16, z + .2, rnd(n, r + 4)); }
    for (const x of [-1.2, .6]) K.paint({ d: .15 }).on(x, 1.45, -.5, 0, m => { m.quad([[-.3, 0, 0], [.3, 0, 0], [.3, .3, 0], [-.3, .3, 0]], 0xf6dc2e, { back: true }); m.text(ink, SEA[8 + (i + k++) % 4], 0, .15, .004, .25, 0xb3141c, { wide: .55 }); m.tube([[0, -.5, 0], [0, 0, 0]], .01, STEEL, 4); });
  }
  K.paint({ d: .5 }).tube([[1.9, 0, .95], [1.9, .52, .95]], [.2, .25], 0x2a62b0, 12).tube([[1.9, .5, .95], [1.9, .54, .95]], .26, 0x2a62b0, 12).paint({ d: 0, g: 0 }).block(0x31474d, 1.9, .4, .95, .3, .02, .3, .005); K.paint({ d: .3 }).block(0xaab1b3, 0, 0, -2.5, 4, .84, .6, .02).block(0xdfe4e4, -.9, .84, -2.5, .9, .05, .45, .01).block(0xeef1ef, .9, .84, -2.55, .66, .28, .46, .02).block(0xeef1ef, .92, 1.13, -2.55, .66, .28, .46, .02);
  // blue ribbed eaves leaning out over the counter, the board on it, clear bulbs on their wires
  const n = 88; K.paint({ d: .3, g: 2 }).sheet(n, 1, (u, v) => [(u - .5) * 4.5, 2.5 + v * .95, .85 - v * .75 + (Math.round(u * n) & 2 ? .035 : 0)], [0x5aa7cf, 0x4b93c4, 0x7bbbd8][i % 3]); K.quad([[-2.25, 2.5, .85], [-2.25, 2.5, .1], [2.25, 2.5, .1], [2.25, 2.5, .85]], 0x9fb9c4);
  fishBoard(K, ink, name, q, i); for (const x of [-1.5, -.1, 1.3]) bulb(K, x, 2.12, .5);
}

export function grocer(K, ink, i, no, q, name, green) {
  const W = green ? 0x2f7a4d : 0x8a6a45; K.paint({ d: .4 }); for (let r = 0; r < 3; r++) { K.block(green ? 0x3f8a5b : 0xa07c52, 0, 0, .32 - r * .42, 4.3, .4 + r * .2, .42, .012); for (let k = 0; k < 6; k++) { const x = -1.8 + k * .72, y = .4 + r * .2, z = .32 - r * .42, m = rnd(k + i * 7, r + (green ? 5 : 0));
      K.paint({ d: .25 }).block(green ? [0x2f8a5b, 0xb8372c, 0x2f5fa3][k % 3] : m < .5 ? 0xe9e6dc : 0xb99868, x, y, z, .64, .1, .38, .015); K.tray((green ? GREEN : DRY)[floor(m * 10)], x, y + .055, z, .61, .355, { tilt: .05, lit: .3, up: green ? 1.3 : 2.2 }); if (rnd(k, r + i) < .6) price(K, ink, x, y + .1, z + .19, rnd(k, r)); } }
  K.paint({ d: .3 }).block(0x9a7850, 0, 0, -2.7, 4.2, 2.3, .4, .01); for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) { const m = rnd(k, r * 3 + i); K.paint({ l: green ? (m < .5 ? L.carton : L.lettuce) : m < .75 ? L.dried : L.carton, d: .15 }).block(green ? 0xffffff : [0xffffff, 0xd9b37c, 0x5b6a50, 0xf4ead0][floor(m * 4)], -1.86 + k * .465, .3 + r * .52, -2.44, .4, .24 + m * .2, .24, .02); }
  if (!green) { K.paint({ d: .2 }).tube([[-2, 2.2, .3], [2, 2.2, .3]], .014, STEEL, 5, true); for (let k = 0; k < 9; k++) { const x = -1.8 + k * .45, l = .42 + rnd(k, i) * .2; K.paint({ l: L.dried, d: .1 }).sheet(3, 4, (u, v) => { const g = sin(v * PI) * .5 + .5; return [x + (u - .5) * .2 * g, 2.18 - v * l, .3 + .03 * sin(u * PI)]; }, [0xe6cf9c, 0xd8b06a, 0xb98a55][k % 3], { back: true, flip: true }); } }
  dryBoard(K, ink, name, q, i, green); K.paint({ g: 3, d: 0 }).tube([[-2.1, 2.54, .1], [2.1, 2.54, .1]], .018, 0xfff1d8, 5, true); 
}
/** the name of a lane on a board that hangs over it, to be read from both ends; the lane runs along the plan's s */
export function laneBoard(K, ink, word, col, tone, w = 1.9) { for (const a of [-.7, .7]) K.paint({ d: .1 }).tube([[a, .55, 0], [a, 1.6, 0]], .01, DARK, 4); K.paint({ d: .1, g: 2 }).block(tone, 0, 0, 0, w, .55, .05, .015); for (const b of [0, PI]) K.on(0, 0, 0, b, k => { k.quad([[-w / 2 + .04, .04, .027], [w / 2 - .04, .04, .027], [w / 2 - .04, .51, .027], [-w / 2 + .04, .51, .027]], col); k.text(ink, word, 0, .275, .032, .44, tone, { wide: w - .2 }); }); }
