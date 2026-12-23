// Jeonju District Court, Manseong-dong (offices opened December 2019): one basement and eleven floors,
// 38,934 m2, courtrooms on floors 2 to 5, offices on 6 to 11. Press reports describe left-right symmetry, a
// curved roof with traditional eaves and upright windows after bamboo. A satellite picture taken while it
// was being built shows the tall bar running the full 103 m, with two lower wings behind and two shallow
// ones in front, all with flat roofs. The plan follows the mapped H outline. Storey heights (wings four
// floors, after their lean in the picture), stone colours, bays and the entrance are estimates.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1911, [.6, .5, .34]), id = 'civic-jeonju-district-court';
const G = 5.7, F = 7.7;                       // forecourt, ground floor; pivot ground is y = 6.2
const F2 = F + 5, F6 = F2 + 13.5, F12 = F6 + 28.5;
const X = 54, XF = 24.5, XB = 21.5, ZF = 34.4, ZB = -34.3, MF = 20.5, MB = -9.6, TX = 52.5;
const pale = 0xb9b2a4, warm = 0xa0978a, base = 0x77736c, dark = 0x3a4044, frame = 0x4c5357, glass = 0x47606c, metal = 0x6a665f, soffit = 0xb08a63;

// Wall of upright windows between stone piers; joints on the piers step up and
// down like the nodes of bamboo. ys: floor lines.
function bamboo(f, u0, u1, ys, { bay = 2.7, hex = pale, d = .34, lit = .1, fine = false } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / bay)), w = (u1 - u0) / n, y0 = ys[0], y1 = ys[ys.length - 1], g = w * .43;
  for (let j = 0; j < ys.length - 1; j++) {
    const a = ys[j], c = ys[j + 1];
    panel(b, f, u0, u1, a, a + .8, .02, dark);
    panel(b, f, u0, u1, a + .8, c, 0, glass);
    for (let i = 0; i < n; i++) { const k = b.rng(), e = (w - g) / 2 + .02; if (k < lit) panel(b, f, u0 + i * w + e, u0 + (i + 1) * w - e, a + .8, c, .02, shade(0x7e8f8f, .85 + b.rng() * .3), GLOW); else if (k < lit + .06) panel(b, f, u0 + i * w + e, u0 + (i + 1) * w - e, a + .8, c, .02, jitter(b, 0x3b515d, .3)); }
  }
  for (let i = 0; i <= n; i++) {
    const u = u0 + i * w, a = Math.max(u0, u - (w - g) / 2), c = Math.min(u1, u + (w - g) / 2), hue = jitter(b, hex, .045);
    panel(b, f, a, c, y0, y1, d, hue);
    addQuad(b, f(c, y0, d), f(c, y0, 0), f(c, y1, 0), f(c, y1, d), shade(hex, .8)); addQuad(b, f(a, y0, 0), f(a, y0, d), f(a, y1, d), f(a, y1, 0), shade(hex, .8));
    for (let y = y0 + 1.1 + (i * 7 % 4) * 1.05; y < y1 - .5; y += fine ? 7.4 : 10.4) { panel(b, f, a, c, y, y + .1, d + .012, shade(hex, .5)); if (fine) panel(b, f, a, c, y + .1, y + .2, d + .012, shade(hex, 1.14)); }
    if (fine && i < n && i % 2 === 0) bar(b, f, u + w / 2 - .035, u + w / 2 + .035, y0, y1, 0, .2, metal); // slim mullion
  }
}
// Coursed granite.
function granite(f, u0, u1, y0, y1, d, hex, w = 1.6, h = .8) {
  h = Math.min(h, .96);
  const nx = Math.max(1, Math.round((u1 - u0) / w / 2.2)), ny = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / nx, c = (y1 - y0) / ny;
  panel(b, f, u0, u1, y0, y1, d, shade(hex, .72));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) panel(b, f, u0 + i * a + .014, u0 + (i + 1) * a - .014, y0 + j * c + .014, y0 + (j + 1) * c - .014, d + .012, jitter(b, hex, .07));
}
// Shop-window bay with flat frames, for the long side walls.
function plain(f, u0, u1, y0, y1) {
  const lit = b.rng() < .45; panel(b, f, u0, u1, y0, y1, 0, lit ? 0x748788 : jitter(b, glass, .2), lit ? GLOW : 0);
  for (let i = 0; i <= 2; i++) { const u = u0 + (u1 - u0 - .07) * i / 2; panel(b, f, u, u + .07, y0, y1, .03, frame); }
  panel(b, f, u0, u1, y1 - .72, y1 - .64, .034, frame); bar(b, f, u0, u1, y0 - .02, y0 + .06, 0, .16, frame);
}
// Curved roof: hollow in the middle, corners rising like a tiled eave.
function eave(x0, x1, z0, z1, y, { lift = 1.6, crown = 1.1, thick = .5, n = 14, rise = 0 } = {}) {
  const cx = (x0 + x1) / 2, H = (x1 - x0) / 2, cz = (z0 + z1) / 2, V = (z1 - z0) / 2, m = 3;
  const at = (i, j, o = 0) => { const p = -1 + 2 * i / n, q = -1 + 2 * j / m; return [cx + p * H, y + o + lift * (rise && p * rise < 0 ? 0 : 1) * Math.abs(p) ** 2.6 * (.55 + .45 * q * q) + crown * (1 - q * q) * (1 - .35 * p * p), cz + q * V]; };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      addQuad(b, at(i, j + 1, thick), at(i + 1, j + 1, thick), at(i + 1, j, thick), at(i, j, thick), i % 2 ? 0x5c6164 : 0x64696b);
      addQuad(b, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), i % 2 ? soffit : shade(soffit, .92));
    }
    addQuad(b, at(i, m), at(i + 1, m), at(i + 1, m, thick), at(i, m, thick), 0xa5a195); addQuad(b, at(i + 1, 0), at(i, 0), at(i, 0, thick), at(i + 1, 0, thick), 0xa5a195);
    if (thick > .4) { const o = (v, d, k) => [v[0], v[1] + d, v[2] + k]; addQuad(b, o(at(i, m), .1, .02), o(at(i + 1, m), .1, .02), o(at(i + 1, m), .17, .02), o(at(i, m), .17, .02), metal); }
  }
  for (let j = 0; j < m; j++) { addQuad(b, at(0, j), at(0, j + 1), at(0, j + 1, thick), at(0, j, thick), 0xa5a195); addQuad(b, at(n, j + 1), at(n, j), at(n, j, thick), at(n, j + 1, thick), 0xa5a195); }
}
const flat = (x0, x1, z0, z1, y, hex) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);
const floors = (y, h, n) => Array.from({ length: n + 1 }, (_, i) => y + i * h);
const W5 = floors(F2, 4.5, 3), T6 = floors(F6, 28.5 / 7, 7);

