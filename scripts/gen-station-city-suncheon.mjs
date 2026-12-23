// Suncheon Station, seen from the plaza on its south-west side. The outline is
// the building record in public/korea near 34.9458 N, 127.5032 E: a 123 m bar
// along the tracks, a 37 m hall standing forward and a passage over the lines.
// OhmyNews (2009) reports one basement and four upper floors, an exterior that
// recalls the wall of Naganeupseong and eaves curved like a tiled roof. Storey
// heights, materials, bay widths and the roof section are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1930, [.62, .52, .36]), id = 'station-city-suncheon', G = 1.5;
const white = 0xc7c8c3, dark = 0x4a5055, stone = 0x8f887b, roofC = 0x596169, glass = 0x4b626b, wood = 0x6e5c4c, lamp = 0xffe9c6, pale = 0xa9adab;
const X0 = -62.8, X1 = 60, ZB = -6, ZF = 12.5, H0 = -33.5, H1 = 4, ZH = 23.6, HC = (H0 + H1) / 2, HU = (H1 - H0) / 2;
const TS = G + 4.3, TM = G + 9.2, TH = G + 10.2;
const plane = z => (u, y, d = 0) => [u, y, z + d];

// Battered rampart: uneven field stones in rough courses, larger at the foot.
function rampart(f, u0, u1, top, { lean = .5, base = 0, fl = 0, fr = 0 } = {}) {
  const at = (u, y, d = 0) => { const t = (top - y) / (top - base), k = (u - u0) / (u1 - u0); return f(u + t * (fr * k - fl * (1 - k)), y, d + lean * t); };   // fl, fr close the battered corners
  addQuad(b, at(u0, base), at(u1, base), at(u1, top), at(u0, top), shade(stone, .6));
  for (let y = base, j = 0; y < top - .05; j++) {
    const h = Math.min(top - y, [.95, .8, .72, .66, .6, .56, .52, .5][Math.min(j, 7)]);
    for (let u = u0; u < u1 - .05;) { const w = Math.min(u1 - u, h * (1.15 + b.rng() * 1.1)), k = u1 - u - w < .35 ? u1 - u : w, e = .035, q = () => (b.rng() - .5) * .07, d = .03 + b.rng() * .07;
      addQuad(b, at(u + e, y + e + q() * .4, d), at(u + k - e, y + e + q() * .4, d), at(u + k - e - Math.abs(q()), y + h - e, d), at(u + e + Math.abs(q()), y + h - e, d), jitter(b, b.rng() < .25 ? 0x9b8d78 : stone, .2)); u += k; }
    y += h;
  }
  bar(b, f, u0 - .02, u1 + .02, top, top + .22, -.3, .22, shade(stone, 1.2));
}
function cassettes(f, u0, u1, y0, y1, w, h, hex) {
  panel(b, f, u0, u1, y0, y1, 0, shade(hex, .5));
  const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / n, c = (y1 - y0) / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) panel(b, f, u0 + i * a + .02, u0 + (i + 1) * a - .02, y0 + j * c + .02, y0 + (j + 1) * c - .02, .03, jitter(b, hex, .05));
}
// Upper storey of the bar: glass between timber-toned posts, like open bays.
function gallery(f, u0, u1, { bay = 4.2, y0 = TS + .22, y1 = TM, lit = .3 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / bay)), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) { const a = u0 + i * w;
    panel(b, f, a, a + w, y0, y0 + .75, .02, jitter(b, white, .04));
    curtainWall(b, f, a + .16, a + w - .16, y0 + .75, y1 - .5, { cols: 3, rows: 2, glass, frame: dark, lit, d: .02, bar: .05, depth: .06 }); }
  for (let i = 0; i <= n; i++) bar(b, f, u0 + i * w - .17, u0 + i * w + .17, y0, y1, 0, .38, wood);
  bar(b, f, u0, u1, y1 - .5, y1, 0, .3, wood); bar(b, f, u0, u1, y0 + .68, y0 + .82, 0, .2, white);
}

