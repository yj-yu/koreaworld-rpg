// Nature and ecology hall of the Suncheon Bay wetland. The building tiles hold
// one long block with rounded ends, 59 x 18 m; the satellite picture shows a
// flat pale roof, a taller block at the north-west end and two low annexes at
// the back. The front follows a photograph of the Korea Tourism Organization,
// looked at only: ochre plaster, white frames, boarded panels, metal bands,
// metal drums at both ends and a timber beak over the entrance.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2004, [.6, .48, .3]), id = 'eco-suncheonman-nature', G = 1.12;   // floor; the pivot ground is y = 1
const ochre = 0xbd8a4e, metal = 0x96a1a4, wood = 0x71645a, white = 0xc8c7c0, roofC = 0xaab3b4, glass = 0x47696c, frame = 0x50585a, dark = 0x3b4244;
const ZF = 9, ZB = -8.6, XL = -24, XM = -7.2, XR = 22.2, H1 = G + 11.2, H2 = G + 13.9;
const F = wallFrame('front', ZF), B = wallFrame('back', -ZB);

// Plaster, metal and boards on a wall frame.
const plaster = (f, u0, u1, y0, y1, d = 0) => { const n = Math.max(1, Math.round((u1 - u0) / 4)); for (let i = 0; i < n; i++) panel(b, f, u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n, y0, y1, d, jitter(b, ochre, .025)); };
const sheet = (f, u0, u1, y0, y1, d = .06) => { const n = Math.max(1, Math.round((u1 - u0) / 1.1)), w = (u1 - u0) / n; bar(b, f, u0, u1, y0, y1, 0, d, metal); for (let i = 0; i < n; i++) panel(b, f, u0 + i * w + .02, u0 + (i + 1) * w - .02, y0 + .02, y1 - .02, d + .012, jitter(b, metal, .05)); };
const boards = (f, u0, u1, y0, y1, d = .12) => { const n = Math.round((y1 - y0) / .3), h = (y1 - y0) / n, m = Math.max(1, Math.round((u1 - u0) / 5)), w = (u1 - u0) / m; bar(b, f, u0, u1, y0, y1, 0, d - .03, 0x3a322c); for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) panel(b, f, u0 + i * w + .02, u0 + (i + 1) * w - .02, y0 + j * h + .03, y0 + (j + 1) * h - .01, d, jitter(b, wood, .17)); };
const slit = (f, u, y0, y1, w = .42, lit = false) => { panel(b, f, u - w, u + w, y0, y1, .02, jitter(b, glass, .15), lit ? GLOW : 0); for (const s of BOTH) bar(b, f, u + s * w - .05, u + s * w + .05, y0 - .05, y1 + .05, 0, .09, frame); bar(b, f, u - w, u + w, y0 - .12, y0, 0, .14, frame); bar(b, f, u - w, u + w, y1, y1 + .06, 0, .09, frame); };
const beam = (u0, u1, y0, y1, d0 = 0, d1 = .75) => bar(b, F, u0, u1, y0, y1, d0, d1, white);

