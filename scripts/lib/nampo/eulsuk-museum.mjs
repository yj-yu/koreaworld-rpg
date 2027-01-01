// Museum of Contemporary Art Busan on Eulsukdo island. Mapped plan, three floors above ground.
// The 75 m road front is a living wall of about 175 native plants by Patrick Blanc, drawn in slanting drifts.
import { GLASS, GLOW, addStrut, slab, tube, walls, edge, mulberry32, railing } from '../leveled-kit.mjs';
import { WHITE, STEEL, CONC, prism, lamp, offsetRing, frame } from './common.mjs';
import { bandGrid } from './punched.mjs';
import { lettering } from './jamo.mjs';
import { surface } from '../leveled-kit.mjs';

export const C0 = [-6, -16], off = r => r.map(([x, z]) => [x - C0[0], z - C0[1]]);
export const PLAN = off([[-16.5, -55], [-45.1, -59.9], [-57.3, 10.3], [16, 27.1], [21.9, -2.9], [28.6, -1.8], [30.3, -7.7], [45.3, -8.2], [44.9, -34.8], [-13.2, -35], [-13.4, -14.1], [-21.2, -15.3], [-16.7, -37.9]]);
export const MAIN = off([[-16.7, -55], [-45.1, -59.9], [-57.3, 10.3], [16, 27.1], [21.9, -2.9], [-21.5, -12.8], [-16.7, -37.9]]);
export const LOW = off([[-13.4, -11], [21.9, -2.9], [28.6, -1.8], [30.3, -7.7], [45.3, -8.2], [44.9, -34.8], [-13.2, -35]]);
const H = 17.2, HL = 9.4, PANEL = [0xb9bcbb, 0xb3b7b6, 0xbec0be], CONCR = 0xaaa79e;
const GREENS = [0x5c7044, 0x6d824d, 0x4a5f3e, 0x7c8d58, 0x52694b, 0x8a935f, 0x637a53, 0x6b6448, 0x435539];
/** Plant drifts: warped slanting bands, each one species. */
const drift = (s, y) => { const w = s * .19 + y * .33 + 1.5 * Math.sin(s * .11 + y * .21) + .9 * Math.sin(s * .37 - y * .5); const i = Math.floor(w), h = Math.sin(i * 127.1 + 3.7) * 43758.5; return GREENS[Math.floor((h - Math.floor(h)) * GREENS.length)]; };
const mix = (a, c, t) => [16, 8, 0].reduce((v, k) => v | Math.round(((a >> k) & 255) * (1 - t) + ((c >> k) & 255) * t) << k, 0);
const swell = (s, y) => .28 + .16 * Math.sin(s * .8 + y * .6) + .12 * Math.sin(s * 1.7 - y * 1.3) + .07 * Math.sin(s * 3.1 + y * 2.7);