// Roofs: concave slopes with eaves that rise towards the corners.
function sweep({ x0, x1, z0, z1, eave, ridge, zr, lift, n, thick = .42, m = 5, seam = 1 }) {
  const c = (x0 + x1) / 2, U = (x1 - x0) / 2;
  const y = (x, z) => { const s = z > zr ? (z - zr) / (z1 - zr) : (zr - z) / (zr - z0), e = Math.abs((x - c) / U); return ridge + lift * .45 * e ** 3 - (ridge - eave) * (1.34 * s - .34 * s * s) + lift * .55 * e ** 3 * s * s; };
  const zs = Array.from({ length: m * 2 + 1 }, (_, k) => k < m ? z0 + (zr - z0) * k / m : zr + (z1 - zr) * (k - m) / m), P = (x, z, d = 0) => [x, y(x, z) + d, z];
  for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, e = x0 + (x1 - x0) * (i + 1) / n;
    for (let k = 0; k < m * 2; k++) { addQuad(b, P(a, zs[k + 1]), P(e, zs[k + 1]), P(e, zs[k]), P(a, zs[k]), jitter(b, roofC, .04));
      if (k < 2 || k > m * 2 - 3) addQuad(b, P(a, zs[k], -thick), P(e, zs[k], -thick), P(e, zs[k + 1], -thick), P(a, zs[k + 1], -thick), 0x7a675a);
      if (i % seam === 0) for (const s of BOTH) { const q = [[a, 0], [a + s * .07, 0]]; addQuad(b, ...(s < 0 ? [P(a - .06, zs[k], .01), P(a - .06, zs[k + 1], .01), P(a, zs[k + 1], .1), P(a, zs[k], .1)] : [P(a, zs[k], .1), P(a, zs[k + 1], .1), P(a + .06, zs[k + 1], .01), P(a + .06, zs[k], .01)]), 0x6d757c); } }
    for (const [z, s] of [[z1, 1], [z0, -1]]) { const q = [P(a, z, -thick), P(e, z, -thick), P(e, z, .04), P(a, z, .04)]; addQuad(b, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), white); const r = [P(a, z, -thick - .16), P(e, z, -thick - .16), P(e, z, -thick), P(a, z, -thick)].map(v => [v[0], v[1], v[2] - s * .25]); addQuad(b, ...(s > 0 ? r : [r[1], r[0], r[3], r[2]]), wood); }
    for (const s of BOTH) { const q = [[a, y(a, zr) - .05, zr + s * .35], [e, y(e, zr) - .05, zr + s * .35], [e, y(e, zr) + .42, zr + s * .16], [a, y(a, zr) + .42, zr + s * .16]]; addQuad(b, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), 0x495057); }
    addQuad(b, [a, y(a, zr) + .42, zr + .16], [e, y(e, zr) + .42, zr + .16], [e, y(e, zr) + .42, zr - .16], [a, y(a, zr) + .42, zr - .16], 0x495057); }
  for (const [x, s] of [[x0, -1], [x1, 1]]) for (let k = 0; k < m * 2; k++) { const q = [P(x, zs[k], -thick), P(x, zs[k + 1], -thick), P(x, zs[k + 1], .04), P(x, zs[k], .04)]; addQuad(b, ...(s < 0 ? q : q.reverse()), white); }
  return y;
}
const mainY = sweep({ x0: X0 - 2.2, x1: X1 + 2.2, z0: ZB - 2, z1: ZF + 2.4, eave: G + 9.35, ridge: G + 11.7, zr: 3, lift: 1.9, n: 32, m: 3, seam: 1 });
const hallY = sweep({ x0: H0 - 3.4, x1: H1 + 3.4, z0: .8, z1: ZH + 4, eave: G + 10.2, ridge: G + 14, zr: 9, lift: 2.6, n: 20, m: 4, seam: 1 });
// Wall between a level head and the curved soffit above it.
const infill = (f, sx, u0, u1, y0, zOf, yOf, n, hex, drop = .42, glow = 0) => { for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, e = u0 + (u1 - u0) * (i + 1) / n, h = u => { const p = f(u, 0); return yOf(p[0], p[2]) - drop + .02; }; const on = glow && b.rng() < glow; addQuad(b, f(a, y0), f(e, y0), f(e, h(e)), f(a, h(a)), on ? shade(HUE.glassPale, 1) : jitter(b, hex, .1), on ? GLOW : 0); if (glow) bar(b, f, a - .05, a + .05, y0, Math.min(h(a), h(e)), 0, .08, dark); } };

