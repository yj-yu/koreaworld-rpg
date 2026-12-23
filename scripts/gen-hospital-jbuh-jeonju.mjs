// Jeonbuk National University Hospital, main building, Geumam-dong, Jeonju:
// ward bars round a court open to the east, with a lower clinic block in front.
// Plan, bearing and heights (33 m and 11 m) are the building records in
// public/korea round 35.8470 N, 127.1412 E. A hospital architecture survey dates
// it to 1987 and describes a low clinic podium with wards above. Storey count,
// cladding, window rhythm, entrances and roof plant are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1987, [.6, .54, .4]), id = 'hospital-jbuh-jeonju', G = 8.8;     // entrance floor; pivot ground is y = 7
const wall = 0xb9b9b2, wallD = 0x9a9b96, stone = 0x8a7f74, stoneD = 0x6e655c, white = 0xc9c9c3, glass = 0x3f5561, frame = 0x4f585d, sash = 0x4c5a61, roof = 0x74756f, blind = 0xb0ada2, teal = 0x2f5f66;
const F1 = 4.2, F2 = 3.7, L0 = G - F1, P = G + 2 * F1, T = P + 6 * F2;               // lower floor, podium roof, ward roof

// Wall from p to q, outside on the right-hand side seen from above with z down.
const run = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
const warm = () => shade(0xc4b691, .8 + b.rng() * .3);
// Long ribbon windows between spandrels, with a stone-clad pier every few bays.
function ribbon(f, u0, u1, y0, n, fh, { bay = 2.05, group = 5, lit = .125, sill = .95, head = fh - .95, hex = wall, end = .8, pier = .5, band = null } = {}) {
  const rec = .3, a = u0 + end, c = u1 - end, bays = Math.max(1, Math.round((c - a) / bay)), w = (c - a) / bays, top = y0 + n * fh;
  for (let j = 0; j < n; j++) {
    const y = y0 + j * fh, s = y + sill, h = y + head, lo = j ? y - fh + head : y;
    for (let i = 0; i < bays; i++) {
      const on = b.rng() < lit, p = a + i * w, drop = b.rng() < .45 ? s + (h - s) * (.38 + b.rng() * .22) : 0, k = drop || (s + h) / 2, g = on ? warm() : jitter(b, glass, .25);
      panel(b, f, p + .04, p + w - .04, s, k - .03, -rec, g, on ? GLOW : 0); panel(b, f, p + .04, p + w - .04, k + .03, h, -rec, drop ? jitter(b, blind, .1) : g, on ? GLOW : 0);
    }
    panel(b, f, a, c, s, h, -rec - .06, sash);   // sash colour in the gaps; from far away the small panes are left out
    bar(b, f, a, c, lo, s, -rec, 0, jitter(b, hex, .025));
    bar(b, f, a + .02, c - .02, s - .09, s + .012, -rec, .07, white);
    panel(b, f, a, c, lo + (s - lo) * .5, lo + (s - lo) * .5 + .035, .012, wallD);
    if (band) panel(b, f, a, c, lo + .12, lo + .24, .014, band);
  }
  bar(b, f, a, c, top - fh + head, top, -rec, 0, hex);
  for (let i = 1; i < bays; i++) if (i % group === 0) bar(b, f, a + i * w - pier / 2, a + i * w + pier / 2, y0, top, -rec, .1, shade(hex, .93));
  for (const [p, q] of [[u0, a], [c, u1]]) { bar(b, f, p, q, y0, top, -rec, .1, shade(hex, 1.02)); for (let y = y0 + fh; y < top - .1; y += fh) panel(b, f, p, q, y - .03, y + .03, .112, wallD); }
}
// Blind end of a ward bar: stone cladding, joints, a stair window and side slots.
function endWall(f, l, y0, y1, fh) {
  const m = l / 2, s = 1.7;
  for (const [p, q] of [[0, m - s], [m + s, l]]) { bar(b, f, p, q, y0, y1, -.3, .1, stone); for (let y = y0 + fh / 2; y < y1 - .1; y += fh / 2) panel(b, f, p, q, y - .02, y + .02, .114, stoneD); for (let u = p + 1.8; u < q - .5; u += 1.8) panel(b, f, u - .015, u + .015, y0, y1, .113, stoneD); }
  for (let y = y0; y < y1 - .1; y += fh) {
    const on = b.rng() < .5; panel(b, f, m - s, m + s, y + .7, y + fh, -.3, on ? warm() : jitter(b, glass, .2), on ? GLOW : 0); bar(b, f, m - s, m + s, y, y + .7, -.3, -.04, wall);
    for (const u of [m - .55, m + .55]) panel(b, f, u - .035, u + .035, y + .7, y + fh, -.25, frame);
    for (const k of BOTH) { const u = m + k * (l * .33); bar(b, f, u - .5, u + .5, y + .95, y + 2.3, .1, .14, frame); panel(b, f, u - .42, u + .42, y + 1.03, y + 2.22, .17, b.rng() < .3 ? warm() : jitter(b, glass, .2), b.rng() < .3 ? GLOW : 0); }
  }
}
const cap = (f, l, y, h = 1.15, a = 0, hex = wall) => { bar(b, f, a, l, y - .03, y + h, -.3, .12, hex); addQuad(b, f(l, y, -.3), f(a, y, -.3), f(a, y + h, -.3), f(l, y + h, -.3), hex); bar(b, f, a - .05, l + .05, y + h, y + h + .13, -.36, .2, white); addQuad(b, f(l, y + h, -.36), f(a, y + h, -.36), f(a, y + h + .13, -.36), f(l, y + h + .13, -.36), white); };
const base = (f, l, y1, hex = stoneD) => { bar(b, f, 0, l, 0, y1, -.4, .12, hex); for (let y = y1 - .7; y > .3; y -= .7) panel(b, f, 0, l, y, y + .025, .132, shade(hex, .75)); };
const flat = (x0, x1, z0, z1, y, hex, k = 0) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex, k);

