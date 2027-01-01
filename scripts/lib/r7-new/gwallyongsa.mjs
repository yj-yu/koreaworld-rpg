// Gwallyongsa, Changnyeong: main hall (Treasure 212) with props under its corner eaves, two side halls, Wonumgak, bell pavilion.
// Places and roof outlines from an aerial view, forms and colours compared with public tourism photographs.
// Known: main hall three by three bays, hip and gable roof, multi brackets. Estimated: bay widths, heights, terraces.
import { addBox, addPolyFrustum, addStoneLantern, createLeveled } from '../leveled-kit.mjs';
import { place, boxPts, tone, frame, gable, stoneBase, outEdges, balustrade } from './hanok.mjs';
import { hall, stairs, rubbleTerrace, P } from './temple.mjs';

const M = { x: 0, y: 0, z: -4, ry: .03 }, W = { x: -12.2, y: .9, z: -5.2, ry: .04 }, E_ = { x: 13, y: 1.5, z: -9.2, ry: .07 }, S = { x: -.6, y: 0, z: 19.9, ry: -.02 }, B = { x: 10, y: 0, z: 32.2, ry: .02 };
export const SITE = { lat: 35.531946, lon: 128.553455, near: 800, dem: 386.9, name: '창녕 관룡사', nameEn: 'Gwallyongsa Temple, Changnyeong', gu: '경남 창녕군',
  notes: 'Places and roof outlines follow an aerial view; forms and colours were compared with public tourism photographs. Main hall of three by three bays with a hip and gable roof. Bay widths, heights, terraces and retaining walls are estimated.',
  note: '관룡사 대웅전의 추녀를 받친 활주와 겹겹의 공포, 양옆 작은 전각과 앞쪽 원음각, 산비탈 끝의 종루를 옮겼습니다.' };
export const POLY = [[-18.5, -11], [-9, -14.5], [7, -15], [18.5, -16.5], [19.5, -3], [14.8, 4], [14.8, 22], [17.5, 24.5], [17.5, 40.5], [2.5, 40.5], [2.5, 29.5], [-14.5, 28.5], [-14.5, 2], [-18.5, -.5]];

const OLD = { ...P, post: 0x6e4235, green: 0x5d7365, greenDark: 0x47564c, blue: 0x55696b, red: 0x6d463a, ochre: 0xa07c4c, cream: 0xd6cfba, door: 0x567a6f, paper: 0xa9b7ab, soffit: 0x5f5a4b, rafter: 0x53483c, board: 0x7a4a3c };
const TEAL = { ...P, post: 0x74392f, door: 0x4d7d74, paper: 0x7fa79c, green: 0x4a7a68 };
const YARD = 0xcbb48e, ROCK = 0x99907f;

/** Painted beam and bracket heads under a small gable or hall roof. */
function band({ b, d }, X, Z, y0, y1) {
  outEdges(-X, X, -Z, Z).forEach((e, i) => { if (i % 2) return; e.quad(b, 0, e.len, y0, y1, .04, 0x5f7a69); e.quad(b, 0, e.len, y0, y0 + .22, .07, 0x3f6a5c);
    const n = Math.round(e.len / 2.3); for (let k = 0; k <= n; k++) { const s = e.len * k / n; e.bar(i ? d : b, s - .14, s + .14, y0 + .15, y1 - .3, .04, .28, k % 2 ? 0x8a4a3b : 0xa07c4c); } });
}
/** Written pillar boards, white on dark. */
const boards = ({ b, d }, xs, z, y0, y1) => { for (const x of xs) { addBox(b, x - .15, x + .15, y0, y1, z, z + .05, 0x2b2927); for (let y = y0 + .15; y < y1 - .2; y += .7) d.pushQuad(0, [x - .07, y, z + .06], [x + .07, y, z + .06], [x + .07, y + .45, z + .06], [x - .07, y + .45, z + .06], 0xcfc9b8, [0, 0, 1]); } };
const shrub = ({ b }, x, z, y, r, h, hex) => { addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + h * .55, r0: r * .75, r1: r, sides: 5, hex: tone(hex, .85), capTop: false, capBot: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h * .55, y1: y + h, r0: r, r1: r * .45, sides: 5, hex }); };