// Long bar.
const left = wallFrame('left', -X0, 0, (ZB + ZF) / 2), right = wallFrame('right', X1, 0, (ZB + ZF) / 2), V = (ZF - ZB) / 2;
for (const [a, c] of [[X0, H0], [H1, X1]]) {
  const f = plane(ZF), n = Math.round((c - a) / 8), w = (c - a) / n;
  // Rampart piers with shopfronts and office windows cut between them.
  for (let i = 0; i < n; i++) { const o = a + i * w, r = o + w;
    rampart(f, o, o + 2.3, TS, { fl: a === X0 && !i ? .5 : 0 }); rampart(f, r - 2.3, r, TS, { fr: c === X1 && i === n - 1 ? .5 : 0 }); rampart((u, y, d = 0) => f(u, y, d), o + 2.3, r - 2.3, G + .75, { lean: .42 });
    panel(b, f, o + 2.3, r - 2.3, G + .7, TS, .04, dark);
    curtainWall(b, f, o + 2.42, r - 2.42, G + 1.1, TS - .5, { cols: 3, rows: 1, glass, frame: dark, lit: .5, d: .1, bar: .07, depth: .08 });
    bar(b, f, o + 2.3, r - 2.3, TS - .5, TS - .02, .04, .5, wood);
  }
  gallery(f, a + .1, c - .1); infill(f, 1, a, c, TM, 0, mainY, n, white);
}
for (const f of [left, right]) { rampart(f, -V, V, TS, { fl: f === right ? .5 : 0, fr: f === left ? .5 : 0 }); gallery(f, -V + .1, V - .1, { bay: 4.6 }); infill(f, 1, -V, V, TM, 0, mainY, 8, white); }
{ const f = wallFrame('back', -ZB), n = 15, w = (X1 - X0) / n, off = (X0 + X1) / 2, g = (u, y, d = 0) => f(u - off, y, d), L = (X1 - X0) / 2;
  cassettes(g, -L, L, 0, TM, 8, 2.2, white); infill(g, 1, -L, L, TM, 0, mainY, 14, white);
  for (let i = 0; i < n; i++) { const u = -L + (i + .5) * w; if (Math.abs(-(u - off) - 13.6) < 6.5) continue;
    curtainWall(b, g, u - 2.8, u + 2.8, G + 5.2, G + 7.9, { cols: 4, rows: 1, glass, frame: dark, lit: .3, d: .06, bar: .06, depth: .08 }); bar(b, g, u - 3, u + 3, G + 7.9, G + 8.05, .03, .5, pale);
    if (i % 3) curtainWall(b, g, u - 2.8, u + 2.8, G + 1.2, G + 3, { cols: 4, rows: 1, glass, frame: dark, lit: .3, d: .06, bar: .06, depth: .08 }); else { bar(b, g, u - 1.8, u + 1.8, G + .05, G + 2.8, .03, .16, dark); for (let k = 0; k < 5; k++) panel(b, g, u - 1.65, u + 1.65, G + .12 + k * .52, G + .58 + k * .52, .17, 0x7f8687); } } }

// Entrance hall: tall glass between round timber-toned columns, stone shoulders.
const F = plane(ZH), SH = 3.6;
for (const s of BOTH) { const p = s < 0 ? H0 : H1 - SH; rampart(F, p, p + SH, G + 6.6, { lean: .75, fl: s < 0 ? .75 : 0, fr: s > 0 ? .75 : 0 }); cassettes(F, p, p + SH, G + 6.82, TH, 1.8, 1.1, white);
  const g = wallFrame(s < 0 ? 'left' : 'right', HU, HC, 0), lo = s < 0 ? ZF : -ZH, hi = s < 0 ? ZH : -ZF;
  rampart(g, lo, hi, TS, { fl: s > 0 ? .5 : 0, fr: s < 0 ? .5 : 0 }); gallery(g, lo + .1, hi - .1, { bay: 3.7, y1: TH }); infill(g, 1, lo, hi, TH, 0, hallY, 5, glass, .42, .3);
  const m = s < 0 ? .8 : -ZF, q = s < 0 ? ZF : -.8; infill(g, 1, m, q, TM - 1, 0, hallY, 4, white); }