const XA = -51.2, XB = -19.9, XC = -9, XD = 24, XE = 25.1, ZA = -30.2, ZB = -6.2, ZC = 7.9, ZD = 15.7, ZE = 33.8, ZF = 53.5;
const wards = (f, l, from, o = {}) => { if (from < P) ribbon(f, 0, l, G, 2, F1, o); ribbon(f, 0, l, P, 6, F2, o); cap(f, l, T); };
{ // Ward bars, clockwise from the entrance front. The lower floor shows where the hill falls away.
  let l, f;
  [l, f] = run(XE, ZE, XE, ZD); base(f, l, G); endWall(f, l, G, P, F1); endWall(f, l, P, T, F2); cap(f, l, T, 1.15, 0, stone);
  [l, f] = run(XE, ZD, XC, ZD); base(f, l, G); wards(f, l, G);
  [l, f] = run(XC, ZD, XC, ZB); base(f, l, G); wards(f, l, G);
  [l, f] = run(XC, ZB, XD, ZB); base(f, l, L0); ribbon(f, 0, l, L0, 1, F1); wards(f, l, G);
  [l, f] = run(XD, ZB, XD, ZA); base(f, l, L0); endWall(f, l, L0, P, F1); endWall(f, l, P, T, F2); cap(f, l, T, 1.15, 0, stone);
  [l, f] = run(XD, ZA, XA, ZA); base(f, l, L0); ribbon(f, 0, l, L0, 1, F1); wards(f, l, G);
  for (const u of [4, 9.5, 15]) { bar(b, f, u - 1.9, u + 1.9, 1, L0 - .35, .1, .22, frame); for (let k = 0; k < 7; k++) panel(b, f, u - 1.75, u + 1.75, 1.05 + k * .43, 1.4 + k * .43, .235, 0x8f9593); }   // service bays on the low side
  bar(b, f, 1.4, 17.6, L0 - .3, L0 - .08, 0, 2.2, white);
  [l, f] = run(XA, ZA, XA, ZC); base(f, l, L0); ribbon(f, 0, l, L0, 1, F1); wards(f, l, G);
  [l, f] = run(XA, ZC, XB, ZC); wards(f, l, P);
  [l, f] = run(XB, ZC, XB, ZE); wards(f, l, P);
}
// Entrance front: glazed ground floor, stone frame round the middle bays.
const [LE, ef] = run(XB, ZE, XE, ZE), M = LE / 2, H = 9.4;
base(ef, LE, G);
for (const [p, q] of [[0, M - H], [M + H, LE]]) { ribbon(ef, p, q, G + F1, 1, F1, { bay: 2, lit: .3 }); ribbon(ef, p, q, P, 6, F2, { bay: 2, lit: .19 });
  curtainWall(b, ef, p + .8, q - .8, G + .1, G + F1 - .75, { cols: 6, rows: 2, glass, frame, lit: .55, d: -.28, bar: .07, depth: .12 }); bar(b, ef, p, q, G + F1 - .75, G + F1, -.3, .02, wall); for (const [a, c] of [[p, p + .8], [q - .8, q]]) bar(b, ef, a, c, G, G + F1, -.3, .1, stone); }
