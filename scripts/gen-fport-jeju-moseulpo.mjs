// Moseulpo Port, Seogwipo: the big blue-roofed shed behind the inner harbour,
// the largest mapped building of the port, 73 by 36 m, with its west end cut
// back along the harbour lane. One broad low ribbed roof covers the whole plan;
// the ridge runs east and west. Roof, ridge and plan follow an aerial picture;
// use, walls, doors, heights and yard gear are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2510, [.62, .55, .42]), id = 'fport-jeju-moseulpo';
const G = 4.2, F = 5.1, VR = -3, RY = F + 9, K = .15, OV = .7;
const blue = 0x3f6ba6, wallc = 0xaeb2ae, block = 0x8f8c84, basalt = 0x56575b, frame = 0x5b666c, glass = 0x46606b, dark = 0x2a3033, trim = 0x3a5f8f, conc = 0x908d86;
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; const f = (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]; f.l = l; f.z = u => p[1] + t[1] * u; return f; };
const P = [[-36.6, -12.8], [-27, -12.8], [-27, 0], [-19.9, 7.7], [-7.4, 7.7], [-7.4, 17.8], [36.6, 17.8], [36.6, -17.8], [-36.6, -17.8]];
const [NS, WW, CH, NT, NE, S, E, N, WN] = P.map((p, i) => edge(p, P[(i + 1) % P.length]));
const roofY = z => RY - Math.abs(z - VR) * K;

// Ribbed sheet over a block plinth; openings [u0, u1, y0, y1] stay free.
const cut = (r, holes) => { let out = [r]; for (const [a, c, e, g] of holes) out = out.flatMap(([u0, u1, y0, y1]) => a >= u1 || c <= u0 || e >= y1 || g <= y0 ? [[u0, u1, y0, y1]] : [[u0, u1, y0, Math.max(y0, e)], [u0, u1, Math.min(y1, g), y1], [u0, Math.max(u0, a), Math.max(y0, e), Math.min(y1, g)], [Math.min(u1, c), u1, Math.max(y0, e), Math.min(y1, g)]].filter(q => q[1] - q[0] > .02 && q[3] - q[2] > .02)); return out; };
function wall(f, holes = [], hex = wallc) {
  const m = Math.max(1, Math.round(f.l / 1.5)), a = f.l / m, sill = F + 1.4, top = u => roofY(f.z(u)) - .05;
  for (let i = 0; i < m; i++) for (const [p, q, d, tone] of [[i * a, (i + .82) * a, .05, 1], [(i + .82) * a, (i + 1) * a, 0, .74]]) { const c = shade(hex, tone * (.96 + b.rng() * .07)); for (const [u0, u1, y0, y1] of cut([p, q, sill, 99], holes)) addQuad(b, f(u0, y0, d), f(u1, y0, d), f(u1, y1 > 90 ? top(u1) : y1, d), f(u0, y1 > 90 ? top(u0) : y1, d), c); }
  const n = Math.max(1, Math.round(f.l / 2.4)), w = f.l / n; for (let i = 0; i < n; i++) for (const [y0, y1, c, d] of [[0, F, basalt, .06], [F, F + .7, block, .07], [F + .7, sill, block, .07]]) for (const [u0, u1, v0, v1] of cut([i * w, (i + 1) * w, y0, y1], holes)) panel(b, f, u0, u1, v0, v1, d, jitter(b, c, .08));
  for (const [u0, u1, y0, y1] of cut([0, f.l, sill - .05, sill + .06], holes)) bar(b, f, u0, u1, y0, y1, 0, .12, 0x7b8182);
  for (let u = 0; u <= f.l + .1; u += Math.max(6, f.l / Math.max(1, Math.round(f.l / 7.4)))) { const t = Math.min(f.l - .06, Math.max(.06, u)); if (!holes.some(h => t > h[0] - .1 && t < h[1] + .1)) bar(b, f, t - .06, t + .06, F, top(t) - .1, .05, .17, 0x8c9496); }
}
const win = (f, c, y, w = 3, h = 1.1, lit = 0) => { bar(b, f, c - w / 2 - .08, c + w / 2 + .08, y - .08, y + h + .08, .05, .13, frame); const n = Math.round(w / 1); for (let i = 0; i < n; i++) panel(b, f, c - w / 2 + i * w / n + .04, c - w / 2 + (i + 1) * w / n - .04, y, y + h, .14, lit ? 0x93a8aa : jitter(b, glass, .15), lit ? GLOW : 0); };
function shutter(f, c, w, h, hex = 0x868f92, up = 0) { const a = c - w / 2, e = c + w / 2; for (const u of [a - .14, e]) bar(b, f, u, u + .14, F, F + h, 0, .16, frame); bar(b, f, a - .14, e + .14, F + h, F + h + .42, 0, .3, trim); const lo = F + up; for (let y = lo; y < F + h - .05; y += .52) addQuad(b, f(a, y, .1), f(e, y, .1), f(e, Math.min(F + h, y + .52), .04), f(a, Math.min(F + h, y + .52), .04), jitter(b, hex, .05)); }
// Open bay: lit floor and back wall of the hall behind.
function bay(f, a, c, h) { const D = -7, g = F + .02; addQuad(b, f(a, g, 0), f(c, g, 0), f(c, g, D), f(a, g, D), 0x77797a); panel(b, f, a, c, F, F + h, D, 0x7b827f); addQuad(b, f(a, g, 0), f(a, g, D), f(a, F + h, D), f(a, F + h, 0), 0x6f7674); addQuad(b, f(c, g, D), f(c, g, 0), f(c, F + h, 0), f(c, F + h, D), 0x6f7674); addQuad(b, f(a, F + h, D), f(c, F + h, D), f(c, F + h, 0), f(a, F + h, 0), 0x4d5455); for (const d of [-2, -5]) addQuad(b, f((a + c) / 2 - 1.4, F + h - .06, d), f((a + c) / 2 + 1.4, F + h - .06, d), f((a + c) / 2 + 1.4, F + h - .06, d + .25), f((a + c) / 2 - 1.4, F + h - .06, d + .25), 0xfff0d2, GLOW); for (const u of [a - .2, c]) bar(b, f, u, u + .2, F, F + h, 0, .18, 0xa08438); bar(b, f, a - .2, c + .2, F + h, F + h + .4, 0, .3, trim); }