// Wings: ground floor in dark granite, four court floors above.
for (const s of BOTH) {
  const cF = s * (XF + X) / 2, cB = s * (XB + X) / 2, hF = (X - XF) / 2, hB = (X - XB) / 2;
  const front = wallFrame('front', ZF, cF), back = wallFrame('back', -ZB, cB), out = wallFrame(s > 0 ? 'right' : 'left', X), inF = wallFrame(s > 0 ? 'left' : 'right', -XF), inB = wallFrame(s > 0 ? 'left' : 'right', -XB);
  bamboo(front, -hF, hF, W5, { fine: true }); bamboo(back, -hB, hB, W5, { bay: 5.2 });
  for (const [a, c] of [[-34.3, -12.5], [-9.5, 9.5], [12.5, 34.3]]) bamboo(out, a, c, W5, { bay: 5.3 });
  for (const u of [-11, 11]) { const g = (p, y, d) => out(u + p, y, d); curtainWall(b, g, -1.5, 1.5, F2, F6, { cols: 2, rows: 3, glass, frame, lit: .3, d: -.1, bar: .06, depth: .1 }); }
  // side walls of the two courts: u runs towards -z on the right frame.
  const along = (g, z0, z1, ys, o) => { const [p, q] = s > 0 ? [z0, z1] : [-z1, -z0]; bamboo(g, p, q, ys, o); };
  along(inF, MF, ZF, W5, { bay: 3.5 }); along(inB, ZB, MB, W5, { bay: 5.3 });
  // Ground floor.
  for (const [g, a, c] of [[front, -hF, hF], [back, -hB, hB], [out, -34.3, 34.3], [inF, ...(s > 0 ? [MF, ZF] : [-ZF, -MF])], [inB, ...(s > 0 ? [ZB, MB] : [-MB, -ZB])]]) {
    granite(g, a, c, F, F + 1, .1, base, 1.8, .5); granite(g, a, c, F2 - .9, F2, .1, warm, 1.8, .9); bar(b, g, a, c, F2 - .06, F2 + .1, .1, .5, pale);
    const n = Math.max(1, Math.round((c - a) / 6)), w = (c - a) / n;
    for (let i = 0; i < n; i++) {
      g !== front ? plain(g, a + i * w + .45, a + (i + 1) * w - .45, F + 1, F2 - .9) : curtainWall(b, g, a + i * w + .45, a + (i + 1) * w - .45, F + 1, F2 - .9, { cols: 2, rows: 1, glass, frame, lit: .45, d: -.02, bar: .05, depth: .09 });
      bar(b, g, a + i * w - (i ? .45 : 0), a + i * w + .45, F + 1, F2 - .9, 0, .14, warm);
    }
  }
  // Below the floor: terrace wall, and on the falling west side the car park.
  for (const [q, w] of [[out, 34.3], [back, hB]]) for (let k = 0; k < 4; k++) panel(b, q, -w, w, F * k / 4, F * (k + 1) / 4, .06, jitter(b, base, .06));
  addBox(b, Math.min(s * XF, s * X), Math.max(s * XF, s * X), 0, F, MF, ZF, base, 0, { top: false }); addBox(b, Math.min(s * XB, s * X), Math.max(s * XB, s * X), 0, F, ZB, MF, base, 0, { top: false });
  if (s < 0) for (const u of [-20, -6]) {
    panel(b, out, u - 3.4, u + 3.4, 1.2, 5.1, .08, 0x25282a); for (let y = 3.6; y < 5; y += .24) bar(b, out, u - 3.4, u + 3.4, y, y + .1, .08, .14, 0x767c7d); bar(b, out, u - 3.8, u + 3.8, 5.1, 5.8, .06, 1.1, warm); signText(b, out, u < -10 ? '주차장' : '출구', u, 5.23, .44, { d: 1.12, bucket: GLOW, gap: .5 });
    for (const e of BOTH) bar(b, out, u + e * 3.6 - .2, u + e * 3.6 + .2, 0, 5.1, .06, .7, warm);
  }
  // Parapet, clerestory and the wing roof.
  const x0 = Math.min(s * XB, s * X), x1 = Math.max(s * XB, s * X);
  for (const [g, a, c] of [[front, -hF, hF], [back, -hB, hB], [out, -34.3, 34.3], [inF, ...(s > 0 ? [MF, ZF] : [-ZF, -MF])], [inB, ...(s > 0 ? [ZB, MB] : [-MB, -ZB])]]) bar(b, g, a, c, F6, F6 + .55, 0, .42, pale);
  flat(x0, x1, ZB, MB, F6 - .3, 0x86837b); flat(Math.min(s * XF, s * X), Math.max(s * XF, s * X), MF, ZF, F6 - .3, 0x86837b);
  for (const [g, a, c] of [[front, -hF, hF], [back, -hB, hB], [out, -34.3, 34.3], [inF, ...(s > 0 ? [MF, ZF] : [-ZF, -MF])], [inB, ...(s > 0 ? [ZB, MB] : [-MB, -ZB])]]) addQuad(b, g(c, F6 - .3, -.3), g(a, F6 - .3, -.3), g(a, F6 + .55, -.3), g(c, F6 + .55, -.3), shade(pale, .8)), addQuad(b, g(a, F6 + .55, .02), g(c, F6 + .55, .02), g(c, F6 + .55, -.3), g(a, F6 + .55, -.3), pale);
  // Low upstand round the inner field of the rear roof, roof lights and plant as in the satellite picture.
  addBox(b, s * 38 - 11, s * 38 + 11, F6 - .3, F6 + .2, -30.5, -14, 0x77746c); flat(s * 38 - 10.5, s * 38 + 10.5, -30, -14.5, F6 + .22, s < 0 ? 0xa3937f : 0x8f8a80);
  for (let k = 0; k < 3; k++) { addBox(b, s * 38 - 7.6 + k * 5.4, s * 38 - 4.4 + k * 5.4, F6 + .2, F6 + 1.5, -26, -23, 0x8a8f8e); addPolyFrustum(b, { cx: s * 38 - 6 + k * 5.4, cz: -24.5, y0: F6 + 1.5, y1: F6 + 1.7, r0: 1.1, r1: 1.1, sides: 9, hex: 0x565d5f }); }
  addBox(b, s * 39 - 9, s * 39 + 9, F6 - .3, F6 + .25, 24, 31, 0x4e5f66); for (let k = 0; k <= 6; k++) addBox(b, s * 39 - 9 + k * 3 - .06, s * 39 - 9 + k * 3 + .06, F6 + .25, F6 + .33, 24, 31, 0x9aa09f);
}