/** Small three bay side hall with a tiled gable roof. */
function sideHall(L, open) {
  const { b } = L, xs = [-3.6, -1.25, 1.25, 3.6], zs = [-2.1, 1.7];
  stoneBase(L, -4.6, 4.6, -3, 2.9, -2.6, .5);
  frame(L, { xs, zs, y0: .5, y1: 3.2, r: .17, wood: 0x7c4632, sides: { front: 'door', back: 'wall', left: 'wall', right: 'wall' }, opt: { paper: TEAL.paper, plaster: 0xd8cba6, leaves: 2 } });
  band(L, 3.6, 1.95, 3.2, 3.75); gable(L, { X: 4.75, Z: 3.75, y: 3.35, h: 1.95, wx: 3.6, wz: 2.1, nu: 2, gap: .95 });
  addBox(b, -.7, .7, 3, 3.5, 2.1, 2.2, P.plaque); boards(L, xs, 1.88, .95, 2.9);
  if (open) { addBox(b, -1, 1, .75, 2.75, 1.68, 1.76, 0x2a201a); for (const s of [-1, 1]) addBox(b, s * 1.1 - .04, s * 1.1 + .04, .75, 2.75, 1.75, 2.75, 0xd9dde0); }
  stairs(L, -1, 1, 2.96, 3.9, -.5, .5);
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .84 } }), { b, d } = L;
  // court held up on the valley side
  rubbleTerrace(L, -13.5, 14, 1, 28.2, -7.5, 0, { faces: [0, 1], course: .8, len: 2.8, hex: ROCK, floor: YARD }); rubbleTerrace(L, 3.6, 16.6, 28, 39.8, -9, -.05, { faces: [0, 1, 3], course: .8, len: 2.8, hex: ROCK, floor: YARD, seed: 7 });
  place(L, M, () => { // main hall on a planted stone terrace
    const fy = 1.75; rubbleTerrace(L, -7.2, 7.4, -9, 7.4, -3, 1.45, { faces: [0, 1, 3], course: .5, len: 1.5, hex: 0x8a8578, floor: 0xb4a685 }); stoneBase(L, -6, 6, -6, 6, .6, fy);
    stairs(L, -.8, .8, 7.46, 9.3, 0, 1.45, { hex: 0x9b968a });
    hall(L, { xs: [-4.9, -1.9, 1.9, 4.9], zs: [-4.7, -1.7, 1.7, 4.7], y0: fy, colH: 3.5, br: 1.3, over: 2.95, rise: 3.7, kind: 'paljak', g: .5, pal: OLD, per: 1.2, out: 1.15, lift: .75, gap: .78, raf: 1.9, leaves: 4, lattice: 'plain', sides: { front: 'door', right: ['window', 'wall', 'wall'], left: ['wall', 'wall', 'window'], back: 'wall' }, plaque: 1.9, r: .27, nu: 6, ridgeH: .5, ornament: .6 });
    boards(L, [-4.9, -1.9, 1.9, 4.9], 4.98, fy + .5, fy + 2.9);
    for (const x of [-6.9, 6.9]) for (const z of [-6.7, 6.7]) { addPolyFrustum(b, { cx: x, cz: z, y0: 1.4, y1: 6.55, r0: .1, r1: .09, sides: 6, hex: 0x7a3f33, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: 1.2, y1: 1.85, r0: .2, r1: .15, sides: 6, hex: 0xb3ada0 }); }
    for (const [x, z, r, h] of [[-4.4, 8.2, 1.1, 1.7], [4.2, 8.1, 1.1, 1.8], [-6.2, 7.9, .7, 1.2], [6, 7.9, .8, 1.5], [-2.3, 8.3, .7, 1], [2.3, 8.4, .6, .9]]) shrub(L, x, z, -.1, r, h, r > 1 ? 0x55703a : 0x466339);
  });
  for (const x of [-5.6, 5.8]) addStoneLantern(b, { x, y: 0, z: 6.6, scale: .9 });
  place(L, W, () => sideHall(L, false)); place(L, E_, () => sideHall(L, true));
  place(L, S, () => { // Wonumgak, its boarded side to the court
    stoneBase(L, -5.6, 5.6, -4.6, 4.8, -4, .3); addBox(b, -5.3, 5.3, .3, .62, -4.2, 4.2, 0x8a5b42); addBox(b, -2, 2, 0, .45, -5.7, -4.2, 0x94694c); addBox(d, -5.4, 5.4, .55, .72, -4.3, 4.3, 0x4d7d70);
    hall(L, { xs: [-4.9, -1.9, 1.9, 4.9], zs: [-3.6, 0, 3.6], y0: .6, colH: 3, br: .55, over: 2.05, rise: 3, kind: 'paljak', g: .5, pal: TEAL, per: 3.3, out: .5, lift: .55, gap: 1.15, raf: 4, round: 5, leaves: 4, lattice: 'plain', sides: { front: 'door', back: ['wall', 'door', 'wall'], left: 'window', right: 'window' }, plaque: 0, r: .2, nu: 4, ridgeH: .45, ornament: .5 });
    addBox(b, -.9, .9, 3.35, 4.05, -4.35, -4.2, P.plaque); addBox(b, -1, 1, 3.25, 3.35, -4.38, -4.18, OLD.red); addBox(d, -.55, .55, 3.5, 3.9, -4.37, -4.36, 0xc9b27a); for (const x of [-3.4, 3.4]) addBox(b, x - 1.15, x + 1.15, 1.25, 3, -3.75, -3.66, 0xd9d3c4);
    place(L, { ry: Math.PI }, () => boards(L, [-4.9, -1.9, 1.9, 4.9], 3.82, 1, 3));
  });
  place(L, B, () => { // open bell pavilion on the edge
    stoneBase(L, -4.7, 4.7, -4.4, 4.4, -2, .35); addBox(b, -4.5, 4.5, .35, .7, -4.2, 4.2, 0x7b4a38);
    hall(L, { xs: [-3.6, 0, 3.6], zs: [-3.3, 0, 3.3], y0: .7, colH: 3, br: .55, over: 2.2, rise: 2.9, kind: 'paljak', g: .5, pal: TEAL, per: 3.3, out: .5, lift: .6, gap: 1.15, raf: 4, round: 5, sides: { front: 'open', back: 'open', left: 'open', right: 'open' }, plaque: 0, r: .19, nu: 4, ridgeH: .42, ornament: .5 });
    const r = 4.35, q = 4.05, y = .7; balustrade(L, [[-1.2, y, -q], [-r, y, -q], [-r, y, q], [r, y, q], [r, y, -q], [1.2, y, -q]], { h: .85, wood: 0x7a3f33, gap: 1.2 });
    const c = (y0, y1, r0, r1, h = 0x46514b) => addPolyFrustum(b, { cx: -1.7, cz: .4, y0, y1, r0, r1, sides: 7, hex: h }); c(1.2, 1.35, .62, .62, 0x586359); c(1.35, 2.4, .6, .5); c(2.4, 2.65, .5, .25); c(2.65, 3.7, .05, .05); addPolyFrustum(b, { cx: 1.8, cz: .4, y0: 1.5, y1: 2.7, r0: .55, r1: .55, sides: 7, hex: 0x7c4a36 });
  });
  for (let i = 0; i < 9; i++) b.pushQuad(0, [6.6 + (i % 2) * .2, .02, 9.4 + i * 2], [7.5, .02, 9.3 + i * 2], [7.6, .02, 9.9 + i * 2], [6.7, .02, 10 + i * 2], 0xb9b2a3, [0, 1, 0]);
  return L;
}
export const COLL = () => [{ pts: boxPts(M, -7.2, 7.4, -9, 7.4), h: 1.45 }, { pts: boxPts(M, -5, 5, -4.8, 4.8), h: 9 }, { pts: boxPts(W, -4.6, 4.6, -3, 2.9), h: 5.5 }, { pts: boxPts(E_, -4.6, 4.6, -3, 2.9), h: 6 }, { pts: boxPts(S, -5.1, 5.1, -4, 4), h: 6 }, { pts: boxPts(B, -4.5, 4.5, -4.2, 4.2), h: .7 }];
