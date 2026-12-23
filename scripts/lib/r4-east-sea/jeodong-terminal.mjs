// Jeodong passenger terminal, Ulleungdo. Plan 39.5 x 26 m, bearing and 9.5 m height: OpenStreetMap footprint
// on the wharf south of the harbour (ODbL). Estimated: two storeys, fronts, canopy, colours,
// lettering. The flat pale roof with its slatted light well follows aerial imagery (viewed only). The hill rises behind it, so the rear ground floor is a blank retaining wall.
import { createLeveled, addBox, addPolyFrustum, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, win, south, north, east, west, plate, write, lamp } from './common.mjs';

const W = 0xd3d2cc, SH = 0xb0b2af, CON = 0x9f9d95, G = 0x47616e, F = 0xbfc4c4, NAVY = 0x36566b, ST = 0x7f898d;
export const FRAME = { ry: -.2689 };
const X = 19.75, Z0 = -11, Z1 = 13, T = X, H1 = 4.4, H2 = 9.1;

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .66 }, emissive: [1, .87, .64], seed: 11 }), { b, d } = L;
  place(L, FRAME, () => {
    // Quay plinth with a step along the front.
    plate(b, -X, X, -5, .15, -12.6, Z1, CON, false);
    // Ground floor: glazed waiting hall behind columns, freight bay at the west end.
    const f = north(-X, X, Z0), n = 8, w = f.len / n;
    f.quad(b, 0, f.len, .15, .5, 0, CON); f.quad(b, 0, f.len, H1 - .7, H1, 0, W);
    f.quad(b, 0, w * 6, .5, H1 - .7, 0, G, GLASS); f.quad(b, w * 6, f.len, .5, H1 - .7, 0, W);
    for (const k of [6, 7]) { f.quad(b, k * w + .5, (k + 1) * w - .5, .15, 3.4, .04, 0x8b979c); for (let y = .5; y < 3.3; y += .32) f.quad(d, k * w + .5, (k + 1) * w - .5, y, y + .05, .06, 0x747f84); f.bar(b, k * w + .4, (k + 1) * w - .4, 3.4, 3.62, 0, .22, ST); }
    for (let k = 0; k <= 24; k++) { const s = k * w / 4; f.quad(k % 2 ? d : b, Math.max(0, s - .045), s + .045, .5, H1 - .7, .05, F); }
    f.quad(b, 0, w * 6, 2.75, 2.85, .055, F);
    for (const k of [1, 3, 4]) { // Doorways: lit lobby, dark frames, a push bar.
      const s = (k + .5) * w; f.quad(b, s - 1.5, s + 1.5, .15, 2.75, .06, 0x69695e, GLOW);
      for (const q of [-1.5, -.75, 0, .75, 1.5]) f.quad(b, s + q - .05, s + q + .05, .15, 2.8, .085, 0x4d585d);
      f.quad(b, s - 1.55, s + 1.55, 2.72, 2.9, .09, 0x4d585d); for (const q of [-.16, .1]) f.quad(d, s + q, s + q + .05, .95, 1.6, .12, 0xc9ccca);
    }
    for (const k of [0, 2, 5]) f.quad(b, k * w + .2, (k + 1) * w - .2, 1, 2.6, .02, 0x5e6e6d, GLOW);
    // Canopy over the pavement, on slim columns.
    plate(b, -X, X, 3.95, 4.25, -12.9, Z0, W); b.pushQuad(0, [-X, 4.26, -12.92], [X, 4.26, -12.92], [X, 3.94, -12.92], [-X, 3.94, -12.92], NAVY, [0, 0, -1]);
    for (let k = 0; k <= n; k++) addPolyFrustum(b, { cx: -X + .4 + (2 * X - .8) * k / n, cz: -12.4, y0: .15, y1: 3.95, r0: .13, r1: .13, sides: 8, hex: ST, capTop: false });
    for (let k = 0; k < n; k++) lamp(b, -X + (k + .5) * w, 3.93, -11.9);
    for (const x of [-9.5, 3.2, 14]) { plate(b, x - 1.1, x + 1.1, .55, .63, -11.7, -11.25, 0x8a6d50); for (const q of [-.9, .85]) addBox(b, x + q, x + q + .08, .15, .55, -11.65, -11.3, ST); }
    // Side walls. The hill hides most of the rear.
    for (const [e, stair] of [[west(Z0, Z1, -X), 0], [east(Z0, Z1, X), 1]]) {
      e.quad(b, 0, e.len, .15, H1, 0, W); e.quad(b, 0, e.len, .15, .7, .02, CON);
      for (const s of stair ? [17.5, 20.8] : [3, 9]) win(L, e, s, 1.3, 2.6, 1.9, { bars: [1, 1], frame: F });
    }
    south(-X, X, Z1).quad(b, 0, 2 * X, .15, H1, 0, CON);
    // Upper floor over the whole plan, pushed out over the canopy line.
    const U0 = -12.4, u = north(-X, T, U0);
    const uw = west(U0, Z1, -X), ue = east(U0, Z1, T), us = south(-X, T, Z1);
    for (const e of [u, uw, ue, us]) e.quad(b, 0, e.len, H1 - .15, H2, 0, e === u ? W : 0xcbcbc6);
    b.pushQuad(0, [-X, H1 - .15, U0], [T, H1 - .15, U0], [T, H1 - .15, Z0], [-X, H1 - .15, Z0], SH, [0, -1, 0]);
    // Long harbour window in a projecting frame.
    const y0 = 6.05, y1 = 7.85;
    u.quad(b, .9, u.len - .9, y0, y1, .02, G, GLASS);
    for (const [a, c, p, q] of [[.7, u.len - .7, y0 - .2, y0], [.7, u.len - .7, y1, y1 + .2], [.7, .9, y0, y1], [u.len - .9, u.len - .7, y0, y1]]) u.bar(b, a, c, p, q, 0, .3, NAVY);
    for (let k = 1; k < 24; k++) u.quad(k % 3 ? d : b, .9 + k * (u.len - 1.8) / 24 - .04, .9 + k * (u.len - 1.8) / 24 + .04, y0, y1, .06, F);
    for (const k of [2, 3, 8, 9, 16, 17]) u.quad(b, .95 + k * (u.len - 1.8) / 24, .85 + (k + 1) * (u.len - 1.8) / 24, y0 + .1, y1 - .1, .035, 0x6a6e64, GLOW);
    write(b, u, '저동항여객선터미널', { s: (u.len - 9 * 1.2 * 1.02) / 2, y: 4.72, size: 1.02, w: .06, o: .07, hex: NAVY });
    for (const y of [5.9, 8.1]) u.quad(d, 0, u.len, y, y + .03, .012, SH);
    for (const [e, ss] of [[uw, [2, 8, 14, 19.5]], [us, [3, 9, 15, 21, 27, 33]], [ue, [3, 8, 14, 19.5]]]) for (const s of ss) win(L, e, s, 5.6, 2.8, 1.5, { bars: [1, 0], frame: F });
    // Flat pale roof with a low kerb, as seen from above: a slatted light well and a step line near the middle.
    const RY = H2, V0 = U0 - .25, V1 = Z1 + .2, R = X + .25, TOP = 0xb9ab97;
    addBox(b, -R, R, RY - .3, RY, V0, V1, 0xcfcbc2, 0, { bottom: true });
    for (const [x0, x1, z0, z1] of [[-R, R, V0, V0 + .3], [-R, R, V1 - .3, V1], [-R, -R + .3, V0, V1], [R - .3, R, V0, V1]]) addBox(b, x0, x1, RY, RY + .4, z0, z1, 0xcac3b6);
    b.pushQuad(0, [-R + .3, RY + .02, V0 + .3], [R - .3, RY + .02, V0 + .3], [R - .3, RY + .02, V1 - .3], [-R + .3, RY + .02, V1 - .3], TOP, [0, 1, 0]);
    for (let x = -R + 3.3; x < R - 1; x += 3.3) d.pushQuad(0, [x, RY + .03, V0 + .3], [x + .06, RY + .03, V0 + .3], [x + .06, RY + .03, V1 - .3], [x, RY + .03, V1 - .3], 0xa79a87, [0, 1, 0]);
    // Light well: dark slots between slats in a raised frame.
    const wx0 = -6.4, wx1 = 1.8, wz0 = -11, wz1 = .6;
    for (const [x0, x1, z0, z1] of [[wx0, wx1, wz0, wz0 + .35], [wx0, wx1, wz1 - .35, wz1], [wx0, wx0 + .35, wz0, wz1], [wx1 - .35, wx1, wz0, wz1]]) addBox(b, x0, x1, RY, RY + .7, z0, z1, 0xc3baab);
    b.pushQuad(0, [wx0 + .35, RY + .05, wz0 + .35], [wx1 - .35, RY + .05, wz0 + .35], [wx1 - .35, RY + .05, wz1 - .35], [wx0 + .35, RY + .05, wz1 - .35], 0x5c5954, [0, 1, 0]);
    for (let i = 0; i < 5; i++) { const z = wz0 + 1 + i * 2.1; addBox(b, wx0 + .8, wx1 - .8, RY + .05, RY + .55, z, z + 1.25, 0xc0b5a3); }
    addBox(b, wx1, wx1 + 3.4, RY, RY + .35, wz1 - .3, wz1, 0x8b8377); addBox(b, wx1 + 3.1, wx1 + 3.4, RY, RY + .35, wz1, wz1 + 5, 0x8b8377);
    // Cooling units and a mast at the rear.
    for (const x of [9, 11.6]) { addBox(b, x, x + 1.9, RY + .1, RY + 1.5, 9.4, 10.5, 0xb9bcb8); for (const z of [9.38]) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, c = a + Math.PI / 4, m = x + .95; d.pushTri(0, [m, RY + .8, z], [m + Math.cos(a) * .45, RY + .8 + Math.sin(a) * .45, z], [m + Math.cos(c) * .45, RY + .8 + Math.sin(c) * .45, z], 0x5b6468, [0, 0, -1]); } }
    addPolyFrustum(b, { cx: -16.5, cz: 9.5, y0: RY, y1: RY + 3.4, r0: .07, r1: .04, sides: 6, hex: ST });
    // Boarding queue rails, a notice board and downpipes.
    for (const x of [-15.4, -4.9]) ribbon(d, [[x, .15, Z0 - .12], [x, H1, Z0 - .12]], .12, SH, { across: [1, 0, 0] });
    addBox(b, 16.2, 18.6, 1, 2.5, -11.12, -11.02, NAVY); d.pushQuad(0, [16.35, 1.12, -11.14], [16.35, 2.38, -11.14], [18.45, 2.38, -11.14], [18.45, 1.12, -11.14], 0xcfd2cd, [0, 0, -1]);
  });
  return L;
}