// Body: front wall by zones, back wall, flat roof with parapet.
addBox(b, XL, XR, 0, G - .02, ZB, ZF, 0x7d766a);
plaster(F, XL, XM, G - .3, G + 4.9); plaster(F, XM, 4, G - .3, G + 11.2); plaster(F, 4, XR, G - .3, G + 9.1); plaster(F, -11, XM, G + 4.9, G + 9.1);
boards(F, XL + .6, -11.3, G + 4.9, G + 9.1); boards(F, 8.4, XR - .6, G + 4.9, G + 9.1);
sheet(F, XL + .6, XM - .5, G + 9.1, H1); sheet(F, 4, XR - .6, G + 9.1, H1 - .15);
sheet(F, XM + .6, -3.4, G + 8, G + 11.5); sheet(F, -.1, 3.3, G + 8, G + 11.5); sheet(F, XM + .6, -5, G + 5, G + 8); sheet(F, 1.5, 3.3, G + 5, G + 8); for (const u of [-5.85, 2.4]) boards(F, u - .42, u + .42, G + 6.1, G + 8.1, .14);
// White frames standing off the wall.
beam(XL - .1, XL + .5, 0, H2 + .3); beam(-11.5, -10.95, G + 4.8, H1 + .5); beam(XM - .55, XM + .05, G + 4.9, H2 + .3); beam(XL + .5, XM - .55, H1 - .02, H1 + .5); beam(XL + .5, XM - .55, G + 12.7, G + 13.3); beam(-15.6, -15.05, G + 12.7, H2 + .3);
beam(3.3, 3.9, G + 4.9, G + 12.1); beam(XM + .05, -3, G + 11.6, G + 12.1); beam(-.6, 3.3, G + 11.6, G + 12.1);
beam(7.8, 8.4, G + 4.7, G + 12.1); beam(XR - .6, XR, 0, G + 12.1); beam(8.4, XR - .6, G + 11.7, G + 12.1); for (const u of [12.9, 17.6]) addBox(b, u - .08, u + .08, H1 - .2, G + 11.75, ZF + .1, ZF + .3, 0x9ba0a0);
for (const u of [-22, -19.4, -16.8, -14.2, -9.3, 5.9, 10.4, 13, 15.6, 18.2, 20.4]) slit(F, u, G + .75, G + 2.85, .42, Math.abs(u) > 12);
// The hall's name on the right-hand panel.
signText(b, F, '순천만 자연생태관', 15, G + 9.62, 1.02, { d: .09, hex: 0xd9d59a, bucket: GLOW, gap: .1, w: .13 });
// Ochre back wall with two metal bands, doors and small windows.
plaster(B, -XR, -XL, G - .3, G + 8.4); sheet(B, -XR, -XL, G + 8.4, H1);
for (let i = 0; i < 10; i++) { const u = -19.8 + i * 4.8; if (u > -7.5 && u < 11.5) continue; slit(B, u, G + 1, G + 2.8, .7, i % 3 === 0); slit(B, u, G + 5.2, G + 7, .7, i % 3 === 1); } for (const u of [-14.8, 14.4]) { bar(b, B, u - 1, u + 1, G, G + 2.4, 0, .08, 0x5d6769); bar(b, B, u - 1.3, u + 1.3, G + 2.55, G + 2.7, 0, 1.1, white); }
const slabTop = (x0, x1, z0, z1, y, hex = roofC) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);
for (let i = 0; i < 6; i++) { const w = (XR - XM) / 6; slabTop(XM + i * w, XM + (i + 1) * w - .06, ZB + .3, ZF - .3, H1 - .32, jitter(b, roofC, .04)); }
for (const [z, s] of [[ZF, 1], [ZB, -1]]) addBox(b, XM, XR, H1 - .4, H1 + .02, z - (s > 0 ? .3 : 0), z + (s > 0 ? 0 : .3), white);
handrail(b, [[XM + .2, H1 - .3, ZF - .6], [XR, H1 - .3, ZF - .6]], { rails: 3, step: 3, hex: 0x8d8f8d }); handrail(b, [[XR, H1 - .3, ZB + .6], [XM + .2, H1 - .3, ZB + .6]], { rails: 2, step: 4, hex: 0x8d8f8d });

// Tall north-west block: set-back top storey behind a balcony, curved metal roof.
{ const T = G + 11.4, Z1 = 6.6, f = wallFrame('front', Z1), l = wallFrame('left', -XL);
  slabTop(XL, XM, Z1, ZF, H1 - .1, 0x9a948a); plaster(f, XL, XM, H1 - .1, G + 13.6); for (const u of [-21, -17.7, -12.6, -9.4]) { panel(b, f, u - 1.1, u + 1.1, T - .1, G + 12.8, .03, jitter(b, dark, .1), u < -17 ? GLOW : 0); bar(b, f, u - .04, u + .04, T - .1, G + 12.8, .03, .1, frame); }
  handrail(b, [[XL + .6, H1 - .1, ZF - .15], [XM - .6, H1 - .1, ZF - .15]], { rails: 3, step: 1.9, hex: 0x8a7f6c, h: 1.2 });
  sheet(f, XL, XM, G + 13.6, G + 14.9); sheet(B, -XM, -XL, H1, G + 14.7);
  const rise = x => G + 14.95 + 1.1 * Math.sin((x - XL + 1) / (XM - XL + 2) * 2.2), n = 8; for (let i = 0; i < n; i++) { const w = (XM - XL + 1.8) / n, x = XL - .9 + i * w, v = x + w, y = rise(x), z = rise(v), a = ZB - .5, c = Z1 + 1.1; addQuad(b, [x, y, c], [v, z, c], [v, z, a], [x, y, a], jitter(b, roofC, .04)); addQuad(b, [x, y - .3, c], [v, z - .3, c], [v, z, c], [x, y, c], white); addQuad(b, [v, z - .3, a], [x, y - .3, a], [x, y, a], [v, z, a], white); addQuad(b, [x, y - .3, a], [v, z - .3, a], [v, z - .3, c], [x, y - .3, c], 0x83898a);
    addQuad(b, [Math.max(x, XL), G + 14.6, Z1], [Math.min(v, XM), G + 14.6, Z1], [Math.min(v, XM), z - .25, Z1], [Math.max(x, XL), y - .25, Z1], metal); }
  for (const [x, s] of [[XL - .9, -1], [XM + .9, 1]]) { const y = rise(x), q = [[x, y - .3, Z1 + 1.1], [x, y - .3, ZB - .5], [x, y, ZB - .5], [x, y, Z1 + 1.1]]; addQuad(b, ...(s > 0 ? q : q.reverse()), white); }
  const R = (u, y, d = 0) => [XM + d, y, -u]; plaster(R, -Z1, -ZB, H1 - .4, G + 13); for (let i = 0; i < 8; i++) { const w = (Z1 - ZB) / 8; panel(b, R, -Z1 + i * w + .02, -Z1 + (i + 1) * w - .02, G + 13, rise(XM) - .25, .04, jitter(b, 0x6d808a, .06)); }
  plaster(l, ZB, Z1, H1 - .4, G + 13); for (let i = 0; i < 8; i++) { const w = (Z1 - ZB) / 8; panel(b, l, ZB + i * w + .02, ZB + (i + 1) * w - .02, G + 13, rise(XL) - .25, .04, jitter(b, metal, .06)); } }

