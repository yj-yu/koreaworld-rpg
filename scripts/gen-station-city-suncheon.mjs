// Suncheon Station, seen from the plaza on its south-west side. The plan is the
// building record in public/korea near 34.9458 N, 127.5032 E, and an aerial
// picture (looked at for proportions only) gives the roofs: one long silver roof
// swept like an eave over the 37 m hall, flat white and grey roofs with parapets
// on the wings, a low white-rimmed wing at the right end and a flat passage over
// the lines with covered stairs. OhmyNews (2009) reports one basement and four
// upper floors, an exterior that recalls the wall of Naganeupseong and eaves
// curved like a tiled roof. Storey heights, materials, bay widths, the exact
// roof section and the sign are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1930, [.62, .52, .36]), id = 'station-city-suncheon', G = 1.5;
const white = 0xc7c8c3, dark = 0x4a5055, stone = 0x8f887b, glass = 0x4b626b, wood = 0x6e5c4c, lamp = 0xffe9c6, pale = 0xa9adab, grey = 0x86857c, sky = 0xbcc6ca;
const H0 = -33.5, H1 = 4, ZH = 23.6, HC = (H0 + H1) / 2, HU = (H1 - H0) / 2, TS = G + 4.3, TM = G + 9.1;
const plane = z => (u, y, d = 0) => [u, y, z + d];