export function build(L) {
  const { b, d } = L, rng = mulberry32(175);
  prism(b, MAIN, -5, .2, CONCR, { roof: null }); prism(b, LOW, -5, .2, CONCR, { roof: null });
  const garden = (e, s0, s1, y0, y1, nu, nv, tufts) => {
    const vary = (s, y) => mix(drift(s, y), 0x2f4427, .18 + .18 * Math.sin(s * 2.3 + y * 1.9));
    surface(b, (u, v) => { const s = s0 + (s1 - s0) * u, y = y0 + (y1 - y0) * v, rim = Math.min(1, Math.min(u, 1 - u) * nu, Math.min(v, 1 - v) * nv); return e.p(s, y, .12 + swell(s, y) * rim); }, nu, nv, (u, v) => vary(s0 + (s1 - s0) * u, y0 + (y1 - y0) * v));
    for (let k = 0; k < tufts; k++) { // leaf sprays that hang off the felt
      const s = s0 + .4 + (s1 - s0 - .8) * rng(), y = y0 + .9 + (y1 - y0 - 1.1) * rng(), r = .24 + rng() * .32, o = .1 + swell(s, y), c = mix(drift(s, y), 0x9fa873, .1 + rng() * .3), t = (rng() - .5) * .7;
      d.pushTri(0, e.p(s - r * .5, y, o), e.p(s + r * .5, y + .1, o), e.p(s + t, y - r * .9, o + .35), c, e.out); d.pushTri(0, e.p(s - r * .2, y + r * .4, o), e.p(s + r * .7, y + r * .2, o), e.p(s + r * .9 + t, y - r * .4, o + .3), mix(c, 0x2f4427, .3), e.out);
    }
  };
  const skin = (e, y0, y1, seed) => { const n = Math.max(1, Math.round(e.len / 6)), w = e.len / n; for (let k = 0; k < n; k++) e.quad(b, k * w, (k + 1) * w, y0, y1, 0, PANEL[(k * 2 + seed) % 3]); for (let k = 1; k < n * 3; k++) e.quad(d, k * w / 3 - .02, k * w / 3 + .02, y0, y1, .025, 0x8e9492); for (let y = y0 + 2.9; y < y1 - 1; y += 2.9) e.quad(d, 0, e.len, y - .02, y + .02, .025, 0x8e9492); };
  const strip = (e, s0, s1, y0, y1, lit = 0) => { const n = Math.max(1, Math.round((s1 - s0) / 1.8)), w = (s1 - s0) / n; e.quad(b, s0 - .12, s1 + .12, y0 - .12, y1 + .12, .06, 0x62696a); for (let k = 0; k < n; k++) e.quad(b, s0 + k * w + .05, s0 + (k + 1) * w - .05, y0, y1, .11, lit && k % lit === 0 ? 0x6f6b5c : k % 2 ? 0x4c626b : 0x546b74, lit && k % lit === 0 ? GLOW : GLASS); };
  walls(MAIN, (e, i) => {
    if (i !== 2) { skin(e, .2, H, i); e.bar(b, 0, e.len, H, H + .5, -.3, .12, 0x8f9696); }
    if (i === 1) { garden(e, e.len - 13, e.len - .1, 4.9, H, 9, 9, 110); strip(e, e.len - 12.4, e.len - .8, .5, 4.5, 3); strip(e, 8, 32, 5.2, 6.8, 5); strip(e, 14, 48, 11.4, 13, 7); e.quad(b, 44, 49, .2, 4.4, .06, 0x858c8d); for (let y = .8; y < 4.4; y += .5) e.quad(d, 44, 49, y, y + .05, .09, 0x6c7374); }
    if (i === 0) { strip(e, 4, e.len - 4, 11.4, 13); e.quad(b, 5, 7.2, .2, 2.8, .06, 0x6c7374); }
    if (i === 3) { garden(e, .1, 9, 4.9, H, 6, 9, 80); strip(e, .6, 9, .5, 4.5, 2); strip(e, 12, 28, 11.4, 13, 4); }
    if (i === 6 || i === 4) strip(e, 3, e.len - 3, 11.4, 13, 4);
    if (i !== 2) return;
    // Road front. Recessed glass foyer, living wall, one tall glass slot
    const D = 48, E = 53.5;
    e.quad(b, 0, e.len, .2, 4.4, -2.2, 0x4a6069, GLASS); for (let s = 1.5; s < e.len - .5; s += 1.85) e.quad(s % 3.7 < 1.6 ? b : d, s - .04, s + .04, .2, 4.4, -2.12, 0x8f9696); e.quad(b, 0, e.len, 3, 3.1, -2.1, 0x8f9696);
    for (const s of [6, 14, 22, 58, 66]) e.quad(b, s, s + 1.7, 3.1, 4.38, -2.11, 0x6f6b5c, GLOW);
    b.pushQuad(0, e.p(0, 4.4, 0), e.p(e.len, 4.4, 0), e.p(e.len, 4.4, -2.2), e.p(0, 4.4, -2.2), 0xc2c1bb, [0, -1, 0]); for (let s = 2; s < e.len - 2; s += 5.3) b.pushQuad(GLOW, e.p(s, 4.38, -.9), e.p(s + 1.6, 4.38, -.9), e.p(s + 1.6, 4.38, -1.1), e.p(s, 4.38, -1.1), 0x9a968a, [0, -1, 0]);
    for (const s of [.45, 9, 18, 27, 36, 45, 56, 65, e.len - .45]) { e.bar(b, s - .4, s + .4, -.5, 4.4, -.95, -.15, 0xb5b2a9); }
    e.bar(b, 0, e.len, 4.4, 4.9, -.1, .5, 0x646c6c); e.bar(b, 0, e.len, H, H + .5, -.3, .55, 0x646c6c); e.quad(b, 0, e.len, 4.9, H, 0, 0x4a5a3c);
    garden(e, 0, D, 4.9, H, 52, 13, 1000); garden(e, E, e.len, 4.9, H, 23, 13, 420);
    for (const s of [D, E - .3]) e.bar(b, s, s + .3, 4.9, H, 0, .75, 0x646c6c);
    for (let y = 4.9, k = 0; y < H - .2; y += 2.05, k++) for (const c of [0, 1]) e.quad(b, D + .3 + c * 2.45, D + .3 + (c + 1) * 2.45, y + .06, y + 2.0, .1, (k + c) % 4 === 1 ? 0x6f6b5c : 0x546b74, (k + c) % 4 === 1 ? GLOW : GLASS); for (let y = 4.9; y < H; y += 2.05) e.quad(b, D + .3, E - .3, y - .06, y + .08, .14, 0x8f9696); e.quad(b, D + 2.7, D + 2.82, 4.9, H, .15, 0x8f9696);
    // Entrance canopy, doors, watering line under the plants
    e.bar(b, D - 5, E + 5, 3.75, 4.15, -.2, 5, 0xc6c6c1); e.bar(b, D - 5.05, E + 5.05, 3.85, 4.05, 5, 5.1, 0x646c6c); for (const s of [D - 4.2, E + 4.2]) { const p = e.p(s, 0, 4.4); tube(b, [[p[0], -3, p[2]], [p[0], 3.75, p[2]]], .16, 0x646c6c, { sides: 7 }); }
    e.bar(b, D - .4, E + .4, .2, 3.2, -2.2, -1.2, 0x5b727b, GLASS); for (const s of [D - .4, D + 1.7, D + 2.75, D + 3.8, E + .4]) e.bar(b, s - .05, s + .05, .2, 3.2, -1.25, -1.1, 0x646c6c);
    e.bar(b, 0, e.len, -4, .2, -2.2, 5.6, 0xa7a399); for (let s = 3; s < e.len; s += 3) d.pushQuad(0, e.p(s, .215, 0), e.p(s + .05, .215, 0), e.p(s + .05, .215, 5.5), e.p(s, .215, 5.5), 0x87837a, [0, 1, 0]);
    // Low name wall of concrete, planters, benches, lamps, bollard lights
    e.bar(b, 20, 40.5, -3, 2.5, 4.2, 4.7, 0xb7b4ab); lettering(b, '부산현대미술관', 1.35, (x, y) => e.p(30.25 + x, .65 + y, 4.74), 0x3d4546, { weight: .14, gap: .55 });
    for (const [a, z] of [[2, 17], [62, 73]]) { e.bar(b, a, z, -3, .75, 3.6, 5.2, 0xb7b4ab); for (let s = a + .6, k = 0; s < z - .4; s += 1.15, k++) for (let j = 0; j < 4; j++) { const q = j * Math.PI / 2 + k, c = [Math.cos(q) * .7, Math.sin(q) * .5], g = GREENS[(k * 3 + j) % 9]; b.pushTri(0, e.p(s + c[0], .74, 4.4 + c[1]), e.p(s - c[1], .74, 4.4 + c[0]), e.p(s, 1.45 + .25 * (k % 3), 4.4), g); } }
    for (const s of [43, 57]) { e.bar(d, s, s + 2.4, .6, .7, 2.6, 3.1, 0x8a775f); for (const q of [.2, 2.1]) e.bar(d, s + q, s + q + .1, .2, .6, 2.65, 3.05, 0x50575a); }
    for (const s of [0, 18, 33, 61, 75]) { const p = e.p(s, 0, 7.2); lamp(d, p[0], p[2], 0, 4.4); }
  });
  slab(b, MAIN, H, 0xa3a49e);
  walls(LOW, (e, i) => {
    if (i === 6 || (i === 0)) return;
    if (i === 5) { skin(e, .2, HL, 1); strip(e, 8, 30, 5.8, 7.4, 4); for (const s of [36, 44]) { e.quad(b, s, s + 4.6, .2, 4.4, .06, 0x858c8d); for (let y = .8; y < 4.4; y += .5) e.quad(d, s, s + 4.6, y, y + .05, .09, 0x6c7374); } }
    else bandGrid(L, e, { ys: [.2, 4.8, HL], n: Math.max(1, Math.round(e.len / 2.4)), band: .16, wall: 0xb9bcbb, pier: 0x8f9696, pierW: .14, lit: (k, f) => (k + f) % 5 === 1 });
    e.bar(b, 0, e.len, HL, HL + .5, -.2, .25, 0x8f9696);
  });
  slab(b, LOW, HL, 0xa3a49e);
  // Roof: north lights over the galleries, plant screens, terrace rail and timber deck
  const f = edge(MAIN[2], MAIN[3], -1), G = frame(MAIN[2][0], MAIN[2][1], f.dx, f.dz);
  for (let k = 0; k < 5; k++) { const s = 9 + k * 10.5; for (const [y0, y1, t] of [[0, 1.9, -8]]) { const Q = (a, y, c) => G.P(a, H + y, c); b.pushQuad(GLASS, Q(s, 0, -22), Q(s, 1.9, -22), Q(s, 1.9, -7), Q(s, 0, -7), 0x617983, G.N(-1, 0)); b.pushQuad(0, Q(s, 1.9, -22), Q(s + 5, 0, -22), Q(s + 5, 0, -7), Q(s, 1.9, -7), 0xb9bcbb); for (const c of [-22, -7]) b.pushTri(0, Q(s, 0, c), Q(s, 1.9, c), Q(s + 5, 0, c), 0xa9adac, G.N(0, c < -9 ? -1 : 1)); for (let c = -20; c < -7; c += 2.5) d.pushQuad(0, Q(s - .03, 0, c), Q(s - .03, 1.9, c), Q(s - .03, 1.9, c + .08), Q(s - .03, 0, c + .08), 0x8f9696); } }
  G.box(b, 3, 19, H, H + 2.6, -58, -40, 0x9aa09f); for (let s = 3.6; s < 19; s += 1.1) G.box(d, s, s + .12, H + .2, H + 2.5, -40, -39.9, 0x7b8281, 0, { top: false }); for (const s of [7, 11, 15]) { const p = G.P(s, H + 2.6, -49); tube(d, [p, [p[0], p[1] + .4, p[2]]], 1.2, 0x5f6667, { sides: 10 }); }
  G.box(b, 60, 90, HL + .02, HL + .2, -48, -36, 0x8d7a62); railing(d, offsetRing(LOW, -.3).slice(1, 6).map(([x, z]) => [x, HL + .5, z]), { gap: 3.2, bars: 2, h: .8 });
}