// Middle: glazed hall five floors high, office tower above.
const f = wallFrame('front', MF), r = wallFrame('back', -MB);
addBox(b, -XF, XF, 0, F, MB, MF, base, 0, { top: false }); granite(r, -XB, XB, 0, F, .06, base, 4.4, 1.1);
curtainWall(b, f, -15, 15, F2 + .5, F6 - 1.1, { cols: 10, rows: 6, glass, frame, lit: .3, d: -.06, bar: .07, depth: .18 });
for (let i = 0; i <= 5; i++) bar(b, f, -15 + i * 6 - .3, -15 + i * 6 + .3, F, F6 - 1.1, -.06, .75, pale); // tall columns
bamboo(f, -XF, -15.3, W5); bamboo(f, 15.3, XF, W5);
granite(f, -15.3, 15.3, F6 - 1.1, F6, .3, warm, 2.04, 1.1); bar(b, f, -XF, XF, F6 - .1, F6 + .16, .1, .62, pale);
bamboo(f, -TX, TX, T6, { bay: 3.9 }); bamboo(r, -TX, TX, T6, { bay: 5.6 }); bamboo(r, -XB, XB, W5, { bay: 5.2 });
for (const side of ['left', 'right']) { const g = wallFrame(side, TX, 0, (MF + MB) / 2); for (const e of BOTH) bamboo(g, e < 0 ? -15.05 : 1.8, e < 0 ? -1.8 : 15.05, T6, { bay: 5.6 }); curtainWall(b, g, -1.8, 1.8, F6 + .5, F12, { cols: 2, rows: 7, glass, frame, lit: .3, d: -.05, bar: .06, depth: .1 }); bar(b, g, -15.05, 15.05, F12, F12 + .5, 0, .42, pale); }
for (const g of [f, r]) bar(b, g, -TX, TX, F12, F12 + .5, 0, .42, pale);
flat(-TX, TX, MB, MF, F12 + .45, 0x7b7a74);
for (const [side, dist, half, z] of [['front', 17.6, 49.6, 0], ['back', 6.8, 49.6, 0], ['left', 49.6, 12.2, 5.4], ['right', 49.6, 12.2, 5.4]]) {
  const g = wallFrame(side, dist, 0, z), n = Math.round(half / 2.6); panel(b, g, -half, half, F12 + .4, F12 + 2.3, 0, 0x42565f);
  for (let i = 0; i <= n; i++) { const u = -half + 2 * half * i / n; bar(b, g, u - .1, u + .1, F12 + .4, F12 + 2.3, 0, .22, metal); }
}
eave(-TX - 3.1, TX + 3.1, MB - 2.8, MF + 3.3, F12 + 1.7, { lift: 2.4, crown: 1.2, thick: .8, n: 22 });
signText(b, f, '전주지방법원', 0, F12 - 2.7, 2.1, { d: .5, bucket: GLOW, gap: .55, hex: 0xe6dfcd, w: .12 });
panel(b, f, -10.4, 10.4, F12 - 3.1, F12 - .2, .4, shade(warm, .72));