// Battered rampart: uneven field stones in rough courses, larger at the foot.
function rampart(f, u0, u1, top, { lean = .5, base = 0, fl = 0, fr = 0 } = {}) {
  const at = (u, y, d = 0) => { const t = (top - y) / (top - base), k = (u - u0) / (u1 - u0); return f(u + t * (fr * k - fl * (1 - k)), y, d + lean * t); };   // fl, fr close the battered corners
  addQuad(b, at(u0, base), at(u1, base), at(u1, top), at(u0, top), shade(stone, .6));
  for (let y = base, j = 0; y < top - .05; j++) {
    const h = Math.min(top - y, [1.2, 1.1, 1.05, 1][Math.min(j, 3)]);
    for (let u = u0; u < u1 - .05;) { const w = Math.min(u1 - u, h * (1.3 + b.rng() * 1.2)), k = u1 - u - w < .35 ? u1 - u : w, e = .035, q = () => (b.rng() - .5) * .07, d = .03 + b.rng() * .07;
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
function gallery(f, u0, u1, { bay = 4.6, y0 = TS + .22, y1 = TM, lit = .3 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / bay)), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) { const a = u0 + i * w;
    panel(b, f, a, a + w, y0, y0 + .75, .02, jitter(b, white, .04));
    curtainWall(b, f, a + .16, a + w - .16, y0 + .75, y1 - .5, { cols: 2, rows: 2, glass, frame: dark, lit, d: .02, bar: .05, depth: .06 }); }
  for (let i = 0; i <= n; i++) bar(b, f, u0 + i * w - .17, u0 + i * w + .17, y0, y1, 0, .38, wood);
  bar(b, f, u0, u1, y1 - .5, y1, 0, .3, wood); bar(b, f, u0, u1, y0 + .68, y0 + .82, 0, .2, white);
}


// Hall roof: a silver sheet that falls from the crest and flattens into the front eave.
const PZ = [1.4, 3, 4.6, 6, 7.6, 9.6, 12, 15, 18.5, 22.5, 25.4, 27.4], PY = [12.2, 14.2, 15.1, 15.35, 14.95, 14.1, 13.05, 11.95, 11.1, 10.7, 10.75, 10.95].map(v => v + G);
const roofY = z => { let k = 0; while (k < PZ.length - 2 && z > PZ[k + 1]) k++; return PY[k] + (PY[k + 1] - PY[k]) * (z - PZ[k]) / (PZ[k + 1] - PZ[k]); };
{
  const x0 = H0 - 1.8, x1 = H1 + 1.8, n = 14, w = (x1 - x0) / n, t = .45;
  for (let i = 0; i < n; i++) { const a = x0 + i * w, c = a + w;
    for (let k = 1; k < PZ.length; k++) { const p = PZ[k - 1], q = PZ[k], y = PY[k - 1], z = PY[k]; addQuad(b, [a, z, q], [c, z, q], [c, y, p], [a, y, p], jitter(b, 0xb4babc, .02)); if (i) addStrut(b, [a, y + .02, p], [a, z + .02, q], .04, 0x8f979a);
      if (k > 9 || k < 2) addQuad(b, [a, y - t, p], [c, y - t, p], [c, z - t, q], [a, z - t, q], shade(wood, i % 2 ? 1.25 : 1.15)); }
    const e = PZ.length - 1; addQuad(b, [a, PY[e] - t, PZ[e]], [c, PY[e] - t, PZ[e]], [c, PY[e], PZ[e]], [a, PY[e], PZ[e]], white); addQuad(b, [c, PY[0] - t, PZ[0]], [a, PY[0] - t, PZ[0]], [a, PY[0], PZ[0]], [c, PY[0], PZ[0]], white); }
  for (const s of BOTH) for (let k = 1; k < PZ.length; k++) { const p = PZ[k - 1], q = PZ[k], x = s < 0 ? x0 : x1, h = s < 0 ? H0 : H1, v = [[x, PY[k] - t, q], [x, PY[k - 1] - t, p], [x, PY[k - 1] + .06, p], [x, PY[k] + .06, q]], u = [[x, PY[k - 1] - t, p], [x, PY[k] - t, q], [h, PY[k] - t, q], [h, PY[k - 1] - t, p]]; addQuad(b, ...(s > 0 ? v : v.reverse()), white); addQuad(b, ...(s > 0 ? u : u.reverse()), shade(wood, 1.2)); }
}
// Hall sides: stone shoulder, bay glazing above, wall up to the roof curve.
for (const s of BOTH) {
  const g = wallFrame(s < 0 ? 'left' : 'right', HU, HC, 0), at = z => s < 0 ? z : -z, zs = [3, 6, 9, 12, 15, 18, 21, ZH];
  addBox(b, s < 0 ? H0 : H1 - .3, s < 0 ? H0 + .3 : H1, 0, TM - .5, 3, ZH, white);
  const lo = Math.min(at(13), at(ZH)), hi = Math.max(at(13), at(ZH)); rampart(g, lo, hi, TS, { fl: s > 0 ? .5 : 0, fr: s < 0 ? .5 : 0 }); gallery(g, lo + .1, hi - .1, { bay: 3.5, lit: .35 });
  for (let k = 1; k < zs.length; k++) { const p = Math.min(at(zs[k - 1]), at(zs[k])), q = Math.max(at(zs[k - 1]), at(zs[k])), h = u => roofY(Math.abs(u)) - .43, y0 = TM - .55, ok = zs[k] > 11; addQuad(b, g(p, y0), g(q, y0), g(q, h(q)), g(p, h(p)), ok ? jitter(b, glass, .1) : jitter(b, white, .03), ok && k % 3 === 0 ? GLOW : 0); if (ok) bar(b, g, p - .06, p + .06, y0, Math.min(h(p), h(q)), 0, .08, dark); }
}
{ const g = wallFrame('back', -3, HC); panel(b, g, -HU, HU, TM - 1, roofY(3) - .43, 0, white); }
// Hall front: tall glass between round timber-toned columns, stone shoulders.
const F = plane(ZH), SH = 3.4, A = H0 + SH, C = H1 - SH, W = (C - A) / 7, TH = roofY(ZH) - .43;
for (const s of BOTH) { const p = s < 0 ? H0 : H1 - SH; rampart(F, p, p + SH, G + 6.6, { lean: .75, fl: s < 0 ? .75 : 0, fr: s > 0 ? .75 : 0 }); cassettes(F, p, p + SH, G + 6.82, TH, 1.7, 1.3, white); }
curtainWall(b, F, A, C, G + .05, G + 3.4, { cols: 14, rows: 1, glass, frame: dark, lit: .75, d: -.5, bar: .07, depth: .1 });
curtainWall(b, F, A, C, G + 4.5, TH, { cols: 14, rows: 3, glass, frame: dark, lit: .32, d: -.5, bar: .06, depth: .1 });
bar(b, F, A, C, G + 3.4, G + 4.5, -.55, -.1, white);
for (let i = 0; i <= 7; i++) { const x = A + i * W, z = ZH + 1.1, y = roofY(z) - .45;
  addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: y, r0: .34, r1: .28, sides: 10, hex: wood, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .5, r0: .52, r1: .46, sides: 10, hex: stone });
  for (const [dx, dz] of [[-1.4, 1.4], [1.4, 1.4]]) addStrut(b, [x, y - 1.6, z], [x + dx, roofY(z + dz) - .5, z + dz], .09, wood); addStrut(b, [x, y - .4, z], [x, y - .4, ZH - .4], .1, wood); }