// West end on the lane: the working side with the name.
wall(NT, [[1, 5.6, F, F + 4.4], [6.7, 11.4, F, F + 4.4]]); bay(NT, 1, 5.6, 4.4); shutter(NT, 9.05, 4.7, 4.4, 0x8a9294, 0);
wall(CH, [[.9, 4.7, F, F + 3.8]]); shutter(CH, 2.8, 3.8, 3.8); bar(b, CH, 6.6, 7.7, F, F + 2.2, .05, .16, frame); panel(b, CH, 6.7, 7.6, F + .05, F + 2.1, .17, 0x6b7e86); win(CH, 7.6, F + 4.5, 3, 1.1, 1);
wall(NE, [[3.6, 7.2, F, F + 3.6]]); shutter(NE, 5.4, 3.6, 3.6, 0x7f898c); win(NE, 5.2, F + 4.55, 4, 1);
wall(WW); for (const u of [3, 9.4]) win(WW, u, F + 2.2, 2.6, 1.2, u > 5); wall(NS); win(NS, 5, F + 2.4, 2.6, 1); wall(WN, [[1, 4, F, F + 3]]); shutter(WN, 2.5, 3, 3);
// Long sides: high windows, vents, a loading dock on the south.
wall(S, [11, 25.7].map(u => [u - 1.7, u + 1.7, F, F + 3.4])); for (let i = 0; i < 6; i++) win(S, 3.7 + i * 7.33, F + 4.1, 3.6, 1, i % 3 === 0); for (const u of [11, 25.7]) shutter(S, u, 3.4, 3.4);
wall(N); for (let i = 0; i < 10; i++) win(N, 3.7 + i * 7.33, F + 4.6, 3.6, 1, i % 4 === 1);
wall(E, [[27.1, 30.1, F, F + 3.2]]); for (const u of [6, 15, 24]) win(E, u, F + 4.6, 3, 1.1, u > 20); shutter(E, 28.6, 3, 3.2); for (const u of [18, 21.4]) { bar(b, E, u - .6, u + .6, F + 2, F + 3.2, .05, .3, frame); for (let k = 0; k < 4; k++) panel(b, E, u - .5, u + .5, F + 2.1 + k * .27, F + 2.28 + k * .27, .32, 0x8a9294); }
// Name board over the open bay and the shutter, letters on the lane side.
bar(b, NT, .8, 11.7, F + 5.05, F + 6.75, .06, .24, 0x2f5587); signText(b, NT, '모슬포항', 6.25, F + 5.28, 1.25, { d: .26, bucket: GLOW, gap: .5, hex: 0xe9e6da, w: .15 });
bar(b, NT, .4, 12.1, F + 4.62, F + 4.82, .05, 1.7, trim); for (const u of [.6, 6.15, 11.9]) addStrut(b, NT(u, F + 4.7, 1.6), NT(u, F + 5.4, .1), .04, frame);

