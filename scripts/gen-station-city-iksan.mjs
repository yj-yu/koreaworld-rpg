// Iksan Station, seen from the east plaza. The outline is the building record
// in public/korea near 35.9403 N, 126.9462 E: 115 m along the tracks, a deeper
// middle block and a shallow bow on the plaza side. Korean Wikipedia dates the
// present station to 2013 to 2015. Facade materials, storey heights, roof
// shape and bay widths are estimated. The hall front stands on ground that
// falls towards both ends, so the plinth is deep: G is the plaza level.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1912, [.62, .52, .36]), id = 'station-city-iksan', G = 4;
const white = 0xc9ccca, metal = 0x9ca3a5, dark = 0x4d565b, stone = 0x99948a, glass = 0x4d6672, lamp = 0xffe9c6;
const U = 57.4, M = 40.5, W = 21.3, BACK = -19.5, ZW = -7, ZM = 6.2, ZB = 9.8;   // half widths; back, wing, middle and bow lines
const TW = G + 8.6, TM = G + 11, R = (W * W + (ZB - ZM) ** 2) / (2 * (ZB - ZM)), HALF = Math.asin(W / R) * R;
const line = z => (u, y, d = 0) => [u, y, z + d];
const bow = (u, y, d = 0) => [Math.sin(u / R) * (R + d), y, ZB - R + Math.cos(u / R) * (R + d)];

// Metal cassettes on a wall: broken courses with open joints.
function cassettes(f, u0, u1, y0, y1, { w = 2.4, h = 1.05, hex = white, d = .03 } = {}) {
  panel(b, f, u0, u1, y0, y1, 0, shade(hex, .5));
  const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / n, c = (y1 - y0) / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) panel(b, f, u0 + i * a + .02, u0 + (i + 1) * a - .02, y0 + j * c + .02, y0 + (j + 1) * c - .02, d, jitter(b, hex, .05));
}
// Ribbon window in a dark reveal with a projecting frame.
function ribbon(f, u0, u1, y0, y1, cols, lit = .3) {
  curtainWall(b, f, u0, u1, y0, y1, { cols, rows: 1, glass, frame: dark, lit, d: .06, bar: .06, depth: .07 });
  bar(b, f, u0 - .15, u1 + .15, y1, y1 + .14, .03, .4, metal); bar(b, f, u0 - .15, u1 + .15, y0 - .14, y0, .03, .3, metal);
  for (const u of [u0 - .15, u1]) bar(b, f, u, u + .15, y0, y1, .03, .36, metal);
}
const plinth = (f, u0, u1, d = .1) => { for (let i = 0, n = Math.round((u1 - u0) / 1.8), w = (u1 - u0) / n; i < n; i++) for (const y of [0, G / 3, G * 2 / 3]) panel(b, f, u0 + i * w + .015, u0 + (i + 1) * w - .015, y + .012, y + G / 3 - .012, d, jitter(b, stone, .08)); bar(b, f, u0, u1, 0, G + .3, 0, d - .015, shade(stone, .6)); bar(b, f, u0, u1, G + .02, G + .32, 0, d + .06, shade(stone, 1.12)); };