for (const s of BOTH) { const u = M + s * (H - .7); bar(b, ef, u - .7, u + .7, G, T + 2.6, -.4, 1.1, stone); for (let y = G + 1.4; y < T + 2; y += 1.4) panel(b, ef, u - .7, u + .7, y, y + .03, 1.112, stoneD); }
bar(b, ef, M - H, M + H, T - .3, T + 2.6, -.4, 1.1, stone); bar(b, ef, M - H - .15, M + H + .15, T + 2.6, T + 2.8, -.5, 1.25, white);
addQuad(b, ef(M + H, T, -.4), ef(M - H, T, -.4), ef(M - H, T + 2.6, -.4), ef(M + H, T + 2.6, -.4), stone);
ribbon(ef, M - H + 1.4, M + H - 1.4, G + F1, 1, F1, { bay: 2, lit: .35, end: .1, group: 99, sill: .3, head: 3.7 });
ribbon(ef, M - H + 1.4, M + H - 1.4, P, 6, F2, { bay: 2, lit: .24, end: .1, group: 99, sill: .7, head: 3.05, band: teal });
signText(b, ef, '전북대학교병원', M, T + .42, 1.65, { d: 1.14, hex: 0x2f7078, bucket: GLOW, w: .15, gap: .3 });
curtainWall(b, ef, M - H + 1.4, M + H - 1.4, G + .1, G + F1 - .5, { cols: 12, rows: 2, glass, frame, lit: .6, d: -.2, bar: .07, depth: .12 });
bar(b, ef, M - H + 1.4, M + H - 1.4, G + F1 - .5, G + F1, -.3, .1, white);
for (const c of [-3.3, 3.3]) { bar(b, ef, M + c - 1.9, M + c + 1.9, G + .04, G + 2.95, -.1, .35, frame); for (const s of BOTH) { panel(b, ef, M + c + (s < 0 ? -1.75 : .05), M + c + (s < 0 ? -.05 : 1.75), G + .1, G + 2.6, .37, 0x8b9ca0, GLOW); bar(b, ef, M + c + s * .15 - .03, M + c + s * .15 + .03, G + .8, G + 1.7, .37, .44, HUE.steel); } panel(b, ef, M + c - 1.7, M + c + 1.7, G + 1.35, G + 1.42, .385, 0xb9bdb8); }
// Drop-off canopy: a deep slab on round columns, open to cars at both ends.
{ const y = G + 3.7, D = 8.6, W = 11, cx = XB + M;
  addBox(b, cx - W, cx + W, y, y + .85, ZE + 1.1, ZE + D, white, 0, { bottom: true }); addBox(b, cx - W + .5, cx + W - .5, y + .85, y + .95, ZE + 1.3, ZE + D - .4, roof);
  panel(b, ef, M - W, M + W, y + .06, y + .15, D + .012, teal); signText(b, ef, '전북대학교병원', M, y + .22, .54, { d: D + .03, hex: teal, gap: .22 });
  for (const s of BOTH) panel(b, wallFrame(s < 0 ? 'left' : 'right', W + s * cx, 0, ZE + D / 2), -D / 2 + 1.1, D / 2 - 1.1, y + .06, y + .15, .012, teal);
  for (const u of [-9.6, -3.4, 3.4, 9.6]) for (const z of [2, D - .8]) { if (z === 2 && Math.abs(u) < 5) continue; addPolyFrustum(b, { cx: cx + u, cz: ZE + z, y0: G - .6, y1: y, r0: .3, r1: .3, sides: 10, hex: 0x9d9e99 }); addPolyFrustum(b, { cx: cx + u, cz: ZE + z, y0: G - .6, y1: G + .55, r0: .42, r1: .4, sides: 10, hex: stoneD }); }
  for (const u of [-7.5, -2.5, 2.5, 7.5]) for (const z of [3, 6]) addBox(b, cx + u - .8, cx + u + .8, y - .04, y + .01, ZE + z, ZE + z + .28, 0xeadfc4, GLOW, { bottom: true, top: false });
  paving(b, cx - 12.5, cx + 12.5, ZE, ZE + 3.1, G + .02, { size: 1.05, hex: 0x8f8b84 }); addBox(b, cx - 12.5, cx + 12.5, 0, G - .01, ZE, ZE + 3.1, stoneD); addBox(b, cx - 12.5, cx + 12.5, 0, G - .11, ZE + 3.1, ZE + D + .6, 0x5c5d5e);   // kerb and drive
  for (let i = 0; i < 12; i++) addBox(b, cx - 5.5 + i, cx - 5 + i, G - .11, G - .095, ZE + 3.4, ZE + 7, 0xa9a89f);
  for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) { const x = cx - 8.4 + i * 2.4; addPolyFrustum(b, { cx: x, cz: ZE + 2.8, y0: G, y1: G + .85, r0: .08, r1: .08, sides: 8, hex: 0x55595a }); addPolyFrustum(b, { cx: x, cz: ZE + 2.8, y0: G + .64, y1: G + .74, r0: .086, r1: .086, sides: 8, hex: 0xb5a04a }); }
  for (const x of [cx - 11, cx + 11]) { addBox(b, x - 1, x + 1, G + .38, G + .46, ZE + .5, ZE + .95, HUE.woodPale, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .8 - .04, x + s * .8 + .04, G, G + .38, ZE + .52, ZE + .93, frame); } }

