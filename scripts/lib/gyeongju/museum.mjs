// Gyeongju National Museum: Silla History Hall (1975) on its mapped 57.5 x 59 m plan
// (OpenStreetMap, ODbL) and the open pavilion of the Divine Bell of King Seongdeok
// (3.66 m high, 2.27 m across, size not checked against a source). Roof tiers, colonnade, facade bays and
// the pavilion's exact place in the forecourt are estimated.
import { addBox, addPaljakRoof, addPolyFrustum, lathe, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { ball, block, both, kit, place, rib, shades } from './parts.mjs';

const TILE = [0x4a5056, 0x4d5359], WALL = 0xcdc8bc, CONC = 0xc3beb2, TRIM = 0xd3cec2;

/** One side of a hipped tile ring from half width a at height y0 up to c at y1. */
function slope(L, half, y0, inner, y1, lift, n) {
  const { b, d } = L, top = u => y0 + lift * Math.pow(Math.abs(u), 5);
  for (let i = 0; i < n; i++) {
    const u = -1 + 2 * i / n, v = -1 + 2 * (i + 1) / n;
    const P = (t, k) => [t * (half + (inner - half) * k), (top(t) * (1 - k) + y1 * k) - .5 * Math.sin(k * Math.PI), half + (inner - half) * k];
    for (const [k0, k1] of [[0, .4], [.4, 1]]) b.pushQuad(0, P(u, k0), P(v, k0), P(v, k1), P(u, k1), TILE[i % 2]);
    const e = t => [t * half, top(t), half];
    const A = e(u), B = e(v), D = [0, -.42, 0], s = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
    b.pushQuad(0, s(A, D), s(B, D), B, A, 0xa39e93);
    b.pushQuad(0, s(A, D), s(B, D), [v * (half - 3.6), y0 - .5, half - 3.6], [u * (half - 3.6), y0 - .5, half - 3.6], 0xb9b3a6, [0, -1, 0]);
  }
  // convex tile lines and round eave ends
  const m = 40;
  for (let i = 1; i < m; i++) { const t = -1 + 2 * i / m, x = t * half, k = Math.min(1, (half - Math.abs(x)) / (half - inner)); if (k < .08) continue; const q = kk => [x, top(t) * (1 - kk) + y1 * kk - .5 * Math.sin(kk * Math.PI) + .01, half + (inner - half) * kk]; rib(d, q(0), q(k * .5), .13, .13, [1, 0], 0x5b6167); rib(d, q(k * .5), q(k), .13, .13, [1, 0], 0x5b6167); }
  tube(b, [[half, top(1) + .12, half], [half + (inner - half) * .5, (top(1) + y1) / 2 - .42, half + (inner - half) * .5], [inner, y1 + .15, inner]], .22, 0x3a3f45, { sides: 5 });
}

function hall(L) {
  const { b, d } = L, X = 27.3, P0 = 1.4;
  addBox(b, -29, 29, -7, P0 - .22, -29.6, 29.6, 0xaaa598); addBox(b, -29.3, 29.3, P0 - .22, P0, -29.9, 29.9, 0xb9b4a7);
  for (let s = 0; s < 4; s++) {
    const R = both(L, { ry: s * Math.PI / 2 }), main = s % 2 === 0, w = 24.2, n = 11, bay = 2 * w / n;
    // wall behind the colonnade: plaster panels, tall windows, dado
    R.b.pushQuad(0, [-w, P0, w], [w, P0, w], [w, 7.2, w], [-w, 7.2, w], WALL, [0, 0, 1]);
    addBox(R.b, -w, w, P0, P0 + .8, w, w + .12, 0xa49e91); addBox(R.b, -w, w, 6.35, 6.6, w, w + .14, TRIM);
    for (let i = 0; i < n; i++) {
      const x = -w + (i + .5) * bay, mid = Math.abs(i - 5) <= (main ? 1 : 0);
      const y0 = mid ? P0 : P0 + .95, y1 = 6.1, h = bay / 2 - (mid ? .22 : .72), lit = mid || i % 4 === 1;
      R.b.pushQuad(lit ? GLOW : GLASS, [x - h, y0, w + .05], [x + h, y0, w + .05], [x + h, y1, w + .05], [x - h, y1, w + .05], lit ? 0x8f8a78 : 0x485a62, [0, 0, 1]);
      for (const k of [-1, 1]) addBox(R.b, x + k * h - .08, x + k * h + .08, y0, y1 + .1, w, w + .2, 0x5d5348);
      addBox(R.b, x - h, x + h, y1, y1 + .16, w, w + .2, 0x5d5348);
      const g = mid ? 4 : 3;
      for (let k = 1; k < g; k++) R.d.pushQuad(0, [x - h + 2 * h * k / g - .045, y0, w + .09], [x - h + 2 * h * k / g + .045, y0, w + .09], [x - h + 2 * h * k / g + .045, y1, w + .09], [x - h + 2 * h * k / g - .045, y1, w + .09], 0x6a5f52, [0, 0, 1]);
      for (const y of mid ? [3.7] : [3.4, 4.8]) R.d.pushQuad(0, [x - h, y - .045, w + .09], [x + h, y - .045, w + .09], [x + h, y + .045, w + .09], [x - h, y + .045, w + .09], 0x6a5f52, [0, 0, 1]);
      if (mid) for (const k of [-1, 1]) block(R.d, x + k * .16, 2.2, w + .16, .05, .7, .06, 0xb39b62);
    }
    // round columns with a cap block and the ring beam
    for (let i = 0; i <= n; i++) {
      if (i === n) continue;
      const x = -X + i * 2 * X / n;
      addPolyFrustum(R.b, { cx: x, cz: X, y0: P0, y1: 6.25, r0: .43, r1: .37, sides: 10, hex: CONC, capTop: false });
      block(R.b, x, P0, X, 1.1, .18, 1.1, 0xaea99c); block(R.b, x, 6.2, X, 1.0, .3, 1.0, TRIM); 
    }
    addBox(R.b, -X - .3, X + .3, 6.5, 7.05, X - .3, X + .3, TRIM, 0, { bottom: true });
    for (let i = 0; i < 26; i++) addBox(R.d, -28.75 + i * 2.3 - .09, -28.75 + i * 2.3 + .09, 6.92, 7.1, X, 30.4, 0x8a7a66, 0, { bottom: true });
    slope(R, 31, 7.55, 18.5, 11.2, .55, 14);
    addBox(R.b, -18.7, 18.7, 11, 11.75, 18.3, 18.7, 0x4a4f54);
    // stairs: wide on the north and south, narrow at the sides
    const sw = main ? 8.8 : 2.8;
    const st = [28, 15, 8, 20][s];
    for (let i = 0; i < st; i++) addBox(R.b, -sw, sw, -7, P0 - .175 * (i + 1) + .02, 29.9 + i * .36, 29.9 + (i + 1) * .36, i % 2 ? 0xb4afa2 : 0xbdb8ab);
    for (const k of [-1, 1]) for (let i = 0; i < st; i += 5) addBox(R.b, k * sw, k * (sw + .5), -7, P0 + .1 - .175 * Math.max(0, i - 3), 29.8 + i * .36, 29.8 + Math.min(st, i + 5) * .36, 0xa9a497);
    for (const k of main ? [-1, 0, 1] : []) tube(R.d, [[k * sw * .5, 2.3, 30], [k * sw * .5, .95, 32.8]], .03, 0x8c8f8d, { sides: 4 });
    // balustrade on the podium edge, open at the stairs
    for (const k of [-1, 1]) { const x0 = sw + .6, m = Math.round((28.8 - x0) / 3.4); for (let i = 0; i <= m; i++) block(R.d, k * (x0 + (28.8 - x0) * i / m), P0, 29.4, .22, 1.0, .22, 0xbab5a8); for (const y of [2, 2.32]) addBox(R.b, k * x0, k * 28.9, y - .06, y + .06, 29.33, 29.47, 0xb5b0a3, 0, { bottom: true }); }
  }
  addBox(b, -18.5, 18.5, 7, 11.25, -18.5, 18.5, 0x8b8a84);
  // raised centre with clerestory windows under the main hipped-gable roof
  addBox(b, -12.8, 12.8, 11.2, 14.6, -11, 11, WALL);
  for (const f of [-1, 1]) {
    for (let i = 0; i < 9; i++) { const x = -11.2 + i * 2.8; b.pushQuad(GLASS, [x - 1.05, 12.1, f * 11.05], [x + 1.05, 12.1, f * 11.05], [x + 1.05, 13.8, f * 11.05], [x - 1.05, 13.8, f * 11.05], 0x51636b, [0, 0, f]); for (const k of [-1.12, 1.12]) addBox(d, x + k - .08, x + k + .08, 11.3, 14.4, f * 11, f * 11.2, 0x6b5a49); addBox(d, x - .04, x + .04, 12.1, 13.8, f * 11.05, f * 11.12, 0x6b5a49); }
    for (let i = 0; i < 7; i++) { const z = -9 + i * 3; b.pushQuad(GLASS, [f * 12.85, 12.1, z - 1.1], [f * 12.85, 12.1, z + 1.1], [f * 12.85, 13.8, z + 1.1], [f * 12.85, 13.8, z - 1.1], 0x51636b, [f, 0, 0]); }
    addBox(b, -13, 13, 14.2, 14.65, f * 10.95, f * 11.3, 0x7a5742); addBox(b, f * 12.75, f * 13.1, 14.2, 14.65, -11, 11, 0x7a5742);
  }
  const roof = { eaveX: 17.4, eaveZ: 15.2, ridgeX: 11.6, eaveH: 14.9, ridgeH: 20.6, topH: 21.5, eaveLift: .9, xSegs: 10, zSegs: 5, addGlow: false, tileHexA: TILE[0], tileHexB: TILE[1], gableHex: 0xc8c2b4 };
  addPaljakRoof(b, roof);
  b.pushQuad(0, [-17.2, 14.62, -15], [17.2, 14.62, -15], [17.2, 14.62, 15], [-17.2, 14.62, 15], 0x9d8f7c, [0, -1, 0]);
  tiles(d, roof, 32);
}
/** Raised tile lines over an addPaljakRoof front and back slope. */
function tiles(d, { eaveX, eaveZ, ridgeX, eaveH, ridgeH, eaveLift, ridgeLift = .24, gableSplit = .44 }, n) {
  const y = (x, z) => { const uz = z / eaveZ, ux = Math.min(1, Math.abs(x) / eaveX), eh = eaveH + eaveLift * ux * ux, rh = ridgeH + ridgeLift * Math.pow(Math.min(1, Math.abs(x) / ridgeX), 2); return eh + (rh - eh) * Math.pow(1 - uz, 1.44); };
  for (let i = 0; i <= n; i++) {
    const x = -eaveX * .985 + i / n * eaveX * 1.97, a = Math.abs(x), t0 = a <= ridgeX ? .02 : gableSplit + (a - ridgeX) / (eaveX - ridgeX) * (1 - gableSplit);
    if (t0 > .95) continue;
    for (const f of [-1, 1]) { const p = [t0, (t0 + 1) / 2, 1].map(t => [x, y(x, t * eaveZ) + .02, f * t * eaveZ]); rib(d, p[0], p[1], .12, .14, [1, 0], 0x5b6167); rib(d, p[1], p[2], .12, .14, [1, 0], 0x5b6167); }
  }
}

function bell(L) {
  const { b, d } = L, S = shades(77), RED = 0x94604c, GREEN = 0x648072;
  block(b, 0, -4, 0, 12.4, 4.25, 12.4, 0xaba699); block(b, 0, .25, 0, 11.4, .35, 11.4, 0xbab5a8);
  for (let s = 0; s < 4; s++) {
    const R = both(L, { ry: s * Math.PI / 2 }); block(R.b, 0, -4, 6.4, 3, 4.12, .5, 0xb2ada0); block(R.b, 0, -4, 5.95, 3, 4.42, .5, 0xb8b3a6);
    for (let i = 0; i < 3; i++) { const x = -4.4 + i * 4.4 * 1; if (i === 2) continue; addPolyFrustum(R.b, { cx: x === 0 ? 0 : x, cz: 4.4, y0: .6, y1: 5.5, r0: .3, r1: .26, sides: 10, hex: RED, capTop: false }); block(R.b, x, .6, 4.4, .9, .16, .9, 0xa9a497); }
    addBox(R.b, -4.75, 4.75, 5.3, 5.72, 4.22, 4.58, RED, 0, { bottom: true }); addBox(R.b, -4.9, 4.9, 5.72, 5.9, 4.1, 4.75, GREEN, 0, { bottom: true });
    for (let i = 0; i < 9; i++) { const x = -4.4 + i * 1.1; block(R.d, x, 5.9, 4.5, .3, .16, .8, 0x9b5a3f); block(R.d, x, 6.06, 4.62, .7, .16, .28, GREEN); block(R.d, x, 6.22, 4.75, .24, .14, 1.1, 0xb98a55); }
    for (let i = 0; i < 14; i++) addBox(R.d, -5.8 + i * .892 - .07, -5.8 + i * .892 + .07, 6.32, 6.43, 4.4, 6.15, 0x9b5a3f, 0, { bottom: true });
    // low rail that keeps visitors back from the bell
    addBox(R.d, -2.2, 2.2, 1.32, 1.38, 2.17, 2.23, 0x6a5746); for (const x of [-2.2, -.73, .73]) block(R.d, x, .6, 2.2, .1, .8, .1, 0x6a5746);
  }
  addBox(b, -4.7, 4.7, 5.9, 6.36, -4.7, 4.7, 0x86604a, 0, { bottom: true });
  const roof = { eaveX: 6.7, eaveZ: 6.4, ridgeX: 3.7, eaveH: 6.55, ridgeH: 9.6, topH: 10.2, eaveLift: .55, xSegs: 8, zSegs: 4, addGlow: false, tileHexA: TILE[0], tileHexB: TILE[1], gableHex: 0x8d6a52 };
  addPaljakRoof(b, roof); tiles(d, roof, 22);
  b.pushQuad(0, [-6.5, 6.4, -6.2], [6.5, 6.4, -6.2], [6.5, 6.4, 6.2], [-6.5, 6.4, 6.2], 0x8b6a55, [0, -1, 0]);
  // The bell: swelling body, lotus-scalloped mouth, bands, four nipple panels, dragon loop.
  const B = 0x5f6a5c, B2 = 0x73806c, y = .95;
  const prof = [[1.13, 0], [1.155, .28], [1.15, .9], [1.09, 1.6], [1.0, 2.2], [.89, 2.75], [.83, 2.98]];
  lathe(b, 0, 0, prof.map(([r, h]) => [r, h + y]), B, { sides: 28 }); lathe(b, 0, 0, [[.83, 2.98 + y], [.7, 3.06 + y], [.01, 3.08 + y]], B2, { sides: 28 });
  lathe(b, 0, 0, [[1.13, y], [.98, y + .01], [.95, y + 1.4], [.01, y + 2.3]], 0x33382f, { sides: 16 });
  for (const [r0, r1, h0, h1] of [[1.175, 1.18, .02, .34], [.93, .87, 2.68, 2.95]]) lathe(b, 0, 0, [[r0, h0 + y], [r1, h1 + y]], B2, { sides: 28 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, F = place(d, { x: Math.cos(a) * .985, z: Math.sin(a) * .985, y: y + 2.38, ry: Math.PI / 2 - a });
    for (const q of [-1, 1]) { addBox(F, q * .36 - .035, q * .36 + .035, -.36, .32, -.1, .05, B2); addBox(F, -.36, .36, q * .34 - .035, q * .34 + .035, -.1, q < 0 ? .1 : .02, B2); }
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) ball(F, u * .21, v * .2, .03 - v * .04, .055, .055, .06, B2, 0);
    const G = place(d, { x: Math.cos(a + Math.PI / 4) * 1.12, z: Math.sin(a + Math.PI / 4) * 1.12, y: y + 1.25, ry: Math.PI / 4 - a });
    ball(G, 0, 0, .0, .15, .3, .05, B2, 1); ball(G, 0, .36, 0, .08, .1, .05, B2, 0); tube(G, [[.15, -.2, 0], [.35, .2, -.05], [.25, .7, -.06], [.4, .95, -.12]], .035, B2, { sides: 4 }); tube(G, [[-.15, -.2, 0], [-.35, .15, -.05], [-.28, .6, -.06]], .03, B2, { sides: 4 });
  }
  for (const a of [0, Math.PI]) lathe(d, Math.cos(a) * 1.12, Math.sin(a) * 1.12, [[.2, y + .92], [.21, y + .95]], B2, { sides: 10 });
  tube(b, [[-.3, 4.0, 0], [-.32, 4.35, 0], [0, 4.62, 0], [.3, 4.4, 0], [.34, 4.05, 0]], .1, B, { sides: 6 }); tube(b, [[-.05, 4, .22], [-.05, 4.7, .22]], .1, B2, { sides: 7 });
  tube(b, [[0, 4.55, 0], [0, 5.95, 0]], .06, 0x3b3d3b, { sides: 5 }); addBox(b, -4.5, 4.5, 5.5, 5.88, -.22, .22, RED, 0, { bottom: true });
  for (const [x, z] of [[-4.9, -4.9], [4.9, 4.9]]) { block(d, x, .6, z, .28, .3, .28, 0x4b4e50); b.pushQuad(GLOW, [x - .11, .91, z - .11], [x + .11, .91, z - .11], [x + .11, .91, z + .11], [x - .11, .91, z + .11], 0xcfc9b8, [0, 1, 0]); }
}

export const BELL = [33, -62];
export function build() {
  const L = kit({ matte: { rough: .85, metal: 0 }, emissive: [1, .84, .56], seed: 14 });
  hall(both(L, { ry: 2.8 * Math.PI / 180 }));
  bell(both(L, { x: BELL[0], z: BELL[1], y: -2.1, ry: 2.8 * Math.PI / 180 }));
  return L;
}