for (const u of [HC - W * 2, HC, HC + W * 2]) { bar(b, F, u - 2.4, u + 2.4, G + .04, G + 3.05, -.45, .5, dark);
  for (let k = -2; k < 2; k++) { panel(b, F, u + k * 1.17 + .04, u + k * 1.17 + 1.12, G + .1, G + 2.5, .52, 0x8fa2a6, GLOW); bar(b, F, u + k * 1.17 + .1, u + k * 1.17 + 1.05, G + 1.02, G + 1.1, .52, .56, pale); }
  panel(b, F, u - 2.3, u + 2.3, G + 2.66, G + 2.9, .52, lamp, GLOW); }
// Station name in large letters on the front eave, small name over the doors.
{ const e = plane(26.7), y = roofY(26.7) + .25; for (const v of [.25, 1.75]) bar(b, e, HC - 5.6, HC + 5.6, y + v, y + v + .08, -.16, -.06, dark); for (let k = 0; k < 6; k++) { const u = HC - 5.4 + k * 2.16; addStrut(b, e(u, y - .3, -.12), e(u, y + 1.95, -.12), .05, dark); addStrut(b, e(u, y - .3, -1.6), e(u, y + 1.7, -.12), .04, dark); } signText(b, e, '순천역', HC, y, 2.2, { d: 0, bucket: GLOW, gap: .8, hex: 0x3a6c9c, w: .14 }); }
bar(b, F, HC - 4, HC + 4, G + 3.42, G + 4.48, -.1, .1, 0x3a5768); signText(b, F, '순천역', HC, G + 3.6, .7, { d: .13, bucket: GLOW, gap: .5 });