// Clinic block: a lower entrance on the downhill front, two floors above it.
{ let [l, f] = run(XA, ZC, XA, ZF); base(f, l, L0); ribbon(f, 0, l, L0, 3, F1, { bay: 2.1 }); cap(f, l, P, 1);
  [l, f] = run(XB, ZF, XB, ZE); base(f, l, L0); ribbon(f, 0, l, L0, 3, F1, { bay: 2.1 }); cap(f, l, P, 1);
  [l, f] = run(XA, ZF, XB, ZF); base(f, l, L0); ribbon(f, 0, l, G, 2, F1, { bay: 1.95, group: 4, lit: .3 }); cap(f, l, P, 1);
  const m = l / 2; for (const [p, q] of [[.8, m - 4.5], [m + 4.5, l - .8]]) curtainWall(b, f, p, q, L0 + .5, G - .8, { cols: 5, rows: 2, glass, frame, lit: .4, d: -.28, bar: .06, depth: .12 }), bar(b, f, p, q, L0, L0 + .5, -.3, .02, stone);
  bar(b, f, 0, l, G - .8, G, -.3, .02, wall); for (const [p, q] of [[0, .8], [m - 4.5, m - 3.7], [m + 3.7, m + 4.5], [l - .8, l]]) bar(b, f, p, q, L0, G, -.3, .12, stone);
  curtainWall(b, f, m - 3.7, m + 3.7, L0 + .05, G - .8, { cols: 6, rows: 2, glass, frame, lit: .9, d: -.28, bar: .07, depth: .12 });
  bar(b, f, m - 1.8, m + 1.8, L0 + .04, L0 + 2.7, -.2, .1, frame); for (const s of BOTH) panel(b, f, m + (s < 0 ? -1.65 : .05), m + (s < 0 ? -.05 : 1.65), L0 + .1, L0 + 2.4, .12, 0x8b9ca0, GLOW);
  const y = L0 + 3.1; addQuad(b, f(m + 5, y, .1), f(m - 5, y, .1), f(m - 5, y, 2.6), f(m + 5, y, 2.6), 0x9b9d9a); bar(b, f, m - 5, m + 5, y, y + .5, .1, 2.6, white); signText(b, f, '외래진료', m, y + .07, .36, { d: 2.63, hex: teal, w: .12, gap: .3 });
  for (const s of BOTH) addStrut(b, f(m + s * 4.6, y + .5, 2.4), f(m + s * 4.6, y + 2.6, .1), .04, HUE.steel);
  paving(b, -41, -30, ZF, ZF + 3.6, L0 + .02, { size: 1.1, hex: 0x8f8b84 }); addBox(b, -41, -30, 0, L0 - .01, ZF, ZF + 3.6, stoneD);
  for (const [x0, x1] of [[-50.6, -41.6], [-29.4, -20.6]]) { addBox(b, x0, x1, 0, L0 + .4, ZF + .1, ZF + 1.5, 0x8a857b); flat(x0 + .15, x1 - .15, ZF + .2, ZF + 1.35, L0 + .42, 0x5d4d3c); for (let i = 0; i < 3; i++) addBlob(b, { x: x0 + 1.6 + i * 2.7, y: L0 + .62, z: ZF + .8, rx: 1.25, ry: .5, rz: .5, midHex: i % 2 ? 0x4c5a3c : 0x5e5a3e, jit: .3, seed: 3 + i * 5 }); } }