// Metal drums at both ends over a recessed glass foot, with a crescent canopy.
for (const [s, cx, rx, rz, cz, foot] of [[1, XR, 7.2, 8.4, .2, 3.6], [-1, XL, 6.2, 7.6, -.3, 0]]) { const N = 18, p = (i, k = 1, y = 0) => { const a = -Math.PI / 2 + Math.PI * i / N; return [cx + s * Math.cos(a) * rx * k, y, cz + s * Math.sin(a) * rz * k * s]; }, q = (a, c, d, e, h, bk) => s > 0 ? addQuad(b, c, a, e, d, h, bk) : addQuad(b, a, c, d, e, h, bk), top = G + 11;
  for (let i = 0; i < N; i++) { for (const [y0, y1] of [[G + foot, G + 7.2], [G + 7.24, top]]) q(p(i, 1, y0), p(i + 1, 1, y0), p(i + 1, 1, y1), p(i, 1, y1), jitter(b, metal, .05)); 
    if (foot) { q(p(i, .86, G), p(i + 1, .86, G), p(i + 1, .86, G + foot), p(i, .86, G + foot), jitter(b, glass, .2), i % 4 === 1 ? GLOW : 0); q(p(i, 1, G + foot), p(i, .86, G + foot), p(i + 1, .86, G + foot), p(i + 1, 1, G + foot), 0x8b8f8d); } q(p(i, foot ? .9 : 1, 0), p(i + 1, foot ? .9 : 1, 0), p(i + 1, foot ? .9 : 1, G + .03), p(i, foot ? .9 : 1, G + .03), 0x7d766a);
    const c = [cx, G + 10.7, cz]; s > 0 ? addTri(b, p(i, .97, G + 10.7), p(i + 1, .97, G + 10.7).map((v, k) => v), c, 0x8d9596) : addTri(b, p(i, .97, G + 10.7), c, p(i + 1, .97, G + 10.7), 0x8d9596); if (s > 0) addTri(b, p(i + 1, .97, G + 10.7), p(i, .97, G + 10.7), c, 0x8d9596); else addTri(b, c, p(i, .97, G + 10.7), p(i + 1, .97, G + 10.7), 0x8d9596);
    if (foot && i % 3 === 0) addStrut(b, p(i, .95, 0), p(i, .95, G + foot), .16, 0x8f9696);
    q(p(i, .97, top), p(i + 1, .97, top), p(i + 1, 1.0, top), p(i, 1.0, top), white);
    if (i > 1 && i < N - 1) { const u = top + 1.3, k0 = .72, k1 = 1.12, up = [p(i, k1, u + .25), p(i + 1, k1, u + .25), p(i + 1, k0, u + .4), p(i, k0, u + .4)], lo = up.map(v => [v[0], v[1] - .28, v[2]]); for (const [g, h] of [[up, roofC], [lo, 0x7d8485]]) { const fl = g === up ? s > 0 : s < 0; addQuad(b, ...(fl ? [g[1], g[0], g[3], g[2]] : g), h); } q(lo[0], lo[1], up[1], up[0], white); q(lo[2], lo[3], up[3], up[2], white); if (i % 3 === 0) addStrut(b, p(i, .93, top), p(i, .93, u + .2), .13, 0x9aa0a0); } } }