// Wings: flat roofs behind white parapets.
function block(x0, x1, z0, z1, top, roof, rim = white, room = .3) {
  addBox(b, x0, x1, 0, top, z0, z1, white, 0, {}); addQuad(b, [x0, top + .02, z1], [x1, top + .02, z1], [x1, top + .02, z0], [x0, top + .02, z0], roof);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const [s, d, h] of [['front', (z1 - z0) / 2, (x1 - x0) / 2], ['back', (z1 - z0) / 2, (x1 - x0) / 2], ['left', (x1 - x0) / 2, (z1 - z0) / 2], ['right', (x1 - x0) / 2, (z1 - z0) / 2]]) { const f = wallFrame(s, d, cx, cz); bar(b, f, -h - .1, h + .1, top - .45, top + .55, -room, .12, rim); panel(b, wallFrame({ front: 'back', back: 'front', left: 'right', right: 'left' }[s], -d + room, cx, cz), -h, h, top, top + .55, 0, shade(rim, .8)); }
}
const XL = -63.3, XR = 63.4, T3 = G + 9.8;
block(XL, H0, -5.2, 12.6, T3, sky); block(-30, -12, -7.4, 3, T3 + .5, sky); block(-12, 17, -7.4, 4, T3 - .4, grey, pale); block(17, XR, -6.6, 4, T3, grey, pale); block(H1, 31, 4, 13.6, G + 8.6, 0x7e7e77, pale); block(36, 61.4, 4, 10.4, G + 4.3, 0x5c5e5c, white, .9);
for (const [x, z, w, d, h] of [[24, -4, 1.6, 1.1, 1.3], [30, -4, 1.3, 1.1, 1.1], [35, -3.6, 2, 1.4, 2], [-2, -3, 2.4, 1.8, 2.2], [-46, -2, 1.6, 1.1, 1.2]]) addBox(b, x - w, x + w, T3 - .4, T3 + h, z - d, z + d, 0xa2a7a6);
const top = T3 - .45;
function stoneFront(f, a, c, n, y1, ends = [0, 0]) { const w = (c - a) / n;
  for (let i = 0; i < n; i++) { const o = a + i * w, r = o + w; rampart(f, o, o + 2.1, TS, { fl: ends[0] && !i ? .5 : 0 }); rampart(f, r - 2.1, r, TS, { fr: ends[1] && i === n - 1 ? .5 : 0 }); rampart(f, o + 2.1, r - 2.1, G + .75, { lean: .42 });
    panel(b, f, o + 2.1, r - 2.1, G + .7, TS, .04, dark); curtainWall(b, f, o + 2.2, r - 2.2, G + 1.1, TS - .5, { cols: 3, rows: 1, glass, frame: dark, lit: .5, d: .1, bar: .07, depth: .08 }); bar(b, f, o + 2.1, r - 2.1, TS - .5, TS - .02, .04, .5, wood); }
  gallery(f, a + .1, c - .1, { y1 }); }
stoneFront(plane(12.6), XL, H0, 3, top, [1, 0]); stoneFront(plane(13.6), H1, 31, 3, G + 8.15, [0, 1]);
rampart(plane(4), 31, 36, TS); gallery(plane(4), 31.2, XR - .1, { y0: G + 4.9, y1: top, bay: 6.4 }); 
{ const f = wallFrame('left', -XL, 0, 3.7); rampart(f, -8.9, 8.9, TS, { fr: .5 }); gallery(f, -8.8, 8.8, { bay: 5.9, y1: top }); const g = wallFrame('right', XR, 0, -1.3); rampart(g, -5.3, 5.3, TS, {}); gallery(g, -5.2, 5.2, { bay: 5.2, y1: top }); const e = wallFrame('right', 31, 0, 8.8); rampart(e, -4.8, 4.8, TS, { fl: .5 }); gallery(e, -4.7, 4.7, { bay: 4.7, y1: G + 8.15 }); }
// Low wing: shops under the white rim.
{ const f = plane(10.4); for (let i = 0; i < 5; i++) { const a = 36.3 + i * 5; curtainWall(b, f, a, a + 4.6, G - .6, G + 2.9, { cols: 3, rows: 1, glass, frame: dark, lit: .6, d: .02, bar: .07, depth: .1 }); bar(b, f, a - .3, a, G - 1.4, G + 3.8, 0, .25, stone); } bar(b, f, 36, 61.4, G + 2.9, G + 3.1, 0, 1.4, white); const g = wallFrame('right', 61.4, 0, 7.2); panel(b, g, -3.2, 3.2, 0, G + .4, .02, stone); }
// Rear: panels, high windows, service doors.
for (const [x0, x1, z, n] of [[XL, -30, 5.2, 5], [-30, -12, 7.4, 3], [-12, 7.5, 7.4, 3], [18.6, XR, 6.6, 7]]) { const f = wallFrame('back', z), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const u = -x1 + (i + .5) * w; curtainWall(b, f, u - w * .34, u + w * .34, G + 5.4, G + 7.8, { cols: 3, rows: 1, glass, frame: dark, lit: .3, d: .02, bar: .06, depth: .08 }); bar(b, f, u + w / 2 - .06, u + w / 2 + .06, G, top, 0, .05, pale); if (i % 3 === 1) { bar(b, f, u - 1.6, u + 1.6, G + .05, G + 2.8, .02, .14, dark); for (let k = 0; k < 4; k++) panel(b, f, u - 1.5, u + 1.5, G + .12 + k * .66, G + .7 + k * .66, .15, 0x7f8687); } else curtainWall(b, f, u - w * .3, u + w * .3, G + 1.2, G + 3, { cols: 2, rows: 1, glass, frame: dark, lit: .3, d: .02, bar: .06, depth: .08 }); } }
// Low canopies: left end and the taxi side.
for (const [x0, x1, z0, z1] of [[-49, H0 - .8, 13, 17], [H1 + 2.6, 33, 14, 18]]) { addBox(b, x0, x1, G + 3.5, G + 3.8, z0, z1, white, 0, { bottom: true }); const n = Math.round((x1 - x0) / 5.2); for (let i = 0; i <= n; i++) { const x = x0 + .6 + i * (x1 - x0 - 1.2) / n; addPolyFrustum(b, { cx: x, cz: z1 - .7, y0: 0, y1: G + 3.5, r0: .13, r1: .13, sides: 8, hex: pale, capTop: false }); if (i < n) addBox(b, x + 2, x + 3.2, G + 3.46, G + 3.5, z1 - 2, z1 - 1.8, lamp, GLOW, { bottom: true, top: false }); } }