for (const e of BOTH) { const g = (u, y, d) => f(u + e * 19.9, y, d); granite(g, -4.6, 4.6, F, F + 1, .1, base, 1.8, .5); granite(g, -4.6, 4.6, F2 - .9, F2, .1, warm, 1.8, .9); curtainWall(b, g, -4.4, 4.4, F + 1, F2 - .9, { cols: 6, rows: 1, glass, frame, lit: .5, d: -.02, bar: .05, depth: .1 }); for (const u of [-4.6, -.25, 4.1]) bar(b, g, u, u + .5, F + 1, F2 - .9, 0, .16, warm); }
// Entrance: glass lobby under a hollow canopy, three double doors.
curtainWall(b, f, -15, 15, F + .05, F2 + .5, { cols: 10, rows: 1, glass, frame, lit: .7, d: -.02, bar: .07, depth: .16 });
for (const c of [-6, 0, 6]) {
  bar(b, f, c - 1.75, c + 1.75, F, F + 3, .1, 1.7, frame); bar(b, f, c - 1.85, c + 1.85, F + 3, F + 3.2, .1, 1.9, metal);
  for (const e of BOTH) { panel(b, f, c + (e < 0 ? -1.6 : .05), c + (e < 0 ? -.05 : 1.6), F + .1, F + 2.8, 1.71, 0x8ba0a4, GLOW); bar(b, f, c + e * .22 - .025, c + e * .22 + .025, F + .8, F + 1.6, 1.71, 1.79, 0xb4b7b2); }
}
eave(-12.5, 12.5, MF + .7, MF + 8.2, F + 4.15, { lift: .75, crown: .45, thick: .45, n: 12 });
for (const x of [-10.4, -3.6, 3.6, 10.4]) { addPolyFrustum(b, { cx: x, cz: MF + 6.8, y0: F, y1: F + 4.9, r0: .3, r1: .24, sides: 12, hex: pale, capTop: false }); addPolyFrustum(b, { cx: x, cz: MF + 6.8, y0: F, y1: F + .2, r0: .45, r1: .42, sides: 12, hex: base }); }
for (const x of [-7, 0, 7]) addBox(b, x - .9, x + .9, F + 4.36, F + 4.45, MF + 4.2, MF + 4.45, 0xffe9c6, GLOW, { bottom: true });
for (const [s, t] of [[-1, '종합민원실'], [1, '법정동']]) { const g = wallFrame('front', ZF, s * 39.25); bar(b, g, -4.2, 4.2, F2 - .98, F2 + .04, .1, .56, 0x34474f); signText(b, g, t, 0, F2 - .83, .72, { d: .58, bucket: GLOW, gap: .4 }); bar(b, g, -2, 2, F2 - 1.3, F2 - 1.1, .1, 2.2, metal); bar(b, g, -1.4, 1.4, F, F + 2.6, .05, .3, frame); for (const e of BOTH) panel(b, g, e < 0 ? -1.3 : .05, e < 0 ? -.05 : 1.3, F + .1, F + 2.45, .31, 0x8ba0a4, GLOW); }