// Wings: two storeys of offices.
for (const s of BOTH) {
  const lo = s < 0 ? -U : M, hi = s < 0 ? -M : U, f = line(ZW), e = wallFrame(s < 0 ? 'left' : 'right', U, 0, (BACK + ZW) / 2), V = (ZW - BACK) / 2;
  cassettes(f, lo, hi, G, TW, { w: 2.8, hex: metal }); plinth(f, lo, hi);
  ribbon(f, lo + 1.2, hi - 1.2, G + 1.1, G + 2.9, 9); ribbon(f, lo + 1.2, hi - 1.2, G + 5, G + 6.9, 9);
  cassettes(e, -V, V, G, TW, { w: 2.5, hex: metal }); plinth(e, -V, V);
  ribbon(e, -V + 1.4, V - 1.4, G + 1.1, G + 2.9, 6); ribbon(e, -V + 1.4, V - 1.4, G + 5, G + 6.9, 6);
  addBox(b, lo - (s < 0 ? .5 : 0), hi + (s > 0 ? .5 : 0), TW - .1, TW + .55, BACK - .4, ZW + .6, white, 0, { bottom: true });
  // Side of the middle block above the wing and beside the plaza.
  const g = wallFrame(s < 0 ? 'left' : 'right', M, 0, 0), a = s < 0 ? ZW : -ZM, c = s < 0 ? ZM : -ZW;
  cassettes(g, a, c, G, TM, { w: 2.2 }); plinth(g, a, c); ribbon(g, a + 1.6, c - 1.6, G + 1.2, G + 3.4, 6, .4); ribbon(g, a + 1.6, c - 1.6, G + 5.6, G + 9.2, 6);
  cassettes(g, s < 0 ? BACK : -ZW, s < 0 ? ZW : -BACK, TW + .5, TM);
  // Middle block front beside the bow: shops below, screened hall above.
  const p = s < 0 ? -M : W, q = s < 0 ? -W : M, m = line(ZM), n = 5, w = (q - p) / n;
  cassettes(m, p, q, G, TM, { w: w / 2 }); plinth(m, p, q);
  for (let i = 0; i < n; i++) { const o = p + i * w + .35, r = o + w - .7;
    curtainWall(b, m, o, r, G + .3, G + 3.1, { cols: 3, rows: 1, glass, frame: dark, lit: .65, d: .06, bar: .06, depth: .08 });
    bar(b, m, o, r, G + 3.12, G + 3.55, .03, .2, [0x5e6d72, 0x7b6b57, 0x66705e][i % 3]);
    curtainWall(b, m, o, r, G + 4.9, TM - 1, { cols: 3, rows: 3, glass, frame: dark, lit: .25, d: .06, bar: .05, depth: .07 }); }
  for (let i = 0; i <= n * 5; i++) { const u = p + i * w / 5; if (u > p + .1 && u < q - .1) bar(b, m, u - .05, u + .05, G + 4.5, TM - .75, .22, .62, i % 5 ? 0xaeb3b1 : white); }   // vertical sun fins
  for (const y of [G + 4.45, TM - .8]) bar(b, m, p, q, y, y + .14, .03, .66, white);
}

// The bow: a glazed hall front with floor bands and slim fins on the curve.
plinth(bow, -HALF, HALF, .06);
curtainWall(b, bow, -HALF, HALF, G + .1, G + 3.6, { cols: 28, rows: 1, glass, frame: dark, lit: .75, bar: .07, depth: .12 });
curtainWall(b, bow, -HALF, HALF, G + 4.7, TM - .1, { cols: 28, rows: 4, glass, frame: dark, lit: .32, bar: .06, depth: .12, spandrel: 0 });
for (let i = 0; i < 14; i++) { const a = -HALF + i * HALF / 7, c = a + HALF / 7; bar(b, bow, a, c, G + 3.6, G + 4.7, 0, .3, white); bar(b, bow, a, c, G + 7.72, G + 8.02, 0, .24, white); }
for (let i = 0; i <= 14; i++) { const u = -HALF + i * HALF / 7; bar(b, bow, u - .09, u + .09, G + 4.7, TM - .1, .1, .62, white); }
for (const s of BOTH) bar(b, bow, s * HALF - .3, s * HALF + .3, G, TM, -.8, .7, white);
// Entrances with glazed lobbies, sliding leaves and lit heads.
for (const u of [-12, 0, 12]) {
  bar(b, bow, u - 2.6, u + 2.6, G + .04, G + 3.1, .1, 1.5, dark);
  for (let k = -2; k < 2; k++) { panel(b, bow, u + k * 1.22 + .05, u + k * 1.22 + 1.17, G + .1, G + 2.55, 1.52, 0x8fa2a6, GLOW); bar(b, bow, u + k * 1.22 - .04, u + k * 1.22 + .04, G + .06, G + 2.6, 1.5, 1.58, metal); bar(b, bow, u + k * 1.22 + .1, u + k * 1.22 + 1.1, G + 1.02, G + 1.1, 1.52, 1.56, metal); }
  panel(b, bow, u - 2.4, u + 2.4, G + 2.72, G + 2.95, 1.52, lamp, GLOW);
}
// Name panel above the canopy.
signText(b, bow, '익산역', 0, G + 8.33, 1, { d: .83, bucket: GLOW, gap: .5 });
for (let i = 0; i < 6; i++) bar(b, bow, -6 + i * 2, -4 + i * 2, G + 8.15, G + 9.5, .3, .8, 0x35556f); for (let i = 0; i < 6; i++) bar(b, bow, -6 + i * 2, -4 + i * 2, G + 8.05, G + 8.13, .3, .86, lamp, GLOW);