// Passage over the lines: flat roof with a low rim, glazed sides, paired piers.
const PC = 13.5, PW = 4, PB = G + 5.4, PT = G + 8.9;
addBox(b, PC - PW, PC + PW, PB - .7, PB, -62.2, -7, 0xa9a7a0, 0, { bottom: true }); addQuad(b, [PC - PW, PT, -7.2], [PC + PW, PT, -7.2], [PC + PW, PT, -62.2], [PC - PW, PT, -62.2], grey);
for (const s of BOTH) { const f = wallFrame(s < 0 ? 'left' : 'right', PW, PC, -34.6); curtainWall(b, f, -27.6, 27.6, PB + .75, PT - .4, { cols: 14, rows: 1, glass, frame: dark, lit: .4, bar: .06, depth: .07 }); bar(b, f, -27.6, 27.6, PB - .05, PB + .75, 0, .06, white); bar(b, f, -27.6, 27.6, PT - .4, PT + .5, -.25, .14, pale); panel(b, wallFrame(s < 0 ? 'right' : 'left', -PW + .25, PC, -34.6), -27.6, 27.6, PT, PT + .5, 0, shade(pale, .8)); }
{ const f = wallFrame('back', 62.2, PC); curtainWall(b, f, -PW, PW, PB, PT, { cols: 5, rows: 2, glass, frame: dark, lit: .3, bar: .07, depth: .08 }); bar(b, f, -PW, PW, PT - .1, PT + .5, 0, .14, pale); }
for (const z of [-17.2, -34, -50.8]) { for (const s of BOTH) addBox(b, PC + s * 2.6 - .4, PC + s * 2.6 + .4, 0, PB - 1.3, z - .5, z + .5, 0x9f9d96); addBox(b, PC - 3.7, PC + 3.7, PB - 1.3, PB - .7, z - .6, z + .6, 0xa9a7a0, 0, { bottom: true }); }
// Lift boxes on the left and covered stairs down to the three platforms on the right.
for (const z of [-26.8, -43.2, -59.4]) {
  addBox(b, PC - PW - 2.6, PC - PW + .1, 0, PT + .3, z - 1.6, z + 1.6, pale); const g = (u, y, d = 0) => [PC - PW - 2.6 - d, y, z + u]; panel(b, g, -1.2, 1.2, G + 1.2, PT - .4, .02, glass, GLOW);
  const x0 = PC + PW, pts = [[0, PB], [1.6, PB], [12, G + .9], [18.4, G + .9]], w = 2.7, H = 3;
  for (let i = 0; i < 3; i++) { const [a, p] = pts[i], [c, q] = pts[i + 1], X = [x0 + a, x0 + c];
    addQuad(b, [X[0], p + H, z + w], [X[1], q + H, z + w], [X[1], q + H, z - w], [X[0], p + H, z - w], jitter(b, 0x7d5a55, .06)); addQuad(b, [X[0], p + H - .3, z - w], [X[1], q + H - .3, z - w], [X[1], q + H - .3, z + w], [X[0], p + H - .3, z + w], pale); if (i < 2) addQuad(b, [X[0], p - .35, z - w], [X[1], q - .35, z - w], [X[1], q - .35, z + w], [X[0], p - .35, z + w], 0xa9a7a0);
    for (const s of BOTH) { const zz = z + s * w, face = (lo, hi, hex, g2 = 0) => { const v = [[X[0], p + lo, zz], [X[1], q + lo, zz], [X[1], q + hi, zz], [X[0], p + hi, zz]]; addQuad(b, ...(s > 0 ? v : v.reverse()), hex, g2); }; face(H - .35, H + .08, white); face(-.35, i < 2 ? .9 : .8, white); if (i < 2) face(.9, H - .35, jitter(b, glass, .1)); else for (const t of [.04, .5, .96]) { const xx = X[0] + (X[1] - X[0]) * t; addStrut(b, [xx, 0, zz], [xx, q + H - .3, zz], .08, pale); } } }
  for (let k = 1; k < 5; k++) { const x = x0 + k * 3.6, y = t => t < 1.6 ? PB : t > 12 ? G + .9 : PB + (G + .9 - PB) * (t - 1.6) / 10.4; addStrut(b, [x, y(x - x0) + H + .03, z - w], [x, y(x - x0) + H + .03, z + w], .06, 0x5f4643); }
  const e = wallFrame('right', x0 + 18.4, 0, z); bar(b, e, -w, w, G + .9 + H - .35, G + .9 + H + .08, -.05, .06, white);
}