// Roofs, vents, tanks and lift rooms.
flat(XA, XB, ZC, ZF, P, roof); flat(XA, XD, ZA, ZB, T, roof); flat(XA, XC, ZB, ZC, T, roof); flat(XB, XC, ZC, ZD, T, roof); flat(XB, XE, ZD, ZE, T, roof);
function plant(x, z, y, w = 2.6, d = 2, h = 1.9) { addBox(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, 0x9ba09f); for (let k = 0; k < 3; k++) for (const [f, l] of [[wallFrame('front', d / 2, x, z), w], [wallFrame('left', w / 2, x, z), d]]) panel(b, f, -l * .42, l * .42, y + .5 + k * .38, y + .66 + k * .38, .015, 0x5c6365); addPolyFrustum(b, { cx: x, cz: z, y0: y + h, y1: y + h + .3, r0: d * .36, r1: d * .36, sides: 12, hex: 0x656c6e }); }
for (const [x, z] of [[-47, 14], [-43, 14], [-39, 14]]) plant(x, z, P);
for (const [x, z] of [[-44, 29], [-44, 42], [-28, 29], [-28, 42]]) { addBox(b, x - 1.5, x + 1.5, P, P + .5, z - 2.4, z + 2.4, white); addQuad(b, [x - 1.4, P + .52, z - 2.3], [x - 1.4, P + .52, z + 2.3], [x, P + 1, z + 2.3], [x, P + 1, z - 2.3], 0x6a838c, GLOW); addQuad(b, [x + 1.4, P + .52, z + 2.3], [x + 1.4, P + .52, z - 2.3], [x, P + 1, z - 2.3], [x, P + 1, z + 2.3], 0x7b939b); for (const s of BOTH) { const t = [[x - 1.4, P + .52, z + s * 2.3], [x + 1.4, P + .52, z + s * 2.3], [x, P + 1, z + s * 2.3]]; addTri(b, ...(s > 0 ? t : t.reverse()), white); } }
for (const [x0, x1, z0, z1, h] of [[-18.5, -10.5, -4, 12, 4.2], [-48, -38, -26, -17, 3.6], [9, 19, -24, -14, 3.6], [15, 22.5, 21, 29, 3.4]]) {
  addBox(b, x0, x1, T, T + h, z0, z1, wall); addBox(b, x0 - .25, x1 + .25, T + h, T + h + .22, z0 - .25, z1 + .25, white, 0, { bottom: true });
  const f = wallFrame('front', z1, (x0 + x1) / 2); for (const u of [-2, 0, 2]) panel(b, f, u - .6, u + .6, T + 1.3, T + 2.4, .02, glass); }
for (const [x, z] of [[-30, -21], [-25.5, -21]]) { addBox(b, x - 1.7, x + 1.7, T, T + .5, z - 1.7, z + 1.7, 0x85837d); addPolyFrustum(b, { cx: x, cz: z, y0: T + .5, y1: T + 3, r0: 1.7, r1: 1.7, sides: 16, hex: 0x7c94a0 }); addPolyFrustum(b, { cx: x, cz: z, y0: T + 3, y1: T + 3.4, r0: 1.7, r1: .4, sides: 16, hex: 0x8aa0aa }); }
for (const [x, z] of [[-1, -19], [4, -19], [-7, 25]]) plant(x, z, T, 2.8, 2.2, 2);
addStrut(b, [-14.5, T + 4.4, 4], [-14.5, T + 7.2, 4], .06, HUE.steel);
handrail(b, [[XB + .4, P + .02, ZF - .5], [XA + .6, P + .02, ZF - .5]], { step: 3, r: .02, rails: 1, h: 1.5 });
await finishModel(b, id, { quantum: .002, fine: 1 });