// Entrance: glass doors under a bowed metal canopy, timber beak with gull wings.
{ const cx = -1.7; panel(b, F, cx - 3.9, cx + 4.3, G - .1, G + 2.9, .03, dark); curtainWall(b, F, cx - 1.6, cx + 4.2, G, G + 2.85, { cols: 6, rows: 1, glass, frame, lit: .7, d: .1, depth: .12 }); curtainWall(b, F, cx - 1.6, cx + 4.2, G + 2.25, G + 2.85, { cols: 3, rows: 1, glass, frame, lit: .8, d: .14, depth: .1 }); for (const u of [cx + .8, cx + 1.8]) bar(b, F, u - .03, u + .03, G + .9, G + 1.6, .2, .28, 0xb4b9b8);
  slit(F, cx - 2.9, G + .8, G + 2.3, .5, true); const M = 12, X0 = -7.4, X1 = 4.2, bow = x => ZF + 1.1 + 2.2 * Math.cos(((x - X0) / (X1 - X0) - .5) * Math.PI) ** .8; for (let i = 0; i < M; i++) { const x = X0 + (X1 - X0) * i / M, v = X0 + (X1 - X0) * (i + 1) / M, z0 = i ? bow(x) : ZF + 1.1, z1 = i < M - 1 ? bow(v) : ZF + 1.1; addQuad(b, [x, G + 2.95, z0], [v, G + 2.95, z1], [v, G + 3.95, z1], [x, G + 3.95, z0], jitter(b, metal, .04)); addQuad(b, [x, G + 3.95, z0], [v, G + 3.95, z1], [v, G + 3.95, ZF], [x, G + 3.95, ZF], roofC); addQuad(b, [x, G + 2.95, ZF], [v, G + 2.95, ZF], [v, G + 2.95, z1], [x, G + 2.95, z0], 0xa9a79f); }
  for (const [x, s] of [[X0, -1], [X1, 1]]) { const q = [[x, G + 2.95, ZF + 1.1], [x, G + 2.95, ZF], [x, G + 3.95, ZF], [x, G + 3.95, ZF + 1.1]]; addQuad(b, ...(s > 0 ? q : q.reverse()), metal); } for (const x of [-6.6, 3.5]) addStrut(b, [x, 0, ZF + 1.4], [x, G + 3, ZF + 1.4], .12, 0x8f9696); for (const x of [-4.2, -1.6, 1]) addPolyFrustum(b, { cx: x, cz: ZF + 1.7, y0: G + 2.9, y1: G + 2.945, r0: .28, r1: .28, sides: 8, hex: 0xf2dfb4, bucket: GLOW, capBot: true, capTop: false });
  const w = 1.25, d = 1.7, y0 = G + 7.2, y1 = G + 12.7, n = 18; for (const s of BOTH) for (let j = 0; j < n; j++) { const a = y0 + (y1 - y0) * j / n + .03, c = y0 + (y1 - y0) * (j + 1) / n, e = [cx + s * w, 0, ZF], t = [cx, 0, ZF + d], q = [[e[0], a, e[2]], [t[0], a, t[2]], [t[0], c, t[2]], [e[0], c, e[2]]]; addQuad(b, ...(s < 0 ? q : [q[1], q[0], q[3], q[2]]), jitter(b, 0x5e4838, .16)); }
  addTri(b, [cx - w, y0, ZF], [cx + w, y0, ZF], [cx, y0, ZF + d], 0x3d2e24); addTri(b, [cx - w, y1, ZF], [cx, y1, ZF + d], [cx + w, y1, ZF], 0x5e4838); addBox(b, cx - 2.2, cx + 2.2, H1 - .3, y1 + .05, ZF - 3.4, ZF - .02, 0x5e4838);
  for (const s of BOTH) { const y = G + 13.4, q = [[cx, y, ZF + 1.6], [cx + s * 3.5, y + .95, ZF + .4], [cx + s * 3.5, y + .95, ZF - 3.6], [cx, y, ZF - 3.6]]; addQuad(b, ...(s > 0 ? q : q.reverse()), roofC); const lo = q.map(v => [v[0], v[1] - .22, v[2]]); if (s < 0) { q.reverse(); lo.reverse(); } addQuad(b, ...(s > 0 ? [...lo].reverse() : lo), 0x7d8485); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; if (s > 0) { addQuad(b, lo[k], lo[m], q[m], q[k], white); } else addQuad(b, lo[m], lo[k], q[k], q[m], white); } for (const z of [ZF - .3, ZF - 2.8]) addStrut(b, [cx + s * 1, y1, z], [cx + s * 1.1, y + .15, z], .1, 0x8f9696); }
  addStrut(b, [5.8, H1 - .3, 6], [5.8, G + 14.6, 6], .06, 0xb5b9b8); for (const [u, y] of [[-.5, 13.4], [.5, 13.9], [0, 14.5]]) addBox(b, 5.8 + u - .22, 5.8 + u + .22, G + y - .2, G + y + .2, 5.85, 6.15, 0xb9bcba, 0, { bottom: true }); }