// Forecourt terrace, steps, ramp and planting.
const ZT = 41;
addBox(b, -X, X, 0, F - .03, MF, ZT, base); paving(b, -XF + .1, XF - .1, MF + .05, ZT - .45, F, { size: 6, hex: 0x9b968c, bed: false }); paving(b, -X, -XF, ZF, ZT - .45, F, { size: 7.5, hex: 0x8d8980, bed: false }); paving(b, XF, X, ZF, ZT - .45, F, { size: 7.5, hex: 0x8d8980, bed: false });
addBox(b, -X, X, F - .3, F + .015, ZT - .45, ZT + .06, 0xaaa599);
for (const [side, dist, a, c, z] of [['front', ZT, -X, -18, 0], ['front', ZT, 18, X, 0], ['left', X, 27.55 - .35 + 7.4 - .2, 41, 0], ['right', X, -41, -34.4, 0]]) granite(wallFrame(side, dist, 0, z), a, c, 0, F - .3, .012, base, 1.9, .77);
for (let k = 0; k < 11; k++) addBox(b, -18, 18, 0, F - (k + 1) * .167, ZT + k * .34, ZT + (k + 1) * .34 + .02, shade(0x9b968c, k % 2 ? 1.05 : .95));
for (const x of [-17.8, -6, 6, 17.8]) handrail(b, [[x, F, ZT], [x, F - 1.84, ZT + 3.74]], { h: .9, rails: 2, step: 1.9 });
for (const s of BOTH) handrail(b, [[s * 18.2, F, ZT - .2], [s * (X - .2), F, ZT - .2]], { h: 1.1, rails: 3, step: 4.8, r: .024 });
for (const s of BOTH) for (const x of [28.6, 45.2, 50.8]) { addBox(b, s * x - 2.2, s * x + 2.2, F, F + .5, 38.4, 39.9, warm); for (let k = 0; k < 4; k++) addBox(b, s * x - 2.05 + k * 1.03, s * x - 1.05 + k * 1.03, F + .4, F + .82 + b.rng() * .1, 38.6 + b.rng() * .06, 39.7, jitter(b, k % 2 ? 0x414d38 : 0x4b5239, .15)); }
for (let k = 0; k < 3; k++) { const x = 20 + k * 1.6; addPolyFrustum(b, { cx: x, cz: 39.6, y0: F, y1: F + 9.5, r0: .075, r1: .045, sides: 8, hex: 0x9da2a3 }); addPolyFrustum(b, { cx: x, cz: 39.6, y0: F, y1: F + .25, r0: .28, r1: .24, sides: 8, hex: warm }); }
addBox(b, -23.6, -18.6, F, F + 1.35, 39.1, 39.9, warm); { const g = wallFrame('front', 39.9, -21.1); granite(g, -2.45, 2.45, F + .05, F + 1.3, .005, 0x8f897d, 1.2, .62); signText(b, g, '전주지방법원', 0, F + .42, .56, { d: .03, hex: 0x33363a, gap: .16 }); }
for (const x of [-13, 13]) for (const z of [31, 36.5]) { addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + 4, r0: .08, r1: .06, sides: 8, hex: frame }); addBox(b, x - .3, x + .3, F + 4, F + 4.12, z - .3, z + .3, frame); addBox(b, x - .24, x + .24, F + 3.94, F + 4, z - .24, z + .24, 0xffe9c6, GLOW, { bottom: true }); }
// Rear court: staff door, deck and bench.
addBox(b, -XB, XB, 0, F - .05, -16, MB, base); flat(-XB, XB, -16, MB, F - .02, 0x8b877e); bar(b, r, -1.6, 1.6, F, F + 2.7, .1, .4, frame); for (const e of BOTH) panel(b, r, e < 0 ? -1.5 : .05, e < 0 ? -.05 : 1.5, F + .1, F + 2.5, .41, 0x8ba0a4, GLOW); bar(b, r, -3, 3, F + 3, F + 3.25, .1, 2.6, metal);
for (const [a, c] of [[-XB, -2.2], [2.2, XB]]) { granite(r, a, c, F, F + 1, .1, base, 1.9, .5); curtainWall(b, r, a + .2, c - .2, F + 1, F2 - .3, { cols: 8, rows: 1, glass, frame, lit: .4, d: 0, bar: .05, depth: .1 }); bar(b, r, a, c, F2 - .3, F2 + .05, 0, .4, pale); }
await finishModel(b, id, { fine: 1, slack: .03, quantum: .002 });