// Forecourt with planters and lamps.
addBox(b, H0 - 1, H1 + 1, 0, G + .03, ZH - .6, ZH + 9, shade(stone, .85)); paving(b, H0 - .9, H1 + .9, ZH - .4, ZH + 8.9, G + .06, { size: 3, hex: 0x9b8672, bed: false });
for (let i = 0; i < 6; i++) addBox(b, H0 + i * 6.26, H0 + 5.7 + i * 6.26, G + .055, G + .075, ZH + 5.4, ZH + 5.7, 0xa9883e, 0, {});
let seed = 5;
for (const x of [H0 + 4, HC - 7.6, HC + 7.6, H1 - 4]) { rampart(plane(ZH + 7.9), x - 1.9, x + 1.9, G + .5, { lean: .06, base: G }); addBox(b, x - 1.9, x + 1.9, G, G + .5, ZH + 6.6, ZH + 7.88, stone); for (let k = 0; k < 3; k++) addBlob(b, { x: x - 1.1 + k * 1.1, y: G + .75, z: ZH + 7.2, rx: .7, ry: .42, rz: .5, midHex: k % 2 ? 0x4c613f : 0x5a6e44, jit: .3, sub: 0, seed: seed += 7 }); }
for (const x of [H0 + .5, HC - 11, HC + 11, H1 - .5]) { addPolyFrustum(b, { cx: x, cz: ZH + 7.6, y0: G, y1: G + 5.4, r0: .1, r1: .06, sides: 6, hex: dark }); addBox(b, x - .5, x + .5, G + 5.4, G + 5.5, ZH + 7.45, ZH + 7.75, dark, 0, { bottom: true }); addBox(b, x - .42, x + .42, G + 5.35, G + 5.4, ZH + 7.5, ZH + 7.7, lamp, GLOW, { bottom: true }); }
await finishModel(b, id, { quantum: .004, fine: 1 });