// Roof plant and the two low annexes at the back.
addBox(b, -5.6, -2.6, H1 - .32, H1 + 1.1, -3.4, .4, 0x7b7672); for (let k = 0; k < 4; k++) bar(b, wallFrame('front', .4, -4.1), -1.3, 1.3, H1 + .02 + k * .25, H1 + .14 + k * .25, 0, .06, 0x55595a);
for (const [x0, x1, z0, h, hex] of [[-10.4, -4, -16.6, 5.4, 0x8e8d86], [-1.2, 5.6, -18.4, 4.2, 0x9c988c]]) { addBox(b, x0, x1, 0, G + h, z0, ZB, shade(ochre, .97)); addBox(b, x0 - .2, x1 + .2, G + h - .02, G + h + .3, z0 - .2, ZB, white); slabTop(x0 + .1, x1 - .1, z0 + .1, ZB, G + h + .31, hex); const f = wallFrame('back', -z0, (x0 + x1) / 2), W = (x1 - x0) / 2; sheet(f, -W, W, G + h - 1.3, G + h); for (const u of [-1.8, 1.8]) slit(f, u, G + 1, G + 2.6, .8, u > 0); bar(b, f, -.6, .6, G, G + 2.3, 0, .06, 0x5d6769); }
addBox(b, .8, 3.8, G + 4.5, G + 5, -15.4, -13.2, 0x6b4f3a); addPolyFrustum(b, { cx: 2, cz: -10.4, y0: G + 4.5, y1: G + 5.7, r0: .9, r1: .8, sides: 10, hex: white });

// Red brick court towards the garden, planting strips along the wall.
addBox(b, -23.4, 22, 0, G - .08, ZF, 19.5, 0x7c5a4a); paving(b, -23.3, 21.9, 12.8, 19.4, G - .065, { size: 2.3, hex: 0x8e5c4a, bed: false }); paving(b, -7, 3.6, ZF + .1, 12.8, G - .065, { size: 1.8, hex: 0x9a8170, bed: false });
let seed = 4; for (const [x0, x1] of [[-23, -7.6], [4.4, 21.6]]) { addBox(b, x0, x1, G - .08, G + .05, ZF + .8, 12.4, 0x7a7356); addBox(b, x0, x1, G - .08, G + .14, 12.4, 12.62, 0x9a958a); const n = Math.round((x1 - x0) / 1.7); for (let i = 0; i < n; i++) addBlob(b, { x: x0 + 1 + i * 1.7, y: G + .4, z: 11.5 + (i % 2) * .4, rx: .95, ry: .5, rz: .6, sub: 0, midHex: i % 3 ? 0x5e4434 : 0x4a5636, jit: .3, seed: seed += 3 }); }
for (const [x, z, r] of [[5.6, 14.2, 1.1], [7.4, 14.5, .8], [-8.6, 14.1, .8]]) addBlob(b, { x, y: G + r * .3, z, rx: r, ry: r * .7, rz: r * .7, sub: 0, midHex: 0x8a887f, jit: .15, seed: seed += 5 });
for (const x of [-14, 14]) { addBox(b, x - 1.1, x + 1.1, G - .1, G + .7, 17, 18.2, 0x6b5644); for (let i = 0; i < 3; i++) addBlob(b, { x: x - .65 + i * .65, y: G + .85, z: 17.6, rx: .45, ry: .3, rz: .45, sub: 0, midHex: 0x5b5a3c, jit: .3, seed: seed += 3 }); }
await finishModel(b, id, { fine: .8 });