// Canopy on the curve: folded metal deck, soffit lights, round posts.
const cy = G + 4, CD = 5.2;
for (let i = 0; i < 28; i++) { const a = -HALF - .4 + i * (HALF + .4) / 14, c = a + (HALF + .4) / 14;
  addQuad(b, bow(a, cy + .5, CD), bow(c, cy + .5, CD), bow(c, cy + .3, .3), bow(a, cy + .3, .3), i % 2 ? metal : shade(metal, .93));
  addQuad(b, bow(a, cy, .3), bow(c, cy, .3), bow(c, cy + .16, CD), bow(a, cy + .16, CD), 0xb4b7b3);
  bar(b, bow, a, c, cy + .1, cy + .6, CD - .05, CD + .12, white); panel(b, bow, a, c, cy + .2, cy + .27, CD + .125, 0x35556f);
  if (i % 2) { addQuad(b, bow(a + .4, cy + .06, 2.4), bow(c - .4, cy + .06, 2.4), bow(c - .4, cy + .068, 2.62), bow(a + .4, cy + .068, 2.62), lamp, GLOW); }
}
for (const s of BOTH) { const u = s * (HALF + .4), q = [bow(u, cy, .3), bow(u, cy + .16, CD), bow(u, cy + .6, CD), bow(u, cy + .3, .3)]; addQuad(b, ...(s > 0 ? q.reverse() : q), white); addQuad(b, ...(s > 0 ? q.reverse() : [...q].reverse()), white); }
for (let i = 0; i < 9; i++) { const u = -20 + i * 5, [x, , z] = bow(u, 0, CD - 1);
  addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: cy + .15, r0: .15, r1: .13, sides: 10, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .4, r0: .22, r1: .2, sides: 10, hex: stone });
  for (const s of BOTH) addStrut(b, [x, G + 3.1, z], bow(u + s * 1.1, cy + .12, CD - 1), .05, metal); }

// Roof over the hall: one thin shell, arched along the front, deep eaves.
const RX = 43, RZ0 = -21, NX = 26, front = x => (Math.abs(x) < W + 1 ? bow(Math.asin(Math.max(-1, Math.min(1, x / (R + 2)))) * R, 0, 2.8)[2] : ZM + 2.4 + .4);
const crown = x => G + 14.5 - 2.6 * (x / RX) ** 2, high = (x, t) => crown(x) - .9 * (1 - t) ** 2;
const at = (x, t, dy = 0) => [x, high(x, t) + dy, RZ0 + (front(x) - RZ0) * t];
const T = .6;
for (let i = 0; i < NX; i++) { const x0 = -RX + i * 2 * RX / NX, x1 = x0 + 2 * RX / NX;
  for (let k = 0; k < 4; k++) { const t = k / 4, v = (k + 1) / 4; addQuad(b, at(x0, v), at(x1, v), at(x1, t), at(x0, t), jitter(b, 0x8c9496, .03)); if (k === 3 || !k) addQuad(b, at(x0, t, -T), at(x1, t, -T), at(x1, v, -T), at(x0, v, -T), 0xb9bbb6); }
  addQuad(b, at(x0, 1, -T), at(x1, 1, -T), at(x1, 1), at(x0, 1), white); addQuad(b, at(x1, 0, -T), at(x0, 0, -T), at(x0, 0), at(x1, 0), white);
  for (let k = 0; k < 4; k++) addStrut(b, at(x0, k / 4, .03), at(x0, (k + 1) / 4, .03), .045, 0x747c7f);
  // Clerestory between the wall head and the shell, front and back.
  const f = line(0), z = x => (Math.abs(x) < W ? bow(Math.asin(x / R) * R)[2] : ZM);
  const zs = [z(x0), z(x1)], P = (x, y, z) => [x, y, z], lit = i % 5 === 2, y0 = high(x0, .85) - T, y1 = high(x1, .85) - T;
  addQuad(b, P(x0, TM, zs[0] - .3), P(x1, TM, zs[1] - .3), P(x1, y1 + .1, zs[1] - .3), P(x0, y0 + .1, zs[0] - .3), lit ? shade(HUE.glassPale, 1) : jitter(b, glass, .15), lit ? GLOW : 0);
  addBox(b, x0 - .05, x0 + .05, TM, y0 + .1, zs[0] - .32, zs[0] - .16, dark);
  addQuad(b, P(x1, TM, BACK), P(x0, TM, BACK), P(x0, high(x0, .05) - T + .1, BACK), P(x1, high(x1, .05) - T + .1, BACK), jitter(b, white, .04));
  if (Math.abs(x0) < M) { const [p, q] = [at(x0, 1, -T), at(x0, .8, -T)]; addStrut(b, [p[0], p[1] - .1, p[2] - .3], [q[0], q[1] - .45, zs[0]], .07, metal); }
}
for (const s of BOTH) { const x = s * RX; for (let k = 0; k < 4; k++) { const q = [at(x, k / 4, -T), at(x, (k + 1) / 4, -T), at(x, (k + 1) / 4), at(x, k / 4)]; addQuad(b, ...(s < 0 ? q : q.reverse()), white); }
  const m = s * M, q = [[m, TM, ZM - .3], [m, TM, BACK], [m, high(m, .05) - .5, BACK], [m, high(m, .9) - .5, ZM - .3]]; addQuad(b, ...(s > 0 ? q : q.reverse()), white); }