const A = H0 + SH, C = H1 - SH, W = (C - A) / 7;
curtainWall(b, F, A, C, G + .05, G + 3.4, { cols: 21, rows: 1, glass, frame: dark, lit: .75, d: -.5, bar: .07, depth: .1 });
curtainWall(b, F, A, C, G + 4.5, TH, { cols: 21, rows: 4, glass, frame: dark, lit: .32, d: -.5, bar: .06, depth: .1 });
bar(b, F, A, C, G + 3.4, G + 4.5, -.55, -.1, white); bar(b, F, A, C, G + 7.3, G + 7.56, -.5, -.2, white);
infill((u, y, d = 0) => F(u, y, d - .4), 1, H0, H1, TH, 0, hallY, 21, glass, .42, .3); bar(b, F, H0, H1, TH - .1, TH + .16, -.5, .1, wood);
for (let i = 0; i <= 7; i++) { const x = A + i * W, y = hallY(x, ZH + 1.1) - .42;
  addPolyFrustum(b, { cx: x, cz: ZH + 1.1, y0: 0, y1: y, r0: .34, r1: .28, sides: 12, hex: wood, capTop: false }); addPolyFrustum(b, { cx: x, cz: ZH + 1.1, y0: G, y1: G + .5, r0: .52, r1: .46, sides: 12, hex: stone });
  for (const [dx, dz] of [[-1.5, 1.6], [1.5, 1.6], [0, 2.3]]) { const p = [x + dx, hallY(x + dx, ZH + 1.1 + dz) - .5, ZH + 1.1 + dz]; addStrut(b, [x, y - 1.7, ZH + 1.1], p, .09, wood); }
  addStrut(b, [x, y - .5, ZH + 1.1], [x, y - .5, ZH - .4], .1, wood); }
for (const u of [HC - W * 2, HC, HC + W * 2]) { bar(b, F, u - 2.5, u + 2.5, G + .04, G + 3.05, -.45, .5, dark);
  for (let k = -2; k < 2; k++) { panel(b, F, u + k * 1.17 + .04, u + k * 1.17 + 1.12, G + .1, G + 2.5, .52, 0x8fa2a6, GLOW); bar(b, F, u + k * 1.17 - .04, u + k * 1.17 + .04, G + .06, G + 2.55, .5, .58, pale); bar(b, F, u + k * 1.17 + .1, u + k * 1.17 + 1.05, G + 1.02, G + 1.1, .52, .56, pale); }
  panel(b, F, u - 2.3, u + 2.3, G + 2.66, G + 2.9, .52, lamp, GLOW); }
bar(b, F, HC - 5.2, HC + 5.2, G + 3.42, G + 4.48, -.1, .1, 0x3a5768); bar(b, F, HC - 5.2, HC + 5.2, G + 3.3, G + 3.38, -.1, .16, lamp, GLOW);
signText(b, F, '순천역', HC, G + 3.55, .82, { d: .13, bucket: GLOW, gap: .5 });

// Flat canopy along the right half of the bar, over the taxi and bus side.
addBox(b, H1 + .6, X1 - 6, G + 3.55, G + 3.85, ZF + .8, ZF + 4.6, white, 0, { bottom: true });
for (let i = 0; i < 9; i++) { const x = H1 + 2.4 + i * 5.8; addPolyFrustum(b, { cx: x, cz: ZF + 3.9, y0: 0, y1: G + 3.56, r0: .13, r1: .13, sides: 8, hex: pale, capTop: false }); addBox(b, x + 2.2, x + 3.4, G + 3.52, G + 3.56, ZF + 2.5, ZF + 2.7, lamp, GLOW, { bottom: true, top: false }); }