// The roof: blue sheets from the ridge to every eave, ribs, faded lanes.
const south = u => u > -7.4 ? 17.8 : u > -19.9 ? 7.7 : u > -27 ? (u + 27) * 7.7 / 7.1 : -12.8;
{ const x0 = -36.6 - OV, x1 = 36.6 + OV, cuts = [-27 - .001, -19.9, -7.4 - .001]; let us = [x0]; for (const c of [...cuts, x1]) { const a = us.at(-1), n = Math.max(1, Math.round((c - a) / 1.42)); for (let i = 1; i <= n; i++) us.push(a + (c - a) * i / n); }
  const fade = u => (u > 20 && u < 29) || (u > 3 && u < 8) ? 1.22 : u > -20 && u < -14 ? 1.1 : 1;
  for (let i = 0; i + 1 < us.length; i++) { const p = us[i], q = us[i + 1], m = (p + q) / 2, tone = blue, c = shade(tone, fade(m) * (.95 + b.rng() * .1)), up = .16;
    const strip = (z0, z1, s0, s1) => { // from the ridge side to the eave, one slope
      const n = Math.abs(z1 - z0) > 11 ? 2 : 1; for (let k = 0; k < n; k++) { const Z = (a, e, t) => a + (e - a) * t, a0 = Z(z0, s0, k / n), a1 = Z(z1, s1, k / n), e0 = Z(z0, s0, (k + 1) / n), e1 = Z(z1, s1, (k + 1) / n), v = [[p, roofY(e0) + up, e0], [q, roofY(e1) + up, e1], [q, roofY(a1) + up, a1], [p, roofY(a0) + up, a0]], down = e0 < a0; addQuad(b, ...(down ? v.reverse() : v), shade(c, 1 + (b.rng() - .5) * .05)); }
      // Standing rib.
      const r = .075, h = .13, R = [[p - r, z0, s0], [p + r, z0, s0]], y = z => roofY(z) + up; const top = [[p - r, y(s0) + h, s0], [p + r, y(s0) + h, s0], [p + r, y(z0) + h, z0], [p - r, y(z0) + h, z0]]; addQuad(b, ...(s0 < z0 ? top.reverse() : top), shade(c, 1.12)); for (const s of BOTH) { const v = [[p + s * r, y(s0), s0], [p + s * r, y(z0), z0], [p + s * r, y(z0) + h, z0], [p + s * r, y(s0) + h, s0]]; addQuad(b, ...((s > 0) ? v : v.reverse()), shade(c, .72)); } };
    const zs0 = south(p + .002) + (p > -27.1 ? OV : .3), zs1 = south(q - .002) + (q > -27.1 ? OV : .3), n = -17.8 - OV;
    if (m > -27) { strip(VR, VR, zs0, zs1); strip(VR, VR, n, n); } else strip(-12.5, -12.5, n, n); }
  // Folded ridge cap, eaves trims, gutters and soffits.
  for (const s of BOTH) { const v = [[-27 - OV, RY + .28, VR + s * .55], [x1, RY + .28, VR + s * .55], [x1, RY + .4, VR], [-27 - OV, RY + .4, VR]]; addQuad(b, ...(s > 0 ? v : v.reverse()), shade(blue, .8)); }
  for (const f of [NS, WW, CH, NT, NE, S, E, N, WN]) { const y = u => roofY(f.z(u)), a = -.6, e = f.l + .6, q = (u, dy, d) => f(u, y(Math.min(f.l, Math.max(0, u))) + dy, d), peak = f === E ? [a, f.l - (-VR + 17.8) + 0, e] : [a, e]; if (f === E) peak[1] = 17.8 - VR; for (let i = 0; i + 1 < peak.length; i++) { addQuad(b, q(peak[i], -.22, .72), q(peak[i + 1], -.22, .72), q(peak[i + 1], .2, .72), q(peak[i], .2, .72), trim); addQuad(b, q(peak[i], -.2, 0), q(peak[i + 1], -.2, 0), q(peak[i + 1], -.22, .72), q(peak[i], -.22, .72), 0x6d7577); } if (Math.abs(f.z(0) - f.z(f.l)) < .1) for (let u = 1; u < f.l; u += 11) addStrut(b, f(u, F - .6, .16), f(u, y(u) - .2, .16), .06, 0x7d8688); }
  // Turning ventilators along the ridge.
  for (const x of [-18, -4, 10, 24]) { addPolyFrustum(b, { cx: x, cz: VR + 1.6, y0: RY - .2, y1: RY + .55, r0: .4, r1: .4, sides: 8, hex: 0x9aa1a1 }); addPolyFrustum(b, { cx: x, cz: VR + 1.6, y0: RY + .55, y1: RY + 1.15, r0: .62, r1: .3, sides: 8, hex: 0xaab0ae }); } }