bar(b, line(ZM), -M, -W, TM - .1, TM + .12, -.4, .3, white); bar(b, line(ZM), W, M, TM - .1, TM + .12, -.4, .3, white);

// Track side: plain panels, strip windows, service doors, a stair tower.
{ const f = wallFrame('back', -BACK);
  cassettes(f, -M, M, G, TM, { w: 5.4, h: 1.8 }); plinth(f, -U, U);
  for (const s of BOTH) { const p = s < 0 ? -U : M, q = s < 0 ? -M : U; cassettes(f, p, q, G, TW, { w: 5.4, h: 1.8, hex: metal }); ribbon(f, p + 1.4, q - 1.4, G + 1.1, G + 2.7, 5); ribbon(f, p + 1.4, q - 1.4, G + 5, G + 6.8, 5); }
  for (let i = 0; i < 6; i++) { const u = -M + 6.75 + i * 13.5; ribbon(f, u - 5.6, u + 5.6, G + 6.4, G + 9.2, 6, .35); if (i % 2) ribbon(f, u - 5.6, u + 5.6, G + 1.2, G + 3, 6);
    else { bar(b, f, u - 2.6, u + 2.6, G + .1, G + 3.1, 0, .16, dark); for (let k = 0; k < 6; k++) panel(b, f, u - 2.4, u + 2.4, G + .2 + k * .47, G + .62 + k * .47, .17, 0x858c8d); bar(b, f, u - 3, u + 3, G + 3.3, G + 3.45, 0, 1.3, metal); } } }
// Plant on the wing roofs.
for (const s of BOTH) for (const [x, w] of [[45, 1.4], [50, 2]]) { addBox(b, s * x - w, s * x + w, TW + .5, TW + 1.9, -15.5, -12.5, 0x949b9b); for (let k = 0; k < 4; k++) addBox(b, s * x - w - .03, s * x + w + .03, TW + .75 + k * .27, TW + .86 + k * .27, -15.53, -12.47, 0x7d8485); }

// Forecourt: slabs on a granite edge, steps at both ends, planters and lamps.
const FZ = 21.5, FX = 25;
addBox(b, -FX, FX, 0, G + .02, ZM, FZ, shade(stone, .9)); paving(b, -FX + .1, FX - .1, ZM + .1, FZ - .1, G + .045, { size: 2, hex: 0x9b978d, bed: false });
for (const s of BOTH) { const a = s < 0 ? -M : FX, c = s < 0 ? -FX : M; addBox(b, a, c, 0, G - .04, ZM, ZM + 4.4, shade(stone, .88)); paving(b, a, c, ZM + .1, ZM + 4.3, G - .02, { size: 2.2, hex: 0x928e85, bed: false });
  handrail(b, [[s * FX, G - .02, ZM + 4.3], [s * (M - .1), G - .02, ZM + 4.3], [s * (M - .1), G - .02, ZM + .3]], { h: 1.05, step: 2.2, rails: 3 }); }
for (let i = 0; i < 24; i++) addBox(b, -23 + i * 1.92, -21.5 + i * 1.92, G + .04, G + .06, 16.9, 17.2, 0xa9883e);
for (let i = 0; i < 13; i++) { const x = -24 + i * 4; addPolyFrustum(b, { cx: x, cz: FZ - .5, y0: G, y1: G + .8, r0: .1, r1: .09, sides: 8, hex: 0x7d8385 }); }
let seed = 3;
for (const x of [-20, -7, 7, 20]) { addBox(b, x - 2.1, x + 2.1, G, G + .5, 18.4, 19.9, 0x8c877c); addBox(b, x - 1.95, x + 1.95, G + .5, G + .55, 18.55, 19.75, 0x4b4233);
  for (let k = 0; k < 4; k++) addBlob(b, { x: x - 1.4 + k * .93, y: G + .8, z: 19.15 + (k % 2 ? .15 : -.15), rx: .62, ry: .42, rz: .5, midHex: k % 2 ? 0x4c613f : 0x5a6e44, jit: .3, seed: seed += 7 }); }
for (const x of [-24, -13.5, 13.5, 24]) { addPolyFrustum(b, { cx: x, cz: 19.2, y0: G, y1: G + 5.8, r0: .1, r1: .06, sides: 8, hex: dark }); addBox(b, x - .6, x + .6, G + 5.8, G + 5.9, 19.05, 19.35, dark, 0, { bottom: true }); addBox(b, x - .5, x + .5, G + 5.75, G + 5.8, 19.1, 19.3, lamp, GLOW, { bottom: true }); }
await finishModel(b, id, { quantum: .002, fine: 1 });
