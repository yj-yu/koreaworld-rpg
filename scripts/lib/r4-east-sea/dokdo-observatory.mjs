// Dokdo observatory, upper cable car station on Manghyangbong above Dodong, Ulleungdo. Published: line 488 m long
// (https://www.ktriptips.com/kor/tourspot/128825), cabins repainted orange in 2026
// (https://www.segye.com/newsView/20260602514778). Bearing: OpenStreetMap footprint (ODbL).
// Valley front with its tall two lane portal, middle pier, three windows above, blank tan walls and the lower wing on the left:
// visitor photo https://tong.visitkorea.or.kr/cms/resource/80/3575380_image2_1.jpg (viewed only).
// Roof outline, the step of the portal, skylight strip and the brown deck: aerial view (viewed only).
// Estimated: storey heights, the ridge side front, inner dock, pylon, cabin shape.
import { createLeveled, addBox, addPolyFrustum, addStrut, surface, tube, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, win, rail, south, north, east, west, plate, lamp } from './common.mjs';

const W = 0xd2d0c9, CON = 0xa5a39b, DARK = 0x7d7c76, G = 0x4a6673, F = 0x5f6a6e, WOOD = 0x96745a, WOOD2 = 0x7b5e49, ST = 0x7f898d, ORG = 0xc9742c;
export const FRAME = { ry: -.7725 };
const LANES = [1.65, 6.45], TAN = 0xbdb194, TAN2 = 0xa99d82, IN = 0x858d8a;