// Concrete yard in the cut corner, level with the lane.
{ const Q = [[-21.6, 7.7], [-7.4, 7.7], [-7.4, 17.8], [-13.6, 17.8]], y = F - .03; for (let i = 0; i < 4; i++) bar(b, edge(Q[(i + 1) % 4], Q[i]), 0, edge(Q[(i + 1) % 4], Q[i]).l, 2, y, -.3, 0, block); addQuad(b, ...[Q[3], Q[2], Q[1], Q[0]].map(([x, z]) => [x, y, z]), shade(conc, .8));
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const L = z => -21.6 + (z - 7.7) * .79, z0 = 7.7 + j * 2.52, z1 = z0 + 2.49, X = (k, z) => L(z) + (-7.4 - L(z)) * k / 5; addQuad(b, [X(i, z1) + .02, y + .015, z1], [X(i + 1, z1) - .02, y + .015, z1], [X(i + 1, z0) - .02, y + .015, z0], [X(i, z0) + .02, y + .015, z0], jitter(b, conc, .06)); } }
// Fish boxes, net heaps, a tub of sea water and a forklift.
const crate = (x, z, k, hex) => { for (let j = 0; j < k; j++) { addBox(b, x - .42, x + .42, F + j * .29, F + .26 + j * .29, z - .3, z + .3, jitter(b, hex, .1)); addBox(b, x - .45, x + .45, F + .21 + j * .29, F + .265 + j * .29, z - .33, z + .33, shade(hex, .8)); } };
for (const [x, z, k, h] of [[-9, 9.4, 5, 0x3a6280], [-8.95, 10.2, 4, 0x3a6280], [-10, 9.4, 3, 0x9a8e74], [-15, 5, 4, 0x3a6280], [-17.4, 3, 5, 0x9a8e74], [-16.4, 3, 4, 0x3a6280], [-9, 13.5, 3, 0x7d4b3b]]) crate(x, z, k, h);
for (const [x, z] of [[-18.6, 9.3]]) { const S1 = 14, C = (k, t, r) => [x + Math.cos(k * 2 * Math.PI / S1) * r, F + t, z - Math.sin(k * 2 * Math.PI / S1) * r]; for (let k = 0; k < S1; k++) { addQuad(b, C(k, 0, .95), C(k + 1, 0, .95), C(k + 1, .85, 1), C(k, .85, 1), k % 2 ? 0x2f6078 : 0x2b5870); addQuad(b, C(k, .85, 1), C(k + 1, .85, 1), C(k + 1, .85, .9), C(k, .85, .9), 0x4a7c93); addTri(b, [x, F + .75, z], C(k, .75, .9), C(k + 1, .75, .9), 0x47707c); } }
for (let k = 0; k < 3; k++) addPolyFrustum(b, { cx: -10.2 + k * .8, cz: 16 + (k % 2) * .3, y0: F, y1: F + .6 + (k % 2) * .2, r0: 1, r1: .35, sides: 8, hex: jitter(b, k ? 0x35566c : 0x3b6158, .1) });
{ const x = -12.4, z = 12.6; addBox(b, x - .55, x + .55, F + .25, F + .95, z - .9, z + .8, 0xa9803a); addBox(b, x - .5, x + .5, F + .95, F + 1.25, z + .2, z + .8, dark); addBox(b, x - .55, x + .55, F + 2.1, F + 2.17, z - .55, z + .5, dark); for (const s of BOTH) { for (const [a, c] of [[-.75, -.5], [.75, .45]]) addStrut(b, [x + s * .48, F + .95, z + a], [x + s * .48, F + 2.1, z + c], .035, dark); addStrut(b, [x + s * .32, F + .05, z - 1.02], [x + s * .32, F + 2.4, z - 1.02], .05, dark); addBox(b, x + s * .3 - .06, x + s * .3 + .06, F + .06, F + .12, z - 2, z - 1, 0x4b5154); for (const e of [-.55, .5]) { const g = edge([x + s * .5, z + e], [x + s * .5, z + e - s]); for (let k = 0; k < 8; k++) addTri(b, g(0, F + .28, .1), g(Math.cos(k * Math.PI / 4) * .27, F + .28 + Math.sin(k * Math.PI / 4) * .27, .1), g(Math.cos((k + 1) * Math.PI / 4) * .27, F + .28 + Math.sin((k + 1) * Math.PI / 4) * .27, .1), 0x25292b); } } }
await finishModel(b, id, { fine: 1, quantum: .002, indoors: 3 });
