// Water culture centre of Namgang dam: two storeys on the hill above the lake, open viewing terrace on the lake side (north).
// Plan, white rims, blue grey hipped roof, brown terrace and the white strip on the east come from an aerial view (viewed only).
// Heights, facade, doors, relief and terrace fittings are estimated.
import { addBox, addStrut, ribbon, tube, walls, curtain, fin, panels, plant, rect, bands, placedL, steps, lamp, GLASS, GLOW } from '../r7-a0/kit.mjs';

export const FRAME_OF = { x: 3.2, z: 5.7, ry: -.367 };
export const PLAN = { upper: [-13.1, 13.1, -7.35, 7.35], front: [-15.9, 18.2, -13.4, -7.35], east: [13.1, 18.2, -7.35, 5.4], west: [-15.9, -13.1, -7.35, -2.4] };
const STONE = 0xb7ad9c, DARK = 0x7d7a74, WHITE = 0xd8d6d0, FRAME = 0xbfc5c6, PANE = 0x587682, BLUE = 0x4d7f95, DECK = 0x8f7a63, low = -4;

export function waterMuseum(L0) {
  const L = placedL(L0, FRAME_OF), { b, d } = L, y0 = .1, T = 5.2, H = 10.2;
  // Upper box: stone sides, tall windows, blue wave relief on the west end.
  const U = rect(...PLAN.upper);
  walls(U, (e, i) => {
    panels(L, e, 0, e.len, low, H, STONE, { w: 2.35, h: 1.06, joint: 0x8b8374 }); fin(b, e, 0, e.len, low, .5, 0, .12, DARK); fin(b, e, -.1, e.len + .1, H - .55, H + .35, 0, .3, WHITE); const c = e.p(e.len / 2, 0, 1);
    if (c[2] < -8) { e.quad(b, 2.2, e.len - 2.2, T + .1, H - .7, .05, 0x5f8390, GLASS); curtain(L, e, 2.2, e.len - 2.2, T + .1, H - .7, { step: 1.55, rows: 3, depth: -.08, glass: 0x5f8390, frame: FRAME, major: 2, lit: (q, r) => r === 0 && q % 4 === 1, glow: 0xcfc09f }); return; }
    if (c[0] < -14) { e.quad(b, 4.6, 13.4, 1.6, 9.2, .04, BLUE); for (let k = 0; k < 8; k++) { const y = 2.1 + k * .92, p = Array.from({ length: 11 }, (_, j) => e.p(4.8 + j * .84, y + Math.sin(j * .9 + k * .55) * .24, .1)); ribbon(b, p, k % 3 ? .15 : .28, k % 2 ? 0xc2d2d6 : 0x9fbcc6); } for (const [a, q, u, v] of [[4.4, 13.6, 1.4, 1.62], [4.4, 13.6, 9.18, 9.4], [4.4, 4.62, 1.4, 9.4], [13.38, 13.6, 1.4, 9.4]]) e.bar(b, a, q, u, v, 0, .2, WHITE); return; }
    const n = Math.floor((e.len - 2) / 3.9); for (let k = 0; k < n; k++) { const s = (e.len - n * 3.9) / 2 + 1.2 + k * 3.9, lit = (k + i) % 3 === 1; for (const [u, v] of [[1.5, 4.3], [5.7, 9]]) { e.quad(b, s, s + 1.5, u, v, .03, lit && u < 5 ? 0x9fb0b0 : PANE, lit && u < 5 ? GLOW : GLASS); fin(b, e, s - .1, s + 1.6, u - .14, u, 0, .16, WHITE); for (const q of [s, s + .72, s + 1.42]) fin(d, e, q, q + .08, u, v, .03, .12, FRAME); fin(d, e, s - .1, s + 1.6, v, v + .1, 0, .16, WHITE); } }
  });
  // Hipped metal roof inside a white rim.
  { const [x0, x1, z0, z1] = [-13.2, 13.2, -7.45, 7.45], y = H + .3, r = H + 2.7, A = [-6.4, r, 0], B = [6.4, r, 0], C = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], R = [0x66757c, 0x6f7f86, 0x74858c, 0x6f7f86];
    b.pushQuad(0, C[1], C[0], A, B, R[0], [0, 1, 0]); b.pushQuad(0, C[3], C[2], B, A, R[2], [0, 1, 0]); b.pushTri(0, C[2], C[1], B, R[1], [0, 1, 0]); b.pushTri(0, C[0], C[3], A, R[3], [0, 1, 0]);
    for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4]; addStrut(b, p, q, .34, WHITE); addStrut(b, [p[0], p[1] + .04, p[2]], i === 0 || i === 3 ? A : B, .12, 0x8d9a9e); } addStrut(b, A, B, .16, 0x8d9a9e);
    for (const s of [-1, 1]) for (let k = 1; k < 20; k++) { const x = -13.2 + k * 1.32, t = Math.min(1, (13.2 - Math.abs(x)) / 6.8); tube(d, [[x, y + .04, s * 7.4], [x, y + .04 + (r - y) * t, s * 7.45 * (1 - t)]], .035, 0x59666b, { sides: 3 }); } }
  // Lower storey: glazed entrance front to the forecourt, stone ends, terrace on its roof.
  const ring = [[-15.9, -13.4], [18.2, -13.4], [18.2, 5.4], [13.1, 5.4], [13.1, -7.35], [-13.1, -7.35], [-13.1, -2.4], [-15.9, -2.4]];
  walls(ring, (e, i) => { if (i === 3 || i === 4 || i === 5) return; e.quad(b, 0, e.len, low, y0 + .5, .05, DARK);
    if (i) bands(L, e, { y0, floors: 1, h: T - y0 - .3, low: y0, bay: 3.2, band: 1.7, wall: WHITE, pier: STONE, pierW: 1.1, out: .18, glass: PANE, frame: FRAME, mull: 2, lit: (c, f) => (c + i) % 4 === 1 });
    else { for (const [s, q] of [[0, 9.2], [22.4, e.len]]) bands(L, e, { s0: s, s1: q, y0, floors: 1, h: T - y0 - .3, low: y0, bay: 3.05, band: 1.5, wall: WHITE, pier: STONE, pierW: .8, out: .18, glass: PANE, frame: FRAME, mull: 2, lit: (c, f) => c % 3 === 1 }); curtain(L, e, 9.2, 22.4, y0, T - .6, { step: 1.65, rows: 3, depth: .05, glass: 0x5f8390, frame: FRAME, major: 2, lit: (c, r) => r === 0 && (c === 3 || c === 4) || r === 1 && c % 3 === 0, glow: 0xcfc09f }); }
    fin(b, e, -.1, e.len + .1, T - .5, T + .9, -.05, .25, WHITE); e.quad(b, 0, e.len, T, T + .9, -.1, 0xc6c3bb); b.pushQuad(0, e.p(0, T + .9, -.1), e.p(0, T + .9, .25), e.p(e.len, T + .9, .25), e.p(e.len, T + .9, -.1), WHITE, [0, 1, 0]); e.bar(d, 0, e.len, T + 1.1, T + 1.16, 0, .06, FRAME); for (let s = .4; s < e.len; s += 1.7) e.bar(d, s, s + .05, T + .9, T + 1.1, 0, .06, FRAME); });
  addBox(b, -15.9, 18.2, T - .1, T, -13.4, -7.35, DECK, 0); addBox(b, -15.9, -13.1, T - .1, T, -7.35, -2.4, DECK); addBox(b, 13.1, 18.2, T - .1, T + .35, -10, 5.4, WHITE);
  for (let k = 1; k < 23; k++) addBox(d, -15.9 + k * 1.26, -15.86 + k * 1.26, T, T + .012, -13.2, -7.4, 0x6d5843);
  // Viewing scopes, benches, planters on the terrace.
  for (const x of [-9, -1, 7]) { tube(d, [[x, T, -12.5], [x, T + 1.2, -12.5]], .07, DARK); tube(d, [[x, T + 1.3, -12.2], [x, T + 1.42, -12.95]], .12, BLUE); }
  for (const x of [-5, 3, 10]) { addBox(b, x - 1, x + 1, T + .38, T + .46, -9.4, -8.9, 0xa4886a, 0, { bottom: true }); for (const s of [-.8, .8]) addBox(d, x + s - .06, x + s + .06, T, T + .38, -9.35, -8.95, DARK); }
  addBox(b, -11.9, -9.7, T, T + .9, -10.6, -9, 0xc9ccc8); plant(L, 15.6, -2.6, T + .35, 2.4, 3, 1.1);
  // Entrance canopy, doors, steps to the brick forecourt, blank sign.
  addBox(b, -5.4, 5.8, 3.3, 3.7, -17.4, -13.3, WHITE, 0, { bottom: true }); for (const x of [-4.9, 5.3]) addBox(b, x - .15, x + .15, -2.4, 3.3, -17, -16.7, FRAME); addBox(b, -1.4, 1.8, y0, 2.7, -13.75, -13.5, 0xe0d0ac, GLOW); for (const x of [-1.4, -.6, .2, 1, 1.8]) addBox(d, x - .05, x + .05, y0, 2.8, -13.85, -13.74, FRAME); lamp(L, .2, 3.26, -15.4, 5, .08, .3);
  addBox(b, -5.8, 6.2, low, y0, -17.4, -13.4, 0xaca79c); { const S = placedL(L, { x: .2, z: -17.4, ry: Math.PI }); steps(S.b, -6, 6, 0, y0, 8, 1, 0xb1aca0, .34, .2); }
  addBox(b, -5, 5.4, 3.75, 4.45, -17.3, -17.15, 0x4b5a60);
  // Blue canopy and small store on the west side.
  addBox(b, -18.6, -16.2, 2.2, 2.35, -5.5, -2.2, 0x7d9fc0, 0, { bottom: true }); for (const z of [-5.2, -2.5]) addBox(b, -18.4, -18.26, low, 2.2, z - .07, z + .07, FRAME);
}