function cabin(L, x, y, z) {
  const { b, d } = L, w = 1.15, l = 1.75;
  addBox(b, x - l, x + l, y, y + .85, z - w, z + w, ORG); addBox(b, x - l + .06, x + l - .06, y + .85, y + 1.85, z - w + .06, z + w - .06, G, GLASS);
  addBox(b, x - l, x + l, y + 1.85, y + 2.15, z - w, z + w, 0xd2cfc6); addBox(b, x - l * .8, x + l * .8, y + 2.15, y + 2.25, z - w * .8, z + w * .8, ST);
  for (const q of [-l + .06, -.6, .6, l - .06]) for (const s of [-1, 1]) addBox(b, x + q - .06, x + q + .06, y + .85, y + 1.85, z + s * (w - .05) - .04, z + s * (w - .05) + .04, ORG);
  for (const s of [-1, 1]) { ribbon(d, [[x - .02, y + .1, z + s * (w + .01)], [x - .02, y + 1.8, z + s * (w + .01)]], .03, 0x6b3f1b, { across: [1, 0, 0] }); ribbon(d, [[x - l, y + .45, z + s * (w + .012)], [x + l, y + .45, z + s * (w + .012)]], .12, 0xd8d2c2); }
  addStrut(b, [x, y + 2.2, z], [x + .35, y + 3.05, z + .15], .08, ST); addStrut(b, [x + .35, y + 3.05, z + .15], [x, y + 3.45, z], .08, ST); addBox(b, x - 1, x + 1, y + 3.36, y + 3.6, z - .1, z + .1, 0x4e575b);
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .72 }, emissive: [1, .87, .64], seed: 12 }), { b, d } = L;
  place(L, FRAME, () => {
    // Main block, the portal in front of it toward the valley, and a lower wing on the north side.
    const X0 = -6.5, X1 = 14.1, Z0 = -.8, Z1 = 12.9, ZW = -5.9, P0 = -10.1, PZ0 = -.7, PZ1 = 8.8, F0 = 5.2, HL = 12.2, HR = 15.6, HW = 12.4, B = -9;
    const wall = (e, y0, y1, hex = TAN) => { e.quad(b, 0, e.len, y0, y1, 0, hex);
      for (let y = Math.ceil(y0 / 1.75) * 1.75; y < y1 - .3; y += 1.75) e.quad(d, 0, e.len, y, y + .03, .012, TAN2);
      for (let v = 2.6; v < e.len - .5; v += 2.6) e.quad(d, v, v + .03, y0, y1, .012, TAN2);
      e.quad(b, 0, e.len, B, B + 6.5, .02, 0x8f8a7c); };
    wall(south(X0, X1, Z1), B, HR); wall(north(X0, X1, Z0), HW, HR); wall(east(Z0, Z1, X1), B, HR); wall(west(PZ1, Z1, X0), B, HR);
    wall(north(X0, X1, ZW), B, HW); wall(east(ZW, Z0, X1), B, HW); wall(west(ZW, Z0, X0), B, HW);
    wall(south(P0, X0, PZ1), B, HR); wall(north(P0, X0, PZ0), B, HR);
    // Portal front: base, two side frames, middle pier, a lintel and the storey above with three windows.
    const w = west(PZ0, PZ1, P0), WL = w.len, FR = 0xccc6b7;
    w.quad(b, 0, WL, B, F0, 0, TAN); w.quad(b, 0, WL, HL, HR, 0, TAN); w.quad(b, 0, WL, HL - .05, HL + .35, .06, FR);
    for (const [q, t] of [[0, .5], [WL / 2 - .62, 1.24], [WL - .5, .5]]) { w.quad(b, q, q + t, F0 - 1.6, HL, .06, FR); for (const [u, m] of [[q, -1], [q + t, 1]]) b.pushQuad(0, w.p(u, F0, .06), w.p(u, HL, .06), w.p(u, HL, -.8), w.p(u, F0, -.8), 0xb3ad9f, [w.dx * m, 0, w.dz * m]); }
    for (const [q, ww, lit] of [[1.2, 1.15, 0], [3.1, 3.5, 1], [7.4, 1.25, 0]]) win(L, w, q, HL + 1.05, ww, 1.6, { bars: [ww > 2 ? 3 : 1, 0], frame: 0x5b6467, glass: 0x4a5c66, glow: !!lit, sill: FR });
    for (const q of [2.2, 4.6]) w.bar(b, q, q + .4, HL + .5, HL + .72, .05, .35, 0x5a5f60);
    // Tall dock behind the portal: rear wall with a gallery, windows and doors, side walls, floor and ceiling.
    const D = X0 + 1.2, inn = (z, m) => b.pushQuad(0, [P0, F0, z], [P0, HL, z], [D, HL, z], [D, F0, z], 0x929893, [0, 0, m]);
    inn(PZ0 + .02, 1); inn(PZ1 - .02, -1);
    b.pushQuad(0, [D, F0, PZ0], [D, HL, PZ0], [D, HL, PZ1], [D, F0, PZ1], IN, [-1, 0, 0]);
    b.pushQuad(0, [P0, F0, PZ0], [D, F0, PZ0], [D, F0, PZ1], [P0, F0, PZ1], 0x8d8c86, [0, 1, 0]); b.pushQuad(0, [P0, HL, PZ0], [D, HL, PZ0], [D, HL, PZ1], [P0, HL, PZ1], 0x9b9c95, [0, -1, 0]);
    const rear = west(PZ0, PZ1, D); plate(b, D - 1.3, D, F0 + 3.5, F0 + 3.72, PZ0, PZ1, 0xa7a79d); rail(L, [[D - 1.25, F0 + 3.72, PZ0 + .1], [D - 1.25, F0 + 3.72, PZ1 - .1]], { h: 1, hex: 0xb6b9b4, gap: 2.2 });
    for (const q of [1.7, 6.3]) { rear.quad(b, q, q + 1.5, F0 + 4.2, F0 + 5.9, .03, 0x59666b); rear.quad(b, q + .3, q + 1.5, F0 + .05, F0 + 2.3, .03, 0x8a8468, GLOW); rear.quad(b, q + .86, q + .94, F0 + .05, F0 + 2.3, .05, 0x59666b); }
    for (const z of LANES) { // dock slots, guide rails, sheaves and lamps
      for (const m of [-1, 1]) addBox(b, P0 - 1.5, D - 1.4, F0 + .02, F0 + .45, z + m * 1.42 - .1, z + m * 1.42 + .1, 0xa8783c);
      const c = [D - 1.1, HL - 1.5, z]; tube(b, Array.from({ length: 12 }, (_, i) => [c[0] + Math.cos(i / 6 * Math.PI) * .9, c[1] + Math.sin(i / 6 * Math.PI) * .9, z]), .1, 0x4e575b, { sides: 4, closed: true });
      addBox(b, c[0] - .1, c[0] + .1, c[1], HL, z - .3, z - .14, ST); lamp(b, P0 + 1.4, HL - .1, z, 0xd8cfae, .28);
      addBox(b, P0 - 1.6, P0, F0 - .25, F0 + .02, z - 1.6, z + 1.6, CON);
      for (const y of [F0 - 1.1, F0 - 2.2]) addStrut(b, [P0, y - 1, z], [P0 - 1.4, F0 - .3, z + (y > F0 - 1.5 ? 1.2 : -1.2)], .09, 0x9a4a34);
    }
    // Wing: strip windows under its roof and one row lower down.
    { const e = west(ZW, Z0, X0); e.quad(b, .3, e.len - .1, HW - 1.75, HW - .55, .04, 0x5b6467); e.quad(b, .38, e.len - .18, HW - 1.67, HW - .63, .06, G, GLASS); for (let k = 1; k < 4; k++) e.quad(b, e.len * k / 4 - .04, e.len * k / 4 + .04, HW - 1.7, HW - .6, .08, 0x5b6467); win(L, e, .7, 6.1, 3.4, 1.5, { bars: [2, 0], frame: 0x5b6467, glass: G }); }
    const nw = north(X0, X1, ZW); nw.quad(b, .6, nw.len - .6, HW - 1.75, HW - .55, .04, 0x5b6467); nw.quad(b, .7, nw.len - .7, HW - 1.67, HW - .63, .06, G, GLASS); for (let k = 1; k < 11; k++) nw.quad(k % 2 ? d : b, nw.len * k / 11 - .04, nw.len * k / 11 + .04, HW - 1.7, HW - .6, .08, 0x5b6467);
    for (const v of [3, 9, 15]) win(L, nw, v, 6.2, 2.8, 1.6, { bars: [1, 0], frame: 0x5b6467, glass: G, glow: v === 9 });
    // South west side: blank near the valley, windows toward the ridge.
    { const e = south(X0, X1, Z1); for (const v of [10.5, 15.5]) for (const y of [6.3, 11.6]) win(L, e, v, y, 3.4, 1.8, { bars: [2, 0], frame: 0x5b6467, glass: G, glow: v > 11 && y < 7 }); e.quad(b, 5.2, 5.32, -2, HR - .3, .07, 0x9b9788); e.quad(b, 12, 14.2, 1.6, 3.2, .03, DARK); }
    // Ridge front: glazed hall on two floors opening on the deck.
    { const e = east(Z0, Z1, X1), n = 7; for (const [y0, y1] of [[F0 + .15, F0 + 3], [F0 + 4.6, F0 + 7.6]]) { e.quad(b, .9, e.len - .9, y0, y1, .03, 0x5b6467); e.quad(b, 1, e.len - 1, y0 + .1, y1 - .1, .05, G, GLASS); for (let k = 1; k < n; k++) { const v = 1 + (e.len - 2) * k / n; e.quad(b, v - .05, v + .05, y0, y1, .08, 0x5b6467); } e.quad(b, 1 + (e.len - 2) * 3 / n + .1, 1 + (e.len - 2) * 5 / n - .1, y0 + .15, y1 - .5, .065, 0x7c765d, GLOW); }
      e.bar(b, 4.4, 10, F0 + 3.25, F0 + 3.5, 0, 2, W); win(L, east(ZW, Z0, X1), 1.2, F0 + 1, 2.6, 1.7, { bars: [1, 0], frame: 0x5b6467, glass: G }); }
    // White membrane roofs with a slim dark coping, seams and the bowed skylight along the wing.
    const roof = (x0, x1, z0, z1, y) => { plate(b, x0 - .22, x1 + .22, y - .02, y + .3, z0 - .22, z1 + .22, 0x7b776d); b.pushQuad(0, [x0, y + .32, z0], [x1, y + .32, z0], [x1, y + .32, z1], [x0, y + .32, z1], 0xdcdbd5, [0, 1, 0]); for (let x = x0 + 1.6; x < x1 - .5; x += 1.6) d.pushQuad(0, [x, y + .333, z0], [x + .05, y + .333, z0], [x + .05, y + .333, z1], [x, y + .333, z1], 0xc3c3bd, [0, 1, 0]); };
    roof(X0, X1, Z0, Z1, HR); roof(P0, X0 + .25, PZ0, PZ1, HR - .03); roof(X0, X1, ZW, Z0 - .25, HW);
    const sky = t => [-3.4 + 16.4 * t, -2.3 - 1 * (1 - (2 * t - 1) ** 2)], n = 8, RY = HW + .32;
    for (let k = 0; k < n; k++) { const [x0, z0] = sky(k / n), [x1, z1] = sky((k + 1) / n), y1 = RY + .8; b.pushQuad(GLASS, [x0, RY + .1, z0 - .9], [x1, RY + .1, z1 - .9], [x1, y1, z1 + .4], [x0, y1, z0 + .4], G, [0, 1, -.8]); b.pushQuad(0, [x0, RY, z0 + .4], [x1, RY, z1 + .4], [x1, y1, z1 + .4], [x0, y1, z0 + .4], 0xc9c8c1, [0, 0, 1]); ribbon(d, [[x0, RY + .13, z0 - .9], [x0, y1 + .03, z0 + .4]], .09, 0x5b6467, { across: [1, 0, 0] }); }
    for (const t of [0, 1]) { const [x, z] = sky(t); b.pushTri(0, [x, RY, z - .9], [x, RY + .8, z + .4], [x, RY, z + .4], 0xc9c8c1, [t * 2 - 1, 0, 0]); }
    addBox(b, -4.6, -2.8, HR + .3, HR + 1.3, 3.8, 5.6, 0x59666b); addBox(b, 8.4, 10.6, HR + .3, HR + 1.4, 9.2, 11, 0xb9bcb8); addStrut(b, [-5.8, HR, 12.2], [-5.8, HR + 4, 12.2], .06, ST);
    // Brown deck across the whole ridge end, on posts, with telescopes, benches and a map board.
    const y = F0 + .05, [x0, x1, z0, z1] = [X1, X1 + 7.8, -7.6, 16];
    plate(b, x0, x1, y - .22, y, z0, z1, WOOD); for (let z = z0 + .3; z < z1; z += .5) d.pushQuad(0, [x0, y + .012, z], [x1, y + .012, z], [x1, y + .012, z + .04], [x0, y + .012, z + .04], WOOD2, [0, 1, 0]);
    for (let k = 1; k <= 3; k++) for (const z of [z0 + .3, 0, 8, z1 - .3]) addPolyFrustum(b, { cx: x0 + (x1 - x0) * k / 3 - .3, cz: z, y0: -4, y1: y - .2, r0: .12, r1: .12, sides: 5, hex: ST, capTop: false });
    rail(L, [[x0 + .1, y, z0 + .06], [x1 - .06, y, z0 + .06], [x1 - .06, y, z1 - .06], [x0 + .1, y, z1 - .06]], { hex: WOOD, wide: .1, post: .1 });
    for (const z of [-5.6, -2.4, 6, 13.6]) scope(L, x1 - 1, y, z);
    addBox(b, x0 + 3, x0 + 5.6, y + .7, y + 1.1, z0 + .25, z0 + .5, 0x4f6673); for (const q of [3.2, 5.3]) addBox(b, x0 + q, x0 + q + .1, y, y + .7, z0 + .3, z0 + .42, ST);
    for (const z of [1.5, 9]) { plate(b, x0 + 3.4, x0 + 3.9, y + .4, y + .48, z, z + 1.9, WOOD2); for (const u of [.1, 1.6]) addBox(b, x0 + 3.45, x0 + 3.85, y, y + .4, z + u, z + u + .12, ST); }
    // Line: track and haul ropes to a pylon on the slope, one cabin coming in.
    const P = [-34, 4.05], yt = 7, rope = (z, u) => [[-6.4, 11.4], [-10.6, 11.2], [-17, 9.6], [-25, 7.9], [P[0], yt]].map(([x, y]) => [x, y + u, z]);
    for (const z of LANES) for (const [q, u, r] of [[-.25, 0, .09], [.25, 0, .09], [0, -.5, .05]]) { ribbon(b, rope(z + q, u), r, 0x464d50); ribbon(d, rope(z + q, u), r, 0x464d50, { across: [0, 0, 1] }); }
    cabin(L, -18, 5.9, LANES[1]); cabin(L, -9.2, 7.3, LANES[0]);
    for (const m of [-1, 1]) addStrut(b, [P[0], -19.8, P[1] + m * 3.9], [P[0], yt - .3, P[1] + m * 2.4], .32, ST, 0);
    for (const [y0, z] of [[-14, 3.4], [-7, 3], [-1, 2.6]]) addStrut(b, [P[0], y0, P[1] - z], [P[0], y0 + 5.6, P[1] + z - .2], .12, ST);
    addBox(b, P[0] - .4, P[0] + .4, yt - .5, yt - .1, P[1] - 3.6, P[1] + 3.6, 0x6c777b); for (const z of LANES) addBox(b, P[0] - 1.5, P[0] + 1.5, yt - .12, yt + .02, z - .35, z + .35, 0x4e575b);
  });
  return L;
}
function scope({ b, d }, x, y, z) {
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 1.15, r0: .11, r1: .07, sides: 6, hex: 0x59666b });
  addBox(b, x - .3, x + .28, y + 1.15, y + 1.45, z - .14, z + .14, 0x3f6076); addBox(d, x - .3, x + .3, y, y + .05, z - .3, z + .3, 0x7f898d);
}