// Passage over the tracks: trussed glass gallery on paired piers.
const PC = 13.6, PW = 4, PY = G + 5.4, PT = G + 8.9;
for (let k = 0; k < 10; k++) { const z = ZB - k * 5.6, e = z - 5.6;
  addBox(b, PC - PW, PC + PW, PY - .7, PY, e, z, 0xa9a7a0, 0, { bottom: true });
  for (const s of BOTH) { const x = PC + s * PW, g = (u, y, d = 0) => [x + s * d, y, s > 0 ? z - u : e + u];
    panel(b, g, 0, 5.6, PY, PY + .7, .02, jitter(b, white, .04)); curtainWall(b, g, 0, 5.6, PY + .7, PT - .4, { cols: 2, rows: 1, glass, frame: dark, lit: .4, bar: .06, depth: .07 }); bar(b, g, 0, 5.6, PT - .4, PT, 0, .1, white);
    addStrut(b, g(.1, PY + .1, .12), g(2.8, PT - .2, .12), .07, white); addStrut(b, g(2.8, PT - .2, .12), g(5.5, PY + .1, .12), .07, white);
    const q = [[x + s * .45, PT, z], [x + s * .45, PT, e], [PC, PT + .85, e], [PC, PT + .85, z]]; addQuad(b, ...(s > 0 ? q : q.reverse()), k % 2 ? roofC : shade(roofC, 1.06));
    if (k % 3 === 2) { addBox(b, PC + s * 2.6 - .4, PC + s * 2.6 + .4, 0, PY - 1.3, z - .5, z + .5, 0x9f9d96); if (s > 0) addBox(b, PC - 3.7, PC + 3.7, PY - 1.3, PY - .7, z - .6, z + .6, 0xa9a7a0, 0, { bottom: true }); } } }
{ const z = ZB - 56, f = (u, y, d = 0) => [PC - u, y, z - d]; curtainWall(b, f, -PW, PW, PY, PT, { cols: 5, rows: 2, glass, frame: dark, lit: .3, bar: .07, depth: .08 }); bar(b, f, -PW, PW, PT - .1, PT + .1, 0, .3, white); addQuad(b, f(-PW - .4, PT), f(PW + .4, PT), f(.02, PT + .85), f(-.02, PT + .85), white);
  addBox(b, PC - 1.6, PC + 1.6, 0, PY - .6, z + .4, z + 3.4, 0xa9a7a0); }

// Forecourt.
addBox(b, H0 - 1, H1 + 1, 0, G + .03, ZH - .6, ZH + 9, shade(stone, .85)); paving(b, H0 - .9, H1 + .9, ZH - .4, ZH + 8.9, G + .06, { size: 2.1, hex: 0x9a968c, bed: false });
for (let i = 0; i < 19; i++) addBox(b, H0 + i * 1.98, H0 + 1.6 + i * 1.98, G + .055, G + .075, ZH + 5.4, ZH + 5.7, 0xa9883e);
for (let i = 0; i < 11; i++) addPolyFrustum(b, { cx: H0 + i * 3.75, cz: ZH + 8.5, y0: G, y1: G + .8, r0: .1, r1: .09, sides: 8, hex: 0x7d8385 });
let seed = 5;
for (const x of [H0 + 4, HC - 6.4, HC + 6.4, H1 - 4]) { rampart(plane(ZH + 7.9), x - 1.9, x + 1.9, G + .5, { lean: .06, base: G }); addBox(b, x - 1.9, x + 1.9, G, G + .5, ZH + 6.6, ZH + 7.88, stone); for (let k = 0; k < 4; k++) addBlob(b, { x: x - 1.3 + k * .87, y: G + .78, z: ZH + 7.2, rx: .6, ry: .42, rz: .5, midHex: k % 2 ? 0x4c613f : 0x5a6e44, jit: .3, seed: seed += 7 }); }
for (const x of [H0 + .5, HC - 10.5, HC + 10.5, H1 - .5]) { addPolyFrustum(b, { cx: x, cz: ZH + 7.6, y0: G, y1: G + 5.4, r0: .1, r1: .06, sides: 8, hex: dark }); addBox(b, x - .5, x + .5, G + 5.4, G + 5.5, ZH + 7.45, ZH + 7.75, dark, 0, { bottom: true }); addBox(b, x - .42, x + .42, G + 5.35, G + 5.4, ZH + 7.5, ZH + 7.7, lamp, GLOW, { bottom: true }); }
await finishModel(b, id, { quantum: .002, fine: 1.3 });
